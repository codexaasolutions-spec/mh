// `npm run dev` — starts the API server and the React client together in one terminal.
// No extra packages needed. Ctrl+C stops both.
import { spawn } from 'node:child_process';

const apps = [
  { name: 'server', color: '\x1b[36m', cmd: 'npm run dev --prefix server' },
  { name: 'client', color: '\x1b[35m', cmd: 'npm run dev --prefix client' },
];
const kids = [];
let stopping = false;

for (const a of apps) {
  const tag = `${a.color}[${a.name}]\x1b[0m `;
  const p = spawn(a.cmd, { shell: true, env: { ...process.env, FORCE_COLOR: '1' } });
  const pipe = (src, out) => { let buf = ''; src.on('data', d => { buf += d; const lines = buf.split(/\r?\n/); buf = lines.pop(); for (const l of lines) out.write(tag + l + '\n'); }); };
  pipe(p.stdout, process.stdout); pipe(p.stderr, process.stderr);
  p.on('exit', code => { if (!stopping) { console.log(`${tag}stopped (exit ${code}). Stopping the other one too.`); stop(code || 0); } });
  kids.push(p);
}

function stop(code = 0) {
  if (stopping) return; stopping = true;
  for (const p of kids) {
    if (p.exitCode !== null) continue;
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' });
    else p.kill('SIGINT');
  }
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
console.log('\x1b[33mStarting MH Food’s: API on http://localhost:4000 · website on http://localhost:5173  (Ctrl+C to stop)\x1b[0m');
