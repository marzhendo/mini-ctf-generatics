'use client';

import React, { useState } from 'react';
import { Activity } from 'lucide-react';
import { BattleEvent } from '@/lib/types';

interface CombatLogFeedProps {
  events: BattleEvent[];
}

type LogFilter = 'ALL' | 'ACTION' | 'SCORE';

export function CombatLogFeed({ events }: CombatLogFeedProps) {
  const [filter, setFilter] = useState<LogFilter>('ALL');

  const getEventBadge = (event: BattleEvent) => {
    if (event.event_type === 'AIR_DROP') {
      return {
        borderClass: 'border-l-2 border-amber-400',
        tagBg: 'bg-amber-400/15 text-amber-300',
        tagText: 'Kotak Bonus',
        kind: 'ACTION' as const,
      };
    }

    if (event.skill_type === 'FREEZE_TIME') {
      return {
        borderClass: 'border-l-2 border-[#0BC2CF]',
        tagBg: 'bg-[#0BC2CF]/15 text-[#0BC2CF]',
        tagText: 'Beku 15 dtk',
        kind: 'ACTION' as const,
      };
    }

    if (event.skill_type === 'DEDUCT_POINTS') {
      return {
        borderClass: 'border-l-2 border-amber-500',
        tagBg: 'bg-amber-500/15 text-amber-300',
        tagText: 'Kurangi 100',
        kind: 'ACTION' as const,
      };
    }

    if (event.skill_type === 'STEAL_POINTS') {
      return {
        borderClass: 'border-l-2 border-rose-400',
        tagBg: 'bg-rose-500/15 text-rose-300',
        tagText: 'Curi 100',
        kind: 'ACTION' as const,
      };
    }

    if (event.skill_type === 'DOUBLE_POINTS') {
      return {
        borderClass: 'border-l-2 border-[#A3EA2A]',
        tagBg: 'bg-[#A3EA2A]/15 text-[#A3EA2A]',
        tagText: 'Poin 2x',
        kind: 'ACTION' as const,
      };
    }

    return {
      borderClass: 'border-l-2 border-slate-500',
      tagBg: 'bg-white/10 text-slate-300',
      tagText: 'Skor Masuk',
      kind: 'SCORE' as const,
    };
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '--:--';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '--:--';
    }
  };

  const filteredEvents = events.filter((evt) => {
    if (filter === 'ALL') return true;
    const badge = getEventBadge(evt);
    return badge.kind === filter;
  });

  return (
    <section className="col-span-12 lg:col-span-4 rounded-2xl border border-white/10 bg-[#161E2D] p-0 flex flex-col min-h-[260px] lg:min-h-0 overflow-hidden">
      <div className="px-4 py-2.5 bg-[#1D273B] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-bold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#0BC2CF]" aria-hidden="true" />
          <span>Aktivitas Panggung</span>
        </span>

        <div className="flex items-center gap-1 bg-[#111827] p-0.5 rounded-lg border border-white/10">
          {(
            [
              { id: 'ALL', label: 'Semua' },
              { id: 'ACTION', label: 'Aksi' },
              { id: 'SCORE', label: 'Skor' },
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

      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {events.length === 0 ? (
          <div className="py-12 px-3 text-center space-y-1">
            <p className="text-slate-300 text-xs font-semibold">Belum ada aktivitas tercatat.</p>
            <p className="text-slate-500 text-[11px]">
              Aktivitas jawaban benar, Kotak Bonus, dan serangan antar peserta tampil di sini.
            </p>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            Belum ada aktivitas pada filter ini.
          </div>
        ) : (
          filteredEvents.map((evt, idx) => {
            const badge = getEventBadge(evt);
            return (
              <div
                key={evt.id || idx}
                className={`p-2.5 bg-[#111827] rounded-xl border border-white/10 ${badge.borderClass} flex flex-col gap-1`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${badge.tagBg}`}
                  >
                    {badge.tagText}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                    {formatTime(evt.created_at)}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-snug">
                  {evt.description || 'Aktivitas tercatat.'}
                </p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
