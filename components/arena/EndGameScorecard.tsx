'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { getUserDebrief, NodeDebrief } from '@/app/actions/getUserDebrief';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { sound } from '@/lib/audio';

interface EndGameScorecardProps {
  userId: string;
  userName: string;
  avatarId?: string;
  avatarColor?: string;
  finalScore: number;
}

export function EndGameScorecard({
  userId,
  userName,
  avatarId,
  avatarColor,
  finalScore,
}: EndGameScorecardProps) {
  const [loading, setLoading] = useState(true);
  const [score, setScore] = useState(finalScore);
  const [rank, setRank] = useState(1);
  const [totalUsers, setTotalUsers] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [nodes, setNodes] = useState<NodeDebrief[]>([]);

  useEffect(() => {
    sound.playSuccess();

    try {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#A3EA2A', '#0BC2CF', '#F59E0B'],
      });
    } catch {
      // Confetti fallback
    }

    async function loadData() {
      const res = await getUserDebrief(userId);
      if (res.success) {
        setScore(res.score);
        setRank(res.rank);
        setTotalUsers(res.totalUsers);
        setCorrectCount(res.correctCount);
        setNodes(res.nodes);
      }
      setLoading(false);
    }

    loadData();
  }, [userId]);

  const accuracy = Math.round((correctCount / 10) * 100);

  return (
    <div className="w-full max-w-[460px] mx-auto pt-16 pb-12 px-4 flex flex-col gap-4">
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-14 bg-[#161E2D] max-w-[460px] mx-auto border-b border-white/10 pt-safe">
        <div className="flex items-center gap-2">
          <Trophy className="text-amber-400 w-5 h-5" />
          <span className="font-bold text-white text-sm">
            Hasil Akhir Pengerjaan
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-lg bg-[#A3EA2A]/15 text-xs font-bold text-[#A3EA2A]">
          Tuntas
        </span>
      </header>

      {/* Hero Scorecard */}
      <section className="dev-card bg-[#1D273B] border-amber-400/35 p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <ChibiAvatar avatarId={avatarId} bgColor={avatarColor} size={48} animateHop />
            <div className="min-w-0">
              <div className="text-base font-extrabold text-white truncate">
                {userName || 'Peserta'}
              </div>
              <p className="text-xs text-slate-400">
                Rekap 10 Soal
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 font-mono text-sm font-extrabold">
            #{rank} / {totalUsers}
          </span>
        </div>

        <div className="py-1 text-center">
          <span className="text-xs text-slate-400">
            Total Skor Kamu
          </span>
          <div className="font-mono text-4xl font-extrabold text-amber-300 tracking-tight my-1 tabular-nums">
            {score.toLocaleString()} <span className="text-sm font-sans text-slate-400 font-normal">Poin</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
          <div className="bg-[#111827] p-2.5 rounded-xl border border-white/10">
            <div className="text-[11px] text-slate-400">Benar</div>
            <div className="font-mono text-sm text-[#A3EA2A] font-bold tabular-nums mt-0.5">
              {correctCount} / 10
            </div>
          </div>
          <div className="bg-[#111827] p-2.5 rounded-xl border border-white/10">
            <div className="text-[11px] text-slate-400">Akurasi</div>
            <div className="font-mono text-sm text-[#0BC2CF] font-bold tabular-nums mt-0.5">
              {accuracy}%
            </div>
          </div>
          <div className="bg-[#111827] p-2.5 rounded-xl border border-white/10">
            <div className="text-[11px] text-slate-400">Peringkat</div>
            <div className="font-mono text-sm text-amber-300 font-bold tabular-nums mt-0.5">
              #{rank}
            </div>
          </div>
        </div>
      </section>

      {/* 10-Challenge Breakdown */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-200">
            Rincian 10 Soal
          </h3>
          <span className="font-mono text-xs text-slate-400">
            {correctCount} / 10 Benar
          </span>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-[#0BC2CF]" />
            <span>Memuat rincian hasil...</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {nodes.map((node) => (
              <div
                key={node.level}
                className={`p-3 rounded-xl border flex flex-col justify-between ${
                  node.is_correct
                    ? 'bg-[#161E2D] border-[#A3EA2A]/35'
                    : 'bg-[#161E2D] border-rose-500/30 opacity-85'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Soal {node.level < 10 ? `0${node.level}` : node.level}</span>
                </div>
                <div className="text-xs text-slate-200 truncate my-1.5 font-semibold">
                  {node.title.replace(/^Node \d+\s*-\s*/i, '')}
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  {node.is_correct ? (
                    <>
                      <span className="text-[#A3EA2A] font-bold flex items-center gap-1 font-sans text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Benar
                      </span>
                      <span className="text-[#A3EA2A] font-bold">+{node.points}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-rose-400 font-bold flex items-center gap-1 font-sans text-[11px]">
                        <XCircle className="w-3.5 h-3.5" /> Lewat
                      </span>
                      <span className="text-slate-500">0</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Link
        href="/history"
        className="w-full arcade-btn-teal py-3 px-4 text-sm flex items-center justify-center gap-2"
      >
        <Trophy className="w-4 h-4" />
        <span>Lihat Halaman Riwayat Juara</span>
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
