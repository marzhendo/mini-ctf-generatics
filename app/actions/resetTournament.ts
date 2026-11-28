'use server';

import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { createAdminClient } from '@/lib/supabase/server';
import { requireAdminAuth } from '@/lib/adminAuth';
import { ArchivedStanding } from '@/lib/types';
import { DEFAULT_AVATAR_ID, DEFAULT_AVATAR_COLOR } from '@/lib/avatars';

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

    // 0. Auto-archive active standings before deleting records
    if (!skipArchive) {
      const [{ data: usersData }, { data: subsData }, { data: eventData }] = await Promise.all([
        supabase
          .from('users')
          .select('*')
          .order('score', { ascending: false })
          .order('created_at', { ascending: true }),
        supabase.from('submissions').select('user_id, is_correct'),
        supabase.from('event_state').select('duration_minutes').eq('id', 'current').single(),
      ]);

      if (usersData && usersData.length > 0) {
        const countsMap = new Map<string, { correct: number; wrong: number }>();
        (subsData || []).forEach((s) => {
          const entry = countsMap.get(s.user_id) || { correct: 0, wrong: 0 };
          if (s.is_correct) entry.correct++;
          else entry.wrong++;
          countsMap.set(s.user_id, entry);
        });

        const standings: ArchivedStanding[] = usersData.map((u, idx) => {
          const counts = countsMap.get(u.id) || { correct: 0, wrong: 0 };
          return {
            rank: idx + 1,
            name: u.name,
            avatar_id: u.avatar_id || DEFAULT_AVATAR_ID,
            avatar_color: u.avatar_color || DEFAULT_AVATAR_COLOR,
            score: u.score ?? 0,
            correct_count: counts.correct,
            wrong_count: counts.wrong,
            finished: (u.current_level ?? 1) > 10,
          };
        });

        const defaultTitle = `Mini CTF Generatics • ${new Date().toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}`;

        const { error: archiveErr } = await supabase.from('match_archives').insert({
          event_title: (customTitle || '').trim() || defaultTitle,
          event_date: new Date().toISOString(),
          duration_minutes: eventData?.duration_minutes || 30,
          total_participants: standings.length,
          standings,
          is_manual: false,
        });

        if (!archiveErr) {
          archivedCount = standings.length;
        }
      }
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
