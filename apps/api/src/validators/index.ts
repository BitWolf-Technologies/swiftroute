import { z } from 'zod';
export const idSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid record identifier');
export const listSchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(80).default(''),
  status: z.string().max(30).default('all'),
  sort: z.enum(['newest', 'oldest', 'fee']).default('newest'),
});
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
