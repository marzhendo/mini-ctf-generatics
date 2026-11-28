'use client';

import React from 'react';
import { Pause, Clock } from 'lucide-react';

interface GiantClockSectionProps {
  secondsRemaining: number;
  isPaused?: boolean;
}

export function GiantClockSection({
  secondsRemaining,
  isPaused = false,
}: GiantClockSectionProps) {
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const formattedMins = mins < 10 ? `0${mins}` : `${mins}`;
  const formattedSecs = secs < 10 ? `0${secs}` : `${secs}`;

  const isLowTime = secondsRemaining <= 300 && secondsRemaining > 0;
  const isTimeUp = secondsRemaining === 0;

  return (
    <section className="relative z-30 px-5 py-2.5 bg-[#111827] border-b border-white/10 shrink-0">
      <div className="max-w-[1920px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-200">
          <Clock className="w-4 h-4 text-[#A3EA2A]" />
          <span>10 Soal Berurutan • Satu Kesempatan per Soal</span>
        </div>

        {/* High-Visibility Clock */}
        <div className="flex items-center gap-4 bg-[#1D273B] px-6 py-1.5 rounded-xl border border-white/15 shadow-md">
          <div className="text-right hidden sm:block">
            <div className="text-xs text-[#0BC2CF] font-bold">
              Sisa Waktu
            </div>
            <div className="text-[11px] text-slate-400">
              {isPaused ? 'Dijeda Panitia' : isLowTime ? 'Menit Terakhir' : 'Berjalan'}
            </div>
          </div>

          <div className="h-8 w-px bg-white/10 hidden sm:block" />

          <div className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-widest text-white flex items-center gap-1 font-mono tabular-nums">
            <span>{formattedMins}</span>
            <span className="text-[#0BC2CF]">:</span>
            <span>{formattedSecs}</span>
          </div>

          <div className="hidden sm:block pl-1">
            {isPaused ? (
              <span className="px-2.5 py-1 bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold rounded-lg flex items-center gap-1">
                <Pause className="w-3 h-3 fill-current" />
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

        <div className="hidden md:block text-xs text-slate-400 font-medium">
          Diperbarui otomatis
        </div>
      </div>
    </section>
  );
}
