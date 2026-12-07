import crypto from 'node:crypto';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export function verifySessionToken(
  providedToken: string,
  expectedHash: string,
): boolean {
  if (!providedToken || !expectedHash) {
    return false;
  }

  const providedHash = hashSessionToken(providedToken);
  const a = Buffer.from(providedHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');

  if (a.length !== b.length || a.length === 0) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}
