'use client';

import React from 'react';
import Image from 'next/image';
import { Trophy, Timer, Zap, Flame } from 'lucide-react';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';

interface ArenaHeaderProps {
  userName: string;
  avatarId?: string;
  avatarColor?: string;
  score: number;
  currentLevel: number;
  timeLeftFormatted: string;
  pointsForCurrentLevel: number;
  hasDoublePoints?: boolean;
  currentStreak?: number;
}

export function ArenaHeader({
  userName,
  avatarId,
  avatarColor,
  score,
  currentLevel,
  timeLeftFormatted,
  pointsForCurrentLevel,
  hasDoublePoints = false,
  currentStreak = 0,
}: ArenaHeaderProps) {
  const solvedCount = Math.max(0, Math.min(10, currentLevel - 1));
  const streakBonusText =
    currentStreak === 4 ? '+25%' : currentStreak >= 5 ? '+50%' : null;

  return (
    <>
      {/* Fixed Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14 bg-[#161E2D] max-w-[460px] mx-auto border-b border-white/10 pt-safe">
        <div className="flex items-center gap-2">
          <Image
            src="/img/assets/hmif-logo.png"
            alt="Logo HMIF"
            width={20}
            height={20}
            className="object-contain"
          />
          <Image
            src="/img/assets/tdi-logo.png"
            alt="Logo TDI"
            width={20}
            height={20}
            className="object-contain"
          />
          <span className="font-bold text-white text-xs sm:text-sm ml-1">
            Mini CTF Generatics
          </span>
        </div>

        {/* Countdown Clock */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#111827] border border-white/15">
          <Timer className="w-3.5 h-3.5 text-[#0BC2CF]" />
          <span className="font-mono text-xs text-white font-bold tabular-nums">
            {timeLeftFormatted}
          </span>
        </div>
      </header>

      {/* Participant Telemetry Card */}
      <section className="dev-card p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <ChibiAvatar avatarId={avatarId} bgColor={avatarColor} size={40} />
            <div className="min-w-0">
              <div className="text-sm text-white font-bold truncate">
                {userName}
              </div>
              <div className="text-xs text-slate-400">
                Soal {currentLevel < 10 ? `0${currentLevel}` : currentLevel} dari 10
              </div>
            </div>
          </div>

          {/* Animated Score Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 shrink-0">
            <Trophy className="w-4 h-4 text-amber-400" />
            <AnimatedCounter
              value={score}
              className="font-mono text-amber-300 font-extrabold text-sm tabular-nums"
            />
            <span className="text-[11px] font-bold text-amber-300/80">Poin</span>
          </div>
        </div>

        {/* 10-Challenge Progress Strip */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Progres Pengerjaan</span>
            <span className="text-[#A3EA2A] font-bold font-mono tabular-nums">
              {solvedCount} / 10 Dijawab
            </span>
          </div>
          <div className="grid grid-cols-10 gap-1 h-2">
            {Array.from({ length: 10 }).map((_, index) => {
              const num = index + 1;
              const isDone = num < currentLevel;
              const isCurrent = num === currentLevel;

              let barClass = 'bg-white/10';
              if (isDone) barClass = 'bg-[#A3EA2A]';
              else if (isCurrent) barClass = 'bg-[#0BC2CF]';

              return (
                <div
                  key={num}
                  className={`h-full rounded-sm transition-colors ${barClass}`}
                  title={`Soal ${num}`}
                />
              );
            })}
          </div>
        </div>

        {/* Active Boost & Bounty Row */}
        <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
          <div className="flex items-center gap-1.5">
            {currentStreak >= 3 && (
              <span className="px-2 py-0.5 bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-bold rounded-md flex items-center gap-1 animate-streak-fire">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>{currentStreak}x Beruntun{streakBonusText ? ` (${streakBonusText})` : ''}</span>
              </span>
            )}
            {hasDoublePoints && (
              <span className="px-2 py-0.5 bg-[#A3EA2A] text-[#111827] text-[11px] font-extrabold rounded-md flex items-center gap-1">
                <Zap className="w-3 h-3" />
                <span>Poin 2x</span>
              </span>
            )}
            {currentStreak < 3 && !hasDoublePoints && (
              <span className="text-slate-400 text-[11px]">
                Satu kesempatan per soal
              </span>
            )}
          </div>

          <span className="px-2 py-0.5 rounded-md bg-[#111827] border border-white/10 font-mono text-xs font-bold text-[#A3EA2A] tabular-nums">
            +{hasDoublePoints ? pointsForCurrentLevel * 2 : pointsForCurrentLevel} Poin
          </span>
        </div>
      </section>
    </>
  );
}
