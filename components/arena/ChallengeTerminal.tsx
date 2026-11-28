'use client';

import React, { useState } from 'react';
import { Copy, Check, ChevronDown, HelpCircle } from 'lucide-react';
import { Challenge } from '@/lib/types';
import { sound } from '@/lib/audio';

interface ChallengeTerminalProps {
  challenge: Challenge;
}

export function ChallengeTerminal({ challenge }: ChallengeTerminalProps) {
  const [copied, setCopied] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const extractedQuoteMatch = challenge.question_text.match(/"([^"]+)"/);
  const hasSnippet = Boolean(
    challenge.question_type !== 'MULTIPLE_CHOICE' && extractedQuoteMatch?.[1]
  );
  const snippet = extractedQuoteMatch?.[1] || '';

  const handleCopy = () => {
    sound.playBeep(1100, 0.05);
    navigator.clipboard
      .writeText(hasSnippet ? snippet : challenge.question_text)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  const categoryLabel = challenge.category || 'Pengetahuan IT & Umum';
  const hintText = challenge.hint || 'Baca pertanyaan dengan teliti sebelum mengirim jawaban.';
  const isMultipleChoice = challenge.question_type === 'MULTIPLE_CHOICE';

  return (
    <article
      key={challenge.level}
      className="rounded-2xl bg-white text-[#111827] overflow-hidden shadow-xl animate-terminal-enter border border-slate-200"
    >
      {/* Question Header Strip */}
      <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-[#111827] text-white font-mono text-xs font-bold shrink-0">
            Soal {challenge.level < 10 ? `0${challenge.level}` : challenge.level}
          </span>
          <span className="text-xs font-semibold text-slate-600 truncate">
            {categoryLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-colors shrink-0 min-h-[36px] ${
            copied
              ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
              : 'bg-white border-slate-300 text-slate-700'
          }`}
          title="Salin teks soal"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              <span>Disalin</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Salin</span>
            </>
          )}
        </button>
      </div>

      {/* Question Prompt Body */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
          <span>{isMultipleChoice ? 'Pilihan Ganda' : 'Jawaban Singkat'}</span>
          <span className="font-mono text-emerald-700">+{challenge.points} Poin</span>
        </div>

        <p className="text-sm sm:text-base text-[#111827] font-semibold leading-relaxed text-pretty">
          {challenge.question_text}
        </p>

        {/* Extracted Cipher / Clue Snippet (if applicable) */}
        {hasSnippet && (
          <div className="p-3 rounded-xl bg-slate-900 text-[#A3EA2A] font-mono text-sm break-all select-all">
            {snippet}
          </div>
        )}
      </div>

      {/* Collapsible Hint Bar (ZEP style) */}
      <div className="border-t border-slate-200 bg-slate-50">
        <button
          type="button"
          onClick={() => {
            sound.playBeep(800, 0.04);
            setShowHint(!showHint);
          }}
          className="w-full px-4 py-3 flex items-center justify-between text-left min-h-[44px]"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <HelpCircle className="w-4 h-4 text-amber-600" />
            <span>{showHint ? 'Tutup Petunjuk' : 'Lihat Petunjuk Soal'}</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform duration-150 ${
              showHint ? 'rotate-180 text-amber-700' : ''
            }`}
          />
        </button>

        {showHint && (
          <div className="px-4 pb-3.5 pt-1 border-t border-amber-200 bg-amber-50">
            <p className="text-xs text-amber-950 font-medium leading-relaxed">
              {hintText}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
