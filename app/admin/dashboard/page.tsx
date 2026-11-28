'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { LeaderboardUser, BattleEvent } from '@/lib/types';
import { getLeaderboard } from '@/app/actions/getLeaderboard';
import { getBattleEvents } from '@/app/actions/getBattleEvents';
import { getEventState } from '@/app/actions/getEventState';
import { ProjectorHeader } from '@/components/admin/ProjectorHeader';
import { GiantClockSection } from '@/components/admin/GiantClockSection';
import { TopThreePodium } from '@/components/admin/TopThreePodium';
import { FieldRosterTable } from '@/components/admin/FieldRosterTable';
import { CombatLogFeed } from '@/components/admin/CombatLogFeed';
import { AdminControlsFooter } from '@/components/admin/AdminControlsFooter';
import { WinnerRevealModal } from '@/components/admin/WinnerRevealModal';
import QuestionAnalysisModal from '@/components/admin/QuestionAnalysisModal';
import { StageStreakBanner, StageStreakAlert } from '@/components/admin/StageStreakBanner';
import { AdminPasscodeGate } from '@/components/admin/AdminPasscodeGate';
import { sound } from '@/lib/audio';

export default function AdminDashboardPage() {
  return (
    <AdminPasscodeGate title="Layar Proyektor Panggung">
      <AdminDashboardContent />
    </AdminPasscodeGate>
  );
}

function AdminDashboardContent() {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [events, setEvents] = useState<BattleEvent[]>([]);
  const [secondsRemaining, setSecondsRemaining] = useState(1800); // 30 minutes match
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  const [isWinnerModalOpen, setIsWinnerModalOpen] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [activeStreakAlert, setActiveStreakAlert] = useState<StageStreakAlert | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isFetchingRef = useRef(false);
  const alertedStreakUsersRef = useRef<Set<string>>(new Set());

  // 1. Initial & Periodic Data Fetch (Auto-Sync)
  const fetchData = useCallback(async (isManual = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (isManual) setIsRefreshing(true);

    try {
      const [leaderboardRes, eventsRes, stateRes] = await Promise.all([
        getLeaderboard(),
        getBattleEvents(25),
        getEventState(),
      ]);

      if (leaderboardRes.success && leaderboardRes.users) {
        setUsers(leaderboardRes.users);

        // Check for hot streaks (Streak >= 4) to broadcast banner
        const hotUser = leaderboardRes.users.find(
          (u) => u.streak && u.streak >= 4 && !alertedStreakUsersRef.current.has(`${u.id}-${u.streak}`)
        );
        if (hotUser && hotUser.streak) {
          alertedStreakUsersRef.current.add(`${hotUser.id}-${hotUser.streak}`);
          setActiveStreakAlert({
            id: `streak-${Date.now()}`,
            userName: hotUser.name,
            streakCount: hotUser.streak,
            bonusPercent: hotUser.streak === 4 ? '25%' : '50%',
          });
        }
      }
      if (eventsRes.success && eventsRes.events) {
        setEvents(eventsRes.events);
      }
      if (stateRes.success && stateRes.state) {
        if (stateRes.state.status === 'PAUSED' || stateRes.state.status === 'STOPPED') {
          setIsTimerPaused(true);
          if (typeof stateRes.state.seconds_remaining === 'number') {
            setSecondsRemaining(stateRes.state.seconds_remaining);
          }
        } else if (stateRes.state.status === 'RUNNING') {
          setIsTimerPaused(false);
          if (typeof stateRes.state.seconds_remaining === 'number') {
            setSecondsRemaining(stateRes.state.seconds_remaining);
          }
        } else if (stateRes.state.status === 'WAITING') {
          setIsTimerPaused(true);
          setSecondsRemaining((stateRes.state.duration_minutes || 30) * 60);
        }
      }
    } catch (err) {
      console.error('Failed to auto-sync leaderboard:', err);
    } finally {
      isFetchingRef.current = false;
      if (isManual) setIsRefreshing(false);
    }
  }, []);

  // Auto-refresh interval (Polls every 2.5 seconds so rankings update automatically without manual reload)
  useEffect(() => {
    fetchData();

    const autoSyncInterval = setInterval(() => {
      fetchData();
    }, 2500);

    return () => clearInterval(autoSyncInterval);
  }, [fetchData]);

  // 2. Realtime Subscriptions
  useEffect(() => {
    const supabase = createClient();

    // Listen to user score and level progression changes
    const userChannel = supabase
      .channel('admin_users_stream')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => {
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'submissions' },
        () => {
          fetchData();
        }
      )
      .subscribe();

    // Listen to battle events (Air drop, skill attack, siphons)
    const battleChannel = supabase
      .channel('admin_battle_stream')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'battle_events' },
        (payload) => {
          const newEvt = payload.new as BattleEvent;
          setEvents((prev) => [newEvt, ...prev.slice(0, 30)]);

          if (newEvt.event_type === 'AIR_DROP') {
            sound.playAirDropAlert();
          } else if (newEvt.skill_type === 'FREEZE_TIME') {
            sound.playFreezeShatter();
          } else {
            sound.playBeep(950, 0.05);
          }

          if (newEvt.description && newEvt.description.includes('Streak')) {
            const streakMatch = newEvt.description.match(/Streak\s*(\d+)x/i);
            const streakNum = streakMatch ? parseInt(streakMatch[1], 10) : 0;
            if (streakNum >= 4) {
              const nameMatch = newEvt.description.match(/^(.*?)\s+menyelesaikan/);
              const opName = nameMatch ? nameMatch[1] : 'Operator';
              setActiveStreakAlert({
                id: `streak-${Date.now()}`,
                userName: opName,
                streakCount: streakNum,
                bonusPercent: streakNum === 4 ? '25%' : '50%',
              });
            }
          }

          fetchData();
        }
      )
      .subscribe();

    // Listen to arena broadcast events (start, stop, reset, airdrops)
    const arenaChannel = supabase
      .channel('ctf_arena')
      .on('broadcast', { event: 'air_drop_spawn' }, () => {
        sound.playAirDropAlert();
        fetchData();
      })
      .on('broadcast', { event: 'air_drop_claim_update' }, () => {
        fetchData();
      })
      .on('broadcast', { event: 'EVENT_STARTED' }, ({ payload }) => {
        setIsTimerPaused(false);
        const rem = payload?.seconds_remaining ?? (payload?.duration_minutes ? payload.duration_minutes * 60 : undefined);
        if (typeof rem === 'number') {
          setSecondsRemaining(rem);
        }
        fetchData();
      })
      .on('broadcast', { event: 'EVENT_STOPPED' }, () => {
        setIsTimerPaused(true);
        fetchData();
      })
      .on('broadcast', { event: 'TOURNAMENT_RESET' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(userChannel);
      supabase.removeChannel(battleChannel);
      supabase.removeChannel(arenaChannel);
    };
  }, [fetchData]);

  // 3. Countdown Timer Interval
  useEffect(() => {
    if (isTimerPaused) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isTimerPaused]);


  const togglePauseTimer = () => {
    setIsTimerPaused((prev) => !prev);
  };

  return (
    <div className="bg-[#111827] text-slate-100 font-sans select-none overflow-hidden h-[100dvh] w-screen flex flex-col justify-between relative">
      {/* Top Header */}
      <ProjectorHeader
        totalOperators={users.length}
        onOpenAnalysis={() => setIsAnalysisModalOpen(true)}
      />

      {/* Giant Projector Countdown Clock */}
      <GiantClockSection
        secondsRemaining={secondsRemaining}
        isPaused={isTimerPaused}
      />

      {/* Main Expansive Stage */}
      <main className="relative z-20 flex-1 px-4 lg:px-6 py-2.5 flex flex-col gap-3 min-h-0 overflow-hidden max-w-[1920px] w-full mx-auto">
        {/* Top 3 Spotlight Podium */}
        <TopThreePodium topUsers={users.slice(0, 3)} />

        {/* Bottom Half Dual Panels */}
        <div className="flex-1 grid grid-cols-12 gap-3 min-h-0">
          {/* Left Column: Live Field Roster (~65% width) */}
          <FieldRosterTable users={users} />

          {/* Right Column: Live Combat Events Log (~35% width) */}
          <CombatLogFeed events={events} />
        </div>
      </main>

      {/* Operator Controls Bar / MC Admin Footer */}
      <AdminControlsFooter
        isTimerPaused={isTimerPaused}
        onTogglePauseTimer={togglePauseTimer}
        onRevealWinners={() => setIsWinnerModalOpen(true)}
        onRefresh={() => fetchData(true)}
        isRefreshing={isRefreshing}
        onOpenAnalysis={() => setIsAnalysisModalOpen(true)}
      />

      {/* Winner Reveal Modal */}
      <WinnerRevealModal
        isOpen={isWinnerModalOpen}
        onClose={() => setIsWinnerModalOpen(false)}
        topUsers={users.slice(0, 3)}
      />

      {/* Quizizz-Style Question Performance Analysis Modal */}
      <QuestionAnalysisModal
        isOpen={isAnalysisModalOpen}
        onClose={() => setIsAnalysisModalOpen(false)}
      />

      {/* Stage Streak Alert Banner (Streak >= 4x / 5x) */}
      <StageStreakBanner
        alert={activeStreakAlert}
        onDismiss={() => setActiveStreakAlert(null)}
      />
    </div>
  );
}
