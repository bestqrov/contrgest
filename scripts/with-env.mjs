// Runs a command with the variables of .env.local loaded (works on Windows, macOS and Linux).
// Variables already set in the shell win over the file.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envFile = fileURLToPath(new URL('../.env.local', import.meta.url));

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
} else if (!process.env.DATABASE_URL) {
  console.error('.env.local not found. Run: pnpm env:setup');
  process.exit(1);
}

// A single string with shell: true lets Windows find the .cmd launchers
const child = spawn(process.argv.slice(2).join(' '), { stdio: 'inherit', shell: true });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => process.exit(code ?? 1));
