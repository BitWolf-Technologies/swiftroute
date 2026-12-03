import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { randomUUID, randomBytes } from 'node:crypto';
import {
  Workspace,
  User,
  Customer,
  Driver,
  Vehicle,
  Address,
  Delivery,
  DeliveryStatusHistory,
  ProofOfDelivery,
  Notification,
  AuditLog,
  scopedModels,
} from '../models/index.js';
export const demoPassword = 'SwiftDemo!2026';
const names = [
  'Oliver Bennett',
  'Amelia Clarke',
  'Noah Patel',
  'Isla Morgan',
  'Leo Harrison',
  'Maya Chen',
  'Ethan Brooks',
  'Sofia Rivera',
  'Lucas Hayes',
  'Aria Wilson',
  'Oscar Reid',
  'Zara Ahmed',
  'Theo Cooper',
  'Eva Collins',
  'Finn Murphy',
  'Lily Parker',
  'Adam Walsh',
  'Grace Turner',
  'Max Sullivan',
  'Ruby Foster',
];
const zones = ['Northbank', 'Old Town', 'Westhaven', 'Riverside', 'Midtown', 'Eastwood'];
const companies = [
  'Paper & Pine Studio',
  'Bloomfield Florist',
  'Northstar Books',
  'Hearth & Grain',
  'Atelier Ceramics',
  'Juniper Coffee',
  'Fieldwork Supply',
  'Clover Apothecary',
  'Moss & Oak',
  'Lumen Design',
];
const packages = [
  'Architectural sample kit',
  'Seasonal flower arrangement',
  'Signed book collection',
  'Fresh bakery parcel',
  'Handmade ceramic cups',
  'Roasted coffee selection',
  'Studio equipment parts',
  'Wellness gift set',
  'Textile swatch portfolio',
  'Lighting prototype',
];
export async function seedWorkspace(existingId?: string) {
  const workspace = existingId
    ? await Workspace.findById(existingId)
    : await Workspace.create({
        // Shared demo passwords require cryptographically unpredictable workspace access IDs.
        _id: new mongoose.Types.ObjectId(randomBytes(12)),
        name: 'SwiftRoute visitor workspace',
        expiresAt: new Date(Date.now() + 24 * 3600000),
      });
  if (!workspace) throw new Error('Workspace missing');
  const workspaceId = workspace._id;
  const hash = await bcrypt.hash(demoPassword, 12);
  const admin = await User.create({
    workspaceId,
    name: 'Alex Morgan',
    email: 'admin@swiftroute.demo',
    role: 'admin',
    passwordHash: hash,
  });
  const customerIds = Array.from({ length: 100 }, () => new mongoose.Types.ObjectId());
  const customers = await Customer.insertMany(
    customerIds.map((id, i) => ({
      _id: id,
      workspaceId,
      name:
        i === 0
          ? 'Jamie Taylor'
          : names[i % 20].split(' ')[0] +
            ' ' +
            ['Anderson', 'Reeves', 'Mitchell', 'Dawson', 'Fletcher'][Math.floor(i / 20)],
      email: i === 0 ? 'customer@swiftroute.demo' : `customer${i + 1}@example.test`,
      company: companies[i % 10],
      phone: `+1 555 010 ${String(i).padStart(4, '0')}`,
    })),
  );
  const customerUser = await User.create({
    workspaceId,
    name: customers[0].name,
    email: 'customer@swiftroute.demo',
    role: 'customer',
    passwordHash: hash,
    profileId: customers[0]._id,
  });
  await Customer.updateOne({ _id: customers[0]._id }, { $set: { userId: customerUser._id } });
  const vehicles = await Vehicle.insertMany(
    names.map((_, i) => ({
      workspaceId,
      type: ['Bicycle', 'Electric van', 'Motorbike'][i % 3],
      registration: `SR-${1200 + i}`,
      capacityKg: [10, 30, 15][i % 3],
    })),
  );
  const drivers = await Driver.insertMany(
    names.map((name, i) => ({
      workspaceId,
      name,
      email: i === 0 ? 'driver@swiftroute.demo' : `driver${i + 1}@example.test`,
      phone: `+1 555 020 ${String(i).padStart(4, '0')}`,
      initials: name
        .split(' ')
        .map((n) => n[0])
        .join(''),
      vehicle: vehicles[i]._id,
      zone: zones[i % 6],
      online: i < 17,
      rating: 4.6 + (i % 5) / 10,
    })),
  );
  const driverUsers = await User.insertMany(
    drivers.map((d: any, i: number) => ({
      workspaceId,
      name: d.name,
      email: i === 0 ? 'driver@swiftroute.demo' : `driver${i + 1}@swiftroute.demo`,
      role: 'driver',
      passwordHash: hash,
      profileId: d._id,
    })),
  );
  for (let i = 0; i < drivers.length; i++)
    await Driver.updateOne({ _id: drivers[i]._id }, { $set: { userId: driverUsers[i]._id } });
  const now = Date.now();
  const deliveries = await Delivery.insertMany(
    Array.from({ length: 240 }, (_, i) => {
      const recent = i < 16;
      const status = recent
        ? [
            'requested',
            'assigned',
            'accepted',
            'picked_up',
            'in_transit',
            'failed',
            'requested',
            'in_transit',
          ][i % 8]
        : i % 17 === 0
          ? 'failed'
          : i % 23 === 0
            ? 'cancelled'
            : 'delivered';
      const createdAt = new Date(
        now - (recent ? i * 8 * 60000 : (1 + (i % 28)) * 86400000 + (i % 12) * 3600000),
      );
      return {
        workspaceId,
        trackingNumber: `SR-${String(10481 + i).padStart(6, '0')}`,
        customer: customers[i % 100]._id,
        driver: ['requested', 'cancelled'].includes(status) ? undefined : drivers[(i + 1) % 20]._id,
        pickup: {
          label: `${12 + (i % 30)} ${['Foundry Lane', 'Willow Street', 'Market Avenue', 'Cedar Walk'][i % 4]}`,
          contact: companies[i % 10],
          zone: zones[i % 6],
          instructions: 'Collect from the reception desk.',
        },
        destination: {
          label: `${40 + (i % 70)} ${['Harbour Road', 'Elm Crescent', 'Bridge Street', 'Park Terrace'][i % 4]}`,
          contact: customers[i % 100].name,
          zone: zones[(i + 2) % 6],
          instructions: 'Use the main entrance.',
        },
        package: {
          description: packages[i % 10],
          size: ['small', 'medium', 'large'][i % 3],
          weightKg: 1 + (i % 6),
        },
        priority: i % 4 === 0 ? 'express' : 'standard',
        notes: 'Fictional portfolio delivery',
        status,
        feeCents: 650 + (i % 3) * 250 + (i % 4 === 0 ? 450 : 0),
        etaMinutes: 25 + (i % 25),
        completedAt:
          status === 'delivered' ? new Date(+createdAt + (18 + (i % 42)) * 60000) : undefined,
        onTime: status === 'delivered' ? i % 9 !== 0 : undefined,
        sequence: 1,
        location: { x: 23 + (i % 6) * 8, y: 69 - (i % 5) * 7, step: 0, running: false },
        createdAt,
        updatedAt: createdAt,
      };
    }),
  );
  await DeliveryStatusHistory.insertMany(
    deliveries.map((d: any) => ({
      workspaceId,
      deliveryId: d._id,
      status: d.status,
      sequence: 1,
      actor: admin._id,
      note: 'Imported fictional historical record',
      createdAt: d.createdAt,
    })),
  );
  await ProofOfDelivery.insertMany(
    deliveries
      .filter((d: any) => d.status === 'delivered')
      .map((d: any) => ({
        workspaceId,
        deliveryId: d._id,
        driverId: d.driver,
        recipient: d.destination.contact,
        code: '4826',
        createdAt: d.completedAt,
      })),
  );
  for (const d of deliveries.filter((d: any) =>
    ['assigned', 'accepted', 'picked_up', 'in_transit'].includes(d.status),
  ))
    await Driver.updateOne({ _id: d.driver }, { $set: { activeDelivery: d._id } });
  await Address.insertMany(
    customers.slice(0, 10).map((c: any, i: number) => ({
      workspaceId,
      customerId: c._id,
      label: `${10 + i} Willow Street`,
      contact: c.name,
      zone: zones[i % 6],
      instructions: 'Fictional saved address',
    })),
  );
  await Notification.create({
    workspaceId,
    userId: admin._id,
    title: 'Your operations workspace is ready',
    body: '20 drivers, 100 customers and 240 fictional deliveries. All notifications and GPS coordinates are simulated.',
  });
  await AuditLog.create({
    workspaceId,
    actor: admin._id,
    actorName: admin.name,
    action: 'workspace.created',
    entity: randomUUID(),
    detail: 'Isolated demo workspace seeded with fictional logistics records.',
  });
  return { workspace, admin, customerUser, driverUser: driverUsers[0] };
}
export async function clearWorkspace(workspaceId: string) {
  for (const model of scopedModels) await model.deleteMany({ workspaceId });
}
export async function cleanupExpired() {
  const expired = await Workspace.find({ expiresAt: { $lt: new Date() } }).limit(20);
  for (const w of expired) {
    await clearWorkspace(String(w._id));
    await w.deleteOne();
  }
}
