import { spawn, spawnSync } from 'node:child_process';
import 'dotenv/config';
const children = [];
for (const args of [
  ['node_modules/tsx/dist/cli.mjs', 'watch', 'apps/api/src/server.ts'],
  ['node_modules/next/dist/bin/next', 'dev', 'apps/web', '--hostname', '0.0.0.0'],
]) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', windowsHide: true });
  children.push(child);
}
const stop = () => {
  for (const child of children) {
    if (process.platform === 'win32' && child.pid)
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    else child.kill();
  }
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
