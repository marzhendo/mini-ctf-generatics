'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Maximize,
  Minimize,
  Users,
  BarChart3,
  Trophy,
  SlidersHorizontal,
  Eye,
  EyeOff,
} from 'lucide-react';
import { EventStatus } from '@/lib/types';
import { sound } from '@/lib/audio';

interface ProjectorHeaderProps {
  totalOperators: number;
  eventStatus: EventStatus;
  isCleanMode: boolean;
  onToggleCleanMode: () => void;
  onOpenAnalysis?: () => void;
}

const STATUS_BADGE_MAP: Record<
  EventStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  RUNNING: {
    label: 'Berlangsung',
    dotClass: 'bg-[#A3EA2A]',
    badgeClass: 'bg-[#A3EA2A]/15 text-[#A3EA2A] border-[#A3EA2A]/35',
  },
  PAUSED: {
    label: 'Dijeda',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  },
  STOPPED: {
    label: 'Selesai',
    dotClass: 'bg-rose-400',
    badgeClass: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
  },
  WAITING: {
    label: 'Ruang Tunggu',
    dotClass: 'bg-[#0BC2CF]',
    badgeClass: 'bg-[#0BC2CF]/15 text-[#0BC2CF] border-[#0BC2CF]/35',
  },
};

export function ProjectorHeader({
  totalOperators,
  eventStatus,
  isCleanMode,
  onToggleCleanMode,
  onOpenAnalysis,
}: ProjectorHeaderProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    sound.playBeep(900, 0.04);
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const statusMeta = STATUS_BADGE_MAP[eventStatus] || STATUS_BADGE_MAP.WAITING;

  return (
    <header className="flex flex-wrap justify-between items-center gap-3 w-full px-4 lg:px-6 py-2.5 border-b border-white/10 bg-[#161E2D] z-40 shrink-0">
      {/* Left: Brand Identity + Live Status */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1D273B] border border-white/10 shrink-0">
          <Image
            src="/img/assets/hmif-logo.png"
            alt="Logo HMIF"
            width={18}
            height={18}
            className="object-contain"
          />
          <div className="w-px h-3.5 bg-white/15" />
          <Image
            src="/img/assets/tdi-logo.png"
            alt="Logo TDI"
            width={18}
            height={18}
            className="object-contain"
          />
        </div>

        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-white text-sm font-extrabold tracking-tight truncate">
              Mini CTF Generatics
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap shrink-0 ${statusMeta.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} aria-hidden="true" />
              <span>{statusMeta.label}</span>
            </span>
          </div>
          <span className="text-slate-400 text-[11px] hidden md:inline">
            Layar Panggung Proyektor • TDI HMIF
          </span>
        </div>
      </div>

      {/* Center: Mode Navigation Links */}
      <nav
        aria-label="Navigasi Panitia"
        className="hidden xl:flex items-center gap-1 p-1 rounded-xl bg-[#111827] border border-white/10"
      >
        <span
          aria-current="page"
          className="px-3 py-1.5 rounded-lg bg-[#24314A] text-white text-xs font-bold"
        >
          Layar Proyektor
        </span>
        <Link
          href="/admin/manage"
          className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 text-xs font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
          <span>Panel Kontrol</span>
        </Link>
        <Link
          href="/history"
          className="px-3 py-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 text-xs font-semibold flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>Riwayat Juara</span>
        </Link>
      </nav>

      {/* Right: Stage Actions */}
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-2 bg-[#111827] px-3 py-2 rounded-xl border border-white/10 text-xs min-h-[40px]">
          <Users className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
          <span className="font-mono text-white font-bold tabular-nums">{totalOperators}</span>
          <span className="text-slate-400">Peserta</span>
        </div>

        <Link
          href="/admin/manage"
          className="xl:hidden border border-white/15 bg-[#1D273B] hover:bg-[#24314A] text-white text-xs px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
          title="Buka Panel Kontrol Panitia"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
          <span className="hidden md:inline">Panel Kontrol</span>
        </Link>

        <Link
          href="/history"
          className="xl:hidden border border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-amber-400"
          title="Buka Halaman Riwayat Juara"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span className="hidden md:inline">Riwayat</span>
        </Link>

        {onOpenAnalysis && (
          <button
            type="button"
            onClick={() => {
              sound.playBeep(950, 0.04);
              onOpenAnalysis();
            }}
            className="border border-[#0BC2CF]/40 bg-[#0BC2CF]/15 hover:bg-[#0BC2CF]/25 text-[#0BC2CF] text-xs px-3 py-2 rounded-xl font-bold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
            title="Buka Analisis Jawaban"
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Analisis Soal</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            sound.playBeep(850, 0.03);
            onToggleCleanMode();
          }}
          className={`border text-xs px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF] ${
            isCleanMode
              ? 'border-[#0BC2CF]/50 bg-[#0BC2CF]/20 text-[#0BC2CF]'
              : 'border-white/15 bg-[#1D273B] hover:bg-[#24314A] text-slate-200'
          }`}
          title="Sembunyikan bar kontrol bawah agar layar proyektor lebih lega (Shortcut: C)"
        >
          {isCleanMode ? (
            <>
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Tampilkan Kontrol</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Mode Bersih</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="border border-white/15 bg-[#1D273B] hover:bg-[#24314A] text-slate-200 text-xs px-3 py-2 rounded-xl font-semibold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform focus-visible:outline-2 focus-visible:outline-[#0BC2CF]"
          title="Layar Penuh (Shortcut: F)"
        >
          {isFullscreen ? (
            <>
              <Minimize className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar Penuh</span>
            </>
          ) : (
            <>
              <Maximize className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Layar Penuh</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
