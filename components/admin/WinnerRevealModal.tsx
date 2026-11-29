'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, Star, X, Medal, CheckCircle2, AlertTriangle } from 'lucide-react';
import { LeaderboardUser } from '@/lib/types';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { archiveCurrentMatch } from '@/app/actions/matchArchives';

interface WinnerRevealModalProps {
  isOpen: boolean;
  onClose: () => void;
  topUsers: LeaderboardUser[];
}

export function WinnerRevealModal({
  isOpen,
  onClose,
  topUsers,
}: WinnerRevealModalProps) {
  const [archiveStatus, setArchiveStatus] = useState<'idle' | 'saved' | 'migration_pending' | 'error'>('idle');

  useEffect(() => {
    if (!isOpen || topUsers.length === 0) return;

    let active = true;
    async function persistSnapshot() {
      const res = await archiveCurrentMatch();
      if (!active) return;
      if (res.migrationPending) {
        setArchiveStatus('migration_pending');
      } else if (res.success) {
        setArchiveStatus('saved');
      } else {
        setArchiveStatus('error');
      }
    }
    persistSnapshot();

    return () => {
      active = false;
    };
  }, [isOpen, topUsers.length]);

  if (!isOpen) return null;

  const first = topUsers[0] || null;
  const second = topUsers[1] || null;
  const third = topUsers[2] || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pengumuman Pemenang Mini CTF"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
    >
      <div className="w-full max-w-[700px] dev-card bg-[#1D273B] border-amber-400/40 rounded-2xl p-6 relative text-center space-y-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pengumuman"
          className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-extrabold">
            <Trophy className="w-4 h-4" />
            <span>Pengumuman Pemenang</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
            Juara Mini CTF Generatics
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Himpunan Mahasiswa Informatika (HMIF) • Divisi TDI
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-2">
          {/* Juara 2 */}
          <div className="p-4 rounded-xl bg-[#161E2D] border border-slate-300/30 text-center space-y-2.5 order-2 sm:order-1">
            <div className="flex justify-center">
              {second ? (
                <ChibiAvatar avatarId={second.avatar_id} bgColor={second.avatar_color} size={56} />
              ) : (
                <Medal className="w-9 h-9 text-slate-300" />
              )}
            </div>
            <div className="text-xs font-extrabold text-slate-300">Juara 2</div>
            <div className="text-base text-white font-bold truncate">
              {second ? second.name : 'Belum Ada'}
            </div>
            <div className="font-mono text-xl text-slate-100 font-extrabold tabular-nums">
              {second ? second.score.toLocaleString() : '0'}{' '}
              <span className="text-xs font-sans text-slate-400 font-normal">Poin</span>
            </div>
          </div>

          {/* Juara 1 */}
          <div className="p-5 rounded-xl bg-[#24314A] border-2 border-amber-400 text-center space-y-2.5 order-1 sm:order-2 sm:scale-105 shadow-xl">
            <div className="flex justify-center">
              {first ? (
                <ChibiAvatar avatarId={first.avatar_id} bgColor={first.avatar_color} size={68} animateHop />
              ) : (
                <Trophy className="w-10 h-10 text-amber-400" />
              )}
            </div>
            <div className="flex items-center justify-center gap-1 text-amber-300 text-xs font-extrabold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Juara 1</span>
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            </div>
            <div className="text-xl text-white font-extrabold truncate">
              {first ? first.name : 'Belum Ada'}
            </div>
            <div className="font-mono text-3xl text-amber-300 font-black tabular-nums">
              {first ? first.score.toLocaleString() : '0'}{' '}
              <span className="text-sm font-sans text-slate-300 font-normal">Poin</span>
            </div>
          </div>

          {/* Juara 3 */}
          <div className="p-4 rounded-xl bg-[#161E2D] border border-amber-600/40 text-center space-y-2.5 order-3">
            <div className="flex justify-center">
              {third ? (
                <ChibiAvatar avatarId={third.avatar_id} bgColor={third.avatar_color} size={56} />
              ) : (
                <Medal className="w-9 h-9 text-amber-500" />
              )}
            </div>
            <div className="text-xs font-extrabold text-amber-400">Juara 3</div>
            <div className="text-base text-white font-bold truncate">
              {third ? third.name : 'Belum Ada'}
            </div>
            <div className="font-mono text-xl text-amber-300 font-extrabold tabular-nums">
              {third ? third.score.toLocaleString() : '0'}{' '}
              <span className="text-xs font-sans text-slate-400 font-normal">Poin</span>
            </div>
          </div>
        </div>

        {archiveStatus === 'saved' && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-[#A3EA2A] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Klasemen &amp; juara otomatis tersimpan ke Riwayat Juara.</span>
          </div>
        )}
        {archiveStatus === 'migration_pending' && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-amber-300 font-semibold">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Tabel match_archives belum dibuat di Supabase — jalankan migrasi SQL agar arsip permanen tersimpan.</span>
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <Link
            href="/history"
            className="flex-1 arcade-btn-teal py-3 px-4 text-sm flex items-center justify-center gap-2"
          >
            <Trophy className="w-4 h-4" />
            <span>Buka Halaman Riwayat Juara</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 arcade-btn-lime py-3 px-4 text-sm"
          >
            Kembali ke Layar Panggung
          </button>
        </div>
      </div>
    </div>
  );
}
