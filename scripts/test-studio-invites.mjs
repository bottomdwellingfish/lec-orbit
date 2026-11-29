// Run with: node scripts/test-studio-invites.mjs (requires a desktop session).
// The fixture loads the production card and design system; no SSO account is used.
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'electron';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const profile = await mkdtemp(path.join(tmpdir(), 'orbit-invite-ui-'));
const server = await createServer({ configFile: false, plugins: [react()],
  resolve: { alias: { '@': path.resolve('src'), '@shared': path.resolve('src/shared') }, dedupe: ['react', 'react-dom'] },
  server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
try {
  await server.listen();
  const url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/invite-ui/index.html`;
  const child = spawn(electron, [`--user-data-dir=${profile}`, 'scripts/invite-ui/check.cjs', url], {stdio: 'inherit'});
  const timer = setTimeout(() => child.kill(), 60000);
  try { process.exitCode = await new Promise((resolve, reject) => {
    child.on('error', reject); child.on('exit', code => resolve(code ?? 1));
  }); } finally { clearTimeout(timer); }
} finally {
  await server.close();
  await rm(profile, {recursive: true, force: true, maxRetries: 5});
}
