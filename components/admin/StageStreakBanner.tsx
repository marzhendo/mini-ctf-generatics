'use client';

import React, { useEffect } from 'react';
import { Flame, X } from 'lucide-react';

export interface StageStreakAlert {
  id: string;
  userName: string;
  streakCount: number;
  bonusPercent: string;
}

interface StageStreakBannerProps {
  alert: StageStreakAlert | null;
  onDismiss: () => void;
}

export function StageStreakBanner({ alert, onDismiss }: StageStreakBannerProps) {
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 4500);
    return () => clearTimeout(timer);
  }, [alert, onDismiss]);

  if (!alert) return null;

  return (
    <div className="fixed bottom-16 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-lg animate-terminal-enter p-3.5 sm:p-4 rounded-2xl bg-[#1D273B] border-2 border-amber-400 shadow-2xl flex items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
            <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-400 text-[#111827] text-xs font-extrabold tabular-nums">
                {alert.streakCount}x Beruntun
              </span>
              <span className="text-xs font-bold text-[#A3EA2A]">
                +{alert.bonusPercent} Bonus Poin
              </span>
            </div>
            <p className="text-xs sm:text-sm font-bold text-white mt-0.5 break-words">
              {alert.userName} menjawab {alert.streakCount} soal benar berturut-turut!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="p-2 rounded-lg text-slate-300 hover:text-white shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
          aria-label="Tutup pemberitahuan"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
