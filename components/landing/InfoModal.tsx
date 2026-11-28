'use client';

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Zap,
  HelpCircle,
  AlertTriangle,
  Snowflake,
  Flame,
  Magnet,
  KeyRound,
  BookOpen,
} from 'lucide-react';
import { sound } from '@/lib/audio';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'rules' | 'cards' | 'tips';

export function InfoModal({ isOpen, onClose }: InfoModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('rules');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-[480px] bg-[#1D273B] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85dvh]">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#161E2D]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0BC2CF]/15 border border-[#0BC2CF]/30 flex items-center justify-center text-[#0BC2CF]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                Panduan Lomba Mini CTF
              </h3>
              <p className="text-xs text-slate-400">
                Generatics TDI HMIF
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playBeep(600, 0.03);
              onClose();
            }}
            aria-label="Tutup panduan"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 border border-white/10 text-slate-300 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 bg-[#111827] p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.playBeep(900, 0.03);
              setActiveTab('rules');
            }}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] transition-colors ${
              activeTab === 'rules'
                ? 'bg-[#24314A] text-white border border-white/15'
                : 'text-slate-400'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#A3EA2A]" />
            <span>Aturan Main</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playBeep(900, 0.03);
              setActiveTab('cards');
            }}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] transition-colors ${
              activeTab === 'cards'
                ? 'bg-[#24314A] text-white border border-white/15'
                : 'text-slate-400'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Kotak Bonus</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playBeep(900, 0.03);
              setActiveTab('tips');
            }}
            className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] transition-colors ${
              activeTab === 'tips'
                ? 'bg-[#24314A] text-white border border-white/15'
                : 'text-slate-400'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#0BC2CF]" />
            <span>Tips Jawab</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-3 text-xs text-slate-200 leading-relaxed">
          {activeTab === 'rules' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#161E2D] border border-white/10 space-y-1">
                <div className="font-bold text-[#A3EA2A]">
                  1. Satu Kesempatan per Soal
                </div>
                <p className="text-slate-300">
                  Setiap soal hanya bisa dijawab satu kali. Tidak ada percobaan ulang, jadi pastikan jawabanmu benar-benar yakin sebelum mengirim.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 space-y-1">
                <div className="flex items-center gap-1.5 text-rose-300 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>2. Salah Tetap Lanjut</span>
                </div>
                <p className="text-slate-300">
                  Kalau jawabanmu kurang tepat, poin soal itu bernilai nol dan kamu otomatis lanjut ke soal berikutnya supaya tidak terjebak di satu nomor.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#161E2D] border border-white/10 space-y-1">
                <div className="font-bold text-[#0BC2CF]">
                  3. Bonus Jawab Beruntun
                </div>
                <p className="text-slate-300">
                  Menjawab benar 4 kali berturut-turut memberi tambahan +25% poin, dan 5 kali ke atas memberi tambahan +50% poin.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'cards' && (
            <div className="space-y-3">
              <p className="text-slate-300">
                Di tengah pertandingan, panitia bisa menjatuhkan <strong className="text-white">Kotak Bonus</strong>. Tiga peserta tercepat yang mengetuk tombol klaim berhak memilih 1 dari 4 Kartu Aksi:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#161E2D] border border-amber-400/30 space-y-1">
                  <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                    <Zap className="w-4 h-4" />
                    <span>Poin 2x Lipat</span>
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Menggandakan poin pada soal berikutnya jika kamu menjawab benar.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#161E2D] border border-[#0BC2CF]/35 space-y-1">
                  <div className="flex items-center gap-1.5 text-[#0BC2CF] font-bold">
                    <Snowflake className="w-4 h-4" />
                    <span>Bekukan 15 Detik</span>
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Mengunci layar salah satu peserta lain selama 15 detik.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#161E2D] border border-rose-500/35 space-y-1">
                  <div className="flex items-center gap-1.5 text-rose-300 font-bold">
                    <Flame className="w-4 h-4" />
                    <span>Kurangi 100 Poin</span>
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Memotong 100 poin langsung dari skor peserta pilihanmu.
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#161E2D] border border-[#A3EA2A]/35 space-y-1">
                  <div className="flex items-center gap-1.5 text-[#A3EA2A] font-bold">
                    <Magnet className="w-4 h-4" />
                    <span>Curi 100 Poin</span>
                  </div>
                  <p className="text-slate-300 text-[11px]">
                    Mengambil 100 poin dari peserta pilihan dan menambahkannya ke skormu.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tips' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#161E2D] border border-white/10 space-y-1.5">
                <div className="flex items-center gap-1.5 text-white font-bold">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span>Penulisan Jawaban Isian</span>
                </div>
                <ul className="text-slate-300 space-y-1 list-disc list-inside">
                  <li>Huruf besar dan huruf kecil dianggap sama.</li>
                  <li>Spasi berlebih di awal atau akhir teks dibersihkan otomatis.</li>
                  <li>Pada soal pilihan ganda, ketuk kartu pilihan dulu lalu tekan Kirim Jawaban.</li>
                </ul>
              </div>

              <div className="p-3.5 rounded-xl bg-[#161E2D] border border-white/10 space-y-1">
                <div className="font-bold text-[#A3EA2A]">
                  Manfaatkan Petunjuk Soal
                </div>
                <p className="text-slate-300">
                  Jika ragu pada sebuah soal, buka tombol Petunjuk yang ada di bawah teks pertanyaan sebelum mengunci jawabanmu.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-white/10 bg-[#161E2D]">
          <button
            type="button"
            onClick={() => {
              sound.playBeep(700, 0.03);
              onClose();
            }}
            className="w-full arcade-btn-slate py-2.5 px-4 text-xs"
          >
            Mengerti, Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
}
