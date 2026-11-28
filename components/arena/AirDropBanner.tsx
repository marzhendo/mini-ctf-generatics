'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Package, ChevronRight, Timer, Loader2 } from 'lucide-react';

interface AirDropBannerProps {
  onIntercept: () => void;
  onExpire?: () => void;
  title?: string;
  durationSeconds?: number;
  remainingQuota?: number;
  maxQuota?: number;
  isClaiming?: boolean;
}

export function AirDropBanner({
  onIntercept,
  onExpire,
  title = 'Kotak Bonus Tiba!',
  durationSeconds = 12,
  remainingQuota = 3,
  maxQuota = 3,
  isClaiming = false,
}: AirDropBannerProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationSeconds);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    const endTime = Date.now() + durationSeconds * 1000;

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = Math.ceil((endTime - now) / 1000);

      if (diff <= 0) {
        clearInterval(interval);
        setSecondsLeft(0);
        onExpireRef.current?.();
      } else {
        setSecondsLeft(diff);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [durationSeconds]);

  const percentage = Math.max(0, Math.min(100, (secondsLeft / durationSeconds) * 100));

  return (
    <aside
      onClick={isClaiming ? undefined : onIntercept}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !isClaiming) {
          e.preventDefault();
          onIntercept();
        }
      }}
      className="rounded-2xl bg-[#1D273B] border-2 border-amber-400 p-3.5 flex flex-col gap-2.5 cursor-pointer active:scale-[0.98] transition-transform shadow-xl"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 bg-amber-400/20 rounded-xl border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-amber-300 truncate">
              {title}
            </div>
            <div className="text-xs text-slate-200 font-semibold mt-0.5">
              Sisa kuota {remainingQuota}/{maxQuota} peserta tercepat
            </div>
          </div>
        </div>

        <div className="arcade-btn-amber px-3.5 py-2 text-xs flex items-center gap-1 shrink-0">
          {isClaiming ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Klaim...</span>
            </>
          ) : (
            <>
              <span>Ambil</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between items-center text-[11px] text-amber-200 font-semibold">
          <span className="flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-amber-400" />
            <span>Batas waktu klaim</span>
          </span>
          <span className="font-mono font-bold tabular-nums">{secondsLeft} detik</span>
        </div>
        <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-amber-400 h-full rounded-full transition-all duration-200 ease-linear"
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </aside>
  );
}
