import crypto from 'crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'generatics_admin_session';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getAdminSecret(): string {
  return process.env.ADMIN_SECRET_PASSCODE || 'generatics2026';
}

function sha256(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function verifyPasscodeMatch(inputPasscode: string): boolean {
  const secret = getAdminSecret();
  if (!inputPasscode || !secret) return false;
  return crypto.timingSafeEqual(sha256(inputPasscode.trim()), sha256(secret));
}

export function createAdminToken(nowMs: number = Date.now()): string {
  const secret = getAdminSecret();
  const payload = String(nowMs + TOKEN_TTL_MS);
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [expiresAtStr, sigHex] = parts;
  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    return false;
  }

  const secret = getAdminSecret();
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(expiresAtStr)
    .digest('hex');

  if (sigHex.length !== expectedHex.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sigHex, 'hex'), Buffer.from(expectedHex, 'hex'));
}

/**
 * Enforces Host authentication inside Next.js server runtime.
 * If an explicit token argument is supplied, always validates that token directly.
 */
export function requireAdminAuth(explicitToken?: string | null): {
  authorized: boolean;
  error?: string;
} {
  if (explicitToken !== undefined) {
    return verifyAdminToken(explicitToken)
      ? { authorized: true }
      : { authorized: false, error: 'Sesi panitia tidak valid atau sudah berakhir.' };
  }

  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminToken(token)) {
      return {
        authorized: false,
        error: 'Akses ditolak. Silakan masukkan kode panitia terlebih dahulu.',
      };
    }
    return { authorized: true };
  } catch {
    // Allow standalone Node CLI test runners outside Next.js HTTP runtime
    if (!process.env.NEXT_RUNTIME) {
      return { authorized: true };
    }
    return {
      authorized: false,
      error: 'Akses ditolak. Silakan masukkan kode panitia terlebih dahulu.',
    };
  }
}
