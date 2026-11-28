'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { User, LeaderboardUser } from '@/lib/types';
import { getEventState } from '@/app/actions/getEventState';
import { getLeaderboard } from '@/app/actions/getLeaderboard';
import {
  updateParticipantAvatar,
  verifyParticipantSession,
} from '@/app/actions/participantSession';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { ChibiPicker } from '@/components/landing/ChibiPicker';
import { DEFAULT_AVATAR_ID, DEFAULT_AVATAR_COLOR, getChibiPreset } from '@/lib/avatars';
import { sound } from '@/lib/audio';
import {
  Clock,
  Users,
  ShieldAlert,
  Zap,
  Loader2,
  Flame,
  Palette,
  Check,
} from 'lucide-react';

export default function LobbyPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [participants, setParticipants] = useState<LeaderboardUser[]>([]);
  const [isEventStarting, setIsEventStarting] = useState(false);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [draftAvatarId, setDraftAvatarId] = useState<string>(DEFAULT_AVATAR_ID);
  const [draftColor, setDraftColor] = useState<string>(DEFAULT_AVATAR_COLOR);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  // 1. Session verification & initial status check
  useEffect(() => {
    const savedUserJson = localStorage.getItem('nexus_user');
    if (!savedUserJson) {
      router.replace('/');
      return;
    }

    let parsedUser: User;
    try {
      parsedUser = JSON.parse(savedUserJson) as User;
      setUser(parsedUser);
      setDraftAvatarId(parsedUser.avatar_id || DEFAULT_AVATAR_ID);
      setDraftColor(parsedUser.avatar_color || DEFAULT_AVATAR_COLOR);
    } catch {
      localStorage.removeItem('nexus_user');
      router.replace('/');
      return;
    }

    async function checkState() {
      const [sessionRes, stateRes, lbRes] = await Promise.all([
        verifyParticipantSession(parsedUser.id),
        getEventState(),
        getLeaderboard(),
      ]);

      // If participant record was removed by a reset, return to landing cleanly
      if (!sessionRes.exists) {
        localStorage.removeItem('nexus_user');
        router.replace('/');
        return;
      }

      if (sessionRes.user) {
        setUser(sessionRes.user);
        setDraftAvatarId(sessionRes.user.avatar_id || DEFAULT_AVATAR_ID);
        setDraftColor(sessionRes.user.avatar_color || DEFAULT_AVATAR_COLOR);
        localStorage.setItem('nexus_user', JSON.stringify(sessionRes.user));
      }

      if (stateRes.success && stateRes.state.status === 'RUNNING') {
        router.replace('/arena');
        return;
      }

      if (lbRes.success && lbRes.users) {
        setParticipants(lbRes.users);
      }
    }

    checkState();
  }, [router]);

  // 2. Realtime listener for EVENT_STARTED & participant updates
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel('ctf_arena')
      .on('broadcast', { event: 'EVENT_STARTED' }, () => {
        sound.playSuccess();
        setIsEventStarting(true);
        setTimeout(() => {
          router.replace('/arena');
        }, 120);
      })
      .on('broadcast', { event: 'TOURNAMENT_RESET' }, ({ payload }) => {
        if (payload?.mode === 'ALL_USERS') {
          localStorage.removeItem('nexus_user');
          router.replace('/');
        }
      })
      .subscribe();

    const pollInterval = setInterval(async () => {
      const [res, lbRes] = await Promise.all([getEventState(), getLeaderboard()]);
      if (res.success && res.state.status === 'RUNNING') {
        router.replace('/arena');
        return;
      }
      if (lbRes.success && lbRes.users) {
        setParticipants(lbRes.users);
      }
    }, 3000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [router]);

  const handleSaveAvatar = async () => {
    if (!user?.id || isSavingAvatar) return;
    setIsSavingAvatar(true);
    sound.playBeep(1000, 0.04);

    const res = await updateParticipantAvatar(user.id, draftAvatarId, draftColor);
    if (res.success && res.user) {
      setUser(res.user);
      localStorage.setItem('nexus_user', JSON.stringify(res.user));
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === user.id
            ? { ...p, avatar_id: res.user!.avatar_id, avatar_color: res.user!.avatar_color }
            : p
        )
      );
      setIsEditingAvatar(false);
      sound.playSuccess();
    }
    setIsSavingAvatar(false);
  };

  const myPreset = getChibiPreset(user?.avatar_id);

  return (
    <main className="w-full max-w-[460px] min-h-[100dvh] mx-auto px-4 py-5 flex flex-col justify-between bg-[#111827]">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1D273B] border border-white/10">
            <Image
              src="/img/assets/hmif-logo.png"
              alt="Logo HMIF"
              width={18}
              height={18}
              className="object-contain"
            />
            <div className="w-px h-3 bg-white/15" />
            <Image
              src="/img/assets/tdi-logo.png"
              alt="Logo TDI"
              width={18}
              height={18}
              className="object-contain"
            />
          </div>
          <span className="text-xs font-bold text-white">Mini CTF Generatics</span>
        </div>

        <span className="px-2.5 py-1 rounded-lg bg-[#1D273B] border border-white/10 text-xs font-semibold text-[#0BC2CF]">
          Ruang Tunggu
        </span>
      </header>

      {/* Main Content */}
      <section className="my-auto py-4 space-y-4">
        {/* Waiting Status & Personal Chibi Card */}
        <div className="dev-card p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <ChibiAvatar
                avatarId={user?.avatar_id}
                bgColor={user?.avatar_color}
                size={60}
                animateHop
              />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#A3EA2A]">
                  Siap Bertanding
                </div>
                <h2 className="text-lg font-extrabold text-white truncate">
                  {user?.name || 'Peserta'}
                </h2>
                <p className="text-xs text-slate-400">
                  Karakter: {myPreset.name}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.playBeep(900, 0.04);
                setIsEditingAvatar((prev) => !prev);
              }}
              className="px-3 py-2 rounded-xl bg-[#161E2D] border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1.5 min-h-[40px] active:scale-95 shrink-0"
            >
              <Palette className="w-3.5 h-3.5 text-[#0BC2CF]" />
              <span>{isEditingAvatar ? 'Tutup' : 'Ganti'}</span>
            </button>
          </div>

          {isEditingAvatar && (
            <div className="pt-3 border-t border-white/10 space-y-3">
              <ChibiPicker
                selectedAvatarId={draftAvatarId}
                selectedColor={draftColor}
                onSelectAvatar={setDraftAvatarId}
                onSelectColor={setDraftColor}
                compact
              />
              <button
                type="button"
                onClick={handleSaveAvatar}
                disabled={isSavingAvatar}
                className="w-full arcade-btn-teal py-2.5 px-4 text-xs flex items-center justify-center gap-1.5"
              >
                {isSavingAvatar ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>Simpan Karakter Baru</span>
              </button>
            </div>
          )}

          {/* Live Status Banner */}
          <div className="p-3.5 rounded-xl bg-[#161E2D] border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              {isEventStarting ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#A3EA2A]" />
              ) : (
                <Clock className="w-5 h-5 text-amber-400" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold text-white">
                {isEventStarting ? 'Pertandingan Dimulai!' : 'Menunggu Panitia Memulai'}
              </div>
              <p className="text-xs text-slate-400 leading-snug">
                Jangan tutup halaman ini. Layarmu akan langsung berpindah ke soal pertama saat lomba dimulai.
              </p>
            </div>
          </div>
        </div>

        {/* Gathering Avatar Room (ZEP / Blooket style) */}
        <div className="dev-card bg-[#161E2D] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#0BC2CF]" />
              <span>Peserta di Ruang Tunggu</span>
            </span>
            <span className="font-mono font-bold text-[#A3EA2A] tabular-nums">
              {participants.length} Orang
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
            {participants.length === 0 ? (
              <span className="col-span-full text-xs text-slate-400 py-2">
                Memuat daftar peserta...
              </span>
            ) : (
              participants.map((p, idx) => {
                const isMe = p.id === user?.id;
                return (
                  <div
                    key={p.id}
                    className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 text-center ${
                      isMe
                        ? 'bg-[#24314A] border-[#0BC2CF]'
                        : 'bg-[#111827] border-white/10'
                    }`}
                  >
                    <div style={{ animationDelay: `${(idx % 4) * 200}ms` }}>
                      <ChibiAvatar
                        avatarId={p.avatar_id}
                        bgColor={p.avatar_color}
                        size={40}
                        animateHop
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-white truncate w-full">
                      {p.name}
                    </span>
                    {isMe && (
                      <span className="text-[10px] font-bold text-[#0BC2CF] leading-none">
                        Kamu
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Brief Rules Reminder */}
        <div className="dev-card bg-[#161E2D] p-3.5 space-y-2 text-xs text-slate-300">
          <div className="font-bold text-white">Pengingat Singkat</div>
          <ul className="space-y-1.5 text-slate-300">
            <li className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Setiap soal cuma bisa dijawab 1 kali. Salah berarti poin soal itu nol dan langsung lanjut ke soal berikutnya.</span>
            </li>
            <li className="flex items-start gap-2">
              <Flame className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>Jawab benar 4 kali beruntun untuk bonus +25%, dan 5 kali ke atas untuk bonus +50%.</span>
            </li>
            <li className="flex items-start gap-2">
              <Zap className="w-4 h-4 text-[#0BC2CF] shrink-0 mt-0.5" />
              <span>Jika Kotak Bonus muncul di layar, segera ketuk untuk merebut Kartu Aksi.</span>
            </li>
          </ul>
        </div>
      </section>

      <footer className="pt-3 border-t border-white/10 text-center text-[11px] text-slate-500">
        Mini CTF Generatics • TDI HMIF
      </footer>
    </main>
  );
}
