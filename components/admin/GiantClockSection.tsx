'use client';

import React from 'react';
import { Pause, CheckCircle2, Users, TrendingUp, Award } from 'lucide-react';
import { EventStatus, LeaderboardUser } from '@/lib/types';

interface GiantClockSectionProps {
  secondsRemaining: number;
  isPaused?: boolean;
  eventStatus?: EventStatus;
  users?: LeaderboardUser[];
}

export function GiantClockSection({
  secondsRemaining,
  isPaused = false,
  eventStatus = 'WAITING',
  users = [],
}: GiantClockSectionProps) {
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const formattedMins = mins < 10 ? `0${mins}` : `${mins}`;
  const formattedSecs = secs < 10 ? `0${secs}` : `${secs}`;

  const isLowTime = eventStatus === 'RUNNING' && secondsRemaining <= 300 && secondsRemaining > 0;
  const isTimeUp = secondsRemaining === 0 && (eventStatus === 'STOPPED' || eventStatus === 'RUNNING');

  const totalCount = users.length;
  const finishedCount = users.filter((u) => u.isFinished).length;
  const completionRate = totalCount > 0 ? Math.round((finishedCount / totalCount) * 100) : 0;
  const avgScore =
    totalCount > 0
      ? Math.round(users.reduce((acc, u) => acc + (u.score || 0), 0) / totalCount)
      : 0;
  const topScore = totalCount > 0 ? users[0]?.score ?? 0 : 0;

  return (
    <section className="relative z-30 px-4 lg:px-6 py-2.5 bg-[#111827] border-b border-white/10 shrink-0">
      <div className="max-w-[1920px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Real Live Completion Telemetry */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#161E2D] border border-white/10">
            <Users className="w-4 h-4 text-[#0BC2CF]" aria-hidden="true" />
            <div className="text-xs">
              <span className="text-slate-400">Tuntas: </span>
              <strong className="font-mono text-white tabular-nums">
                {finishedCount}/{totalCount}
              </strong>
              <span className="text-[#0BC2CF] font-mono font-bold ml-1.5 tabular-nums">
                ({completionRate}%)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#161E2D] border border-white/10">
            <TrendingUp className="w-4 h-4 text-[#A3EA2A]" aria-hidden="true" />
            <div className="text-xs">
              <span className="text-slate-400">Rata-rata: </span>
              <strong className="font-mono text-[#A3EA2A] tabular-nums">
                {avgScore.toLocaleString()} Poin
              </strong>
            </div>
          </div>
        </div>

        {/* Center: High-Visibility Broadcast Scorebug Clock */}
        <div className="flex items-center gap-4 bg-[#1D273B] px-5 py-2 rounded-2xl border border-white/15">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-[#0BC2CF] font-bold">Sisa Waktu</div>
            <div className="text-[11px] text-slate-300">
              {eventStatus === 'WAITING'
                ? 'Menunggu Mulai'
                : eventStatus === 'STOPPED'
                ? 'Babak Selesai'
                : isPaused
                ? 'Dijeda Panitia'
                : isLowTime
                ? 'Menit Terakhir'
                : 'Berjalan'}
            </div>
          </div>

          <div className="h-8 w-px bg-white/10 hidden sm:block" />

          <div
            className={`text-3xl sm:text-4xl lg:text-[44px] leading-none font-extrabold tracking-wider flex items-center gap-1 font-mono tabular-nums ${
              isLowTime ? 'text-rose-300' : 'text-white'
            }`}
          >
            <span>{formattedMins}</span>
            <span className="text-[#0BC2CF]">:</span>
            <span>{formattedSecs}</span>
          </div>

          <div className="hidden sm:block pl-1">
            {eventStatus === 'WAITING' ? (
              <span className="px-2.5 py-1 bg-[#0BC2CF]/15 border border-[#0BC2CF]/35 text-[#0BC2CF] text-xs font-bold rounded-lg">
                Lobi Siap
              </span>
            ) : eventStatus === 'STOPPED' ? (
              <span className="px-2.5 py-1 bg-[#A3EA2A]/15 border border-[#A3EA2A]/40 text-[#A3EA2A] text-xs font-bold rounded-lg flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Selesai</span>
              </span>
            ) : isPaused ? (
              <span className="px-2.5 py-1 bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold rounded-lg flex items-center gap-1">
                <Pause className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>Dijeda</span>
              </span>
            ) : isTimeUp ? (
              <span className="px-2.5 py-1 bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold rounded-lg">
                Waktu Habis
              </span>
            ) : isLowTime ? (
              <span className="px-2.5 py-1 bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-bold rounded-lg">
                Hampir Habis
              </span>
            ) : (
              <span className="px-2.5 py-1 bg-[#A3EA2A]/15 border border-[#A3EA2A]/40 text-[#A3EA2A] text-xs font-bold rounded-lg">
                Berjalan
              </span>
            )}
          </div>
        </div>

        {/* Right: Top Score & Auto Sync */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#161E2D] border border-white/10">
            <Award className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <div className="text-xs">
              <span className="text-slate-400">Tertinggi: </span>
              <strong className="font-mono text-amber-300 tabular-nums">
                {topScore.toLocaleString()} Poin
              </strong>
            </div>
          </div>
          <span className="text-xs text-slate-400 font-medium hidden xl:inline">
            Sinkron otomatis
          </span>
        </div>
      </div>
    </section>
  );
}
