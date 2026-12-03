import type { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { z } from 'zod';
import {
  Session,
  User,
  Workspace,
  Delivery,
  Driver,
  Customer,
  DeliveryStatusHistory,
  ProofOfDelivery,
  Notification,
  AuditLog,
} from '../models/index.js';
import { config } from '../config.js';
import { type AuthRequest, issueSession, principal } from '../middleware/auth.js';
import { seedWorkspace, clearWorkspace } from '../services/seed.js';
import {
  createDelivery,
  assignDelivery,
  transitionDelivery,
  startTracking,
  findDelivery,
  deliveryScope,
  publishWorkspace,
} from '../services/delivery.js';
import { dashboard } from '../services/analytics.js';
import { assert } from '../utils/errors.js';
import { listSchema, idSchema, escapeRegex } from '../validators/index.js';
const request = (req: Request) => req as AuthRequest;
export async function demo(req: Request, res: Response) {
  assert(config.DEMO_ENABLED === 'true', 403, 'Public demo access is disabled.');
  const role = z.enum(['admin', 'customer', 'driver']).default('admin').parse(req.body?.role);
  const seeded = await seedWorkspace();
  const user =
    role === 'admin' ? seeded.admin : role === 'customer' ? seeded.customerUser : seeded.driverUser;
  const token = await issueSession(user, res);
  res.status(201).json({ user: principal(user), token });
}
export async function login(req: Request, res: Response) {
  const data = z
    .object({ email: z.email().max(120), password: z.string().max(100), workspaceId: idSchema })
    .parse(req.body);
  const user = await User.findOne({
    email: data.email.toLowerCase(),
    workspaceId: data.workspaceId,
  }).select('+passwordHash');
  assert(
    user && (await bcrypt.compare(data.password, user.passwordHash)),
    401,
    'Invalid email or password.',
  );
  assert(
    await Workspace.exists({ _id: user.workspaceId, expiresAt: { $gt: new Date() } }),
    401,
    'Workspace expired.',
  );
  const token = await issueSession(user, res);
  res.json({ user: principal(user), token });
}
export async function switchRole(req: Request, res: Response) {
  assert(config.DEMO_ENABLED === 'true', 403, 'Demo switching disabled.');
  const data = z
    .object({ role: z.enum(['admin', 'customer', 'driver']), driverId: idSchema.optional() })
    .parse(req.body);
  const { user, session } = request(req);
  const next = await User.findOne({
    workspaceId: user.workspaceId,
    role: data.role,
    ...(data.role === 'driver' && data.driverId
      ? { profileId: data.driverId }
      : data.role === 'customer'
        ? { email: 'customer@swiftroute.demo' }
        : data.role === 'driver'
          ? { email: 'driver@swiftroute.demo' }
          : {}),
  });
  assert(next, 404, 'Demo account not found.');
  await Session.deleteOne({ _id: session._id });
  const token = await issueSession(next, res);
  res.json({ user: principal(next), token });
}
export async function reset(req: Request, res: Response) {
  assert(config.DEMO_ENABLED === 'true', 403, 'Demo reset disabled.');
  const { role } = z
    .object({
      confirmation: z.literal('RESET'),
      role: z.enum(['admin', 'customer', 'driver']).default('admin'),
    })
    .parse(req.body);
  const { user } = request(req);
  const previous = String(user.workspaceId);
  await Workspace.updateOne(
    { _id: previous },
    { $inc: { generation: 1 }, $set: { expiresAt: new Date(0) } },
  );
  const seeded = await seedWorkspace();
  await clearWorkspace(previous);
  await Workspace.deleteOne({ _id: previous });
  const next =
    role === 'driver'
      ? seeded.driverUser
      : role === 'customer'
        ? seeded.customerUser
        : seeded.admin;
  const token = await issueSession(next, res);
  res.json({ user: principal(next), token });
}
export async function logout(req: Request, res: Response) {
  await Session.deleteOne({ _id: request(req).session._id });
  res.clearCookie('sr_session', {
    path: '/',
    secure: config.COOKIE_SECURE === 'true',
    sameSite: config.COOKIE_SECURE === 'true' ? 'none' : 'lax',
  });
  res.json({ ok: true });
}
export async function me(req: Request, res: Response) {
  res.json({ user: principal(request(req).user), expiresAt: request(req).workspace.expiresAt });
}
export async function profile(req: Request, res: Response) {
  const data = z.object({ name: z.string().trim().min(2).max(60) }).parse(req.body);
  const { user } = request(req);
  await mongoose.connection.transaction(async (session) => {
    await User.updateOne(
      { _id: user._id, workspaceId: user.workspaceId },
      { $set: data },
      { session },
    );
    if (user.profileId)
      await (user.role === 'driver' ? Driver : Customer).updateOne(
        { _id: user.profileId, workspaceId: user.workspaceId },
        { $set: data },
        { session },
      );
    await AuditLog.create(
      [
        {
          workspaceId: user.workspaceId,
          actor: user._id,
          actorName: user.name,
          action: 'profile.updated',
          entity: String(user._id),
          detail: 'Display name updated.',
        },
      ],
      { session },
    );
  });
  publishWorkspace(user.workspaceId);
  res.json({ user: principal({ ...user.toObject(), ...data }) });
}
export async function overview(req: Request, res: Response) {
  res.json(await dashboard(request(req).user.workspaceId));
}
export async function deliveries(req: Request, res: Response) {
  const query = listSchema.parse(req.query);
  const filter: any = deliveryScope(request(req).user);
  if (query.status !== 'all') {
    z.enum([
      'requested',
      'assigned',
      'accepted',
      'picked_up',
      'in_transit',
      'delivered',
      'failed',
      'cancelled',
      'active',
    ]).parse(query.status);
    filter.status =
      query.status === 'active'
        ? { $in: ['requested', 'assigned', 'accepted', 'picked_up', 'in_transit'] }
        : query.status;
  }
  if (query.search)
    filter.$or = [
      { trackingNumber: { $regex: escapeRegex(query.search), $options: 'i' } },
      { 'destination.contact': { $regex: escapeRegex(query.search), $options: 'i' } },
      { 'pickup.label': { $regex: escapeRegex(query.search), $options: 'i' } },
    ];
  const [items, total] = await Promise.all([
    Delivery.find(filter)
      .populate('customer', 'name company')
      .populate({ path: 'driver', select: 'name initials vehicle', populate: { path: 'vehicle' } })
      .sort(
        query.sort === 'fee'
          ? { feeCents: -1 }
          : query.sort === 'oldest'
            ? { createdAt: 1 }
            : { createdAt: -1 },
      )
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Delivery.countDocuments(filter),
  ]);
  res.json({ items, total, page: query.page, pages: Math.ceil(total / query.limit) });
}
export async function detail(req: Request, res: Response) {
  const { user } = request(req);
  const d = await findDelivery(user, String(req.params.id));
  await d.populate('customer', 'name company email');
  await d.populate({
    path: 'driver',
    select: 'name initials phone vehicle',
    populate: { path: 'vehicle' },
  });
  const [history, proof] = await Promise.all([
    DeliveryStatusHistory.find({ workspaceId: user.workspaceId, deliveryId: d._id })
      .sort({ sequence: 1 })
      .lean(),
    ProofOfDelivery.findOne({ workspaceId: user.workspaceId, deliveryId: d._id }).lean(),
  ]);
  res.json({ ...d.toObject(), history, proof });
}
export async function create(req: Request, res: Response) {
  res.status(201).json(await createDelivery(request(req).user, req.body));
}
export async function assign(req: Request, res: Response) {
  const { driverId } = z.object({ driverId: idSchema }).parse(req.body);
  res.json(await assignDelivery(request(req).user, String(req.params.id), driverId));
}
export async function transition(req: Request, res: Response) {
  res.json(await transitionDelivery(request(req).user, String(req.params.id), req.body));
}
export async function tracking(req: Request, res: Response) {
  res.json(await startTracking(request(req).user, String(req.params.id)));
}
export async function drivers(req: Request, res: Response) {
  const { user } = request(req);
  const q = listSchema.parse(req.query);
  const filter: any = { workspaceId: user.workspaceId };
  if (q.search) filter.name = { $regex: escapeRegex(q.search), $options: 'i' };
  if (q.status === 'available') {
    filter.online = true;
    filter.activeDelivery = null;
  }
  if (user.role === 'driver') filter._id = user.profileId;
  const [items, total] = await Promise.all([
    Driver.find(filter)
      .populate('vehicle')
      .sort({ name: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    Driver.countDocuments(filter),
  ]);
  res.json({ items, total, page: q.page, pages: Math.ceil(total / q.limit) });
}
export async function availability(req: Request, res: Response) {
  const id = idSchema.parse(req.params.id);
  const { online } = z.object({ online: z.boolean() }).parse(req.body);
  const { user } = request(req);
  assert(
    user.role === 'admin' || String(user.profileId) === id,
    403,
    'You may update your own availability only.',
  );
  const d = await mongoose.connection.transaction(async (session) => {
    const updated = await Driver.findOneAndUpdate(
      { _id: id, workspaceId: user.workspaceId, ...(!online ? { activeDelivery: null } : {}) },
      { $set: { online } },
      { new: true, session },
    );
    assert(updated, 409, 'Driver not found or has an active delivery.');
    await AuditLog.create(
      [
        {
          workspaceId: user.workspaceId,
          actor: user._id,
          actorName: user.name,
          action: 'driver.availability',
          entity: id,
          detail: `${updated.name} is now ${online ? 'online' : 'offline'}.`,
        },
      ],
      { session },
    );
    return updated;
  });
  publishWorkspace(user.workspaceId);
  res.json(d);
}
export async function customers(req: Request, res: Response) {
  const { user } = request(req);
  const q = listSchema.parse(req.query);
  const filter: any = { workspaceId: user.workspaceId };
  if (q.search)
    filter.$or = ['name', 'company', 'email'].map((k) => ({
      [k]: { $regex: escapeRegex(q.search), $options: 'i' },
    }));
  const [items, total] = await Promise.all([
    Customer.find(filter)
      .sort({ name: 1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    Customer.countDocuments(filter),
  ]);
  res.json({ items, total, page: q.page, pages: Math.ceil(total / q.limit) });
}
export async function audit(req: Request, res: Response) {
  const { user } = request(req);
  const q = listSchema.parse(req.query);
  const filter: any = { workspaceId: user.workspaceId };
  if (q.search)
    filter.$or = ['action', 'detail', 'actorName'].map((k) => ({
      [k]: { $regex: escapeRegex(q.search), $options: 'i' },
    }));
  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ items, total, page: q.page, pages: Math.ceil(total / q.limit) });
}
export async function notifications(req: Request, res: Response) {
  const { user } = request(req);
  res.json({
    items: await Notification.find({ workspaceId: user.workspaceId, userId: user._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    unread: await Notification.countDocuments({
      workspaceId: user.workspaceId,
      userId: user._id,
      readAt: null,
    }),
  });
}
export async function readNotifications(req: Request, res: Response) {
  const { user } = request(req);
  await Notification.updateMany(
    { workspaceId: user.workspaceId, userId: user._id, readAt: null },
    { $set: { readAt: new Date() } },
  );
  res.json({ ok: true });
}
const csvCell = (s: unknown) =>
  '"' +
  String(s ?? '')
    .replace(/^[=+@-]/, "'")
    .replaceAll('"', '""') +
  '"';
export async function report(req: Request, res: Response) {
  const items = await Delivery.find({ workspaceId: request(req).user.workspaceId })
    .sort({ createdAt: -1 })
    .limit(10000)
    .lean();
  const lines = [
    ['Tracking', 'Status', 'Pickup zone', 'Destination zone', 'Fee cents', 'Created at'],
    ...items.map((d: any) => [
      d.trackingNumber,
      d.status,
      d.pickup.zone,
      d.destination.zone,
      d.feeCents,
      new Date(d.createdAt).toISOString(),
    ]),
  ];
  res.setHeader('Content-Disposition', 'attachment; filename="swiftroute-deliveries.csv"');
  res.type('text/csv').send(lines.map((row) => row.map(csvCell).join(',')).join('\r\n'));
}
