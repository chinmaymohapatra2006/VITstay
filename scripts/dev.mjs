import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmBin = isWindows ? 'npm.cmd' : 'npm';

const children = [
  spawn(npmBin, ['--prefix', 'backend', 'run', 'dev'], {
    stdio: 'inherit',
    shell: isWindows,
  }),
  spawn(npmBin, ['--prefix', 'frontend', 'run', 'dev'], {
    stdio: 'inherit',
    shell: isWindows,
  }),
];

let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  setTimeout(() => process.exit(exitCode), 250);
}

for (const child of children) {
  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0 && code !== null) {
      shutdown(code);
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
