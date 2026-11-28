'use client';

import React, { useEffect, useState } from 'react';
import { Lock, Snowflake } from 'lucide-react';
import { sound } from '@/lib/audio';

interface CryoLockoutOverlayProps {
  frozenUntil: string;
  attackerName?: string;
  onThawed: () => void;
}

export function CryoLockoutOverlay({
  frozenUntil,
  attackerName = 'Peserta lain',
  onThawed,
}: CryoLockoutOverlayProps) {
  const [secondsLeft, setSecondsLeft] = useState(15);
  const totalDuration = 15;

  useEffect(() => {
    sound.playFreezeShatter();

    const calculateRemaining = () => {
      const now = Date.now();
      const target = new Date(frozenUntil).getTime();
      return Math.max(0, Math.ceil((target - now) / 1000));
    };

    const initial = calculateRemaining();
    setSecondsLeft(initial > 0 ? initial : 15);

    const interval = setInterval(() => {
      const remaining = calculateRemaining();
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        sound.playBeep(1200, 0.1);
        onThawed();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [frozenUntil, onThawed]);

  const percentage = Math.max(0, Math.min(100, ((totalDuration - secondsLeft) / totalDuration) * 100));
  const circumference = 2 * Math.PI * 58;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1120]/90 select-none">
      <div className="dev-card bg-[#1D273B] border-[#0BC2CF]/50 w-full max-w-[380px] p-6 text-center shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5 text-xs">
          <span className="flex items-center gap-1.5 text-[#0BC2CF] font-bold">
            <Snowflake className="w-4 h-4" />
            <span>Layar Dibekukan</span>
          </span>
          <span className="font-mono text-slate-400">15 Detik</span>
        </div>

        <div className="relative w-36 h-36 mx-auto flex items-center justify-center py-2">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="72"
              cy="72"
              r="58"
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="6"
              fill="transparent"
            />
            <circle
              cx="72"
              cy="72"
              r="58"
              stroke="#0BC2CF"
              strokeWidth="6"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-linear"
            />
          </svg>

          <div className="absolute flex flex-col items-center justify-center">
            <Lock className="w-5 h-5 text-[#0BC2CF] mb-1" />
            <span className="font-mono text-2xl font-extrabold text-white tabular-nums">
              {secondsLeft}s
            </span>
            <span className="text-[11px] text-slate-400">tersisa</span>
          </div>
        </div>

        <div>
          <h3 className="text-base font-extrabold text-white">
            Layar Terkunci Sementara
          </h3>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            <strong>{attackerName}</strong> memakai kartu Beku pada layarmu. Tunggu hitungan selesai untuk lanjut menjawab.
          </p>
        </div>
      </div>
    </div>
  );
}
