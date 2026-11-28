'use client';

import React, { useState, useEffect } from 'react';
import { AlertTriangle, ArrowRight, X, Loader2, Check } from 'lucide-react';
import { sound } from '@/lib/audio';

interface FlagInputSectionProps {
  onSubmit: (flag: string) => Promise<void>;
  isSubmitting: boolean;
  isFrozen: boolean;
  isMultipleChoice?: boolean;
  options?: string[];
}

const OPTION_STYLES = [
  {
    badgeBg: '#F59E0B',
    badgeText: '#1F1200',
    activeBorder: '#F59E0B',
  },
  {
    badgeBg: '#0BC2CF',
    badgeText: '#06282E',
    activeBorder: '#0BC2CF',
  },
  {
    badgeBg: '#A3EA2A',
    badgeText: '#111827',
    activeBorder: '#A3EA2A',
  },
  {
    badgeBg: '#FB7185',
    badgeText: '#2A0810',
    activeBorder: '#FB7185',
  },
];

export function FlagInputSection({
  onSubmit,
  isSubmitting,
  isFrozen,
  isMultipleChoice = false,
  options = [],
}: FlagInputSectionProps) {
  const [flagInput, setFlagInput] = useState('');
  const [shake, setShake] = useState(false);

  // Clear selection whenever question options change
  useEffect(() => {
    setFlagInput('');
  }, [options]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting || isFrozen) return;

    const trimmed = flagInput.trim();
    if (!trimmed) {
      sound.playError();
      setShake(true);
      setTimeout(() => setShake(false), 350);
      return;
    }

    sound.playBeep(1200, 0.05);
    await onSubmit(trimmed);
  };

  const handleClear = () => {
    sound.playBeep(700, 0.03);
    setFlagInput('');
  };

  return (
    <section className="dev-card p-4 space-y-3.5 shadow-xl">
      {/* One-Shot Warning */}
      <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/25 text-amber-200">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
        <span className="text-xs leading-snug">
          <strong className="text-amber-300">1 Kali Kesempatan:</strong> Pastikan pilihanmu sudah tepat sebelum menekan Kirim Jawaban.
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {isMultipleChoice && options.length > 0 ? (
          <div
            className={`space-y-2.5 ${
              shake ? 't-input-shake rounded-xl ring-2 ring-rose-500 p-1' : ''
            }`}
          >
            <span className="text-xs font-bold text-slate-300 block">
              Pilih salah satu jawaban:
            </span>
            <div className="grid grid-cols-1 gap-2.5">
              {options.map((opt, idx) => {
                const optionLetter = opt.trim().charAt(0).toUpperCase();
                const optionLabel = opt.replace(/^[A-D]\.\s*/i, '');
                const isSelected = flagInput.toUpperCase() === optionLetter;
                const theme = OPTION_STYLES[idx % OPTION_STYLES.length];

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isSubmitting || isFrozen}
                    onClick={() => {
                      sound.playBeep(1000, 0.03);
                      setFlagInput(optionLetter);
                    }}
                    className={`w-full text-left p-3 rounded-xl border-2 flex items-center gap-3 min-h-[52px] transition-transform active:scale-[0.98] disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#24314A] text-white'
                        : 'bg-[#161E2D] border-white/10 text-slate-200'
                    }`}
                    style={
                      isSelected
                        ? { borderColor: theme.activeBorder }
                        : undefined
                    }
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-sm font-extrabold shrink-0"
                      style={{
                        backgroundColor: theme.badgeBg,
                        color: theme.badgeText,
                      }}
                    >
                      {optionLetter}
                    </span>

                    <span className="text-sm font-semibold flex-1 leading-snug">
                      {optionLabel}
                    </span>

                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-[#A3EA2A] text-[#111827] flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className={`relative flex items-center ${
              shake ? 't-input-shake rounded-xl ring-2 ring-rose-500' : ''
            }`}
          >
            <input
              type="text"
              value={flagInput}
              onChange={(e) => setFlagInput(e.target.value.toUpperCase())}
              disabled={isSubmitting || isFrozen}
              placeholder="Ketik jawaban singkatmu..."
              className="w-full bg-[#111827] text-white placeholder:text-slate-500 font-mono text-base font-bold px-4 py-3.5 pr-11 rounded-xl border-2 border-white/15 focus:border-[#0BC2CF] focus:outline-none uppercase tracking-wider disabled:opacity-50"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="send"
            />

            {flagInput && !isSubmitting && !isFrozen && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2.5 text-slate-400 hover:text-white p-2 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Hapus teks jawaban"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Confirm Submission Button */}
        <button
          type="submit"
          disabled={isSubmitting || isFrozen || !flagInput.trim()}
          className="w-full arcade-btn-lime py-3.5 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#111827]" />
              <span>Memeriksa Jawaban...</span>
            </>
          ) : (
            <>
              <span>Kirim Jawaban</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </section>
  );
}
