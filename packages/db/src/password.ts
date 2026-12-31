import bcrypt from 'bcryptjs';

export const PASSWORD_MIN_LENGTH = 8;
// bcrypt ignores everything after 72 bytes
export const PASSWORD_MAX_BYTES = 72;

export function isValidPassword(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH && Buffer.byteLength(password) <= PASSWORD_MAX_BYTES;
}

export function hashPassword(password: string): Promise<string> {
  const rounds = parseInt(process.env.BCRYPT_ROUNDS ?? '12', 10);
  return bcrypt.hash(password, rounds);
}

// Compared when there is no stored hash, so response time does not reveal which phones exist
let dummyHash: Promise<string> | undefined;

export async function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  dummyHash ??= hashPassword('no-such-account');
  const matches = await bcrypt.compare(password, hash ?? (await dummyHash));
  return Boolean(hash) && matches;
}
