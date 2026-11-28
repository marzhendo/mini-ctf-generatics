'use client';

import React from 'react';
import { Activity } from 'lucide-react';
import { BattleEvent } from '@/lib/types';

interface CombatLogFeedProps {
  events: BattleEvent[];
}

export function CombatLogFeed({ events }: CombatLogFeedProps) {
  const getEventBadge = (event: BattleEvent) => {
    if (event.event_type === 'AIR_DROP') {
      return {
        borderClass: 'border-l-2 border-amber-400',
        tagBg: 'bg-amber-400/15 text-amber-300',
        tagText: 'Kotak Bonus',
      };
    }

    if (event.skill_type === 'FREEZE_TIME') {
      return {
        borderClass: 'border-l-2 border-[#0BC2CF]',
        tagBg: 'bg-[#0BC2CF]/15 text-[#0BC2CF]',
        tagText: 'Beku 15 dtk',
      };
    }

    if (event.skill_type === 'DEDUCT_POINTS') {
      return {
        borderClass: 'border-l-2 border-amber-500',
        tagBg: 'bg-amber-500/15 text-amber-300',
        tagText: 'Kurangi 100',
      };
    }

    if (event.skill_type === 'STEAL_POINTS') {
      return {
        borderClass: 'border-l-2 border-rose-400',
        tagBg: 'bg-rose-500/15 text-rose-300',
        tagText: 'Curi 100',
      };
    }

    if (event.skill_type === 'DOUBLE_POINTS') {
      return {
        borderClass: 'border-l-2 border-[#A3EA2A]',
        tagBg: 'bg-[#A3EA2A]/15 text-[#A3EA2A]',
        tagText: 'Poin 2x',
      };
    }

    return {
      borderClass: 'border-l-2 border-slate-500',
      tagBg: 'bg-white/10 text-slate-300',
      tagText: 'Skor Masuk',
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

  return (
    <section className="col-span-12 lg:col-span-4 dev-card bg-[#161E2D] p-0 flex flex-col min-h-0 shadow-xl overflow-hidden">
      <div className="px-4 py-2.5 bg-[#1D273B] border-b border-white/10 flex items-center justify-between shrink-0">
        <span className="text-xs font-bold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#0BC2CF]" />
          <span>Aktivitas Terbaru</span>
        </span>
        <span className="text-[11px] font-semibold text-[#A3EA2A]">Langsung</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {events.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            Belum ada aktivitas tercatat.
          </div>
        ) : (
          events.map((evt, idx) => {
            const badge = getEventBadge(evt);
            return (
              <div
                key={evt.id || idx}
                className={`p-2.5 bg-[#111827] rounded-lg border border-white/5 ${badge.borderClass} flex flex-col gap-1`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${badge.tagBg}`}
                  >
                    {badge.tagText}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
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
