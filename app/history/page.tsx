'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Trophy,
  Download,
  Calendar,
  Users,
  Clock,
  ChevronDown,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Medal,
  Star,
  AlertTriangle,
} from 'lucide-react';
import { getMatchArchives } from '@/app/actions/matchArchives';
import { MatchArchive } from '@/lib/types';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { sound } from '@/lib/audio';

function escapeCsvCell(val: string | number | boolean): string {
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function HistoryHallOfFamePage() {
  const [archives, setArchives] = useState<MatchArchive[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function load() {
      const res = await getMatchArchives();
      if (res.success) {
        setArchives(res.archives);
        setMigrationPending(Boolean(res.migrationPending));
      }
      setIsLoading(false);
    }
    load();
  }, []);

  const toggleExpand = (id: string) => {
    sound.playBeep(900, 0.03);
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportCsv = (archive: MatchArchive) => {
    sound.playBeep(1050, 0.04);
    const headers = ['Peringkat', 'Nama Peserta', 'Skor', 'Jawaban Benar', 'Jawaban Salah', 'Status'];
    const rows = archive.standings.map((s) => [
      s.rank,
      s.name,
      s.score,
      s.correct_count,
      s.wrong_count,
      s.finished ? 'Tuntas 10/10' : 'Belum Tuntas',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeFileName = archive.event_title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `${safeFileName || 'arsip-juara'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#111827] text-slate-100">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#161E2D] px-4 sm:px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1D273B] border border-white/10">
              <Image
                src="/img/assets/hmif-logo.png"
                alt="Logo HMIF"
                width={20}
                height={20}
                className="object-contain"
              />
              <div className="w-px h-3.5 bg-white/15" />
              <Image
                src="/img/assets/tdi-logo.png"
                alt="Logo TDI"
                width={20}
                height={20}
                className="object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-extrabold text-white">
                Riwayat Juara Mini CTF
              </h1>
              <p className="text-[11px] text-slate-400">
                Arsip Pemenang &amp; Klasemen Resmi • TDI HMIF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="arcade-btn-slate px-3 py-2 text-xs flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Halaman Peserta</span>
            </Link>
            <Link
              href="/admin/manage"
              className="px-3 py-2 rounded-xl bg-[#1D273B] border border-white/15 text-xs font-bold text-[#0BC2CF] flex items-center gap-1.5 min-h-[40px]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Kelola Arsip</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-7 space-y-6">
        <section className="space-y-1.5">
          <h2 className="text-2xl font-extrabold text-white tracking-tight text-balance">
            Papan Kehormatan Pemenang
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl text-pretty">
            Rekaman permanen Juara 1, 2, dan 3 beserta klasemen peserta dari setiap sesi acara Mini CTF Generatics untuk dokumentasi organisasi dan divisi HCCB (PSDM).
          </p>
        </section>

        {migrationPending && (
          <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-amber-300">Migrasi Database Belum Dijalankan:</strong>{' '}
              Tabel <code className="font-mono text-amber-100">match_archives</code> belum tersedia di Supabase. Jalankan file SQL{' '}
              <code className="font-mono text-amber-100">supabase/migrations/20261128000001_chibi_avatars_and_archives.sql</code> di SQL Editor Supabase agar arsip pemenang tersimpan permanen.
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-[#0BC2CF]" />
            <span className="text-sm font-semibold">Memuat riwayat arsip pertandingan...</span>
          </div>
        ) : archives.length === 0 ? (
          <div className="dev-card p-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-white">
              Belum Ada Arsip Pertandingan Tersimpan
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Setiap pertandingan yang diakhiri dan direset akan otomatis tersimpan di sini. Panitia juga dapat memasukkan daftar pemenang acara sebelumnya secara manual lewat Panel Panitia.
            </p>
            <div className="pt-2">
              <Link
                href="/admin/manage"
                className="inline-flex items-center gap-2 arcade-btn-lime px-4 py-2.5 text-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Input Arsip Lewat Panel Panitia</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {archives.map((archive) => {
              const first = archive.standings[0];
              const second = archive.standings[1];
              const third = archive.standings[2];
              const isExpanded = Boolean(expandedIds[archive.id]);

              return (
                <article
                  key={archive.id}
                  className="dev-card bg-[#161E2D] border-white/15 overflow-hidden shadow-xl"
                >
                  {/* Event Header */}
                  <div className="p-4 sm:p-5 bg-[#1D273B] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-extrabold text-white">
                          {archive.event_title}
                        </h3>
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-bold text-slate-300">
                          {archive.is_manual ? 'Arsip Manual' : 'Rekaman Otomatis'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#0BC2CF]" />
                          <span>{formatDate(archive.event_date)}</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#A3EA2A]" />
                          <span>{archive.total_participants} Peserta</span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          <span>{archive.duration_minutes} Menit</span>
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleExportCsv(archive)}
                      className="arcade-btn-teal px-3.5 py-2 text-xs flex items-center gap-1.5 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh CSV</span>
                    </button>
                  </div>

                  {/* Top 3 Winners Podium */}
                  <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Juara 2 */}
                    <div className="p-4 rounded-xl bg-[#1D273B] border border-slate-300/30 flex items-center justify-between gap-3 order-2 md:order-1">
                      <div className="flex items-center gap-3 min-w-0">
                        {second ? (
                          <ChibiAvatar
                            avatarId={second.avatar_id}
                            bgColor={second.avatar_color}
                            size={48}
                          />
                        ) : (
                          <Medal className="w-9 h-9 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold text-slate-300">Juara 2</div>
                          <div className="text-sm font-bold text-white truncate">
                            {second ? second.name : '-'}
                          </div>
                          {second && (
                            <div className="text-[11px] text-slate-400">
                              {second.correct_count} soal benar
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-lg font-extrabold text-slate-100 tabular-nums">
                          {second ? second.score.toLocaleString() : '0'}
                        </div>
                        <div className="text-[10px] font-sans text-slate-400">Poin</div>
                      </div>
                    </div>

                    {/* Juara 1 */}
                    <div className="p-4 rounded-xl bg-[#24314A] border-2 border-amber-400 flex items-center justify-between gap-3 order-1 md:order-2 shadow-lg">
                      <div className="flex items-center gap-3 min-w-0">
                        {first ? (
                          <ChibiAvatar
                            avatarId={first.avatar_id}
                            bgColor={first.avatar_color}
                            size={54}
                            animateHop
                          />
                        ) : (
                          <Trophy className="w-10 h-10 text-amber-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-[11px] font-extrabold text-amber-300">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>Juara 1</span>
                          </div>
                          <div className="text-base font-extrabold text-white truncate">
                            {first ? first.name : '-'}
                          </div>
                          {first && (
                            <div className="text-[11px] text-slate-300">
                              {first.correct_count} soal benar
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-xl font-black text-amber-300 tabular-nums">
                          {first ? first.score.toLocaleString() : '0'}
                        </div>
                        <div className="text-[10px] font-sans text-amber-200/80">Poin</div>
                      </div>
                    </div>

                    {/* Juara 3 */}
                    <div className="p-4 rounded-xl bg-[#1D273B] border border-amber-600/40 flex items-center justify-between gap-3 order-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {third ? (
                          <ChibiAvatar
                            avatarId={third.avatar_id}
                            bgColor={third.avatar_color}
                            size={48}
                          />
                        ) : (
                          <Medal className="w-9 h-9 text-amber-500 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold text-amber-400">Juara 3</div>
                          <div className="text-sm font-bold text-white truncate">
                            {third ? third.name : '-'}
                          </div>
                          {third && (
                            <div className="text-[11px] text-slate-400">
                              {third.correct_count} soal benar
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="text-lg font-extrabold text-amber-300 tabular-nums">
                          {third ? third.score.toLocaleString() : '0'}
                        </div>
                        <div className="text-[10px] font-sans text-slate-400">Poin</div>
                      </div>
                    </div>
                  </div>

                  {/* Expandable Full Standings */}
                  <div className="border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => toggleExpand(archive.id)}
                      className="w-full px-5 py-3 flex items-center justify-between text-xs font-bold text-slate-300 hover:text-white bg-[#111827]/60 min-h-[44px]"
                    >
                      <span>
                        {isExpanded
                          ? 'Sembunyikan Daftar Klasemen Lengkap'
                          : `Lihat Klasemen Lengkap (${archive.standings.length} Peserta)`}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="overflow-x-auto border-t border-white/10">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#111827] text-slate-400 border-b border-white/10">
                            <tr>
                              <th className="py-2.5 px-4 font-bold">Peringkat</th>
                              <th className="py-2.5 px-4 font-bold">Peserta</th>
                              <th className="py-2.5 px-4 font-bold text-right">Benar</th>
                              <th className="py-2.5 px-4 font-bold text-right">Salah</th>
                              <th className="py-2.5 px-4 font-bold text-right">Skor</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {archive.standings.map((row) => (
                              <tr key={`${archive.id}-${row.rank}-${row.name}`}>
                                <td className="py-2.5 px-4 font-mono font-bold text-slate-300">
                                  #{row.rank}
                                </td>
                                <td className="py-2.5 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <ChibiAvatar
                                      avatarId={row.avatar_id}
                                      bgColor={row.avatar_color}
                                      size={28}
                                    />
                                    <span className="font-bold text-white">{row.name}</span>
                                  </div>
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono text-[#A3EA2A] font-bold">
                                  {row.correct_count}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono text-rose-400 font-bold">
                                  {row.wrong_count}
                                </td>
                                <td className="py-2.5 px-4 text-right font-mono text-amber-300 font-extrabold">
                                  {row.score.toLocaleString()} Poin
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
