import mongoose, { Schema } from 'mongoose';
const oid = Schema.Types.ObjectId;
const base = { workspaceId: { type: oid, required: true, index: true } };
const ref = (model: string, required = false) => ({ type: oid, ref: model, required });
const options = { timestamps: true, strict: true };
const create = (name: string, definition: any, indexes: any[] = []) => {
  const schema = new Schema(definition, options);
  for (const [keys, opts] of indexes) schema.index(keys, opts);
  return mongoose.models[name] || mongoose.model(name, schema);
};
export const Workspace = create(
  'Workspace',
  {
    name: String,
    expiresAt: { type: Date, required: true },
    generation: { type: Number, default: 0 },
    requestCount: { type: Number, default: 0, min: 0 },
  },
  [[{ expiresAt: 1 }, {}]],
);
export const User = create(
  'User',
  {
    ...base,
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'customer', 'driver'], required: true },
    profileId: oid,
  },
  [[{ workspaceId: 1, email: 1 }, { unique: true }]],
);
export const Session = create(
  'Session',
  {
    ...base,
    userId: ref('User', true),
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    generation: { type: Number, required: true },
  },
  [[{ expiresAt: 1 }, { expireAfterSeconds: 0 }]],
);
export const Customer = create(
  'Customer',
  { ...base, userId: ref('User'), name: String, email: String, company: String, phone: String },
  [[{ workspaceId: 1, name: 1 }, {}]],
);
export const Vehicle = create('Vehicle', {
  ...base,
  type: { type: String, enum: ['Bicycle', 'Electric van', 'Motorbike'] },
  registration: String,
  capacityKg: Number,
});
export const Driver = create(
  'Driver',
  {
    ...base,
    userId: ref('User'),
    vehicle: ref('Vehicle'),
    name: String,
    email: String,
    phone: String,
    initials: String,
    zone: String,
    online: { type: Boolean, default: true },
    activeDelivery: ref('Delivery'),
    rating: Number,
  },
  [[{ workspaceId: 1, online: 1, activeDelivery: 1 }, {}]],
);
export const Address = create('Address', {
  ...base,
  customerId: ref('Customer'),
  label: String,
  contact: String,
  zone: String,
  instructions: String,
});
const address = new Schema(
  {
    label: { type: String, required: true },
    contact: { type: String, required: true },
    zone: { type: String, required: true },
    instructions: String,
  },
  { _id: false },
);
export const Delivery = create(
  'Delivery',
  {
    ...base,
    trackingNumber: { type: String, required: true },
    customer: ref('Customer', true),
    driver: ref('Driver'),
    pickup: { type: address, required: true },
    destination: { type: address, required: true },
    package: { description: String, size: String, weightKg: Number },
    priority: { type: String, enum: ['standard', 'express'] },
    notes: String,
    status: {
      type: String,
      enum: [
        'requested',
        'assigned',
        'accepted',
        'picked_up',
        'in_transit',
        'delivered',
        'failed',
        'cancelled',
      ],
      required: true,
    },
    feeCents: { type: Number, min: 0, validate: Number.isInteger, required: true },
    etaMinutes: { type: Number, default: 35 },
    completedAt: Date,
    onTime: Boolean,
    sequence: { type: Number, default: 1 },
    location: {
      x: Number,
      y: Number,
      step: { type: Number, default: 0 },
      running: { type: Boolean, default: false },
    },
  },
  [
    [{ workspaceId: 1, trackingNumber: 1 }, { unique: true }],
    [{ workspaceId: 1, status: 1, createdAt: -1 }, {}],
    [{ workspaceId: 1, driver: 1, status: 1 }, {}],
    [{ workspaceId: 1, customer: 1, createdAt: -1 }, {}],
  ],
);
export const DeliveryAssignment = create(
  'DeliveryAssignment',
  {
    ...base,
    deliveryId: ref('Delivery', true),
    driverId: ref('Driver', true),
    assignedBy: ref('User', true),
    outcome: String,
  },
  [[{ workspaceId: 1, deliveryId: 1, createdAt: -1 }, {}]],
);
export const DeliveryStatusHistory = create(
  'DeliveryStatusHistory',
  {
    ...base,
    deliveryId: ref('Delivery', true),
    status: String,
    sequence: Number,
    actor: ref('User'),
    note: String,
  },
  [[{ deliveryId: 1, sequence: 1 }, { unique: true }]],
);
export const DriverLocation = create(
  'DriverLocation',
  {
    ...base,
    deliveryId: ref('Delivery', true),
    driverId: ref('Driver', true),
    x: Number,
    y: Number,
    step: Number,
    source: { type: String, enum: ['simulated'], default: 'simulated' },
  },
  [[{ workspaceId: 1, deliveryId: 1, createdAt: -1 }, {}]],
);
export const ProofOfDelivery = create('ProofOfDelivery', {
  ...base,
  deliveryId: { ...ref('Delivery', true), unique: true },
  driverId: ref('Driver', true),
  recipient: String,
  method: { type: String, default: 'simulated_confirmation' },
  code: String,
});
export const Notification = create(
  'Notification',
  {
    ...base,
    userId: ref('User', true),
    deliveryId: ref('Delivery'),
    title: String,
    body: String,
    readAt: Date,
    simulated: { type: Boolean, default: true },
  },
  [[{ workspaceId: 1, userId: 1, createdAt: -1 }, {}]],
);
export const AuditLog = create(
  'AuditLog',
  {
    ...base,
    actor: ref('User'),
    actorName: String,
    action: String,
    entity: String,
    detail: String,
  },
  [[{ workspaceId: 1, createdAt: -1 }, {}]],
);
export const Migration = create('Migration', {
  version: { type: Number, unique: true },
  name: String,
  appliedAt: Date,
});
export const scopedModels = [
  User,
  Session,
  Customer,
  Vehicle,
  Driver,
  Address,
  Delivery,
  DeliveryAssignment,
  DeliveryStatusHistory,
  DriverLocation,
  ProofOfDelivery,
  Notification,
  AuditLog,
];
export async function migrate() {
  for (const model of [...scopedModels, Workspace, Migration]) await model.createIndexes();
  await Migration.updateOne(
    { version: 1 },
    { $setOnInsert: { version: 1, name: 'initial-scoped-delivery-models', appliedAt: new Date() } },
    { upsert: true },
  );
  await Workspace.updateMany({ requestCount: { $exists: false } }, { $set: { requestCount: 0 } });
  await Migration.updateOne(
    { version: 2 },
    { $setOnInsert: { version: 2, name: 'workspace-request-quota', appliedAt: new Date() } },
    { upsert: true },
  );
}
