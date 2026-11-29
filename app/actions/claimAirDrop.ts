'use server';

import { createAdminClient } from '@/lib/supabase/server';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';

export async function claimAirDrop(
  userId: string,
  airDropId?: string
): Promise<{
  success: boolean;
  error?: string;
  already_claimed?: boolean;
  remaining_claims?: number;
  is_exhausted?: boolean;
  airDropId?: string;
}> {
  try {
    if (!userId) {
      return { success: false, error: 'Identitas peserta tidak valid.' };
    }

    if (!isSupabaseConfigured()) {
      return mockDb.claimAirDrop(userId, airDropId);
    }

    const supabase = createAdminClient();

    // 1. Fetch current event_state.active_air_drop, with fallback to recent battle_events AIR_DROP payload
    const { data: stateData, error: stateError } = await supabase
      .from('event_state')
      .select('active_air_drop')
      .eq('id', 'current')
      .maybeSingle();

    let activeDrop = (!stateError ? stateData?.active_air_drop : null) as {
      id: string;
      max_claims?: number;
      claimed_by?: string[];
      remaining_claims?: number;
      created_at?: string;
    } | null;

    let backupEventId: string | null = null;
    let backupPayload: Record<string, unknown> | null = null;

    if (!activeDrop) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: latestDropEvent } = await supabase
        .from('battle_events')
        .select('id, payload, created_at')
        .eq('event_type', 'AIR_DROP')
        .gte('created_at', fiveMinutesAgo)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestDropEvent?.payload) {
        const p = latestDropEvent.payload as {
          airDropId?: string;
          max_claims?: number;
          claimed_by?: string[];
          remaining_claims?: number;
          timestamp?: string;
        };
        if (p.airDropId) {
          backupEventId = latestDropEvent.id;
          backupPayload = latestDropEvent.payload as Record<string, unknown>;
          activeDrop = {
            id: p.airDropId,
            max_claims: p.max_claims ?? 3,
            claimed_by: Array.isArray(p.claimed_by) ? [...p.claimed_by] : [],
            remaining_claims: p.remaining_claims ?? p.max_claims ?? 3,
            created_at: p.timestamp || latestDropEvent.created_at,
          };
        }
      }
    }

    if (!activeDrop) {
      return { success: false, error: 'Tidak ada Air Drop aktif saat ini.' };
    }

    if (airDropId && activeDrop.id !== airDropId) {
      return { success: false, error: 'Air Drop ini sudah kadaluarsa.' };
    }

    const claimedBy: string[] = [...(activeDrop.claimed_by || [])];

    // Already claimed by this user?
    if (claimedBy.includes(userId)) {
      return {
        success: true,
        already_claimed: true,
        remaining_claims: activeDrop.remaining_claims ?? 0,
        airDropId: activeDrop.id,
      };
    }

    // Quota reached? (Only first 3 participants)
    const maxClaims = activeDrop.max_claims || 3;
    if (claimedBy.length >= maxClaims) {
      return {
        success: false,
        error: 'Kuota Air Drop habis! Sudah diambil 3 peserta tercepat.',
        is_exhausted: true,
      };
    }

    // Add user to claimed_by
    claimedBy.push(userId);
    const remainingClaims = Math.max(0, maxClaims - claimedBy.length);
    const isExhausted = remainingClaims === 0;

    const updatedDrop = {
      ...activeDrop,
      claimed_by: claimedBy,
      remaining_claims: remainingClaims,
    };

    if (!stateError && stateData?.active_air_drop) {
      await supabase
        .from('event_state')
        .update({ active_air_drop: updatedDrop })
        .eq('id', 'current');
    }

    if (backupEventId && backupPayload) {
      await supabase
        .from('battle_events')
        .update({
          payload: {
            ...backupPayload,
            claimed_by: claimedBy,
            remaining_claims: remainingClaims,
          },
        })
        .eq('id', backupEventId);
    }

    // Fetch user name
    const { data: userData } = await supabase
      .from('users')
      .select('name')
      .eq('id', userId)
      .single();

    const userName = userData?.name || 'Peserta';

    // Insert battle event for combat log
    await supabase.from('battle_events').insert({
      event_type: 'SKILL_EXECUTED',
      actor_id: userId,
      description: `${userName} mengklaim Kotak Air Drop! (Sisa kuota: ${remainingClaims}/${maxClaims})`,
      payload: { airDropId: activeDrop.id, remaining_claims: remainingClaims },
    });

    // Broadcast claim update to all clients
    try {
      const channel = supabase.channel('ctf_arena');
      await channel.send({
        type: 'broadcast',
        event: 'air_drop_claim_update',
        payload: {
          airDropId: activeDrop.id,
          remaining_claims: remainingClaims,
          max_claims: maxClaims,
          claimed_by_name: userName,
        },
      });

      if (isExhausted) {
        await channel.send({
          type: 'broadcast',
          event: 'air_drop_exhausted',
          payload: { airDropId: activeDrop.id },
        });
      }
    } catch {
      // Broadcast fallback
    }

    return {
      success: true,
      airDropId: activeDrop.id,
      remaining_claims: remainingClaims,
      is_exhausted: isExhausted,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal mengklaim Air Drop.';
    return { success: false, error: msg };
  }
}
