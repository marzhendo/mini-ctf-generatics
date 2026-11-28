'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Maximize, Minimize, Users, BarChart3, Trophy } from 'lucide-react';
import { sound } from '@/lib/audio';

interface ProjectorHeaderProps {
  totalOperators: number;
  onOpenAnalysis?: () => void;
}

export function ProjectorHeader({ totalOperators, onOpenAnalysis }: ProjectorHeaderProps) {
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

  return (
    <header className="flex justify-between items-center w-full px-5 py-2.5 border-b border-white/10 bg-[#161E2D] z-40 shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1D273B] border border-white/10">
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

        <div className="flex flex-col">
          <span className="text-white text-sm font-extrabold tracking-tight">
            Mini CTF Generatics
          </span>
          <span className="text-slate-400 text-[11px] hidden md:inline">
            Papan Peringkat Panggung • TDI HMIF
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden sm:flex items-center gap-2 bg-[#111827] px-3 py-1.5 rounded-lg border border-white/10 text-xs">
          <Users className="w-3.5 h-3.5 text-[#0BC2CF]" />
          <span className="font-mono text-white font-bold tabular-nums">{totalOperators}</span>
          <span className="text-slate-400">Peserta</span>
        </div>

        <Link
          href="/history"
          className="border border-amber-400/30 bg-amber-500/10 text-amber-300 text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 min-h-[38px]"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden md:inline">Riwayat Juara</span>
        </Link>

        {onOpenAnalysis && (
          <button
            type="button"
            onClick={() => {
              sound.playBeep(950, 0.04);
              onOpenAnalysis();
            }}
            className="border border-[#0BC2CF]/40 bg-[#0BC2CF]/15 text-[#0BC2CF] text-xs px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 min-h-[38px]"
            title="Buka Analisis Soal"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Analisis Soal</span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleFullscreen}
          className="border border-white/15 bg-white/5 text-slate-200 text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 min-h-[38px]"
          title="Layar Penuh"
        >
          {isFullscreen ? (
            <>
              <Minimize className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar Penuh</span>
            </>
          ) : (
            <>
              <Maximize className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Layar Penuh</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
