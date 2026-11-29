import { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { ArchivedStanding, MatchArchive } from '@/lib/types';
import { DEFAULT_AVATAR_COLOR, DEFAULT_AVATAR_ID } from '@/lib/avatars';

export interface ArchiveSnapshotResult {
  archivedCount: number;
  archive?: MatchArchive | null;
  tableMissing?: boolean;
  error?: string;
}

function safeRevalidateArchives() {
  try {
    revalidatePath('/history');
    revalidatePath('/admin/manage');
  } catch {
    // Ignore outside Next.js HTTP runtime (e.g. standalone tsx E2E tests)
  }
}

export function buildDefaultArchiveTitle(customTitle?: string): string {
  const trimmed = (customTitle || '').trim();
  if (trimmed) return trimmed;
  return `Mini CTF Generatics • ${new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
}

/**
 * Idempotently snapshots active participants & scores into `match_archives`.
 * If an automatic archive already exists for the active match session (since `started_at` or `stopped_at`),
 * updates that entry in place instead of creating duplicate history cards.
 */
export async function archiveActiveMatchSnapshot(options?: {
  customTitle?: string;
  supabase?: SupabaseClient;
}): Promise<ArchiveSnapshotResult> {
  if (!isSupabaseConfigured()) {
    const archive = mockDb.archiveActiveMatchSnapshot(options?.customTitle);
    safeRevalidateArchives();
    return {
      archivedCount: archive?.total_participants ?? 0,
      archive,
    };
  }

  const supabase = options?.supabase || createAdminClient();

  const [{ data: usersData, error: usersErr }, { data: subsData }, { data: eventData }] =
    await Promise.all([
      supabase
        .from('users')
        .select('*')
        .order('score', { ascending: false })
        .order('created_at', { ascending: true }),
      supabase.from('submissions').select('user_id, is_correct'),
      supabase
        .from('event_state')
        .select('duration_minutes, started_at, stopped_at')
        .eq('id', 'current')
        .maybeSingle(),
    ]);

  if (usersErr || !usersData || usersData.length === 0) {
    return { archivedCount: 0, error: usersErr?.message };
  }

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

  const nowIso = new Date().toISOString();
  const durationMinutes = eventData?.duration_minutes || 30;
  const sessionAnchor = eventData?.started_at || eventData?.stopped_at || null;

  const { data: latestAuto, error: checkErr } = await supabase
    .from('match_archives')
    .select('id, event_title, created_at')
    .eq('is_manual', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (checkErr) {
    if (checkErr.code === '42P01' || checkErr.message.includes('match_archives')) {
      return {
        archivedCount: 0,
        tableMissing: true,
        error: 'Tabel match_archives belum dibuat di database Supabase.',
      };
    }
    return { archivedCount: 0, error: checkErr.message };
  }

  const shouldUpdateExisting =
    Boolean(latestAuto && sessionAnchor) &&
    new Date(latestAuto!.created_at).getTime() >= new Date(sessionAnchor!).getTime();

  if (shouldUpdateExisting && latestAuto) {
    const updatePayload: Record<string, unknown> = {
      event_date: nowIso,
      duration_minutes: durationMinutes,
      total_participants: standings.length,
      standings,
    };
    if (options?.customTitle?.trim()) {
      updatePayload.event_title = options.customTitle.trim();
    }

    const { data: updatedRow, error: updateErr } = await supabase
      .from('match_archives')
      .update(updatePayload)
      .eq('id', latestAuto.id)
      .select('*')
      .single();

    if (updateErr) {
      return { archivedCount: 0, error: updateErr.message };
    }

    safeRevalidateArchives();
    return {
      archivedCount: standings.length,
      archive: updatedRow as MatchArchive,
    };
  }

  const { data: insertedRow, error: insertErr } = await supabase
    .from('match_archives')
    .insert({
      event_title: buildDefaultArchiveTitle(options?.customTitle),
      event_date: nowIso,
      duration_minutes: durationMinutes,
      total_participants: standings.length,
      standings,
      is_manual: false,
    })
    .select('*')
    .single();

  if (insertErr) {
    if (insertErr.code === '42P01' || insertErr.message.includes('match_archives')) {
      return {
        archivedCount: 0,
        tableMissing: true,
        error: 'Tabel match_archives belum dibuat di database Supabase.',
      };
    }
    return { archivedCount: 0, error: insertErr.message };
  }

  safeRevalidateArchives();
  return {
    archivedCount: standings.length,
    archive: insertedRow as MatchArchive,
  };
}
