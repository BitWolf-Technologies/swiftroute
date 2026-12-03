import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { createServer, type Server } from 'node:http';
import { io, type Socket } from 'socket.io-client';
import { createApp } from './app.js';
import {
  migrate,
  Delivery,
  Driver,
  Customer,
  DeliveryStatusHistory,
  ProofOfDelivery,
  AuditLog,
  Notification,
  DriverLocation,
  Session,
  Workspace,
} from './models/index.js';
import { setupRealtime } from './realtime.js';
import { tickLocations } from './services/delivery.js';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
const app = createApp();
let repl: MongoMemoryReplSet;
let admin: string, customer: string, driver: string, workspaceId: string;
let server: Server;
let socketServer: ReturnType<typeof setupRealtime>;
let url: string;
const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const payload = {
  pickup: {
    label: '18 Foundry Lane',
    contact: 'Paper & Pine Studio',
    zone: 'Westhaven',
    instructions: 'Reception',
  },
  destination: {
    label: '42 Harbour Road',
    contact: 'Jamie Taylor',
    zone: 'Riverside',
    instructions: 'Main entrance',
  },
  package: { description: 'Design sample kit', size: 'small', weightKg: 2 },
  priority: 'standard',
  notes: 'Test delivery',
};
async function switchTo(token: string, role: string, driverId?: string) {
  const res = await request(app)
    .post('/api/demo/switch')
    .set(bearer(token))
    .send({ role, driverId });
  expect(res.status, res.text).toBe(200);
  return res.body.token as string;
}
beforeAll(async () => {
  repl = await MongoMemoryReplSet.create({
    binary: {
      version: '7.0.24',
      systemBinary:
        process.env.MONGOMS_SYSTEM_BINARY ||
        (existsSync('.demo/mongod.exe') ? resolve('.demo/mongod.exe') : undefined),
    },
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(repl.getUri());
  await migrate();
  const res = await request(app).post('/api/demo').send({ role: 'admin' });
  expect(res.status, res.text).toBe(201);
  admin = res.body.token;
  workspaceId = res.body.user.workspaceId;
  server = createServer(app);
  socketServer = setupRealtime(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = `http://127.0.0.1:${(server.address() as any).port}`;
});
afterAll(async () => {
  if (socketServer) await new Promise<void>((resolve) => socketServer.close(() => resolve()));
  await mongoose.disconnect();
  if (repl) await repl.stop();
});
describe.sequential('secured delivery ecosystem', () => {
  it('seeds required records and referential integrity', async () => {
    expect(await Driver.countDocuments()).toBe(20);
    expect(await Customer.countDocuments()).toBe(100);
    expect(await Delivery.countDocuments()).toBe(240);
    expect(await DeliveryStatusHistory.countDocuments()).toBe(240);
    const assigned = await Delivery.find({
      status: { $in: ['assigned', 'accepted', 'picked_up', 'in_transit'] },
    });
    for (const d of assigned) {
      const owner = await Driver.findById(d.driver);
      expect(String(owner.activeDelivery)).toBe(String(d._id));
    }
    const stats = await request(app).get('/api/dashboard').set(bearer(admin));
    expect(stats.status).toBe(200);
    expect(stats.body.total).toBe(240);
    expect(stats.body.completed).toBeGreaterThan(190);
  });
  it('requires authentication, enforces origin and validates malformed input', async () => {
    expect((await request(app).get('/api/deliveries')).status).toBe(401);
    expect(
      (await request(app).post('/api/demo').set('Origin', 'https://evil.example').send({})).status,
    ).toBe(403);
    expect((await request(app).get('/api/deliveries/not-an-id').set(bearer(admin))).status).toBe(
      400,
    );
    expect((await request(app).get('/api/deliveries?limit=500').set(bearer(admin))).status).toBe(
      400,
    );
    expect(
      (await request(app).post('/api/demo').set('Content-Type', 'application/json').send('{broken'))
        .status,
    ).toBe(400);
  });
  it('creates a customer request and rejects role escalation', async () => {
    customer = await switchTo(admin, 'customer');
    expect((await request(app).get('/api/dashboard').set(bearer(customer))).status).toBe(403);
    expect(
      (
        await request(app)
          .post('/api/deliveries')
          .set(bearer(customer))
          .send({ ...payload, package: { ...payload.package, weightKg: 99 } })
      ).status,
    ).toBe(400);
    const res = await request(app)
      .post('/api/deliveries')
      .set(bearer(customer))
      .send({
        ...payload,
        feeCents: 1,
        status: 'delivered',
        workspaceId: new mongoose.Types.ObjectId(),
      });
    expect(res.status, res.text).toBe(201);
    expect(res.body.feeCents).toBe(650);
    expect(res.body.status).toBe('requested');
    expect(String(res.body.workspaceId)).toBe(workspaceId);
  });
  it('enforces an atomic workspace request quota', async () => {
    await Workspace.updateOne({ _id: workspaceId }, { $set: { requestCount: 1000 } });
    const count = await Delivery.countDocuments({ workspaceId });
    const capped = await request(app).post('/api/deliveries').set(bearer(customer)).send(payload);
    expect(capped.status).toBe(429);
    expect(await Delivery.countDocuments({ workspaceId })).toBe(count);
    await Workspace.updateOne({ _id: workspaceId }, { $set: { requestCount: 1 } });
  });
  it('completes lifecycle, persists GPS, history, proof and notifications', async () => {
    const before = await Delivery.countDocuments({ status: 'delivered' });
    const created = await request(app).post('/api/deliveries').set(bearer(customer)).send(payload);
    const id = created.body._id;
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(customer))
          .send({ status: 'delivered' })
      ).status,
    ).toBe(409);
    admin = await switchTo(customer, 'admin');
    expect((await request(app).get('/api/auth/me').set(bearer(customer))).status).toBe(401);
    const available = await request(app).get('/api/drivers?status=available').set(bearer(admin));
    const chosen =
      available.body.items.find((d: any) => d.email === 'driver@swiftroute.demo') ||
      available.body.items[0];
    const assigned = await request(app)
      .post(`/api/deliveries/${id}/assign`)
      .set(bearer(admin))
      .send({ driverId: chosen._id });
    expect(assigned.status, assigned.text).toBe(200);
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(admin))
          .send({ status: 'accepted' })
      ).status,
    ).toBe(403);
    driver = await switchTo(admin, 'driver', chosen._id);
    const other = await Delivery.findOne({ workspaceId, driver: { $ne: chosen._id } });
    expect(
      (await request(app).get(`/api/deliveries/${other._id}`).set(bearer(driver))).status,
    ).toBe(404);
    for (const status of ['accepted', 'picked_up', 'in_transit']) {
      const res = await request(app)
        .post(`/api/deliveries/${id}/transition`)
        .set(bearer(driver))
        .send({ status });
      expect(res.status, res.text).toBe(200);
    }
    expect(
      (await request(app).post(`/api/deliveries/${id}/tracking`).set(bearer(driver))).status,
    ).toBe(200);
    await tickLocations();
    expect((await Delivery.findById(id)).location.step).toBe(1);
    expect(await DriverLocation.countDocuments({ deliveryId: id })).toBe(1);
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(driver))
          .send({ status: 'delivered', proof: { recipient: 'Jamie Taylor', code: '0000' } })
      ).status,
    ).toBe(400);
    const done = await request(app)
      .post(`/api/deliveries/${id}/transition`)
      .set(bearer(driver))
      .send({ status: 'delivered', proof: { recipient: 'Jamie Taylor', code: '4826' } });
    expect(done.status, done.text).toBe(200);
    expect(await Delivery.countDocuments({ status: 'delivered' })).toBe(before + 1);
    expect(await DeliveryStatusHistory.countDocuments({ deliveryId: id })).toBe(6);
    expect(await ProofOfDelivery.countDocuments({ deliveryId: id })).toBe(1);
    expect((await Driver.findById(chosen._id)).activeDelivery).toBeUndefined();
    expect(await AuditLog.countDocuments({ entity: id })).toBe(6);
    expect(await Notification.countDocuments({ deliveryId: id })).toBeGreaterThan(8);
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(driver))
          .send({ status: 'in_transit' })
      ).status,
    ).toBe(409);
    admin = await switchTo(driver, 'admin');
    const stats = await request(app).get('/api/dashboard').set(bearer(admin));
    expect(stats.body.completed).toBe(before + 1);
  });
  it('authorizes driver availability and keeps profile roles immutable', async () => {
    driver = await switchTo(admin, 'driver');
    const own = await request(app).get('/api/drivers?limit=1').set(bearer(driver));
    const id = own.body.items[0]._id;
    const other = await Driver.findOne({ workspaceId, _id: { $ne: id } });
    expect(
      (
        await request(app)
          .patch(`/api/drivers/${other._id}/availability`)
          .set(bearer(driver))
          .send({ online: false })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/drivers/${id}/availability`)
          .set(bearer(driver))
          .send({ online: false })
      ).status,
    ).toBe(200);
    expect(
      (await request(app).patch('/api/profile').set(bearer(driver)).send({ name: 'O' })).status,
    ).toBe(400);
    const profile = await request(app)
      .patch('/api/profile')
      .set(bearer(driver))
      .send({ name: 'Oliver Bennett', role: 'admin' });
    expect(profile.status).toBe(200);
    expect(profile.body.user.role).toBe('driver');
    expect(
      (
        await request(app)
          .patch(`/api/drivers/${id}/availability`)
          .set(bearer(driver))
          .send({ online: true })
      ).status,
    ).toBe(200);
    expect(
      await AuditLog.countDocuments({ workspaceId, action: 'driver.availability', entity: id }),
    ).toBe(2);
    admin = await switchTo(driver, 'admin');
  });
  it('prevents concurrent double assignment and maintains driver reservation', async () => {
    customer = await switchTo(admin, 'customer');
    const a = await request(app).post('/api/deliveries').set(bearer(customer)).send(payload);
    const b = await request(app).post('/api/deliveries').set(bearer(customer)).send(payload);
    admin = await switchTo(customer, 'admin');
    const available = await request(app).get('/api/drivers?status=available').set(bearer(admin));
    const driverId = available.body.items[0]._id;
    const results = await Promise.all(
      [a, b].map((d) =>
        request(app)
          .post(`/api/deliveries/${d.body._id}/assign`)
          .set(bearer(admin))
          .send({ driverId }),
      ),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const reserved = await Driver.findById(driverId);
    expect(
      await Delivery.countDocuments({ _id: { $in: [a.body._id, b.body._id] }, status: 'assigned' }),
    ).toBe(1);
    expect([a.body._id, b.body._id]).toContain(String(reserved.activeDelivery));
  });
  it('supports rejection, retry and cancellation with permanent history', async () => {
    customer = await switchTo(admin, 'customer');
    const created = await request(app).post('/api/deliveries').set(bearer(customer)).send(payload);
    admin = await switchTo(customer, 'admin');
    const available = await request(app).get('/api/drivers?status=available').set(bearer(admin));
    const driverId = available.body.items[0]._id;
    const id = created.body._id;
    await request(app).post(`/api/deliveries/${id}/assign`).set(bearer(admin)).send({ driverId });
    driver = await switchTo(admin, 'driver', driverId);
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(driver))
          .send({ status: 'requested', reason: 'Vehicle needs inspection' })
      ).status,
    ).toBe(200);
    admin = await switchTo(driver, 'admin');
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/assign`)
          .set(bearer(admin))
          .send({ driverId })
      ).status,
    ).toBe(200);
    driver = await switchTo(admin, 'driver', driverId);
    await request(app)
      .post(`/api/deliveries/${id}/transition`)
      .set(bearer(driver))
      .send({ status: 'accepted' });
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(driver))
          .send({ status: 'failed', reason: 'Fictional recipient unavailable' })
      ).status,
    ).toBe(200);
    admin = await switchTo(driver, 'admin');
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/assign`)
          .set(bearer(admin))
          .send({ driverId })
      ).status,
    ).toBe(200);
    expect(
      (
        await request(app)
          .post(`/api/deliveries/${id}/transition`)
          .set(bearer(admin))
          .send({ status: 'cancelled', reason: 'Customer requested cancellation' })
      ).status,
    ).toBe(200);
    expect(await DeliveryStatusHistory.countDocuments({ deliveryId: id })).toBe(8);
    expect((await Driver.findById(driverId)).activeDelivery).toBeUndefined();
  });
  it('isolates workspaces, exports scoped CSV, searches literally and paginates', async () => {
    const foreign = await request(app).post('/api/demo').send({ role: 'admin' });
    const foreignId = (await Delivery.findOne({ workspaceId: foreign.body.user.workspaceId }))._id;
    expect((await request(app).get(`/api/deliveries/${foreignId}`).set(bearer(admin))).status).toBe(
      404,
    );
    const search = await request(app)
      .get('/api/deliveries?search=%5B.*&limit=2&page=1')
      .set(bearer(admin));
    expect(search.status).toBe(200);
    expect(search.body.total).toBe(0);
    const page = await request(app).get('/api/customers?limit=10&page=2').set(bearer(admin));
    expect(page.body.items).toHaveLength(10);
    expect(page.body.total).toBe(100);
    const csv = await request(app).get('/api/reports.csv').set(bearer(admin));
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('Fee cents');
    expect(csv.text).not.toContain(String(foreignId));
  });
  it('reconnects realtime with authentication and sends invalidations without record leakage', async () => {
    const connect = () =>
      new Promise<Socket>((resolve, reject) => {
        const socket = io(url, {
          auth: { token: admin },
          transports: ['websocket'],
          forceNew: true,
        });
        socket.once('connect', () => resolve(socket));
        socket.once('connect_error', reject);
      });
    const socket = await connect();
    socket.disconnect();
    socket.connect();
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()));
    const event = new Promise<any>((resolve) => socket.once('sync', resolve));
    const user = await Session.findOne({
      tokenHash: (await import('./middleware/auth.js')).hashToken(admin),
    }).populate('userId');
    const pending = await Delivery.findOne({ workspaceId, status: 'requested' });
    const available = await Driver.findOne({ workspaceId, online: true, activeDelivery: null });
    const { assignDelivery } = await import('./services/delivery.js');
    await assignDelivery(user.userId, String(pending._id), String(available._id));
    const notification = await event;
    expect(Object.keys(notification)).toEqual(['at']);
    socket.disconnect();
  });
  it('requires bcrypt password login and revokes logout sessions', async () => {
    const good = await request(app)
      .post('/api/auth/login')
      .send({ workspaceId, email: 'admin@swiftroute.demo', password: 'SwiftDemo!2026' });
    expect(good.status).toBe(200);
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ workspaceId, email: 'admin@swiftroute.demo', password: 'invalid' });
    expect(wrong.status).toBe(401);
    await request(app).post('/api/auth/logout').set(bearer(good.body.token));
    expect((await request(app).get('/api/auth/me').set(bearer(good.body.token))).status).toBe(401);
  });
  it('resets only the current workspace and revokes old sessions', async () => {
    const foreignCount = await Delivery.countDocuments({
      workspaceId: { $ne: new mongoose.Types.ObjectId(workspaceId) },
    });
    expect(
      (
        await request(app)
          .post('/api/demo/reset')
          .set(bearer(admin))
          .send({ confirmation: 'wrong' })
      ).status,
    ).toBe(400);
    const res = await request(app)
      .post('/api/demo/reset')
      .set(bearer(admin))
      .send({ confirmation: 'RESET' });
    expect(res.status, res.text).toBe(200);
    expect(res.body.user.workspaceId).not.toBe(workspaceId);
    expect(await Delivery.countDocuments({ workspaceId })).toBe(0);
    expect(
      await Delivery.countDocuments({
        workspaceId: {
          $nin: [
            new mongoose.Types.ObjectId(workspaceId),
            new mongoose.Types.ObjectId(res.body.user.workspaceId),
          ],
        },
      }),
    ).toBe(foreignCount);
    expect((await request(app).get('/api/auth/me').set(bearer(admin))).status).toBe(401);
    admin = res.body.token;
  });
  it('returns the requested mobile role after an isolated reset', async () => {
    const res = await request(app)
      .post('/api/demo/reset')
      .set(bearer(admin))
      .send({ confirmation: 'RESET', role: 'driver' });
    expect(res.status, res.text).toBe(200);
    expect(res.body.user.role).toBe('driver');
    const own = await request(app).get('/api/drivers').set(bearer(res.body.token));
    expect(own.status).toBe(200);
    expect(own.body.total).toBe(1);
    expect(String(own.body.items[0]._id)).toBe(res.body.user.profileId);
  });
});
