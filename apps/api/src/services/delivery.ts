import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import {
  deliverySchema,
  transitionSchema,
  transitions,
  quoteFee,
  fictionalRoute,
  type Status,
} from '../../../../packages/contracts/src/index.js';
import {
  Delivery,
  Driver,
  Customer,
  DeliveryAssignment,
  DeliveryStatusHistory,
  ProofOfDelivery,
  Notification,
  AuditLog,
  User,
  DriverLocation,
  Workspace,
} from '../models/index.js';
import { assert } from '../utils/errors.js';
import { idSchema } from '../validators/index.js';
export type EventPublisher = (workspaceId: string) => void;
let publish: EventPublisher = () => {};
export const setPublisher = (fn: EventPublisher) => {
  publish = fn;
};
export const publishWorkspace = (workspaceId: unknown) => publish(String(workspaceId));
export function deliveryScope(user: any) {
  return {
    workspaceId: user.workspaceId,
    ...(user.role === 'customer'
      ? { customer: user.profileId }
      : user.role === 'driver'
        ? { driver: user.profileId }
        : {}),
  };
}
export async function findDelivery(user: any, id: string, session?: mongoose.ClientSession) {
  idSchema.parse(id);
  const d = await Delivery.findOne({ ...deliveryScope(user), _id: id }).session(session ?? null);
  assert(d, 404, 'Delivery not found.');
  return d;
}
async function record(user: any, delivery: any, note: string, session: mongoose.ClientSession) {
  await DeliveryStatusHistory.create(
    [
      {
        workspaceId: user.workspaceId,
        deliveryId: delivery._id,
        status: delivery.status,
        sequence: delivery.sequence,
        actor: user._id,
        note,
      },
    ],
    { session },
  );
  await AuditLog.create(
    [
      {
        workspaceId: user.workspaceId,
        actor: user._id,
        actorName: user.name,
        action: `delivery.${delivery.status}`,
        entity: String(delivery._id),
        detail: `${delivery.trackingNumber}: ${note}`,
      },
    ],
    { session },
  );
  const customer = await Customer.findById(delivery.customer).session(session);
  const driver = delivery.driver ? await Driver.findById(delivery.driver).session(session) : null;
  const admins = await User.find({ workspaceId: user.workspaceId, role: 'admin' }).session(session);
  const recipients = [customer?.userId, driver?.userId, ...admins.map((u: any) => u._id)]
    .filter(Boolean)
    .map(String);
  if (recipients.length)
    await Notification.insertMany(
      [...new Set(recipients)].map((userId) => ({
        workspaceId: user.workspaceId,
        userId,
        deliveryId: delivery._id,
        title: `${delivery.trackingNumber} · ${delivery.status.replaceAll('_', ' ')}`,
        body: note,
        simulated: true,
      })),
      { session },
    );
}
export async function createDelivery(user: any, body: unknown) {
  assert(user.role === 'customer', 403, 'Create requests from the customer interface.');
  const data = deliverySchema.parse(body);
  const result = await mongoose.connection.transaction(async (session) => {
    const quota = await Workspace.findOneAndUpdate(
      { _id: user.workspaceId, expiresAt: { $gt: new Date() }, requestCount: { $lt: 1000 } },
      { $inc: { requestCount: 1 } },
      { session, new: true },
    );
    assert(
      quota,
      429,
      'This workspace has reached its demo request limit or expired. Reset the demo to start fresh.',
    );
    const [d] = await Delivery.create(
      [
        {
          ...data,
          workspaceId: user.workspaceId,
          customer: user.profileId,
          status: 'requested',
          trackingNumber: `SR-${randomBytes(4).toString('hex').toUpperCase()}`,
          feeCents: quoteFee(data.package.size, data.priority),
          etaMinutes: data.priority === 'express' ? 25 : 45,
          sequence: 1,
          location: { ...fictionalRoute[0], step: 0, running: false },
        },
      ],
      { session },
    );
    await record(user, d, 'Delivery request created. Awaiting driver assignment.', session);
    return d;
  });
  publish(String(user.workspaceId));
  return result;
}
export async function assignDelivery(user: any, id: string, driverId: string) {
  assert(user.role === 'admin', 403, 'Only an administrator can assign drivers.');
  idSchema.parse(driverId);
  const result = await mongoose.connection.transaction(async (session) => {
    const d = await findDelivery(user, id, session);
    assert(
      ['requested', 'failed', 'assigned'].includes(d.status),
      409,
      'Only requested, failed or unaccepted assigned deliveries can be assigned.',
    );
    assert(
      d.status !== 'assigned' || String(d.driver) !== driverId,
      409,
      'This driver is already assigned.',
    );
    const driver = await Driver.findOneAndUpdate(
      { _id: driverId, workspaceId: user.workspaceId, online: true, activeDelivery: null },
      { $set: { activeDelivery: d._id } },
      { new: true, session },
    );
    assert(driver, 409, 'Driver is offline or already has an active delivery.');
    assert(driver.vehicle, 409, 'Driver vehicle is unavailable.');
    if (d.driver)
      await Driver.updateOne(
        { _id: d.driver, workspaceId: user.workspaceId, activeDelivery: d._id },
        { $unset: { activeDelivery: 1 } },
        { session },
      );
    await DeliveryAssignment.updateMany(
      { workspaceId: user.workspaceId, deliveryId: d._id, outcome: 'pending' },
      { $set: { outcome: 'reassigned' } },
      { session },
    );
    d.driver = driver._id;
    d.status = 'assigned';
    d.sequence += 1;
    d.location = { ...fictionalRoute[0], step: 0, running: false };
    await d.save({ session });
    await DeliveryAssignment.create(
      [
        {
          workspaceId: user.workspaceId,
          deliveryId: d._id,
          driverId,
          assignedBy: user._id,
          outcome: 'pending',
        },
      ],
      { session },
    );
    await record(user, d, `Assigned to ${driver.name}.`, session);
    return d;
  });
  publish(String(user.workspaceId));
  return result;
}
export async function transitionDelivery(user: any, id: string, body: unknown) {
  const input = transitionSchema.parse(body);
  const result = await mongoose.connection.transaction(async (session) => {
    const d = await findDelivery(user, id, session);
    const previous = d.status as Status;
    assert(
      transitions[previous].includes(input.status),
      409,
      `Cannot change ${previous} to ${input.status}.`,
    );
    if (user.role === 'customer')
      assert(
        input.status === 'cancelled' && ['requested', 'assigned'].includes(previous),
        403,
        'Customers may cancel pending requests only.',
      );
    else if (user.role === 'driver')
      assert(
        ['accepted', 'picked_up', 'in_transit', 'delivered', 'failed'].includes(input.status) ||
          (previous === 'assigned' && input.status === 'requested'),
        403,
        'Driver action is not permitted.',
      );
    else
      assert(
        input.status === 'cancelled',
        403,
        'Administrators may assign, reassign or cancel. Delivery progress is recorded by the assigned driver.',
      );
    if (input.status === 'failed' || input.status === 'cancelled' || input.status === 'requested')
      assert(
        input.reason && input.reason.length >= 5,
        400,
        'Provide a reason of at least five characters.',
      );
    if (input.status === 'delivered')
      assert(input.proof, 400, 'Simulated recipient and confirmation code 4826 are required.');
    const oldDriver = d.driver;
    if (['requested', 'cancelled', 'failed', 'delivered'].includes(input.status) && oldDriver)
      await Driver.updateOne(
        { _id: oldDriver, workspaceId: user.workspaceId, activeDelivery: d._id },
        { $unset: { activeDelivery: 1 } },
        { session },
      );
    if (input.status === 'requested') {
      d.driver = undefined;
      await DeliveryAssignment.updateMany(
        { workspaceId: user.workspaceId, deliveryId: d._id, outcome: 'pending' },
        { $set: { outcome: 'rejected' } },
        { session },
      );
    }
    if (input.status === 'accepted')
      await DeliveryAssignment.updateMany(
        { workspaceId: user.workspaceId, deliveryId: d._id, outcome: 'pending' },
        { $set: { outcome: 'accepted' } },
        { session },
      );
    d.status = input.status;
    d.sequence += 1;
    if (['failed', 'cancelled', 'delivered'].includes(input.status))
      d.set('location.running', false);
    if (input.status === 'delivered') {
      d.completedAt = new Date();
      d.onTime = (Date.now() - new Date(d.createdAt).getTime()) / 60000 <= d.etaMinutes;
      await ProofOfDelivery.create(
        [
          {
            workspaceId: user.workspaceId,
            deliveryId: d._id,
            driverId: oldDriver,
            recipient: input.proof!.recipient,
            code: input.proof!.code,
          },
        ],
        { session },
      );
    }
    await d.save({ session });
    await record(
      user,
      d,
      input.reason ||
        `Driver marked the package ${input.status.replaceAll('_', ' ')}.${input.status === 'delivered' ? ' Simulated proof recorded.' : ''}`,
      session,
    );
    return d;
  });
  publish(String(user.workspaceId));
  return result;
}
export async function startTracking(user: any, id: string) {
  assert(user.role === 'driver', 403, 'Only the assigned driver may start tracking.');
  const d = await findDelivery(user, id);
  assert(
    d.status === 'in_transit',
    409,
    'Mark the delivery in transit before starting GPS simulation.',
  );
  await Delivery.updateOne(
    { _id: d._id, ...deliveryScope(user), status: 'in_transit' },
    { $set: { 'location.running': true } },
  );
  publish(String(user.workspaceId));
  return { message: 'Simulated GPS tracking started' };
}
export interface LocationProvider {
  position(step: number): { x: number; y: number; step: number; running: boolean };
}
export class SimulatedLocationProvider implements LocationProvider {
  position(step: number) {
    const index = Math.min(step, fictionalRoute.length - 1);
    return { ...fictionalRoute[index], step: index, running: index < fictionalRoute.length - 1 };
  }
}
export async function tickLocations() {
  const provider = new SimulatedLocationProvider();
  const deliveries = await Delivery.find({ status: 'in_transit', 'location.running': true }).limit(
    500,
  );
  for (const d of deliveries) {
    const location = provider.position((d.location?.step || 0) + 1);
    const changed = await mongoose.connection.transaction(async (session) => {
      const updated = await Delivery.findOneAndUpdate(
        {
          _id: d._id,
          status: 'in_transit',
          'location.running': true,
          'location.step': d.location.step,
        },
        { $set: { location } },
        { new: true, session },
      );
      if (updated) {
        await DriverLocation.create(
          [
            {
              workspaceId: d.workspaceId,
              deliveryId: d._id,
              driverId: d.driver,
              ...location,
            },
          ],
          { session },
        );
      }
      return updated;
    });
    if (changed) publish(String(d.workspaceId));
  }
}
