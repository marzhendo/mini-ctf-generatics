'use client';

import React, { useRef, useEffect, useState } from 'react';
import { Table, Snowflake, Flame, ArrowUp, ArrowDown } from 'lucide-react';
import { LeaderboardUser } from '@/lib/types';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';

interface FieldRosterTableProps {
  users: LeaderboardUser[];
}

type RosterFilter = 'DEFAULT' | 'ALL' | 'ACTIVE' | 'FINISHED';

export function FieldRosterTable({ users }: FieldRosterTableProps) {
  const [filter, setFilter] = useState<RosterFilter>('DEFAULT');
  const prevRanksRef = useRef<Map<string, number>>(new Map());
  const [rankShifts, setRankShifts] = useState<Map<string, 'UP' | 'DOWN'>>(new Map());

  useEffect(() => {
    const shifts = new Map<string, 'UP' | 'DOWN'>();
    users.forEach((u) => {
      const prev = prevRanksRef.current.get(u.id);
      if (prev && u.rank) {
        if (u.rank < prev) shifts.set(u.id, 'UP');
        else if (u.rank > prev) shifts.set(u.id, 'DOWN');
      }
      if (u.rank) prevRanksRef.current.set(u.id, u.rank);
    });

    if (shifts.size > 0) {
      setRankShifts(shifts);
      const timer = setTimeout(() => setRankShifts(new Map()), 2500);
      return () => clearTimeout(timer);
    }
  }, [users]);

  const activeUsers = users.filter((u) => !u.isFinished);
  const finishedUsers = users.filter((u) => u.isFinished);

  let displayUsers = users;
  if (filter === 'DEFAULT') {
    displayUsers = users.length > 3 ? users.slice(3) : users;
  } else if (filter === 'ACTIVE') {
    displayUsers = activeUsers;
  } else if (filter === 'FINISHED') {
    displayUsers = finishedUsers;
  }

  return (
    <section className="col-span-12 lg:col-span-8 rounded-2xl border border-white/10 bg-[#161E2D] p-0 flex flex-col min-h-[260px] lg:min-h-0 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 bg-[#1D273B] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <Table className="text-[#0BC2CF] w-4 h-4" aria-hidden="true" />
          <span className="text-xs font-bold text-white">
            Peringkat Peserta{' '}
            <span className="text-slate-400 font-normal">
              ({users.length} Orang)
            </span>
          </span>

          {/* Stage Roster Filter Chips */}
          <div className="hidden sm:flex items-center gap-1 bg-[#111827] p-0.5 rounded-lg border border-white/10 ml-1">
            {(
              [
                { id: 'DEFAULT', label: users.length > 3 ? 'Posisi 4+' : 'Posisi 4+' },
                { id: 'ALL', label: `Semua (${users.length})` },
                { id: 'ACTIVE', label: `Aktif (${activeUsers.length})` },
                { id: 'FINISHED', label: `Selesai (${finishedUsers.length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  filter === item.id
                    ? 'bg-[#24314A] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4-State Matrix Legend */}
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#A3EA2A] rounded-sm inline-block" /> Benar
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-rose-500/75 rounded-sm inline-block" /> Lewat
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-[#0BC2CF] rounded-sm inline-block" /> Aktif
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-white/15 rounded-sm inline-block" /> Belum
          </span>
        </div>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-12 px-4 py-2 bg-[#111827] border-b border-white/10 text-slate-400 text-[11px] font-bold shrink-0">
        <div className="col-span-1">No</div>
        <div className="col-span-4">Peserta</div>
        <div className="col-span-3">Progres 10 Soal</div>
        <div className="col-span-2 text-right">Skor</div>
        <div className="col-span-2 text-right">Posisi</div>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/5">
        {users.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-1">
            <p className="text-slate-300 text-xs font-semibold">
              Belum ada peserta yang masuk ke lobi.
            </p>
            <p className="text-slate-500 text-[11px]">
              Bagikan alamat pendaftaran peserta supaya nama dan karakter Chibi langsung muncul di sini.
            </p>
          </div>
        ) : displayUsers.length === 0 ? (
          <div className="py-12 px-4 text-center text-slate-400 text-xs">
            Tidak ada peserta pada kategori filter ini.
          </div>
        ) : (
          displayUsers.map((u) => {
            const rankStr = u.rank ? (u.rank < 10 ? `#0${u.rank}` : `#${u.rank}`) : '#--';
            const nodeMatrix = u.nodeMatrix || [];
            const shift = rankShifts.get(u.id);

            return (
              <div
                key={u.id}
                className={`grid grid-cols-12 px-4 py-2 items-center transition-colors text-xs min-h-[48px] ${
                  shift === 'UP'
                    ? 'bg-[#A3EA2A]/10'
                    : shift === 'DOWN'
                    ? 'bg-rose-500/10'
                    : u.isFrozen
                    ? 'bg-[#0BC2CF]/10'
                    : ''
                }`}
              >
                <div className="col-span-1 font-mono text-slate-300 font-bold flex items-center gap-1 tabular-nums">
                  <span>{rankStr}</span>
                  {shift === 'UP' && <ArrowUp className="w-3.5 h-3.5 text-[#A3EA2A]" aria-hidden="true" />}
                  {shift === 'DOWN' && <ArrowDown className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />}
                </div>

                <div className="col-span-4 flex items-center gap-2 min-w-0 pr-2">
                  <ChibiAvatar avatarId={u.avatar_id} bgColor={u.avatar_color} size={28} />
                  <span className="text-xs text-white font-bold truncate">{u.name}</span>
                  {u.streak && u.streak >= 3 ? (
                    <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-bold rounded flex items-center gap-0.5 shrink-0 tabular-nums">
                      <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>{u.streak}x</span>
                    </span>
                  ) : null}
                  {u.isFrozen && (
                    <Snowflake className="w-3.5 h-3.5 text-[#0BC2CF] shrink-0" aria-label="Sedang dibekukan" />
                  )}
                  {u.has_double_points && (
                    <span className="px-1.5 py-0.5 bg-[#A3EA2A] text-[#111827] text-[10px] font-extrabold rounded shrink-0">
                      2x
                    </span>
                  )}
                </div>

                <div className="col-span-3 flex items-center gap-1">
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const lvl = idx + 1;
                    const isSolved = nodeMatrix[idx] ?? false;
                    const isActive = u.current_level === lvl && !u.isFinished;
                    const isSkippedWrong = u.current_level > lvl && !isSolved;

                    let bgClass = 'bg-white/10';
                    let stateLabel = 'Belum dikerjakan';
                    if (isSolved) {
                      bgClass = 'bg-[#A3EA2A]';
                      stateLabel = 'Benar';
                    } else if (isSkippedWrong) {
                      bgClass = 'bg-rose-500/75';
                      stateLabel = 'Salah / Lewat';
                    } else if (isActive) {
                      bgClass = 'bg-[#0BC2CF]';
                      stateLabel = 'Sedang dikerjakan';
                    }

                    return (
                      <span
                        key={lvl}
                        className={`h-3 w-2.5 sm:w-3 ${bgClass} rounded-sm`}
                        title={`Soal ${lvl}: ${stateLabel}`}
                      />
                    );
                  })}
                </div>

                <div className="col-span-2 text-right font-mono text-xs text-amber-300 font-bold tabular-nums">
                  <AnimatedCounter value={u.score} />
                </div>

                <div className="col-span-2 text-right">
                  {u.isFinished ? (
                    <span className="px-2 py-0.5 bg-[#A3EA2A]/15 text-[#A3EA2A] text-[11px] font-bold rounded-md">
                      Selesai
                    </span>
                  ) : u.isFrozen ? (
                    <span className="px-2 py-0.5 bg-[#0BC2CF]/20 text-[#0BC2CF] text-[11px] font-bold rounded-md">
                      {u.statusText}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-white/10 text-slate-200 text-[11px] font-semibold rounded-md">
                      {u.statusText}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
