import mongoose from 'mongoose';
import { config } from '../config.js';
import { migrate } from '../models/index.js';
await mongoose.connect(config.MONGODB_URI);
await migrate();
console.log('Migrations 001–002 applied: scoped indexes and workspace request quota.');
await mongoose.disconnect();
