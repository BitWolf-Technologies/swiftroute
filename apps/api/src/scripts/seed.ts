import mongoose from 'mongoose';
import { config } from '../config.js';
import { migrate } from '../models/index.js';
import { seedWorkspace, demoPassword } from '../services/seed.js';
await mongoose.connect(config.MONGODB_URI);
await migrate();
const seeded = await seedWorkspace();
console.log({
  workspaceId: String(seeded.workspace._id),
  admin: 'admin@swiftroute.demo',
  customer: 'customer@swiftroute.demo',
  driver: 'driver@swiftroute.demo',
  password: demoPassword,
});
await mongoose.disconnect();
