import mongoose from 'mongoose';
import { createServer } from 'node:http';
import { config } from './config.js';
import { createApp } from './app.js';
import { migrate } from './models/index.js';
import { setupRealtime } from './realtime.js';
import { tickLocations } from './services/delivery.js';
import { cleanupExpired } from './services/seed.js';
await mongoose.connect(config.MONGODB_URI);
await migrate();
const server = createServer(createApp());
const io = setupRealtime(server);
let ticking = false;
const gps = setInterval(async () => {
  if (ticking) return;
  ticking = true;
  try {
    await tickLocations();
  } catch (e) {
    console.error('GPS tick failed', e);
  } finally {
    ticking = false;
  }
}, 3000);
const cleanup = setInterval(() => {
  cleanupExpired().catch(console.error);
}, 15 * 60000);
server.listen(config.PORT, () =>
  console.log(`SwiftRoute API listening on http://localhost:${config.PORT}`),
);
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  clearInterval(gps);
  clearInterval(cleanup);
  const deadline = setTimeout(() => process.exit(1), 25000);
  deadline.unref();
  await new Promise<void>((resolve) => io.close(() => resolve()));
  await mongoose.disconnect();
  clearTimeout(deadline);
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
