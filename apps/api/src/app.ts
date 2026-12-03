import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { router } from './routes/index.js';
import { origins, config } from './config.js';
import { HttpError } from './utils/errors.js';
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: origins, credentials: true }));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api')) res.setHeader('Cache-Control', 'no-store');
    const origin = req.headers.origin;
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && !origins.includes(origin))
      return res.status(403).json({ error: 'Untrusted request origin.' });
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use(
    '/api',
    rateLimit({
      windowMs: 60000,
      limit: 500,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many requests. Please wait a minute.' },
    }),
    router,
  );
  app.get('/health', (_req, res) =>
    res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
      status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable',
      service: 'swiftroute-api',
    }),
  );
  app.use((_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof ZodError)
      return res.status(400).json({
        error: 'Please check your input.',
        issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err?.type === 'entity.parse.failed')
      return res.status(400).json({ error: 'Invalid JSON body.' });
    if (err?.type === 'entity.too.large')
      return res.status(413).json({ error: 'Request is too large.' });
    if (err?.code === 11000)
      return res.status(409).json({ error: 'A conflicting record already exists.' });
    console.error(err);
    res.status(500).json({ error: 'An unexpected error occurred. Please retry.' });
  });
  return app;
}
