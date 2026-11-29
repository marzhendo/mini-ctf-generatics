'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/server';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { requireAdminAuth } from '@/lib/adminAuth';
import { archiveActiveMatchSnapshot } from '@/lib/matchArchiveService';
import { MatchArchive, ArchivedStanding } from '@/lib/types';
import { DEFAULT_AVATAR_ID, DEFAULT_AVATAR_COLOR } from '@/lib/avatars';

function safeRevalidate() {
  try {
    revalidatePath('/history');
    revalidatePath('/admin/manage');
  } catch {
    // Ignore outside HTTP request scope
  }
}

export async function archiveCurrentMatch(eventTitle?: string): Promise<{
  success: boolean;
  archivedCount: number;
  archive?: MatchArchive | null;
  migrationPending?: boolean;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, archivedCount: 0, error: auth.error };
    }

    const res = await archiveActiveMatchSnapshot({ customTitle: eventTitle });
    return {
      success: !res.tableMissing && !res.error,
      archivedCount: res.archivedCount,
      archive: res.archive,
      migrationPending: res.tableMissing,
      error: res.error,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengarsipkan pertandingan aktif.';
    return { success: false, archivedCount: 0, error: message };
  }
}

export async function getMatchArchives(): Promise<{
  success: boolean;
  archives: MatchArchive[];
  migrationPending?: boolean;
  error?: string;
}> {
  try {
    if (!isSupabaseConfigured()) {
      return { success: true, archives: mockDb.getMatchArchives() };
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('match_archives')
      .select('*')
      .order('event_date', { ascending: false });

    if (error) {
      // Graceful fallback if match_archives migration hasn't been executed yet
      if (error.code === '42P01' || error.message.includes('match_archives')) {
        return { success: true, archives: [], migrationPending: true };
      }
      return { success: false, archives: [], error: error.message };
    }

    const archives: MatchArchive[] = (data || []).map((row) => ({
      id: row.id,
      event_title: row.event_title,
      event_date: row.event_date,
      duration_minutes: row.duration_minutes ?? 30,
      total_participants: row.total_participants ?? 0,
      standings: Array.isArray(row.standings) ? (row.standings as ArchivedStanding[]) : [],
      is_manual: Boolean(row.is_manual),
      created_at: row.created_at,
    }));

    return { success: true, archives };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengambil arsip pertandingan.';
    return { success: false, archives: [], error: message };
  }
}

export interface SaveManualArchiveInput {
  id?: string;
  event_title: string;
  event_date: string;
  duration_minutes: number;
  standings: ArchivedStanding[];
}

export async function saveManualArchive(input: SaveManualArchiveInput): Promise<{
  success: boolean;
  archive?: MatchArchive;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    const title = (input.event_title || '').trim();
    if (!title) {
      return { success: false, error: 'Judul acara wajib diisi.' };
    }

    const cleanStandings: ArchivedStanding[] = (input.standings || [])
      .filter((s) => s.name && s.name.trim().length > 0)
      .map((s, idx) => ({
        rank: s.rank || idx + 1,
        name: s.name.trim(),
        avatar_id: s.avatar_id || DEFAULT_AVATAR_ID,
        avatar_color: s.avatar_color || DEFAULT_AVATAR_COLOR,
        score: Number(s.score) || 0,
        correct_count: Number(s.correct_count) || 0,
        wrong_count: Number(s.wrong_count) || 0,
        finished: Boolean(s.finished),
      }))
      .sort((a, b) => a.rank - b.rank);

    if (cleanStandings.length === 0) {
      return { success: false, error: 'Masukkan minimal 1 peserta pemenang.' };
    }

    const parsedDate = input.event_date
      ? new Date(input.event_date).toISOString()
      : new Date().toISOString();

    if (!isSupabaseConfigured()) {
      const archive = mockDb.saveManualArchive({
        id: input.id,
        event_title: title,
        event_date: parsedDate,
        duration_minutes: Number(input.duration_minutes) || 30,
        standings: cleanStandings,
      });
      return { success: true, archive };
    }

    const supabase = createAdminClient();
    const payload = {
      event_title: title,
      event_date: parsedDate,
      duration_minutes: Number(input.duration_minutes) || 30,
      total_participants: cleanStandings.length,
      standings: cleanStandings,
      is_manual: true,
    };

    const query = input.id
      ? supabase.from('match_archives').update(payload).eq('id', input.id).select('*').single()
      : supabase.from('match_archives').insert(payload).select('*').single();

    const { data, error } = await query;
    if (error || !data) {
      return { success: false, error: error?.message || 'Gagal menyimpan arsip.' };
    }

    safeRevalidate();
    return { success: true, archive: data as MatchArchive };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan arsip.';
    return { success: false, error: message };
  }
}

export async function deleteMatchArchive(id: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    if (!id) {
      return { success: false, error: 'ID arsip tidak valid.' };
    }

    if (!isSupabaseConfigured()) {
      const ok = mockDb.deleteMatchArchive(id);
      if (ok) safeRevalidate();
      return { success: ok };
    }

    const supabase = createAdminClient();
    const { error } = await supabase.from('match_archives').delete().eq('id', id);
    if (error) {
      return { success: false, error: error.message };
    }

    safeRevalidate();
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus arsip.';
    return { success: false, error: message };
  }
}
