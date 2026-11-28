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
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92vw] animate-terminal-enter">
      <div className="p-4 rounded-2xl bg-[#1D273B] border-2 border-amber-400 shadow-2xl flex items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0">
            <Flame className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-400 text-[#111827] text-xs font-extrabold">
                {alert.streakCount}x Beruntun
              </span>
              <span className="text-xs font-bold text-[#A3EA2A]">
                +{alert.bonusPercent} Bonus Poin
              </span>
            </div>
            <p className="text-sm font-bold text-white mt-0.5">
              {alert.userName} menjawab {alert.streakCount} soal benar berturut-turut!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white"
          aria-label="Tutup pemberitahuan"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
