'use server';

import { EventState } from '@/lib/types';
import { isSupabaseConfigured, mockDb } from '@/lib/mockDb';
import { createAdminClient } from '@/lib/supabase/server';
import { requireAdminAuth } from '@/lib/adminAuth';
import { archiveActiveMatchSnapshot } from '@/lib/matchArchiveService';

interface UpdateEventParams {
  status?: EventState['status'];
  duration_minutes?: number;
  seconds_remaining?: number;
  add_minutes?: number;
  force_restart?: boolean;
}

export async function updateEventState(params: UpdateEventParams): Promise<{
  success: boolean;
  state?: EventState;
  error?: string;
}> {
  try {
    const auth = requireAdminAuth();
    if (!auth.authorized) {
      return { success: false, error: auth.error };
    }

    if (!isSupabaseConfigured()) {
      const updated = mockDb.updateEventState(params);
      return { success: true, state: updated };
    }

    const supabase = createAdminClient();
    const { data: currentRow } = await supabase
      .from('event_state')
      .select('*')
      .eq('id', 'current')
      .maybeSingle();

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    // Compute live remaining seconds from current DB state
    let currentRemaining = currentRow?.seconds_remaining ?? 1800;
    const currentDuration = currentRow?.duration_minutes ?? 30;
    if (currentRow?.status === 'RUNNING' && currentRow?.started_at) {
      const elapsed = Math.max(
        0,
        Math.floor((nowMs - new Date(currentRow.started_at).getTime()) / 1000)
      );
      currentRemaining = Math.max(0, currentDuration * 60 - elapsed);
    } else if (currentRow?.status === 'WAITING') {
      currentRemaining = currentDuration * 60;
    }

    // Handle live time addition (+2 / +5 minutes)
    if (typeof params.add_minutes === 'number' && params.add_minutes !== 0) {
      const nextDuration = Math.max(1, currentDuration + params.add_minutes);
      const nextRemaining = Math.max(0, currentRemaining + params.add_minutes * 60);

      const { data: addedRow, error: addErr } = await supabase
        .from('event_state')
        .upsert({
          id: 'current',
          duration_minutes: nextDuration,
          seconds_remaining: nextRemaining,
          updated_at: nowIso,
        })
        .select('*')
        .single();

      if (addErr) {
        return { success: false, error: addErr.message };
      }

      try {
        const channel = supabase.channel('ctf_arena');
        await channel.send({
          type: 'broadcast',
          event: 'timer_sync',
          payload: {
            secondsRemaining: nextRemaining,
            duration_minutes: nextDuration,
            started_at: addedRow.started_at,
          },
        });
      } catch {
        // Broadcast fallback
      }

      return {
        success: true,
        state: {
          ...(addedRow as EventState),
          seconds_remaining: nextRemaining,
        },
      };
    }

    const isStarting = params.status === 'RUNNING';
    const isPausing = params.status === 'PAUSED';
    const isStopping = params.status === 'STOPPED';

    const updates: Partial<EventState> = {
      status: params.status ?? currentRow?.status ?? 'WAITING',
      updated_at: nowIso,
    };

    if (isPausing) {
      updates.seconds_remaining =
        params.seconds_remaining !== undefined ? params.seconds_remaining : currentRemaining;
    } else if (isStarting) {
      const isResumingFromPause = currentRow?.status === 'PAUSED' && !params.force_restart;
      if (isResumingFromPause) {
        const elapsedMs = Math.max(0, (currentDuration * 60 - currentRemaining) * 1000);
        updates.started_at = new Date(nowMs - elapsedMs).toISOString();
        updates.duration_minutes = currentDuration;
        updates.seconds_remaining = currentRemaining;
      } else {
        updates.started_at = nowIso;
        const dur = params.duration_minutes || currentDuration || 30;
        updates.duration_minutes = dur;
        updates.seconds_remaining = dur * 60;
      }
    } else if (isStopping) {
      updates.stopped_at = nowIso;
      updates.seconds_remaining =
        params.seconds_remaining !== undefined ? params.seconds_remaining : currentRemaining;
    } else if (params.duration_minutes !== undefined) {
      updates.duration_minutes = params.duration_minutes;
      updates.seconds_remaining = params.seconds_remaining ?? params.duration_minutes * 60;
    }

    const { data, error } = await supabase
      .from('event_state')
      .upsert({
        id: 'current',
        ...updates,
      })
      .select('*')
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    if (isStopping) {
      await archiveActiveMatchSnapshot({ supabase });
    }

    const broadcastSeconds =
      updates.seconds_remaining ?? (data as EventState).seconds_remaining;

    try {
      const channel = supabase.channel('ctf_arena');
      await channel.send({
        type: 'broadcast',
        event: isStarting
          ? 'EVENT_STARTED'
          : isStopping
          ? 'EVENT_STOPPED'
          : 'EVENT_UPDATED',
        payload: {
          ...data,
          seconds_remaining: broadcastSeconds,
        },
      });
      if (isStarting && broadcastSeconds !== undefined) {
        await channel.send({
          type: 'broadcast',
          event: 'timer_sync',
          payload: {
            secondsRemaining: broadcastSeconds,
            duration_minutes: data.duration_minutes,
            started_at: data.started_at,
          },
        });
      }
    } catch {
      // Broadcast fallback
    }

    return {
      success: true,
      state: {
        ...(data as EventState),
        seconds_remaining: broadcastSeconds,
      },
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Gagal memperbarui status event.';
    return { success: false, error: errorMsg };
  }
}
