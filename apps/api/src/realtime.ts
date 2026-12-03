import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { origins } from './config.js';
import { authenticateToken } from './middleware/auth.js';
import { setPublisher } from './services/delivery.js';
export function setupRealtime(http: HttpServer) {
  const io = new Server(http, {
    cors: { origin: origins, credentials: true },
    connectionStateRecovery: { maxDisconnectionDuration: 120000, skipMiddlewares: false },
  });
  io.use(async (socket, next) => {
    try {
      const cookies = socket.handshake.headers.cookie || '';
      const cookie = cookies
        .split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith('sr_session='))
        ?.slice(11);
      const token = socket.handshake.auth.token || cookie;
      const identity = await authenticateToken(token || '');
      socket.data = identity;
      next();
    } catch {
      next(new Error('Authentication required'));
    }
  });
  io.on('connection', (socket) => {
    socket.join(`workspace:${socket.data.user.workspaceId}`);
    socket.emit('ready', { simulated: true });
  });
  // Broadcast invalidation only: record data is fetched through role-scoped authenticated APIs.
  setPublisher((workspaceId) => {
    io.to(`workspace:${workspaceId}`).emit('sync', { at: new Date().toISOString() });
  });
  const validation = setInterval(async () => {
    for (const socket of io.sockets.sockets.values()) {
      try {
        const s = socket.data.session;
        const { Session, Workspace } = await import('./models/index.js');
        if (
          !(await Session.exists({ _id: s._id, expiresAt: { $gt: new Date() } })) ||
          !(await Workspace.exists({
            _id: s.workspaceId,
            generation: s.generation,
            expiresAt: { $gt: new Date() },
          }))
        )
          socket.disconnect(true);
      } catch {
        socket.disconnect(true);
      }
    }
  }, 15000);
  validation.unref();
  io.on('close', () => clearInterval(validation));
  return io;
}
