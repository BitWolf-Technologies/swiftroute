import { z } from 'zod';
export const roles = ['admin', 'customer', 'driver'] as const;
export type Role = (typeof roles)[number];
export const statuses = [
  'requested',
  'assigned',
  'accepted',
  'picked_up',
  'in_transit',
  'delivered',
  'failed',
  'cancelled',
] as const;
export type Status = (typeof statuses)[number];
export const statusLabel = (s: string) =>
  s.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
export const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
export const addressSchema = z.object({
  label: z.string().trim().min(3).max(120),
  contact: z.string().trim().min(2).max(60),
  instructions: z.string().trim().max(300).default(''),
  zone: z.enum(['Northbank', 'Old Town', 'Westhaven', 'Riverside', 'Midtown', 'Eastwood']),
});
export const deliverySchema = z.object({
  pickup: addressSchema,
  destination: addressSchema,
  package: z.object({
    description: z.string().trim().min(3).max(160),
    size: z.enum(['small', 'medium', 'large']),
    weightKg: z.number().positive().max(30),
  }),
  priority: z.enum(['standard', 'express']),
  notes: z.string().trim().max(500).default(''),
});
export type DeliveryInput = z.input<typeof deliverySchema>;
export const transitionSchema = z.object({
  status: z.enum(statuses),
  reason: z.string().trim().max(300).optional(),
  proof: z
    .object({ recipient: z.string().trim().min(2).max(60), code: z.literal('4826') })
    .optional(),
});
export const quoteFee = (size: string, priority: string) =>
  650 + (size === 'large' ? 600 : size === 'medium' ? 250 : 0) + (priority === 'express' ? 450 : 0);
export const transitions: Record<Status, Status[]> = {
  requested: ['assigned', 'cancelled'],
  assigned: ['accepted', 'requested', 'cancelled'],
  accepted: ['picked_up', 'failed', 'cancelled'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['delivered', 'failed'],
  delivered: [],
  failed: ['assigned', 'cancelled'],
  cancelled: [],
};
export const fictionalRoute = [
  { x: 23, y: 69 },
  { x: 29, y: 69 },
  { x: 34, y: 62 },
  { x: 40, y: 62 },
  { x: 44, y: 54 },
  { x: 51, y: 54 },
  { x: 56, y: 47 },
  { x: 63, y: 47 },
  { x: 69, y: 37 },
  { x: 76, y: 37 },
  { x: 80, y: 29 },
];
export interface Principal {
  id: string;
  name: string;
  email: string;
  role: Role;
  workspaceId: string;
  profileId?: string;
}
export interface Delivery {
  _id: string;
  trackingNumber: string;
  customer: any;
  driver?: any;
  pickup: z.output<typeof addressSchema>;
  destination: z.output<typeof addressSchema>;
  package: DeliveryInput['package'];
  priority: string;
  notes: string;
  status: Status;
  feeCents: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  etaMinutes: number;
  location?: { x: number; y: number; step: number; running: boolean };
  history?: any[];
  proof?: any;
}
