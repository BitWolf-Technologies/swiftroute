import type { Request, Response, NextFunction } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { Session, User, Workspace } from '../models/index.js';
import { config } from '../config.js';
import { HttpError } from '../utils/errors.js';
export type AuthRequest = Request & { user: any; workspace: any; session: any };
export const hashToken = (token: string) =>
  createHash('sha256')
    .update(token + config.SESSION_SECRET)
    .digest('hex');
export const principal = (u: any) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  workspaceId: String(u.workspaceId),
  profileId: u.profileId ? String(u.profileId) : undefined,
});
export async function authenticateToken(token: string) {
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!session) throw new HttpError(401, 'Your session has expired. Start a new demo.');
  const workspace = await Workspace.findOne({
    _id: session.workspaceId,
    expiresAt: { $gt: new Date() },
    generation: session.generation,
  });
  const user = await User.findOne({ _id: session.userId, workspaceId: session.workspaceId });
  if (!workspace || !user) throw new HttpError(401, 'Workspace expired. Start a new demo.');
  return { session, workspace, user };
}
export async function auth(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : req.cookies?.sr_session;
    if (!token) throw new HttpError(401, 'Start a demo or sign in to continue.');
    Object.assign(req, await authenticateToken(token));
    next();
  } catch (e) {
    next(e);
  }
}
export function permit(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) =>
    roles.includes((req as AuthRequest).user.role)
      ? next()
      : next(new HttpError(403, 'This action is not permitted for your role.'));
}
export async function issueSession(user: any, res: Response) {
  const token = randomBytes(32).toString('base64url');
  const workspace = await Workspace.findById(user.workspaceId);
  await Session.create({
    workspaceId: user.workspaceId,
    userId: user._id,
    tokenHash: hashToken(token),
    generation: workspace.generation,
    expiresAt: new Date(Date.now() + 8 * 3600000),
  });
  res.cookie('sr_session', token, {
    httpOnly: true,
    secure: config.COOKIE_SECURE === 'true',
    sameSite: config.COOKIE_SECURE === 'true' ? 'none' : 'lax',
    maxAge: 8 * 3600000,
    path: '/',
  });
  return token;
}
