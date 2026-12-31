// Creates .env (Docker host names) and .env.local (localhost) with fresh secrets.
// Existing files are never overwritten.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const read = (name) => readFileSync(path(name), 'utf8').replace(/\r\n/g, '\n');
const write = (name, text) => writeFileSync(path(name), text, { mode: 0o600, flag: 'wx' });
const hex = (bytes) => randomBytes(bytes).toString('hex');

if (existsSync(path('.env'))) {
  console.log('.env already exists, kept as is');
} else {
  const values = {
    MINIO_ACCESS_KEY: `fieldops${hex(4)}`,
    MINIO_SECRET_KEY: hex(24),
    MINIO_PUBLIC_URL: 'http://localhost:9000',
    JWT_SECRET: hex(64),
    JWT_REFRESH_SECRET: hex(64),
    INTERNAL_SERVICE_SECRET: hex(64),
    NEXTAUTH_SECRET: hex(32),
    WHATSAPP_WEBHOOK_SECRET: hex(32),
    CONTENT_TOKEN_SECRET: hex(64),
    EVOLUTION_API_KEY: hex(24),
    ADMIN_PASSWORD: hex(8),
    NEXT_PUBLIC_API_URL: 'http://localhost:4000',
    NEXTAUTH_URL: 'http://localhost:3000',
  };
  let text = read('.env.example')
    .replaceAll('CHANGE_ME_STRONG_PASSWORD', hex(16))
    .replaceAll('CHANGE_ME_REDIS_PASSWORD', hex(16));
  for (const [key, value] of Object.entries(values)) {
    text = text.replace(new RegExp(`^${key}=.*$`, 'm'), `${key}=${value}`);
  }
  write('.env', text);
  console.log('.env created');
}

if (existsSync(path('.env.local'))) {
  console.log('.env.local already exists, kept as is');
} else {
  const hosts =
    'postgres|redis|minio|evolution-api|api|whatsapp-logger|content-guard|evidence-vault|gps-engine|mdm-service|alert-engine|creator-module';
  const text = read('.env')
    .replace(/^NODE_ENV=.*$/m, 'NODE_ENV=development')
    .replace(new RegExp(`(@|//|HOST=)(${hosts})(?=:\\d|$)`, 'gm'), '$1localhost');
  write('.env.local', text);
  console.log('.env.local created');
}

console.log('Admin login: phone +212600000001, password = ADMIN_PASSWORD in .env.local');
