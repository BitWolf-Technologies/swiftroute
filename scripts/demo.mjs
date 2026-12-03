import { MongoMemoryReplSet } from 'mongodb-memory-server';
import 'dotenv/config';
import { spawn, spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
await mkdir('.demo', { recursive: true });
const systemBinary =
  process.env.MONGOMS_SYSTEM_BINARY ||
  (existsSync('.demo/mongod.exe') ? resolve('.demo/mongod.exe') : undefined);
const repl = await MongoMemoryReplSet.create({
  binary: { version: '7.0.24', systemBinary },
  replSet: { count: 1, storageEngine: 'wiredTiger' },
});
const uri = repl.getUri('swiftroute');
await writeFile('.demo/mongo-uri', uri);
console.log('Local MongoDB replica set ready. Data lives for this demo process.');
const production = process.argv.includes('--production');
const children = [
  {
    web: false,
    args: production
      ? ['apps/api/dist/apps/api/src/server.js']
      : ['node_modules/tsx/dist/cli.mjs', 'watch', 'apps/api/src/server.ts'],
  },
  {
    web: true,
    args: [
      'node_modules/next/dist/bin/next',
      production ? 'start' : 'dev',
      'apps/web',
      '--hostname',
      '0.0.0.0',
    ],
  },
].map((target) =>
  spawn(process.execPath, target.args, {
    stdio: 'inherit',
    windowsHide: true,
    env: {
      ...process.env,
      MONGODB_URI: uri,
      SESSION_SECRET: randomBytes(32).toString('hex'),
      NODE_ENV: target.web && production ? 'production' : 'development',
      DEMO_ENABLED: 'true',
      COOKIE_SECURE: 'false',
    },
  }),
);
let stopping = false;
async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (process.platform === 'win32' && child.pid)
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    else child.kill();
  }
  await repl.stop();
  process.exit(typeof code === 'number' ? code : 0);
}
process.on('SIGINT', () => void stop());
process.on('SIGTERM', () => void stop());
for (const child of children)
  child.on('exit', (code) => {
    if (!stopping) void stop(code || 0);
  });
