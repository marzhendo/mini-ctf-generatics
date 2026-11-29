'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { LeaderboardUser, BattleEvent, EventStatus } from '@/lib/types';
import { getLeaderboard } from '@/app/actions/getLeaderboard';
import { getBattleEvents } from '@/app/actions/getBattleEvents';
import { getEventState } from '@/app/actions/getEventState';
import { updateEventState } from '@/app/actions/updateEventState';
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
import { Eye } from 'lucide-react';
import { sound } from '@/lib/audio';
import confetti from 'canvas-confetti';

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
  const [eventStatus, setEventStatus] = useState<EventStatus>('WAITING');
  const [secondsRemaining, setSecondsRemaining] = useState(1800);
  const [isTimerPaused, setIsTimerPaused] = useState(true);
  const [isCleanMode, setIsCleanMode] = useState(false);
  const [isWinnerModalOpen, setIsWinnerModalOpen] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [activeStreakAlert, setActiveStreakAlert] = useState<StageStreakAlert | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const isFetchingRef = useRef(false);
  const alertedStreakUsersRef = useRef<Set<string>>(new Set());
  const wasRunningRef = useRef(false);
  const autoRevealedSessionRef = useRef(false);

  const triggerWinnerCelebration = useCallback(() => {
    sound.playSuccess();
    try {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#ffd700', '#A3EA2A', '#0BC2CF', '#ffffff'],
      });
    } catch {}
    setIsWinnerModalOpen(true);
  }, []);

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
        setEventStatus(stateRes.state.status);
        if (stateRes.state.status === 'PAUSED' || stateRes.state.status === 'STOPPED') {
          setIsTimerPaused(true);
          if (typeof stateRes.state.seconds_remaining === 'number') {
            setSecondsRemaining(stateRes.state.seconds_remaining);
          }

          if (
            stateRes.state.status === 'STOPPED' &&
            wasRunningRef.current &&
            !autoRevealedSessionRef.current &&
            leaderboardRes.success &&
            leaderboardRes.users.length > 0 &&
            leaderboardRes.users.every((u) => u.isFinished)
          ) {
            autoRevealedSessionRef.current = true;
            triggerWinnerCelebration();
          }
          wasRunningRef.current = false;
        } else if (stateRes.state.status === 'RUNNING') {
          wasRunningRef.current = true;
          autoRevealedSessionRef.current = false;
          setIsTimerPaused(false);
          if (typeof stateRes.state.seconds_remaining === 'number') {
            setSecondsRemaining(stateRes.state.seconds_remaining);
          }
        } else if (stateRes.state.status === 'WAITING') {
          wasRunningRef.current = false;
          autoRevealedSessionRef.current = false;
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
  }, [triggerWinnerCelebration]);

  useEffect(() => {
    fetchData();
    const autoSyncInterval = setInterval(() => {
      fetchData();
    }, 2500);
    return () => clearInterval(autoSyncInterval);
  }, [fetchData]);

  // Keyboard shortcuts for auditorium operator: C = Clean Projector Mode, F = Fullscreen, Escape = close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (e.key === 'Escape') {
        if (isWinnerModalOpen) setIsWinnerModalOpen(false);
        else if (isAnalysisModalOpen) setIsAnalysisModalOpen(false);
        return;
      }

      if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setIsCleanMode((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen().catch(() => {});
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWinnerModalOpen, isAnalysisModalOpen]);

  // 2. Realtime Subscriptions
  useEffect(() => {
    const supabase = createClient();

    const userChannel = supabase
      .channel('admin_users_stream')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'users' },
        () => fetchData()
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'submissions' },
        () => fetchData()
      )
      .subscribe();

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
              const opName = nameMatch ? nameMatch[1] : 'Peserta';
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
        wasRunningRef.current = true;
        autoRevealedSessionRef.current = false;
        setEventStatus('RUNNING');
        setIsTimerPaused(false);
        const rem =
          payload?.seconds_remaining ??
          (payload?.duration_minutes ? payload.duration_minutes * 60 : undefined);
        if (typeof rem === 'number') {
          setSecondsRemaining(rem);
        }
        fetchData();
      })
      .on('broadcast', { event: 'EVENT_STOPPED' }, ({ payload }) => {
        wasRunningRef.current = false;
        setEventStatus('STOPPED');
        setIsTimerPaused(true);
        setSecondsRemaining((prev) =>
          typeof payload?.seconds_remaining === 'number' ? payload.seconds_remaining : prev
        );
        if (payload?.reason === 'ALL_FINISHED' && !autoRevealedSessionRef.current) {
          autoRevealedSessionRef.current = true;
          triggerWinnerCelebration();
        }
        fetchData();
      })
      .on('broadcast', { event: 'EVENT_UPDATED' }, ({ payload }) => {
        if (payload?.status) {
          setEventStatus(payload.status);
          setIsTimerPaused(payload.status !== 'RUNNING');
        }
        if (typeof payload?.seconds_remaining === 'number') {
          setSecondsRemaining(payload.seconds_remaining);
        }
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
  }, [fetchData, triggerWinnerCelebration]);

  // 3. Countdown Timer Interval
  useEffect(() => {
    if (isTimerPaused || eventStatus !== 'RUNNING') return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsTimerPaused(true);
          setEventStatus('STOPPED');
          if (wasRunningRef.current) {
            wasRunningRef.current = false;
            updateEventState({ status: 'STOPPED', seconds_remaining: 0 });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isTimerPaused, eventStatus]);

  // Persist Pause/Resume to server so polling never reverts it
  const togglePauseTimer = async () => {
    const nextStatus: EventStatus = eventStatus === 'RUNNING' ? 'PAUSED' : 'RUNNING';
    setIsTimerPaused(nextStatus !== 'RUNNING');
    setEventStatus(nextStatus);

    const res = await updateEventState({
      status: nextStatus,
      seconds_remaining: secondsRemaining,
    });
    if (res.success && res.state) {
      setEventStatus(res.state.status);
      setIsTimerPaused(res.state.status !== 'RUNNING');
      if (typeof res.state.seconds_remaining === 'number') {
        setSecondsRemaining(res.state.seconds_remaining);
      }
    } else {
      fetchData();
    }
  };

  return (
    <div className="bg-[#111827] text-slate-100 font-sans select-none min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden w-full flex flex-col justify-between relative">
      {/* Top Header */}
      <ProjectorHeader
        totalOperators={users.length}
        eventStatus={eventStatus}
        isCleanMode={isCleanMode}
        onToggleCleanMode={() => setIsCleanMode((prev) => !prev)}
        onOpenAnalysis={() => setIsAnalysisModalOpen(true)}
      />

      {/* Broadcast Scorebug Clock + Live Aggregate Telemetry */}
      <GiantClockSection
        secondsRemaining={secondsRemaining}
        isPaused={isTimerPaused}
        eventStatus={eventStatus}
        users={users}
      />

      {/* Main Expansive Stage */}
      <main className="relative z-20 flex-1 px-4 lg:px-6 py-3 flex flex-col gap-3 lg:min-h-0 lg:overflow-hidden max-w-[1920px] w-full mx-auto">
        <TopThreePodium topUsers={users.slice(0, 3)} />

        <div className="flex-1 grid grid-cols-12 gap-3 lg:min-h-0">
          <FieldRosterTable users={users} />
          <CombatLogFeed events={events} />
        </div>
      </main>

      {/* Operator Stage Controls Footer (Hidden cleanly in Clean Projector Mode) */}
      {!isCleanMode ? (
        <AdminControlsFooter
          isTimerPaused={isTimerPaused}
          onTogglePauseTimer={togglePauseTimer}
          onRevealWinners={() => setIsWinnerModalOpen(true)}
          onRefresh={() => fetchData(true)}
          isRefreshing={isRefreshing}
          onOpenAnalysis={() => setIsAnalysisModalOpen(true)}
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsCleanMode(false)}
          className="fixed bottom-4 right-4 z-40 px-3 py-2 rounded-xl bg-[#161E2D]/90 border border-white/15 text-slate-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 active:scale-[0.96] transition-transform shadow-lg"
          title="Tampilkan Kontrol Panggung (Shortcut: C)"
        >
          <Eye className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
          <span>Tampilkan Kontrol</span>
        </button>
      )}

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
