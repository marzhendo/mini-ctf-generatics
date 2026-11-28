'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { User } from '@/lib/types';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { DEFAULT_AVATAR_ID, DEFAULT_AVATAR_COLOR } from '@/lib/avatars';

export interface RegisterUserInput {
  name: string;
  avatarId?: string;
  avatarColor?: string;
}

export async function registerUser(
  input: string | RegisterUserInput
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    const name = typeof input === 'string' ? input : input.name;
    const avatarId =
      (typeof input === 'object' ? input.avatarId : undefined) || DEFAULT_AVATAR_ID;
    const avatarColor =
      (typeof input === 'object' ? input.avatarColor : undefined) || DEFAULT_AVATAR_COLOR;

    const trimmedName = (name || '').trim();
    if (!trimmedName || trimmedName.length < 2) {
      return { success: false, error: 'Nama minimal terdiri dari 2 huruf.' };
    }

    if (trimmedName.length > 50) {
      return { success: false, error: 'Nama maksimal 50 karakter.' };
    }

    if (!isSupabaseConfigured()) {
      const user = mockDb.registerUser(trimmedName, avatarId, avatarColor);
      return { success: true, user };
    }

    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from('users')
      .insert({
        name: trimmedName,
        score: 0,
        current_level: 1,
        avatar_id: avatarId,
        avatar_color: avatarColor,
      })
      .select()
      .single();

    if (error || !data) {
      // Fallback if DB column avatar_id has not been migrated yet
      if (error?.message?.includes('avatar_id') || error?.message?.includes('avatar_color')) {
        const retry = await supabase
          .from('users')
          .insert({
            name: trimmedName,
            score: 0,
            current_level: 1,
          })
          .select()
          .single();

        if (retry.error || !retry.data) {
          return { success: false, error: retry.error?.message || 'Gagal mendaftarkan peserta.' };
        }
        return {
          success: true,
          user: { ...(retry.data as User), avatar_id: avatarId, avatar_color: avatarColor },
        };
      }

      return { success: false, error: error?.message || 'Gagal mendaftarkan peserta.' };
    }

    return {
      success: true,
      user: data as User,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada server.';
    return { success: false, error: message };
  }
}
