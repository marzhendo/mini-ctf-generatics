'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { checkAdminSession, loginAdmin } from '@/app/actions/adminAuth';
import { Lock, Loader2, ArrowRight, ArrowLeft } from 'lucide-react';
import { sound } from '@/lib/audio';

interface AdminPasscodeGateProps {
  title: string;
  children: React.ReactNode;
}

export function AdminPasscodeGate({ title, children }: AdminPasscodeGateProps) {
  const [status, setStatus] = useState<'checking' | 'locked' | 'unlocked'>('checking');
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      const res = await checkAdminSession();
      if (!active) return;
      setStatus(res.authenticated ? 'unlocked' : 'locked');
    }
    verify();
    return () => {
      active = false;
    };
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    sound.playBeep(950, 0.04);

    const res = await loginAdmin(passcode);
    if (res.success) {
      sound.playSuccess();
      setStatus('unlocked');
    } else {
      sound.playError();
      setErrorMsg(res.error || 'Kode akses salah.');
    }
    setIsSubmitting(false);
  };

  if (status === 'checking') {
    return (
      <div className="min-h-[100dvh] w-full bg-[#111827] flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="w-7 h-7 animate-spin text-[#0BC2CF]" />
        <span className="text-sm font-semibold">Memeriksa akses panitia...</span>
      </div>
    );
  }

  if (status === 'unlocked') {
    return <>{children}</>;
  }

  return (
    <main className="min-h-[100dvh] w-full bg-[#111827] flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] dev-card p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2">
            <Image
              src="/img/assets/hmif-logo.png"
              alt="Logo HMIF"
              width={20}
              height={20}
              className="object-contain"
            />
            <Image
              src="/img/assets/tdi-logo.png"
              alt="Logo TDI"
              width={20}
              height={20}
              className="object-contain"
            />
          </div>
          <span className="text-xs font-bold text-slate-400">Akses Panitia</span>
        </div>

        <div className="space-y-1.5 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#161E2D] border border-white/15 flex items-center justify-center text-[#0BC2CF]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-extrabold text-white pt-1">{title}</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            Masukkan kode akses panitia untuk membuka halaman ini.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="admin-passcode-input" className="block text-xs font-bold text-slate-200">
              Kode Akses Panitia
            </label>
            <input
              id="admin-passcode-input"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              disabled={isSubmitting}
              placeholder="Masukkan kode panitia..."
              autoComplete="current-password"
              autoFocus
              className="w-full bg-[#111827] text-white placeholder:text-slate-500 text-base px-3.5 py-3 rounded-xl border border-white/15 focus:border-[#0BC2CF] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !passcode.trim()}
            className="w-full arcade-btn-lime py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-40"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#111827]" />
            ) : (
              <>
                <span>Buka Panel Panitia</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-2 border-t border-white/10 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white py-1.5 px-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Peserta</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
