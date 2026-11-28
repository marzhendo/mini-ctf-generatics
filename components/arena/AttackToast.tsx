'use client';

import React, { useEffect } from 'react';
import { ShieldAlert, X, Flame } from 'lucide-react';

interface AttackToastProps {
  isOpen: boolean;
  attackerName: string;
  pointsDeducted?: number;
  skillType?: string;
  onClose: () => void;
}

export function AttackToast({
  isOpen,
  attackerName,
  pointsDeducted = 100,
  skillType = 'DEDUCT_POINTS',
  onClose,
}: AttackToastProps) {
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      onClose();
    }, 4500);

    return () => clearTimeout(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isSteal = skillType === 'STEAL_POINTS';

  return (
    <div className="fixed top-16 left-4 right-4 z-50 max-w-[428px] mx-auto animate-terminal-enter">
      <div className="dev-card bg-[#2A141B] border-rose-500/60 p-3.5 shadow-2xl flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300 shrink-0 mt-0.5">
            {isSteal ? (
              <Flame className="w-5 h-5" />
            ) : (
              <ShieldAlert className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-rose-200">
                Poin Terpotong
              </span>
              <span className="px-1.5 py-0.5 bg-rose-500/25 text-rose-200 font-mono text-[10px] font-bold rounded">
                -{pointsDeducted} Poin
              </span>
            </div>
            <p className="text-xs text-slate-200 mt-0.5 leading-snug">
              <strong className="text-white">{attackerName}</strong>{' '}
              {isSteal
                ? `mengambil ${pointsDeducted} poin dan menambahkannya ke skornya.`
                : `mengurangi ${pointsDeducted} poin dari skormu.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-300 hover:text-white p-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center shrink-0"
          aria-label="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
