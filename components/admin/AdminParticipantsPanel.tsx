'use client';

import React, { useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Minus,
  Snowflake,
  Trash2,
  Loader2,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { LeaderboardUser } from '@/lib/types';
import {
  adjustParticipantScore,
  unfreezeParticipant,
  kickParticipant,
} from '@/app/actions/manageParticipants';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { sound } from '@/lib/audio';

interface AdminParticipantsPanelProps {
  users: LeaderboardUser[];
  onRefresh: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

type ParticipantFilter = 'ALL' | 'ACTIVE' | 'FINISHED' | 'FROZEN';

export function AdminParticipantsPanel({
  users,
  onRefresh,
  onNotify,
}: AdminParticipantsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ParticipantFilter>('ALL');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !searchQuery.trim() || u.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'ACTIVE') return !u.isFinished;
    if (filter === 'FINISHED') return u.isFinished;
    if (filter === 'FROZEN') return Boolean(u.isFrozen);
    return true;
  });

  const handleAdjustScore = async (user: LeaderboardUser, delta: number) => {
    if (busyUserId) return;
    setBusyUserId(user.id);
    sound.playBeep(delta > 0 ? 1050 : 750, 0.04);

    const res = await adjustParticipantScore({
      userId: user.id,
      delta,
      reason: 'Penyesuaian panitia',
    });
    if (res.success) {
      onNotify(
        `Skor ${user.name} diperbarui (${delta > 0 ? `+${delta}` : delta} Poin → ${res.newScore?.toLocaleString()} Poin).`
      );
      await onRefresh();
    } else {
      onNotify(res.error || 'Gagal menyesuaikan poin.');
    }
    setBusyUserId(null);
  };

  const handleUnfreeze = async (user: LeaderboardUser) => {
    if (busyUserId) return;
    setBusyUserId(user.id);
    sound.playBeep(950, 0.04);
    const res = await unfreezeParticipant(user.id);
    if (res.success) {
      onNotify(`Layar ${user.name} dicairkan dari efek Beku.`);
      await onRefresh();
    } else {
      onNotify(res.error || 'Gagal mencairkan peserta.');
    }
    setBusyUserId(null);
  };

  const handleKick = async (user: LeaderboardUser) => {
    if (busyUserId) return;
    if (
      !window.confirm(
        `Keluarkan peserta "${user.name}" dari pertandingan ini? Seluruh skor dan jawabannya pada sesi aktif akan dihapus.`
      )
    ) {
      return;
    }

    setBusyUserId(user.id);
    sound.playError();
    const res = await kickParticipant(user.id);
    if (res.success) {
      onNotify(`Peserta "${user.name}" telah dikeluarkan dari sesi aktif.`);
      await onRefresh();
    } else {
      onNotify(res.error || 'Gagal mengeluarkan peserta.');
    }
    setBusyUserId(null);
  };

  const activeCount = users.filter((u) => !u.isFinished).length;
  const finishedCount = users.filter((u) => u.isFinished).length;
  const frozenCount = users.filter((u) => u.isFrozen).length;

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">
            Daftar Peserta Aktif ({users.length})
          </h2>
          <p className="text-xs text-slate-400">
            Pantau progres setiap peserta secara langsung, cairkan efek beku, sesuaikan poin, atau keluarkan nama yang tidak sesuai.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama peserta..."
              aria-label="Cari nama peserta"
              className="bg-[#161E2D] border border-white/15 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#0BC2CF] focus:outline-none min-h-[42px]"
            />
          </div>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'ALL', label: `Semua (${users.length})` },
            { id: 'ACTIVE', label: `Sedang Main (${activeCount})` },
            { id: 'FINISHED', label: `Tuntas 10/10 (${finishedCount})` },
            { id: 'FROZEN', label: `Dibekukan (${frozenCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors min-h-[38px] active:scale-[0.96] ${
              filter === tab.id
                ? 'bg-[#24314A] border-[#0BC2CF]/50 text-white'
                : 'bg-[#161E2D] border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table Container */}
      <div className="dev-card bg-[#161E2D] border-white/15 p-0 overflow-x-auto">
        {users.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-1.5">
            <Users className="w-7 h-7 text-slate-500 mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-200">
              Belum ada peserta terdaftar di sesi ini.
            </p>
            <p className="text-xs text-slate-400">
              Peserta yang mendaftar di halaman utama akan langsung muncul di tabel ini.
            </p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-slate-400">
            Tidak ada peserta yang cocok dengan filter atau kata kunci pencarian.
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#1D273B] text-slate-300 font-bold">
                <th className="py-3 px-4">No</th>
                <th className="py-3 px-4">Peserta</th>
                <th className="py-3 px-4">Progres</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Skor</th>
                <th className="py-3 px-4 text-right">Tindakan Panitia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredUsers.map((u) => {
                const solvedCount = (u.nodeMatrix || []).filter(Boolean).length;
                const isBusy = busyUserId === u.id;

                return (
                  <tr key={u.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-300 tabular-nums">
                      #{u.rank || '-'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <ChibiAvatar avatarId={u.avatar_id} bgColor={u.avatar_color} size={32} />
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            <span>{u.name}</span>
                            {u.streak && u.streak >= 3 ? (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center gap-0.5 tabular-nums">
                                <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                                <span>{u.streak}x</span>
                              </span>
                            ) : null}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                            {solvedCount} benar dari {Math.min(10, Math.max(0, u.current_level - 1))} dijawab
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 10 }).map((_, idx) => {
                          const lvl = idx + 1;
                          const isSolved = (u.nodeMatrix || [])[idx] ?? false;
                          const isActive = u.current_level === lvl && !u.isFinished;
                          const isWrong = u.current_level > lvl && !isSolved;
                          let cls = 'bg-white/10';
                          if (isSolved) cls = 'bg-[#A3EA2A]';
                          else if (isWrong) cls = 'bg-rose-500/75';
                          else if (isActive) cls = 'bg-[#0BC2CF]';
                          return <span key={lvl} className={`h-2.5 w-2 rounded-sm ${cls}`} />;
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {u.isFinished ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#A3EA2A]/15 text-[#A3EA2A] font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          <span>Selesai</span>
                        </span>
                      ) : u.isFrozen ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0BC2CF]/20 text-[#0BC2CF] font-bold text-[11px]">
                          <Snowflake className="w-3 h-3" aria-hidden="true" />
                          <span>{u.statusText}</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-slate-200 font-semibold text-[11px]">
                          {u.statusText}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-extrabold text-amber-300 tabular-nums">
                      {u.score.toLocaleString()} Poin
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {u.isFrozen && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUnfreeze(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#0BC2CF]/15 border border-[#0BC2CF]/35 text-[#0BC2CF] hover:bg-[#0BC2CF]/25 text-[11px] font-bold flex items-center gap-1 min-h-[34px] active:scale-[0.96]"
                            title="Cairkan layar yang dibekukan"
                          >
                            <Snowflake className="w-3 h-3" aria-hidden="true" />
                            <span>Cairkan</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAdjustScore(u, 50)}
                          className="px-2 py-1.5 rounded-lg bg-[#A3EA2A]/15 border border-[#A3EA2A]/35 text-[#A3EA2A] hover:bg-[#A3EA2A]/25 font-mono font-bold text-[11px] flex items-center gap-0.5 min-h-[34px] active:scale-[0.96]"
                          title="Tambah +50 Poin"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                          <span>50</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || u.score === 0}
                          onClick={() => handleAdjustScore(u, -50)}
                          className="px-2 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-300 hover:bg-amber-500/25 font-mono font-bold text-[11px] flex items-center gap-0.5 min-h-[34px] disabled:opacity-40 active:scale-[0.96]"
                          title="Kurangi -50 Poin"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                          <span>50</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleKick(u)}
                          className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 hover:bg-rose-500/25 min-h-[34px] min-w-[34px] flex items-center justify-center active:scale-[0.96]"
                          title={`Keluarkan ${u.name}`}
                          aria-label={`Keluarkan ${u.name}`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
