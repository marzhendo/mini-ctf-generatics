'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { requireAdminAuth } from '@/lib/adminAuth';

export async function triggerAirDrop(): Promise<{
  success: boolean;
  airDropId?: string;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }
    if (!isSupabaseConfigured()) {
      return mockDb.triggerAirDrop();
    }

    const supabase = createAdminClient();
    const airDropId = `ad-${Date.now()}`;
    const createdAt = new Date().toISOString();
    const activeDropData = {
      id: airDropId,
      max_claims: 3,
      claimed_by: [] as string[],
      remaining_claims: 3,
      created_at: createdAt,
    };

    // 1. Upsert event_state active_air_drop (upsert so missing 'current' row never silently drops it)
    const { error: stateErr } = await supabase
      .from('event_state')
      .upsert(
        {
          id: 'current',
          active_air_drop: activeDropData,
          updated_at: createdAt,
        },
        { onConflict: 'id' }
      );

    // 2. Insert into battle_events with full payload backup in case active_air_drop column is missing
    const { error: eventErr } = await supabase
      .from('battle_events')
      .insert({
        event_type: 'AIR_DROP',
        description: 'Kotak Bantuan Air Drop mendarat! Tersedia untuk 3 peserta tercepat.',
        payload: {
          airDropId,
          claimed_by: [],
          remaining_claims: 3,
          max_claims: 3,
          duration_seconds: 12,
          triggered_by: 'MC_ADMIN',
          timestamp: createdAt,
        },
      });

    if (eventErr && stateErr) {
      return { success: false, error: stateErr.message || eventErr.message };
    }

    // 3. Realtime broadcast to ctf_arena
    try {
      const channel = supabase.channel('ctf_arena');
      await channel.send({
        type: 'broadcast',
        event: 'air_drop_spawn',
        payload: {
          airDropId,
          remaining_claims: 3,
          max_claims: 3,
          duration_seconds: 12,
        },
      });
    } catch {
      // Broadcast fallback
    }

    return { success: true, airDropId };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memicu Air Drop.';
    return { success: false, error: message };
  }
}
