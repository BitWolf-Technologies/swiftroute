import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config({ path: ['.env', '../../.env'], quiet: true });
export const config = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(4000),
    MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/swiftroute?replicaSet=rs0'),
    WEB_ORIGIN: z.string().default('http://localhost:3000,http://localhost:8080'),
    SESSION_SECRET: z
      .string()
      .min(32)
      .default('local-development-only-secret-change-before-deploying'),
    DEMO_ENABLED: z.string().default('true'),
    COOKIE_SECURE: z.string().default('false'),
  })
  .parse(process.env);
if (
  config.NODE_ENV === 'production' &&
  (config.SESSION_SECRET.startsWith('local-') ||
    config.SESSION_SECRET.startsWith('replace-') ||
    config.COOKIE_SECURE !== 'true')
)
  throw new Error('Production requires SESSION_SECRET and COOKIE_SECURE=true');
export const origins = config.WEB_ORIGIN.split(',').map((s) => s.trim());
