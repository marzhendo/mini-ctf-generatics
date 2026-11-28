'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { User } from '@/lib/types';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { DEFAULT_AVATAR_ID, DEFAULT_AVATAR_COLOR } from '@/lib/avatars';

export async function updateParticipantAvatar(
  userId: string,
  avatarId: string,
  avatarColor: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  try {
    if (!userId) {
      return { success: false, error: 'Identitas peserta tidak ditemukan.' };
    }

    if (!isSupabaseConfigured()) {
      const updated = mockDb.updateParticipantAvatar(userId, avatarId, avatarColor);
      if (!updated) {
        return { success: false, error: 'Peserta tidak ditemukan.' };
      }
      return { success: true, user: updated };
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('users')
      .update({
        avatar_id: avatarId || DEFAULT_AVATAR_ID,
        avatar_color: avatarColor || DEFAULT_AVATAR_COLOR,
      })
      .eq('id', userId)
      .select()
      .single();

    if (error || !data) {
      return { success: false, error: error?.message || 'Gagal mengganti karakter.' };
    }

    return { success: true, user: data as User };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal memperbarui karakter.';
    return { success: false, error: msg };
  }
}

export async function verifyParticipantSession(userId: string): Promise<{
  exists: boolean;
  user?: User;
}> {
  try {
    if (!userId) return { exists: false };

    if (!isSupabaseConfigured()) {
      const found = mockDb.getUserById(userId);
      return found ? { exists: true, user: found } : { exists: false };
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      return { exists: false };
    }

    return { exists: true, user: data as User };
  } catch {
    return { exists: false };
  }
}
