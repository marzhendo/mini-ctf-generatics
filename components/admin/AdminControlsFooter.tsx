'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Pause,
  Play,
  Trophy,
  Loader2,
  RefreshCw,
  BarChart3,
  Volume2,
  VolumeX,
  SlidersHorizontal,
} from 'lucide-react';
import { triggerAirDrop } from '@/app/actions/triggerAirDrop';
import { sound } from '@/lib/audio';
import confetti from 'canvas-confetti';

interface AdminControlsFooterProps {
  isTimerPaused: boolean;
  onTogglePauseTimer: () => void;
  onRevealWinners: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onOpenAnalysis?: () => void;
}

export function AdminControlsFooter({
  isTimerPaused,
  onTogglePauseTimer,
  onRevealWinners,
  onRefresh,
  isRefreshing = false,
  onOpenAnalysis,
}: AdminControlsFooterProps) {
  const [isTriggeringDrop, setIsTriggeringDrop] = useState(false);
  const [isSoundMuted, setIsSoundMuted] = useState(() => sound.isMuted());

  const handleToggleSound = () => {
    const muted = sound.toggleMute();
    setIsSoundMuted(muted);
    if (!muted) {
      sound.playBeep(1000, 0.05);
    }
  };

  const handleAirDropClick = async () => {
    if (isTriggeringDrop) return;
    setIsTriggeringDrop(true);
    sound.playAirDropAlert();

    try {
      const res = await triggerAirDrop();
      if (!res.success) {
        alert(res.error || 'Gagal meluncurkan Kotak Bonus.');
      }
    } catch {
      alert('Gagal menghubungi server.');
    } finally {
      setIsTriggeringDrop(false);
    }
  };

  const handleEndMatch = () => {
    sound.playSuccess();
    try {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#ffd700', '#A3EA2A', '#0BC2CF', '#ffffff'],
      });
    } catch {}
    onRevealWinners();
  };

  return (
    <footer className="w-full z-40 flex flex-wrap justify-between items-center gap-2.5 px-4 lg:px-6 py-2.5 border-t border-white/10 bg-[#161E2D] shrink-0">
      {/* Left Navigation Shortcuts */}
      <div className="flex items-center gap-2">
        <Link
          href="/admin/manage"
          className="px-3 py-2 rounded-xl bg-[#1D273B] hover:bg-[#24314A] border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
          <span>Panel Kontrol &amp; Soal</span>
        </Link>
        <Link
          href="/history"
          className="hidden sm:inline-flex px-3 py-2 rounded-xl bg-[#111827] hover:bg-[#1D273B] border border-white/10 text-xs font-semibold text-slate-200 items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Riwayat Juara</span>
        </Link>
      </div>

      {/* Right Stage Action Controls */}
      <div className="flex items-center gap-2 flex-wrap justify-end">
        {onRefresh && (
          <button
            type="button"
            onClick={() => {
              sound.playBeep(900, 0.03);
              onRefresh();
            }}
            disabled={isRefreshing}
            className="border border-white/15 bg-[#1D273B] hover:bg-[#24314A] text-slate-200 text-xs px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 min-h-[40px] disabled:opacity-50 active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
            title="Segarkan klasemen sekarang"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#0BC2CF]' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleSound}
          className={`border text-xs px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF] ${
            isSoundMuted
              ? 'border-rose-500/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
              : 'border-white/15 bg-[#1D273B] hover:bg-[#24314A] text-slate-200'
          }`}
          title={isSoundMuted ? 'Suara nonaktif (Klik untuk aktifkan)' : 'Suara aktif (Klik untuk bisukan)'}
        >
          {isSoundMuted ? (
            <>
              <VolumeX className="w-3.5 h-3.5 text-rose-300" aria-hidden="true" />
              <span className="hidden md:inline">Bisukan</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-[#A3EA2A]" aria-hidden="true" />
              <span className="hidden md:inline">Audio Aktif</span>
            </>
          )}
        </button>

        {onOpenAnalysis && (
          <button
            type="button"
            onClick={() => {
              sound.playBeep(950, 0.04);
              onOpenAnalysis();
            }}
            className="border border-[#0BC2CF]/40 bg-[#0BC2CF]/15 hover:bg-[#0BC2CF]/25 text-[#0BC2CF] text-xs px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
            title="Buka Analisis Soal"
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Analisis</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleAirDropClick}
          disabled={isTriggeringDrop}
          className="arcade-btn-amber px-3.5 py-2 text-xs flex items-center gap-1.5 min-h-[40px] disabled:opacity-50"
        >
          {isTriggeringDrop ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Package className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>Luncurkan Kotak Bonus</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playBeep(1000, 0.04);
            onTogglePauseTimer();
          }}
          className="arcade-btn-slate px-3.5 py-2 text-xs flex items-center gap-1.5 min-h-[40px]"
        >
          {isTimerPaused ? (
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          ) : (
            <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          )}
          <span>{isTimerPaused ? 'Lanjutkan Timer' : 'Jeda Timer'}</span>
        </button>

        <button
          type="button"
          onClick={handleEndMatch}
          className="arcade-btn-lime px-4 py-2 text-xs flex items-center gap-1.5 min-h-[40px]"
        >
          <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Umumkan Pemenang</span>
        </button>
      </div>
    </footer>
  );
}
