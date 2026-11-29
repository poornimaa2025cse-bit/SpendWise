// Starts the API and the Vite dev server together (no extra packages needed).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const demo = process.argv.includes('--demo');
const root = new URL('..', import.meta.url);

const children = [
  ['backend', `npm run ${demo ? 'demo' : 'dev'}`],
  ['frontend', 'npm run dev'],
].map(([folder, command]) => spawn(command, {
  cwd: fileURLToPath(new URL(folder, root)),
  stdio: 'inherit',
  shell: true,
}));

let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  children.forEach((child) => child.kill());
  process.exitCode = code;
};
children.forEach((child) => child.on('exit', (code) => stop(code ?? 0)));
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
