'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { User, Challenge } from '@/lib/types';
import { getChallenge } from '@/app/actions/getChallenge';
import { submitFlag } from '@/app/actions/submitFlag';
import { claimAirDrop } from '@/app/actions/claimAirDrop';
import { getEventState } from '@/app/actions/getEventState';
import { verifyParticipantSession } from '@/app/actions/participantSession';
import { ArenaHeader } from '@/components/arena/ArenaHeader';
import { AirDropBanner } from '@/components/arena/AirDropBanner';
import { ChallengeTerminal } from '@/components/arena/ChallengeTerminal';
import { FlagInputSection } from '@/components/arena/FlagInputSection';
import { FeedbackModal } from '@/components/arena/FeedbackModal';
import { AirDropModal } from '@/components/arena/AirDropModal';
import { CryoLockoutOverlay } from '@/components/arena/CryoLockoutOverlay';
import { AttackToast } from '@/components/arena/AttackToast';
import { EndGameScorecard } from '@/components/arena/EndGameScorecard';
import { Loader2, AlertOctagon } from 'lucide-react';
import { sound } from '@/lib/audio';

export default function ArenaPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEventStopped, setIsEventStopped] = useState(false);

  // Modal & Overlay States
  const [feedback, setFeedback] = useState<{
    isOpen: boolean;
    answeredLevel: number;
    isCorrect: boolean;
    pointsAwarded: number;
    hasDoublePoints?: boolean;
    streakCount?: number;
    streakMultiplier?: number;
  }>({
    isOpen: false,
    answeredLevel: 1,
    isCorrect: false,
    pointsAwarded: 0,
  });

  const [airDropAvailable, setAirDropAvailable] = useState(false);
  const [airDropId, setAirDropId] = useState<string | null>(null);
  const [airDropQuota, setAirDropQuota] = useState<{ remaining: number; max: number }>({ remaining: 3, max: 3 });
  const [isClaimingAirDrop, setIsClaimingAirDrop] = useState(false);
  const [airDropModalOpen, setAirDropModalOpen] = useState(false);
  const seenAirDropIdsRef = useRef<Set<string>>(new Set());
  const [isFrozen, setIsFrozen] = useState(false);
  const [attackerName, setAttackerName] = useState('Peserta Rival');
  const [attackToast, setAttackToast] = useState<{
    isOpen: boolean;
    attackerName: string;
    pointsDeducted: number;
    skillType: string;
  }>({
    isOpen: false,
    attackerName: '',
    pointsDeducted: 100,
    skillType: 'DEDUCT_POINTS',
  });

  // Match session timer simulation (default 30 min from launch or synced)
  const [secondsRemaining, setSecondsRemaining] = useState(1800);

  // Format seconds to MM:SS
  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 1. Session check & event status check on mount
  useEffect(() => {
    const savedUserJson = localStorage.getItem('nexus_user');
    if (!savedUserJson) {
      router.replace('/');
      return;
    }

    let parsedUser: User;
    try {
      parsedUser = JSON.parse(savedUserJson) as User;
      setUser(parsedUser);

      // Check initial frozen state
      if (parsedUser.frozen_until) {
        const frozenTime = new Date(parsedUser.frozen_until).getTime();
        if (frozenTime > Date.now()) {
          setIsFrozen(true);
        }
      }
    } catch {
      localStorage.removeItem('nexus_user');
      router.replace('/');
      return;
    }

    // Verify participant session & event state
    async function verifyEventState() {
      const [sessionRes, stateRes] = await Promise.all([
        verifyParticipantSession(parsedUser.id),
        getEventState(),
      ]);

      if (!sessionRes.exists) {
        localStorage.removeItem('nexus_user');
        router.replace('/');
        return;
      }

      if (sessionRes.user) {
        setUser(sessionRes.user);
        localStorage.setItem('nexus_user', JSON.stringify(sessionRes.user));
      }

      if (stateRes.success) {
        if (stateRes.state.status === 'WAITING') {
          router.replace('/lobby');
          return;
        } else if (stateRes.state.status === 'STOPPED') {
          setIsEventStopped(true);
        } else if (stateRes.state.status === 'RUNNING') {
          setIsEventStopped(false);
        }
        if (typeof stateRes.state.seconds_remaining === 'number') {
          setSecondsRemaining(stateRes.state.seconds_remaining);
        }
        const drop = stateRes.state.active_air_drop;
        if (
          drop &&
          drop.remaining_claims > 0 &&
          !(drop.claimed_by || []).includes(parsedUser.id) &&
          !seenAirDropIdsRef.current.has(drop.id)
        ) {
          const ageMs = drop.created_at ? Date.now() - new Date(drop.created_at).getTime() : 0;
          if (ageMs >= 0 && ageMs < 15000) {
            seenAirDropIdsRef.current.add(drop.id);
            setAirDropId(drop.id);
            setAirDropQuota({
              remaining: drop.remaining_claims,
              max: drop.max_claims ?? 3,
            });
            setAirDropAvailable(true);
          }
        }
      }
    }

    verifyEventState();
  }, [router]);

  // 2. Fetch current challenge
  const loadChallenge = useCallback(async (level: number) => {
    if (level > 10) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    const res = await getChallenge(level);
    if (res.success && res.challenge) {
      setChallenge(res.challenge);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (user?.current_level && !feedback.isOpen) {
      loadChallenge(user.current_level);
    }
  }, [user?.current_level, feedback.isOpen, loadChallenge]);

  // 3. Match countdown timer interval
  useEffect(() => {
    if (isEventStopped) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setIsEventStopped(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isEventStopped]);

  // 4. Supabase Realtime Listeners
  useEffect(() => {
    if (!user?.id) return;

    const supabase = createClient();

    // Channel 1: Listen to user table changes (score, frozen_until, current_level, current_streak)
    const userChannel = supabase
      .channel(`user_state_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'users',
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as User;
          setUser((prev) => {
            if (!prev) return updated;
            return {
              ...prev,
              score: updated.score,
              current_level: updated.current_level,
              current_streak: updated.current_streak,
              frozen_until: updated.frozen_until,
              has_double_points: updated.has_double_points,
            };
          });

          // Check if frozen by an opponent
          if (updated.frozen_until) {
            const frozenTime = new Date(updated.frozen_until).getTime();
            if (frozenTime > Date.now()) {
              setIsFrozen(true);
            }
          }
        }
      )
      .subscribe();

    const handleIncomingAirDrop = (incomingId?: string, remaining?: number, max?: number) => {
      if (incomingId && seenAirDropIdsRef.current.has(incomingId)) {
        if (typeof remaining === 'number') {
          setAirDropQuota((prev) => ({ ...prev, remaining }));
        }
        return;
      }
      if (incomingId) {
        seenAirDropIdsRef.current.add(incomingId);
      }
      sound.playAirDropAlert();
      setAirDropId(incomingId || null);
      setAirDropQuota({
        remaining: remaining ?? 3,
        max: max ?? 3,
      });
      setAirDropAvailable(true);
    };

    // Channel 2: Battle events (Air drops, skill attacks)
    const battleChannel = supabase
      .channel('arena_battle_events')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'battle_events',
        },
        (payload) => {
          const newEvent = payload.new;
          if (newEvent.event_type === 'AIR_DROP') {
            const p = newEvent.payload as { airDropId?: string; remaining_claims?: number; max_claims?: number } | undefined;
            handleIncomingAirDrop(p?.airDropId, p?.remaining_claims, p?.max_claims);
          } else if (
            newEvent.event_type === 'SKILL_EXECUTED' &&
            newEvent.target_id === user.id
          ) {
            const rivalAttacker = newEvent.description
              ? newEvent.description.replace(/^\[(.*?)\]\s*deploy.*/i, '$1').trim()
              : 'Peserta Rival';

            if (newEvent.skill_type === 'FREEZE_TIME') {
              setAttackerName(rivalAttacker);
              setIsFrozen(true);
              sound.playFreezeShatter();
            } else if (newEvent.skill_type === 'DEDUCT_POINTS' || newEvent.skill_type === 'STEAL_POINTS') {
              sound.playAttackAlert();
              setAttackToast({
                isOpen: true,
                attackerName: rivalAttacker,
                pointsDeducted: 100,
                skillType: newEvent.skill_type,
              });
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'event_state',
          filter: 'id=eq.current',
        },
        (payload) => {
          const st = payload.new as {
            status?: string;
            active_air_drop?: {
              id?: string;
              remaining_claims?: number;
              max_claims?: number;
              claimed_by?: string[];
            } | null;
          };
          if (st.status === 'STOPPED') {
            setIsEventStopped(true);
          }
          const drop = st.active_air_drop;
          if (drop && drop.id && (drop.remaining_claims ?? 0) > 0 && !(drop.claimed_by || []).includes(user.id)) {
            handleIncomingAirDrop(drop.id, drop.remaining_claims, drop.max_claims);
          }
        }
      )
      .subscribe();

    // Channel 3: Auditorium broadcast sync (ctf_arena)
    const arenaBroadcastChannel = supabase
      .channel('ctf_arena')
      .on('broadcast', { event: 'air_drop_spawn' }, ({ payload }) => {
        handleIncomingAirDrop(payload?.airDropId, payload?.remaining_claims, payload?.max_claims);
      })
      .on('broadcast', { event: 'air_drop_claim_update' }, ({ payload }) => {
        if (payload?.remaining_claims !== undefined) {
          setAirDropQuota((prev) => ({ ...prev, remaining: payload.remaining_claims }));
          if (payload.remaining_claims <= 0) {
            setAirDropAvailable(false);
          }
        }
      })
      .on('broadcast', { event: 'air_drop_exhausted' }, () => {
        setAirDropAvailable(false);
      })
      .on('broadcast', { event: 'EVENT_STARTED' }, ({ payload }) => {
        setIsEventStopped(false);
        const rem = payload?.seconds_remaining ?? (payload?.duration_minutes ? payload.duration_minutes * 60 : undefined);
        if (typeof rem === 'number') {
          setSecondsRemaining(rem);
        }
      })
      .on('broadcast', { event: 'timer_sync' }, ({ payload }) => {
        if (typeof payload?.secondsRemaining === 'number') {
          setSecondsRemaining(payload.secondsRemaining);
        }
      })
      .on('broadcast', { event: 'EVENT_STOPPED' }, () => {
        setIsEventStopped(true);
        sound.playError();
      })
      .on('broadcast', { event: 'TOURNAMENT_RESET' }, ({ payload }) => {
        if (payload?.mode === 'ALL_USERS') {
          localStorage.removeItem('nexus_user');
          router.replace('/');
        } else {
          router.replace('/lobby');
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(userChannel);
      supabase.removeChannel(battleChannel);
      supabase.removeChannel(arenaBroadcastChannel);
    };
  }, [user?.id, router]);

  // 5. Submit Flag Handler
  const handleFlagSubmit = async (flag: string) => {
    if (!user || !challenge || isSubmitting || isFrozen || isEventStopped) return;

    setIsSubmitting(true);
    try {
      const res = await submitFlag({
        userId: user.id,
        level: challenge.level,
        inputFlag: flag,
      });

      if (!res.success) {
        sound.playError();
        alert(res.error || 'Terjadi kesalahan saat memverifikasi jawaban.');
        setIsSubmitting(false);
        return;
      }

      // Update local state with response
      const answeredLevel = challenge.level;
      const usedDoublePoints = Boolean(user.has_double_points);
      const isCorrect = res.is_correct ?? false;
      const points = res.points_awarded ?? 0;
      const nextLvl = res.next_level ?? (user.current_level + 1);
      const newScore = res.new_score ?? user.score;

      // Update local user state
      const updatedUser: User = {
        ...user,
        score: newScore,
        current_level: nextLvl,
        current_streak: res.streak_count ?? 0,
        has_double_points: false, // consumed on answer
      };
      setUser(updatedUser);
      localStorage.setItem('nexus_user', JSON.stringify(updatedUser));

      // Show Feedback Modal anchored to the level that was just submitted
      setFeedback({
        isOpen: true,
        answeredLevel,
        isCorrect,
        pointsAwarded: points,
        hasDoublePoints: usedDoublePoints,
        streakCount: res.streak_count,
        streakMultiplier: res.streak_multiplier,
      });
    } catch {
      sound.playError();
      alert('Gagal menghubungi server penilaian.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 6. Advance to Next Level Handler
  const handleAdvance = useCallback(() => {
    setFeedback((prev) => ({ ...prev, isOpen: false }));
  }, []);

  // 7. Intercept Air Drop (Race for the 3 fastest slots)
  const handleInterceptAirDrop = async () => {
    if (!user?.id || isClaimingAirDrop) return;
    setIsClaimingAirDrop(true);
    sound.playBeep(1100, 0.05);

    try {
      const res = await claimAirDrop(user.id, airDropId || undefined);
      setIsClaimingAirDrop(false);

      if (res.success) {
        // Successfully claimed 1 of 3 slots!
        setAirDropAvailable(false);
        setAirDropModalOpen(true);
      } else {
        // Quota already full (3 claims reached) or expired
        setAirDropAvailable(false);
        sound.playError();
        alert(res.error || 'Kuota Air Drop habis! Sudah diserbu 3 peserta tercepat.');
      }
    } catch {
      setIsClaimingAirDrop(false);
      setAirDropAvailable(false);
    }
  };

  // 8. Skill Deployed Callback
  const handleSkillDeployed = (skillType: string, newScore?: number) => {
    setAirDropAvailable(false);
    if (!user) return;

    const updatedUser: User = {
      ...user,
      score: newScore !== undefined ? newScore : user.score,
      has_double_points: skillType === 'DOUBLE_POINTS' ? true : user.has_double_points,
    };
    setUser(updatedUser);
    localStorage.setItem('nexus_user', JSON.stringify(updatedUser));
  };

  // If user has concluded all 10 challenges (after dismissing final feedback popup), show EndGameScorecard
  if (user && user.current_level > 10 && !feedback.isOpen) {
    return (
      <main className="w-full max-w-[460px] min-h-[100dvh] bg-[#111827] flex flex-col relative">
        <EndGameScorecard
          userId={user.id}
          userName={user.name}
          avatarId={user.avatar_id}
          avatarColor={user.avatar_color}
          finalScore={user.score}
        />
      </main>
    );
  }

  const displayedLevel = feedback.isOpen ? feedback.answeredLevel : (user?.current_level ?? 1);

  return (
    <div className="w-full max-w-[460px] min-h-[100dvh] bg-[#111827] flex flex-col relative pb-10">
      {/* Main Dynamic Content Canvas */}
      <main className="flex-1 flex flex-col pt-16 px-4 space-y-3.5 z-10">
        {/* Sticky Telemetry HUD */}
        <ArenaHeader
          userName={user?.name || 'Peserta'}
          avatarId={user?.avatar_id}
          avatarColor={user?.avatar_color}
          score={user?.score ?? 0}
          currentLevel={displayedLevel}
          timeLeftFormatted={formatTimer(secondsRemaining)}
          pointsForCurrentLevel={challenge?.points ?? 100}
          hasDoublePoints={user?.has_double_points ?? false}
          currentStreak={user?.current_streak ?? 0}
        />

        {/* Stopped Event Banner */}
        {isEventStopped && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 flex items-center gap-2.5 text-xs font-sans">
            <AlertOctagon className="w-5 h-5 flex-shrink-0 text-rose-400" />
            <div>
              <strong className="font-bold">Pertandingan Dihentikan:</strong> Panitia telah menghentikan babak ini. Silakan perhatikan layar proyektor utama di auditorium.
            </div>
          </div>
        )}

        {/* Air Drop Banner (Available for first 3 fastest participants) */}
        {airDropAvailable && (
          <AirDropBanner
            key={airDropId || 'active-airdrop'}
            onIntercept={handleInterceptAirDrop}
            onExpire={() => setAirDropAvailable(false)}
            durationSeconds={12}
            remainingQuota={airDropQuota.remaining}
            maxQuota={airDropQuota.max}
            isClaiming={isClaimingAirDrop}
          />
        )}

        {/* Challenge Loading Spinner or Challenge Terminal */}
        {isLoading || !challenge ? (
          <div className="p-8 dev-card flex flex-col items-center justify-center space-y-2 text-zinc-400 text-xs">
            <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
            <span>Memuat soal tantangan...</span>
          </div>
        ) : (
          <>
            {/* Terminal Window with Code & Problem */}
            <ChallengeTerminal challenge={challenge} />

            {/* Flag / Multiple Choice Submission Input Section */}
            <FlagInputSection
              key={challenge.level}
              onSubmit={handleFlagSubmit}
              isSubmitting={isSubmitting || isEventStopped}
              isFrozen={isFrozen || isEventStopped}
              isMultipleChoice={challenge.question_type === 'MULTIPLE_CHOICE'}
              options={challenge.options || []}
            />
          </>
        )}
      </main>

      {/* Feedback Modal (Jawaban Benar / Salah) */}
      <FeedbackModal
        isOpen={feedback.isOpen}
        isCorrect={feedback.isCorrect}
        pointsAwarded={feedback.pointsAwarded}
        currentLevel={feedback.answeredLevel}
        hasDoublePoints={feedback.hasDoublePoints}
        streakCount={feedback.streakCount}
        streakMultiplier={feedback.streakMultiplier}
        onAdvance={handleAdvance}
      />

      {/* Air Drop Payload Crate Modal */}
      {user && (
        <AirDropModal
          isOpen={airDropModalOpen}
          userId={user.id}
          onClose={() => setAirDropModalOpen(false)}
          onSkillDeployed={handleSkillDeployed}
        />
      )}

      {/* Cryo Lockout Overlay (When Frozen by Opponent) */}
      {isFrozen && user?.frozen_until && (
        <CryoLockoutOverlay
          frozenUntil={user.frozen_until}
          attackerName={attackerName}
          onThawed={() => setIsFrozen(false)}
        />
      )}

      {/* Incoming Attack Toast (EMP Drain / Siphon) */}
      <AttackToast
        isOpen={attackToast.isOpen}
        attackerName={attackToast.attackerName}
        pointsDeducted={attackToast.pointsDeducted}
        skillType={attackToast.skillType}
        onClose={() => setAttackToast((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
