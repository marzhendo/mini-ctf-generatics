'use server';

import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { createAdminClient } from '@/lib/supabase/server';
import { requireAdminAuth } from '@/lib/adminAuth';
import { archiveActiveMatchSnapshot } from '@/lib/matchArchiveService';

export interface ResetTournamentInput {
  mode: 'ALL_USERS' | 'SCORES_ONLY';
  skipArchive?: boolean;
  eventTitle?: string;
}

export async function resetTournament(
  input: 'ALL_USERS' | 'SCORES_ONLY' | ResetTournamentInput
): Promise<{
  success: boolean;
  message?: string;
  archivedCount?: number;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    const mode = typeof input === 'object' && input !== null ? input.mode : input;
    const skipArchive = typeof input === 'object' && input !== null ? Boolean(input.skipArchive) : false;
    const customTitle = typeof input === 'object' && input !== null ? input.eventTitle : undefined;

    if (!isSupabaseConfigured()) {
      const res = mockDb.resetTournament(mode, { skipArchive, eventTitle: customTitle });
      const archivedCount = res.archived?.total_participants ?? 0;
      return {
        success: true,
        archivedCount,
        message:
          archivedCount > 0
            ? `${archivedCount} peserta diarsipkan ke Riwayat Juara dan arena telah direset.`
            : mode === 'ALL_USERS'
            ? 'Seluruh peserta berhasil dihapus dari arena.'
            : 'Seluruh skor berhasil dikembalikan ke 0.',
      };
    }

    const supabase = createAdminClient();
    let archivedCount = 0;

    // 0. Auto-archive active standings before deleting records (idempotent per match session)
    if (!skipArchive) {
      const archiveRes = await archiveActiveMatchSnapshot({
        customTitle,
        supabase,
      });
      archivedCount = archiveRes.archivedCount;
    }

    if (mode === 'ALL_USERS') {
      await Promise.all([
        supabase.from('submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('battle_events').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('user_skills').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      ]);

      await supabase.from('users').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      await supabase.from('event_state').upsert({
        id: 'current',
        status: 'WAITING',
        seconds_remaining: 1800,
        started_at: null,
        stopped_at: null,
        active_air_drop: null,
        updated_at: new Date().toISOString(),
      });
    } else {
      await Promise.all([
        supabase.from('submissions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('battle_events').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('user_skills').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      ]);

      await supabase
        .from('users')
        .update({
          score: 0,
          current_level: 1,
          current_streak: 0,
          frozen_until: null,
          has_double_points: false,
        })
        .neq('id', '00000000-0000-0000-0000-000000000000');

      await supabase.from('event_state').upsert({
        id: 'current',
        status: 'WAITING',
        seconds_remaining: 1800,
        started_at: null,
        stopped_at: null,
        active_air_drop: null,
        updated_at: new Date().toISOString(),
      });
    }

    try {
      const channel = supabase.channel('ctf_arena');
      await channel.send({
        type: 'broadcast',
        event: 'TOURNAMENT_RESET',
        payload: { mode },
      });
    } catch {
      // Broadcast fallback
    }

    return {
      success: true,
      archivedCount,
      message:
        archivedCount > 0
          ? `${archivedCount} peserta diarsipkan ke Riwayat Juara dan arena berhasil direset.`
          : mode === 'ALL_USERS'
          ? 'Seluruh peserta berhasil dihapus dari arena.'
          : 'Seluruh skor berhasil dikembalikan ke 0.',
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Gagal mereset pertandingan.';
    return { success: false, error: errorMsg };
  }
}
