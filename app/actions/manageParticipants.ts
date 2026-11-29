'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { requireAdminAuth } from '@/lib/adminAuth';

export async function adjustParticipantScore(params: {
  userId: string;
  delta: number;
  reason?: string;
}): Promise<{ success: boolean; newScore?: number; error?: string }> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    const { userId, delta, reason } = params;
    if (!userId || !Number.isFinite(delta) || delta === 0) {
      return { success: false, error: 'Parameter penyesuaian poin tidak valid.' };
    }

    if (!isSupabaseConfigured()) {
      return mockDb.adjustParticipantScore(userId, Math.round(delta), reason);
    }

    const supabase = createAdminClient();
    const { data: userRow, error: fetchErr } = await supabase
      .from('users')
      .select('id, name, score')
      .eq('id', userId)
      .single();

    if (fetchErr || !userRow) {
      return { success: false, error: 'Peserta tidak ditemukan.' };
    }

    const roundedDelta = Math.round(delta);
    const nextScore = Math.max(0, (userRow.score ?? 0) + roundedDelta);

    const { error: updateErr } = await supabase
      .from('users')
      .update({ score: nextScore })
      .eq('id', userId);

    if (updateErr) {
      return { success: false, error: updateErr.message };
    }

    const signLabel = roundedDelta > 0 ? `+${roundedDelta}` : `${roundedDelta}`;
    await supabase.from('battle_events').insert({
      event_type: 'SKILL_EXECUTED',
      actor_id: userId,
      description: `Panitia menyesuaikan skor ${userRow.name} (${signLabel} Poin)${
        reason?.trim() ? `: ${reason.trim()}` : ''
      }.`,
    });

    return { success: true, newScore: nextScore };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyesuaikan skor peserta.';
    return { success: false, error: message };
  }
}

export async function unfreezeParticipant(userId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    if (!userId) {
      return { success: false, error: 'ID peserta tidak valid.' };
    }

    if (!isSupabaseConfigured()) {
      return mockDb.unfreezeParticipant(userId);
    }

    const supabase = createAdminClient();
    const { error } = await supabase
      .from('users')
      .update({ frozen_until: null })
      .eq('id', userId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mencairkan layar peserta.';
    return { success: false, error: message };
  }
}

export async function kickParticipant(userId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    if (!userId) {
      return { success: false, error: 'ID peserta tidak valid.' };
    }

    if (!isSupabaseConfigured()) {
      return mockDb.kickParticipant(userId);
    }

    const supabase = createAdminClient();
    await supabase.from('submissions').delete().eq('user_id', userId);
    await supabase.from('user_skills').delete().eq('user_id', userId);

    const { error } = await supabase.from('users').delete().eq('id', userId);
    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengeluarkan peserta.';
    return { success: false, error: message };
  }
}
