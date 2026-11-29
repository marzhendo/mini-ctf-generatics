'use client';

import React from 'react';
import { Star, Snowflake, Zap } from 'lucide-react';
import { LeaderboardUser } from '@/lib/types';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';

interface TopThreePodiumProps {
  topUsers: LeaderboardUser[];
}

export function TopThreePodium({ topUsers }: TopThreePodiumProps) {
  const rank1 = topUsers[0] || null;
  const rank2 = topUsers[1] || null;
  const rank3 = topUsers[2] || null;

  return (
    <section className="grid grid-cols-1 md:grid-cols-3 gap-3 shrink-0">
      {/* 2ND PLACE */}
      <div className="order-2 md:order-1 dev-card bg-[#1D273B] border-slate-300/30 p-3.5 flex items-center justify-between gap-2 shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          {rank2 ? (
            <ChibiAvatar avatarId={rank2.avatar_id} bgColor={rank2.avatar_color} size={46} />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-slate-400/15 border border-slate-300/35 flex items-center justify-center font-mono text-base font-extrabold text-slate-200 shrink-0">
              2
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-slate-300 text-[#111827] font-mono text-[10px] font-extrabold shrink-0">
                #2
              </span>
              <span className="text-sm lg:text-base text-white font-bold truncate">
                {rank2 ? rank2.name : 'Belum Ada Peserta'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs">
              {rank2 ? (
                <>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 ${
                      rank2.isFinished
                        ? 'bg-[#A3EA2A]/15 text-[#A3EA2A]'
                        : rank2.isFrozen
                        ? 'bg-[#0BC2CF]/20 text-[#0BC2CF]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {rank2.isFrozen && <Snowflake className="w-3 h-3" />}
                    {rank2.statusText}
                  </span>
                  {rank2.streak && (
                    <span className="text-amber-300 flex items-center gap-0.5 text-[11px] font-semibold">
                      <Zap className="w-3 h-3" /> {rank2.streak}x
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-400">Menunggu peserta...</span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right font-mono shrink-0">
          <div className="text-2xl font-extrabold text-slate-100 tabular-nums">
            {rank2 ? <AnimatedCounter value={rank2.score} /> : '0'}
          </div>
          <div className="text-[10px] font-sans text-slate-400 font-semibold">Poin</div>
        </div>
      </div>

      {/* 1ST PLACE */}
      <div className="order-1 md:order-2 dev-card bg-[#24314A] border-amber-400/60 p-4 flex items-center justify-between gap-2 shadow-xl ring-1 ring-amber-400/25">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            {rank1 ? (
              <ChibiAvatar avatarId={rank1.avatar_id} bgColor={rank1.avatar_color} size={52} animateHop />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center font-mono text-lg font-extrabold text-amber-300">
                1
              </div>
            )}
            <Star className="w-4 h-4 text-amber-400 fill-amber-400 absolute -top-1.5 -right-1.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 bg-amber-400 text-[#111827] font-mono text-[10px] font-black rounded shrink-0">
                #1
              </span>
              <span className="text-base lg:text-lg text-white font-extrabold truncate">
                {rank1 ? rank1.name : 'Belum Ada Peserta'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs">
              {rank1 ? (
                <>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 ${
                      rank1.isFinished
                        ? 'bg-[#A3EA2A]/20 text-[#A3EA2A]'
                        : rank1.isFrozen
                        ? 'bg-[#0BC2CF]/20 text-[#0BC2CF]'
                        : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {rank1.isFrozen && <Snowflake className="w-3 h-3" />}
                    {rank1.statusText}
                  </span>
                  {rank1.streak && (
                    <span className="text-amber-300 flex items-center gap-0.5 text-[11px] font-bold">
                      <Zap className="w-3 h-3" /> {rank1.streak}x
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-400">Menunggu peserta...</span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right font-mono shrink-0">
          <div className="text-2xl lg:text-3xl font-extrabold text-amber-300 tabular-nums">
            {rank1 ? <AnimatedCounter value={rank1.score} /> : '0'}
          </div>
          <div className="text-[10px] font-sans text-amber-200/80 font-semibold">Poin</div>
        </div>
      </div>

      {/* 3RD PLACE */}
      <div className="order-3 dev-card bg-[#1D273B] border-amber-600/40 p-3.5 flex items-center justify-between gap-2 shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          {rank3 ? (
            <ChibiAvatar avatarId={rank3.avatar_id} bgColor={rank3.avatar_color} size={46} />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-amber-600/15 border border-amber-500/40 flex items-center justify-center font-mono text-base font-extrabold text-amber-400 shrink-0">
              3
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-amber-500/80 text-[#111827] font-mono text-[10px] font-extrabold shrink-0">
                #3
              </span>
              <span className="text-sm lg:text-base text-white font-bold truncate">
                {rank3 ? rank3.name : 'Belum Ada Peserta'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs">
              {rank3 ? (
                <>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 ${
                      rank3.isFinished
                        ? 'bg-[#A3EA2A]/15 text-[#A3EA2A]'
                        : rank3.isFrozen
                        ? 'bg-[#0BC2CF]/20 text-[#0BC2CF]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {rank3.isFrozen && <Snowflake className="w-3 h-3" />}
                    {rank3.statusText}
                  </span>
                  {rank3.streak && (
                    <span className="text-amber-300 flex items-center gap-0.5 text-[11px] font-semibold">
                      <Zap className="w-3 h-3" /> {rank3.streak}x
                    </span>
                  )}
                </>
              ) : (
                <span className="text-slate-400">Menunggu peserta...</span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right font-mono shrink-0">
          <div className="text-2xl font-extrabold text-amber-400 tabular-nums">
            {rank3 ? <AnimatedCounter value={rank3.score} /> : '0'}
          </div>
          <div className="text-[10px] font-sans text-slate-400 font-semibold">Poin</div>
        </div>
      </div>
    </section>
  );
}
