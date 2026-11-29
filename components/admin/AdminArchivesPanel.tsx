'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Trophy,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  X,
  Loader2,
  CheckCircle2,
  Calendar,
  Users,
  AlertTriangle,
} from 'lucide-react';
import {
  getMatchArchives,
  saveManualArchive,
  deleteMatchArchive,
} from '@/app/actions/matchArchives';
import { MatchArchive, ArchivedStanding } from '@/lib/types';
import {
  CHIBI_AVATARS,
  AVATAR_BG_SWATCHES,
  DEFAULT_AVATAR_ID,
  DEFAULT_AVATAR_COLOR,
} from '@/lib/avatars';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { sound } from '@/lib/audio';

interface AdminArchivesPanelProps {
  onNotify: (msg: string) => void;
}

const createEmptyStanding = (rank: number): ArchivedStanding => ({
  rank,
  name: '',
  avatar_id: CHIBI_AVATARS[(rank - 1) % CHIBI_AVATARS.length]?.id || DEFAULT_AVATAR_ID,
  avatar_color: AVATAR_BG_SWATCHES[(rank - 1) % AVATAR_BG_SWATCHES.length]?.hex || DEFAULT_AVATAR_COLOR,
  score: 0,
  correct_count: 0,
  wrong_count: 0,
  finished: true,
});

export function AdminArchivesPanel({ onNotify }: AdminArchivesPanelProps) {
  const [archives, setArchives] = useState<MatchArchive[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [standings, setStandings] = useState<ArchivedStanding[]>([
    createEmptyStanding(1),
    createEmptyStanding(2),
    createEmptyStanding(3),
  ]);

  const loadArchives = useCallback(async () => {
    setIsLoading(true);
    const res = await getMatchArchives();
    if (res.success) {
      setArchives(res.archives);
      setMigrationPending(Boolean(res.migrationPending));
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadArchives();
  }, [loadArchives]);

  const openCreateModal = () => {
    sound.playBeep(950, 0.04);
    setEditingId(undefined);
    setEventTitle('Mini CTF Generatics #1 (Arsip Acara Lalu)');
    setEventDate(new Date().toISOString().slice(0, 10));
    setDurationMinutes(30);
    setStandings([
      createEmptyStanding(1),
      createEmptyStanding(2),
      createEmptyStanding(3),
    ]);
    setModalOpen(true);
  };

  const openEditModal = (archive: MatchArchive) => {
    sound.playBeep(950, 0.04);
    setEditingId(archive.id);
    setEventTitle(archive.event_title);
    setEventDate(new Date(archive.event_date).toISOString().slice(0, 10));
    setDurationMinutes(archive.duration_minutes || 30);
    setStandings(
      archive.standings.length > 0
        ? archive.standings
        : [createEmptyStanding(1), createEmptyStanding(2), createEmptyStanding(3)]
    );
    setModalOpen(true);
  };

  const handleUpdateStanding = (
    idx: number,
    patch: Partial<ArchivedStanding>
  ) => {
    setStandings((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) {
      alert('Judul acara wajib diisi.');
      return;
    }

    const filled = standings.filter((s) => s.name.trim().length > 0);
    if (filled.length === 0) {
      alert('Isi minimal satu nama pemenang (Juara 1).');
      return;
    }

    setIsSaving(true);
    sound.playBeep(1100, 0.05);

    const res = await saveManualArchive({
      id: editingId,
      event_title: eventTitle.trim(),
      event_date: new Date(eventDate).toISOString(),
      duration_minutes: Number(durationMinutes) || 30,
      standings: filled.map((row, i) => ({
        ...row,
        rank: i + 1,
      })),
    });

    if (res.success) {
      sound.playSuccess();
      setModalOpen(false);
      onNotify('Arsip juara berhasil disimpan dan kini tampil di /history!');
      await loadArchives();
    } else {
      sound.playError();
      alert(res.error || 'Gagal menyimpan arsip.');
    }
    setIsSaving(false);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Hapus arsip "${title}" secara permanen?`)) return;
    const res = await deleteMatchArchive(id);
    if (res.success) {
      onNotify(`Arsip "${title}" telah dihapus.`);
      await loadArchives();
    } else {
      onNotify(res.error || 'Gagal menghapus arsip.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-white">
            Arsip Pertandingan &amp; Riwayat Juara
          </h3>
          <p className="text-xs text-slate-400">
            Data pemenang otomatis tersimpan saat reset atau dapat diinput manual untuk dokumentasi HCCB (PSDM).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/history"
            target="_blank"
            rel="noopener noreferrer"
            className="arcade-btn-slate px-3.5 py-2 text-xs flex items-center gap-1.5"
          >
            <span>Lihat Halaman /history</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="arcade-btn-lime px-3.5 py-2 text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Juara Acara Sebelumnya</span>
          </button>
        </div>
      </div>

      {migrationPending && (
        <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold text-amber-300">Tabel arsip belum ada di Supabase:</strong> Jalankan{' '}
            <code className="font-mono text-amber-100">supabase/migrations/20261128000001_chibi_avatars_and_archives.sql</code> di SQL Editor Supabase agar arsip otomatis dan manual bisa disimpan.
          </div>
        </div>
      )}

      {/* Archive List */}
      {isLoading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-slate-400 text-xs">
          <Loader2 className="w-5 h-5 animate-spin text-[#0BC2CF]" />
          <span>Memuat daftar arsip...</span>
        </div>
      ) : archives.length === 0 ? (
        <div className="dev-card bg-[#161E2D] p-8 text-center space-y-3">
          <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="text-sm font-bold text-white">
            Belum Ada Arsip Tersimpan
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Klik tombol <strong>Catat Juara Acara Sebelumnya</strong> di atas untuk memasukkan Juara 1, 2, dan 3 dari acara minggu lalu supaya bisa diakses divisi HCCB (PSDM) lewat halaman publik <code>/history</code>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {archives.map((arch) => (
            <div
              key={arch.id}
              className="dev-card bg-[#161E2D] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-white">
                    {arch.event_title}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold text-slate-300">
                    {arch.is_manual ? 'Input Manual' : 'Otomatis Saat Reset'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#0BC2CF]" />
                    <span>{new Date(arch.event_date).toLocaleDateString('id-ID')}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#A3EA2A]" />
                    <span>{arch.total_participants} Peserta</span>
                  </span>
                </div>

                {/* Top 3 Preview Chips */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {arch.standings.slice(0, 3).map((s) => (
                    <div
                      key={`${arch.id}-top-${s.rank}`}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111827] border border-white/10 text-xs"
                    >
                      <ChibiAvatar
                        avatarId={s.avatar_id}
                        bgColor={s.avatar_color}
                        size={20}
                      />
                      <span className="font-mono font-bold text-amber-300">#{s.rank}</span>
                      <span className="font-bold text-white">{s.name}</span>
                      <span className="font-mono text-slate-400">({s.score})</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(arch)}
                  className="px-3 py-2 rounded-xl bg-[#24314A] border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 min-h-[40px]"
                >
                  <Pencil className="w-3.5 h-3.5 text-amber-300" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(arch.id, arch.event_title)}
                  className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-bold text-rose-200 flex items-center gap-1.5 min-h-[40px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Manual Archive Editor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto">
          <div className="w-full max-w-[640px] dev-card bg-[#1D273B] border-white/15 p-5 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>
                  {editingId ? 'Edit Arsip Juara' : 'Catat Pemenang Acara Sebelumnya'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-slate-200 block">Judul Acara</label>
                  <input
                    type="text"
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="Contoh: Mini CTF Generatics #1"
                    className="w-full bg-[#111827] border border-white/15 rounded-xl px-3 py-2.5 text-base text-white focus:border-[#0BC2CF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-200 block">Tanggal Acara</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full bg-[#111827] border border-white/15 rounded-xl px-3 py-2.5 text-base text-white focus:border-[#0BC2CF] focus:outline-none"
                  />
                </div>
              </div>

              {/* Standings Rows */}
              <div className="space-y-2.5 max-h-[45dvh] overflow-y-auto pr-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">
                    Daftar Peringkat / Juara (Urut dari #1)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setStandings((prev) => [...prev, createEmptyStanding(prev.length + 1)])
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#0BC2CF]/15 border border-[#0BC2CF]/35 text-[#0BC2CF] font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Peringkat</span>
                  </button>
                </div>

                {standings.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#111827] border border-white/10 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-extrabold text-amber-300 text-xs">
                        Juara / Peringkat #{idx + 1}
                      </span>
                      {standings.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setStandings((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-400 hover:text-rose-300 text-xs font-semibold"
                        >
                          Hapus Baris
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-2 flex items-center gap-2">
                        <ChibiAvatar
                          avatarId={row.avatar_id}
                          bgColor={row.avatar_color}
                          size={38}
                        />
                        <select
                          value={row.avatar_id}
                          onChange={(e) =>
                            handleUpdateStanding(idx, { avatar_id: e.target.value })
                          }
                          className="bg-[#1D273B] border border-white/10 rounded-lg px-2 py-2 text-xs text-white flex-1"
                          aria-label={`Karakter Juara ${idx + 1}`}
                        >
                          {CHIBI_AVATARS.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) =>
                            handleUpdateStanding(idx, { name: e.target.value })
                          }
                          placeholder={`Nama Juara ${idx + 1}`}
                          className="w-full bg-[#1D273B] border border-white/15 rounded-xl px-3 py-2 text-base text-white focus:border-[#0BC2CF] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          min={0}
                          value={row.score}
                          onChange={(e) =>
                            handleUpdateStanding(idx, { score: Number(e.target.value) || 0 })
                          }
                          placeholder="Skor"
                          className="w-full bg-[#1D273B] border border-white/15 rounded-xl px-3 py-2 text-base font-mono text-amber-300 focus:border-[#0BC2CF] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={row.correct_count}
                          onChange={(e) =>
                            handleUpdateStanding(idx, {
                              correct_count: Number(e.target.value) || 0,
                            })
                          }
                          placeholder="Benar"
                          title="Jumlah soal benar"
                          className="w-full bg-[#1D273B] border border-white/15 rounded-xl px-3 py-2 text-base font-mono text-[#A3EA2A] focus:border-[#0BC2CF] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end gap-2.5 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="arcade-btn-slate px-4 py-2.5 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="arcade-btn-lime px-4 py-2.5 text-xs flex items-center gap-1.5"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#111827]" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Simpan ke Arsip</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
