import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as c from '../controllers/index.js';
import { auth, permit } from '../middleware/auth.js';
export const router = Router();
const demoLimiter = rateLimit({
  windowMs: 3600000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demo creation limit reached. Please try again later.' },
});
router.post('/demo', demoLimiter, c.demo);
router.post(
  '/auth/login',
  rateLimit({ windowMs: 900000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false }),
  c.login,
);
router.use(auth);
router.get('/auth/me', c.me);
router.post('/auth/logout', c.logout);
router.post('/demo/switch', c.switchRole);
router.post('/demo/reset', demoLimiter, c.reset);
router.patch('/profile', c.profile);
router.get('/dashboard', permit('admin'), c.overview);
router.get('/deliveries', c.deliveries);
router.post('/deliveries', permit('customer'), c.create);
router.get('/deliveries/:id', c.detail);
router.post('/deliveries/:id/assign', permit('admin'), c.assign);
router.post('/deliveries/:id/transition', c.transition);
router.post('/deliveries/:id/tracking', permit('driver'), c.tracking);
router.get('/drivers', permit('admin', 'driver'), c.drivers);
router.patch('/drivers/:id/availability', permit('admin', 'driver'), c.availability);
router.get('/customers', permit('admin'), c.customers);
router.get('/audit', permit('admin'), c.audit);
router.get('/notifications', c.notifications);
router.post('/notifications/read', c.readNotifications);
router.get('/reports.csv', permit('admin'), c.report);
