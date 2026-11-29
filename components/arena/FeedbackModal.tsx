'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle, ArrowRight, Zap, Flame } from 'lucide-react';
import { sound } from '@/lib/audio';

interface FeedbackModalProps {
  isOpen: boolean;
  isCorrect: boolean;
  pointsAwarded: number;
  currentLevel: number;
  hasDoublePoints?: boolean;
  streakCount?: number;
  streakMultiplier?: number;
  onAdvance: () => void;
}

export function FeedbackModal({
  isOpen,
  isCorrect,
  pointsAwarded,
  currentLevel,
  hasDoublePoints = false,
  streakCount = 0,
  streakMultiplier = 1,
  onAdvance,
}: FeedbackModalProps) {
  const [secondsRemaining, setSecondsRemaining] = useState(4);
  const onAdvanceRef = useRef(onAdvance);
  const hasPlayedAudioRef = useRef(false);

  useEffect(() => {
    onAdvanceRef.current = onAdvance;
  }, [onAdvance]);

  useEffect(() => {
    if (!isOpen) {
      hasPlayedAudioRef.current = false;
      return;
    }

    if (!hasPlayedAudioRef.current) {
      hasPlayedAudioRef.current = true;
      if (isCorrect) {
        sound.playSuccess();
      } else {
        sound.playError();
      }
    }

    if (isCorrect) {
      setSecondsRemaining(4);

      const interval = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            onAdvanceRef.current();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [isOpen, isCorrect]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onAdvanceRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const nextLevel = currentLevel + 1;
  const isFinalNode = currentLevel >= 10;
  const hasStreakBonus = isCorrect && streakCount >= 4 && streakMultiplier > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-[400px]">
        {isCorrect ? (
          <div className="dev-card bg-[#1D273B] border-[#A3EA2A]/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#A3EA2A]/15 text-[#A3EA2A] text-xs font-bold">
                Soal {currentLevel} Benar
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {secondsRemaining} dtk
              </span>
            </div>

            <div className="flex flex-col items-center text-center pt-1">
              <div className="w-14 h-14 rounded-2xl bg-[#A3EA2A]/15 border border-[#A3EA2A]/40 flex items-center justify-center mb-3">
                <CheckCircle2 className="w-8 h-8 text-[#A3EA2A]" />
              </div>
              <h2 className="text-xl font-extrabold text-white">
                Jawaban Benar!
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Poin langsung ditambahkan ke skormu.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111827] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-base font-extrabold text-[#A3EA2A] font-mono tabular-nums">
                  +{pointsAwarded} Poin
                </span>
                {hasDoublePoints && (
                  <span className="px-2 py-0.5 bg-amber-400 text-[#111827] text-xs font-extrabold rounded-md flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    <span>Poin 2x</span>
                  </span>
                )}
              </div>

              {hasStreakBonus && (
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-amber-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>{streakCount}x Benar Beruntun</span>
                  </span>
                  <span className="px-2 py-0.5 bg-amber-500/20 rounded text-amber-200">
                    +{streakMultiplier === 1.25 ? '25%' : '50%'} Bonus
                  </span>
                </div>
              )}
            </div>

            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#A3EA2A] h-full rounded-full transition-all duration-1000"
                style={{ width: `${(secondsRemaining / 4) * 100}%` }}
              />
            </div>

            <button
              type="button"
              onClick={onAdvance}
              className="w-full arcade-btn-lime py-3 px-4 text-sm flex items-center justify-center gap-2"
            >
              <span>{isFinalNode ? 'Lihat Hasil Akhir' : `Lanjut ke Soal ${nextLevel}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="dev-card bg-[#1D273B] border-rose-500/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 text-xs font-bold">
                Soal {currentLevel} Lewat
              </span>
              <span className="text-xs text-slate-400">1 Kesempatan</span>
            </div>

            <div className="flex flex-col items-center text-center pt-1">
              <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mb-3">
                <XCircle className="w-8 h-8 text-rose-400" />
              </div>
              <h2 className="text-xl font-extrabold text-white">
                Jawaban Kurang Tepat
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Poin untuk soal ini +0. Ayo kejar poin di soal berikutnya.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#111827] border border-white/10 text-xs text-slate-300 leading-relaxed">
              Karena tiap soal cuma bisa dijawab satu kali, kamu langsung berlanjut ke soal selanjutnya.
            </div>

            <button
              type="button"
              onClick={onAdvance}
              className="w-full arcade-btn-slate py-3 px-4 text-sm flex items-center justify-center gap-2"
            >
              <span>{isFinalNode ? 'Lihat Hasil Akhir' : `Lanjut ke Soal ${nextLevel}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
