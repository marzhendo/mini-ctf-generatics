'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { registerUser } from '@/app/actions/registerUser';
import { InfoModal } from '@/components/landing/InfoModal';
import { ChibiPicker } from '@/components/landing/ChibiPicker';
import { DEFAULT_AVATAR_ID, DEFAULT_AVATAR_COLOR } from '@/lib/avatars';
import { sound } from '@/lib/audio';
import { BookOpen, Loader2, Trophy, ArrowRight, ShieldCheck } from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<string>(DEFAULT_AVATAR_ID);
  const [avatarColor, setAvatarColor] = useState<string>(DEFAULT_AVATAR_COLOR);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      sound.playError();
      setErrorMsg('Tuliskan nama panggilanmu dulu sebelum masuk.');
      return;
    }

    if (trimmed.length < 2) {
      sound.playError();
      setErrorMsg('Nama panggilan minimal terdiri dari 2 huruf.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    sound.playBeep(1000, 0.05);

    try {
      const res = await registerUser({
        name: trimmed,
        avatarId,
        avatarColor,
      });

      if (!res.success || !res.user) {
        sound.playError();
        setErrorMsg(res.error || 'Gagal mendaftarkan peserta.');
        setIsLoading(false);
        return;
      }

      sound.playSuccess();
      localStorage.setItem('nexus_user', JSON.stringify(res.user));
      router.push('/lobby');
    } catch {
      sound.playError();
      setErrorMsg('Koneksi ke server terputus. Coba lagi sebentar.');
      setIsLoading(false);
    }
  };

  return (
    <main className="w-full max-w-[460px] min-h-[100dvh] mx-auto px-4 py-5 flex flex-col justify-between bg-[#111827]">
      {/* Top Bar: Official HMIF + TDI Brand & History Link */}
      <header className="flex items-center justify-between border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1D273B] border border-white/10">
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
            <h1 className="text-sm font-extrabold text-white tracking-tight">
              Mini CTF Generatics
            </h1>
            <p className="text-[11px] text-slate-400">
              TDI HMIF Purwokerto
            </p>
          </div>
        </div>

        <Link
          href="/history"
          className="px-3 py-1.5 rounded-lg bg-[#1D273B] border border-white/15 text-xs font-bold text-amber-300 flex items-center gap-1.5 min-h-[40px] transition-colors active:scale-95"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-400" />
          <span>Riwayat Juara</span>
        </Link>
      </header>

      {/* Main Entry Card */}
      <section className="my-auto py-5 space-y-5">
        <div className="text-center space-y-1.5">
          <h2 className="text-2xl font-extrabold text-white tracking-tight text-balance">
            Uji Logika dan Kecepatanmu
          </h2>
          <p className="text-sm text-slate-400 max-w-[360px] mx-auto leading-relaxed text-pretty">
            Jawab 10 soal berurutan dengan satu kali kesempatan per soal. Pilih karaktermu dan masuk ke ruang tunggu.
          </p>
        </div>

        {/* Zero-Friction Single Card */}
        <div className="dev-card p-4 sm:p-5 space-y-4 shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Nickname Input (16px minimum prevents iOS zoom) */}
            <div className="space-y-1.5">
              <label htmlFor="name-input" className="block text-xs font-bold text-slate-200">
                Nama Panggilan
              </label>
              <input
                id="name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                placeholder="Contoh: Bagas, Nadia, Raka..."
                maxLength={30}
                autoComplete="off"
                autoCorrect="off"
                enterKeyHint="go"
                className="w-full bg-[#111827] text-white placeholder:text-slate-500 text-base font-medium px-3.5 py-3 rounded-xl border border-white/15 focus:border-[#0BC2CF] focus:outline-none transition-colors disabled:opacity-50"
              />
            </div>

            {/* 2. Pixel Chibi Character Selector */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-200">
                Pilih Karakter
              </span>
              <ChibiPicker
                selectedAvatarId={avatarId}
                selectedColor={avatarColor}
                onSelectAvatar={setAvatarId}
                onSelectColor={setAvatarColor}
                compact
              />
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-500/15 border border-rose-500/40 rounded-xl text-rose-200 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            {/* 3. Tactile 3D-Lipped Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !name.trim()}
              className="w-full arcade-btn-lime py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#111827]" />
                  <span>Menyiapkan Ruang Tunggu...</span>
                </>
              ) : (
                <>
                  <span>Masuk Ruang Tunggu</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Secondary Row: Guide & Rules */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playBeep(900, 0.04);
                setIsModalOpen(true);
              }}
              className="text-xs font-semibold text-[#0BC2CF] flex items-center gap-1.5 py-1.5 px-2 rounded-lg transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Cara Main &amp; Aturan</span>
            </button>

            <span className="text-[11px] text-slate-400">
              10 Soal • 1 Kesempatan/Soal
            </span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-500">
        <span>HMIF • Divisi TDI</span>
        <Link
          href="/admin/manage"
          className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200 py-1 px-2 rounded"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Panel Panitia</span>
        </Link>
      </footer>

      <InfoModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </main>
  );
}
