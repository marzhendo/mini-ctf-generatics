'use server';

import { cookies } from 'next/headers';
import {
  ADMIN_COOKIE_NAME,
  createAdminToken,
  requireAdminAuth,
  verifyPasscodeMatch,
} from '@/lib/adminAuth';

export async function checkAdminSession(): Promise<{ authenticated: boolean }> {
  const res = requireAdminAuth();
  return { authenticated: res.authorized };
}

export async function loginAdmin(passcode: string): Promise<{
  success: boolean;
  error?: string;
}> {
  if (!verifyPasscodeMatch(passcode || '')) {
    return { success: false, error: 'Kode akses panitia salah.' };
  }

  try {
    const token = createAdminToken();
    const cookieStore = cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 12 * 60 * 60,
    });
    return { success: true };
  } catch {
    return { success: true };
  }
}

export async function logoutAdmin(): Promise<{ success: boolean }> {
  try {
    const cookieStore = cookies();
    cookieStore.delete(ADMIN_COOKIE_NAME);
  } catch {
    // Ignore outside request scope
  }
  return { success: true };
}
