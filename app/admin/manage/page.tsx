'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Play,
  Square,
  Pause,
  RotateCcw,
  Trash2,
  Package,
  Plus,
  Pencil,
  ExternalLink,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Clock,
  Layers,
  X,
  ListChecks,
  Key,
  BarChart3,
  Trophy,
  LogOut,
  Users,
  Monitor,
  Home,
} from 'lucide-react';
import { EventState, ChallengeWithAnswer, LeaderboardUser } from '@/lib/types';
import { getEventState } from '@/app/actions/getEventState';
import { updateEventState } from '@/app/actions/updateEventState';
import { resetTournament } from '@/app/actions/resetTournament';
import { triggerAirDrop } from '@/app/actions/triggerAirDrop';
import { getAdminChallenges, saveChallenge, deleteChallenge } from '@/app/actions/manageChallenges';
import { getLeaderboard } from '@/app/actions/getLeaderboard';
import { logoutAdmin } from '@/app/actions/adminAuth';
import QuestionAnalysisModal from '@/components/admin/QuestionAnalysisModal';
import { AdminPasscodeGate } from '@/components/admin/AdminPasscodeGate';
import { AdminArchivesPanel } from '@/components/admin/AdminArchivesPanel';
import { AdminParticipantsPanel } from '@/components/admin/AdminParticipantsPanel';
import { sound } from '@/lib/audio';

export default function AdminManagePage() {
  return (
    <AdminPasscodeGate title="Panel Kontrol Panitia">
      <AdminManageContent />
    </AdminPasscodeGate>
  );
}

function AdminManageContent() {
  const [activeTab, setActiveTab] = useState<'OPERATIONS' | 'PARTICIPANTS' | 'QUESTIONS' | 'ARCHIVES'>('OPERATIONS');
  const [eventState, setEventState] = useState<EventState>({
    status: 'WAITING',
    duration_minutes: 30,
    seconds_remaining: 1800,
  });
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [challenges, setChallenges] = useState<ChallengeWithAnswer[]>([]);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [liveSeconds, setLiveSeconds] = useState(1800);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [archiveTitleInput, setArchiveTitleInput] = useState(
    () => `Mini CTF Generatics • ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`
  );
  const [skipArchiveOnReset, setSkipArchiveOnReset] = useState(false);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    mode: 'ALL_USERS' | 'SCORES_ONLY';
    title: string;
    description: string;
  }>({
    isOpen: false,
    mode: 'SCORES_ONLY',
    title: '',
    description: '',
  });

  const [questionModal, setQuestionModal] = useState<{
    isOpen: boolean;
    isEditing: boolean;
    id?: number;
    level: number;
    category: string;
    question_type: 'FLAG' | 'MULTIPLE_CHOICE';
    question_text: string;
    options: string[];
    flag_answer: string;
    points: number;
    hint: string;
  }>({
    isOpen: false,
    isEditing: false,
    level: 1,
    category: 'Pengetahuan Umum',
    question_type: 'FLAG',
    question_text: '',
    options: ['', '', '', ''],
    flag_answer: '',
    points: 100,
    hint: '',
  });

  const syncLiveState = useCallback(async (withChallenges = false) => {
    const [stateRes, lbRes, chRes] = await Promise.all([
      getEventState(),
      getLeaderboard(),
      withChallenges ? getAdminChallenges() : Promise.resolve(null),
    ]);

    if (stateRes.success && stateRes.state) {
      setEventState(stateRes.state);
      setLiveSeconds(stateRes.state.seconds_remaining ?? 1800);
      if (withChallenges) {
        setCustomMinutes(stateRes.state.duration_minutes || 30);
      }
    }
    if (lbRes.success && lbRes.users) {
      setUsers(lbRes.users);
    }
    if (chRes && chRes.success && chRes.challenges) {
      setChallenges(chRes.challenges);
    }
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    await syncLiveState(true);
    setIsLoading(false);
  }, [syncLiveState]);

  useEffect(() => {
    loadData();
    const poll = setInterval(() => {
      syncLiveState(false);
    }, 3000);
    return () => clearInterval(poll);
  }, [loadData, syncLiveState]);

  // Smooth local countdown tick while RUNNING
  useEffect(() => {
    if (eventState.status !== 'RUNNING') return;
    const tick = setInterval(() => {
      setLiveSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(tick);
  }, [eventState.status]);

  // Close open modals with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmModal.isOpen) setConfirmModal((p) => ({ ...p, isOpen: false }));
      else if (questionModal.isOpen) setQuestionModal((p) => ({ ...p, isOpen: false }));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmModal.isOpen, questionModal.isOpen]);

  const showNotification = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 4500);
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins < 10 ? `0${mins}` : mins}:${secs < 10 ? `0${secs}` : secs}`;
  };

  // 1. Handle Start Event (Fresh start with customMinutes)
  const handleStartEvent = async () => {
    setIsActionLoading(true);
    sound.playSuccess();
    const res = await updateEventState({
      status: 'RUNNING',
      duration_minutes: customMinutes,
      seconds_remaining: customMinutes * 60,
      force_restart: true,
    });
    if (res.success && res.state) {
      setEventState(res.state);
      setLiveSeconds(res.state.seconds_remaining ?? customMinutes * 60);
      showNotification(`Acara dimulai selama ${customMinutes} menit. Peserta di lobi langsung masuk ke arena.`);
    } else {
      showNotification(res.error || 'Gagal memulai acara.');
    }
    setIsActionLoading(false);
  };

  // 2. Handle Stop Event
  const handleStopEvent = async () => {
    if (!window.confirm('Hentikan pertandingan sekarang? Seluruh input jawaban peserta di arena akan dikunci dan klasemen disimpan ke Riwayat Juara.')) return;
    setIsActionLoading(true);
    sound.playError();
    const res = await updateEventState({
      status: 'STOPPED',
    });
    if (res.success && res.state) {
      setEventState(res.state);
      showNotification('Pertandingan dihentikan dan hasil sementara disimpan ke Riwayat Juara.');
    } else {
      showNotification(res.error || 'Gagal menghentikan acara.');
    }
    setIsActionLoading(false);
  };

  // 3. Handle Pause / Resume Timer (Preserves exact remaining time)
  const handleTogglePause = async () => {
    setIsActionLoading(true);
    sound.playBeep(900, 0.04);
    const newStatus = eventState.status === 'PAUSED' ? 'RUNNING' : 'PAUSED';
    const res = await updateEventState({
      status: newStatus,
      seconds_remaining: liveSeconds,
    });
    if (res.success && res.state) {
      setEventState(res.state);
      setLiveSeconds(res.state.seconds_remaining ?? liveSeconds);
      showNotification(newStatus === 'PAUSED' ? 'Timer pertandingan dijeda.' : 'Timer pertandingan dilanjutkan.');
    } else {
      showNotification(res.error || 'Gagal mengubah status timer.');
    }
    setIsActionLoading(false);
  };

  // 4. Add Bonus Time (+2 / +5 min)
  const handleAddTime = async (minutes: number) => {
    setIsActionLoading(true);
    sound.playBeep(1050, 0.04);
    const res = await updateEventState({ add_minutes: minutes });
    if (res.success && res.state) {
      setEventState(res.state);
      setLiveSeconds(res.state.seconds_remaining ?? liveSeconds + minutes * 60);
      setCustomMinutes(res.state.duration_minutes);
      showNotification(`Durasi pertandingan ditambah +${minutes} menit.`);
    } else {
      showNotification(res.error || 'Gagal menambah waktu.');
    }
    setIsActionLoading(false);
  };

  // 5. Trigger Air Drop
  const handleTriggerAirDrop = async () => {
    setIsActionLoading(true);
    sound.playAirDropAlert();
    const res = await triggerAirDrop();
    if (res.success) {
      showNotification('Kotak Bonus (kuota 3 peserta tercepat) diluncurkan ke layar seluruh peserta!');
    } else {
      showNotification(res.error || 'Gagal meluncurkan Kotak Bonus.');
    }
    setIsActionLoading(false);
  };

  // 6. Execute Reset (Confirmed)
  const handleExecuteReset = async () => {
    setIsActionLoading(true);
    sound.playBeep(1200, 0.08);
    const res = await resetTournament({
      mode: confirmModal.mode,
      skipArchive: skipArchiveOnReset,
      eventTitle: archiveTitleInput,
    });
    if (res.success) {
      showNotification(res.message || 'Reset pertandingan berhasil dilakukan.');
      setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      setSkipArchiveOnReset(false);
      loadData();
    } else {
      showNotification(res.error || 'Gagal mereset pertandingan.');
    }
    setIsActionLoading(false);
  };

  const handleLogout = async () => {
    await logoutAdmin();
    window.location.reload();
  };

  // 7. Handle Save Question
  const handleSaveQuestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionModal.question_text.trim() || !questionModal.flag_answer.trim()) {
      alert('Teks soal dan kunci jawaban wajib diisi.');
      return;
    }

    setIsActionLoading(true);
    sound.playBeep(1000, 0.05);

    const formattedOptions =
      questionModal.question_type === 'MULTIPLE_CHOICE'
        ? questionModal.options.map((opt, i) => {
            const letter = String.fromCharCode(65 + i);
            return opt.startsWith(`${letter}.`) ? opt : `${letter}. ${opt.trim()}`;
          })
        : [];

    const res = await saveChallenge({
      id: questionModal.isEditing ? questionModal.id : undefined,
      level: Number(questionModal.level),
      category: questionModal.category.trim() || 'Pengetahuan Umum',
      question_type: questionModal.question_type,
      question_text: questionModal.question_text.trim(),
      options: formattedOptions,
      flag_answer: questionModal.flag_answer.trim(),
      points: Number(questionModal.points) || 100,
      hint: questionModal.hint.trim() || undefined,
    });

    if (res.success) {
      showNotification('Soal berhasil disimpan!');
      setQuestionModal((prev) => ({ ...prev, isOpen: false }));
      loadData();
    } else {
      alert(res.error || 'Gagal menyimpan soal.');
    }
    setIsActionLoading(false);
  };

  // 8. Handle Delete Question
  const handleDeleteQuestion = async (id: number, level: number) => {
    if (!window.confirm(`Yakin ingin menghapus soal Level ${level}?`)) return;
    setIsActionLoading(true);
    const res = await deleteChallenge(id);
    if (res.success) {
      showNotification(`Soal Level ${level} berhasil dihapus.`);
      loadData();
    } else {
      showNotification(res.error || 'Gagal menghapus soal.');
    }
    setIsActionLoading(false);
  };

  const finishedCount = users.filter((u) => u.isFinished).length;
  const avgScore =
    users.length > 0
      ? Math.round(users.reduce((sum, u) => sum + (u.score || 0), 0) / users.length)
      : 0;

  return (
    <div className="min-h-[100dvh] w-full bg-[#111827] text-slate-100 font-sans pb-16">
      {/* Unified Top Navbar */}
      <header className="border-b border-white/10 bg-[#161E2D] sticky top-0 z-40 px-4 sm:px-6 py-3">
        <div className="max-w-[1240px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1D273B] border border-white/10">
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
              <h1 className="text-sm sm:text-base font-extrabold text-white leading-tight">
                Panel Kontrol Panitia
              </h1>
              <p className="text-[11px] text-slate-400">
                Mini CTF Generatics • TDI HMIF
              </p>
            </div>
          </div>

          {/* Primary Cross-Route Navigation */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playBeep(950, 0.04);
                setIsAnalysisModalOpen(true);
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 text-[#0BC2CF] bg-[#0BC2CF]/15 hover:bg-[#0BC2CF]/25 border border-[#0BC2CF]/35 min-h-[40px] active:scale-[0.96] transition-transform"
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Analisis Soal</span>
            </button>

            <Link
              href="/history"
              className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-bold flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span className="hidden sm:inline">Riwayat Juara</span>
            </Link>

            <div className="inline-flex items-center rounded-xl overflow-hidden border border-white/15 bg-[#1D273B]">
              <Link
                href="/admin/dashboard"
                className="px-3 py-2 text-xs font-bold text-white hover:bg-[#24314A] flex items-center gap-1.5 min-h-[40px]"
              >
                <Monitor className="w-3.5 h-3.5 text-[#A3EA2A]" aria-hidden="true" />
                <span>Layar Proyektor</span>
              </Link>
              <a
                href="/admin/dashboard"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-2 border-l border-white/15 text-slate-300 hover:text-white hover:bg-[#24314A] flex items-center justify-center min-h-[40px]"
                title="Buka Layar Proyektor di tab baru (untuk LCD panggung)"
                aria-label="Buka Layar Proyektor di tab baru"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <Link
              href="/"
              className="px-3 py-2 rounded-xl bg-[#111827] hover:bg-[#1D273B] border border-white/10 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform"
              title="Buka Halaman Pendaftaran Peserta"
            >
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Halaman Peserta</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform"
              title="Kunci kembali halaman panitia"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Match Summary Telemetry Bar */}
      <div className="border-b border-white/10 bg-[#161E2D]/60 px-4 sm:px-6 py-2.5">
        <div className="max-w-[1240px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Status:</span>
              <span
                className={`px-2 py-0.5 rounded-md font-bold border ${
                  eventState.status === 'RUNNING'
                    ? 'bg-[#A3EA2A]/15 text-[#A3EA2A] border-[#A3EA2A]/35'
                    : eventState.status === 'PAUSED'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                    : eventState.status === 'STOPPED'
                    ? 'bg-rose-500/15 text-rose-200 border-rose-400/35'
                    : 'bg-[#0BC2CF]/15 text-[#0BC2CF] border-[#0BC2CF]/35'
                }`}
              >
                {eventState.status === 'RUNNING'
                  ? 'Berlangsung'
                  : eventState.status === 'PAUSED'
                  ? 'Dijeda'
                  : eventState.status === 'STOPPED'
                  ? 'Selesai'
                  : 'Ruang Tunggu'}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
              <span className="text-slate-400">Sisa Waktu:</span>
              <span className="font-mono font-extrabold text-white tabular-nums">
                {formatTimer(liveSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#A3EA2A]" aria-hidden="true" />
              <span className="text-slate-400">Peserta:</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {users.length}
              </span>
              <span className="text-slate-400 tabular-nums">
                ({finishedCount} tuntas)
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-1.5">
              <span className="text-slate-400">Rata-rata:</span>
              <span className="font-mono font-bold text-amber-300 tabular-nums">
                {avgScore.toLocaleString()} Poin
              </span>
            </div>
          </div>

          <span className="text-[11px] text-slate-400 hidden md:inline">
            Sinkron otomatis tiap 3 detik
          </span>
        </div>
      </div>

      {/* Notification Toast */}
      {statusNotice && (
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-3">
          <div className="p-3 rounded-xl bg-[#A3EA2A]/15 border border-[#A3EA2A]/35 text-[#A3EA2A] text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{statusNotice}</span>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Segmented Navigation Tabs */}
        <div className="flex flex-wrap border-b border-white/10 gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('OPERATIONS')}
            className={`pb-2.5 px-3 text-sm font-bold transition-colors border-b-2 flex items-center gap-2 min-h-[42px] ${
              activeTab === 'OPERATIONS'
                ? 'border-[#0BC2CF] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4 text-[#0BC2CF]" aria-hidden="true" />
            <span>Kontrol Pertandingan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PARTICIPANTS')}
            className={`pb-2.5 px-3 text-sm font-bold transition-colors border-b-2 flex items-center gap-2 min-h-[42px] ${
              activeTab === 'PARTICIPANTS'
                ? 'border-[#0BC2CF] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4 text-[#A3EA2A]" aria-hidden="true" />
            <span>Peserta ({users.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('QUESTIONS')}
            className={`pb-2.5 px-3 text-sm font-bold transition-colors border-b-2 flex items-center gap-2 min-h-[42px] ${
              activeTab === 'QUESTIONS'
                ? 'border-[#0BC2CF] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Daftar Soal ({challenges.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ARCHIVES')}
            className={`pb-2.5 px-3 text-sm font-bold transition-colors border-b-2 flex items-center gap-2 min-h-[42px] ${
              activeTab === 'ARCHIVES'
                ? 'border-[#0BC2CF] text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>Arsip &amp; Riwayat Juara</span>
          </button>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400 text-sm">
            <Loader2 className="w-8 h-8 animate-spin text-[#0BC2CF]" aria-hidden="true" />
            <span>Memuat panel kontrol panitia...</span>
          </div>
        ) : activeTab === 'OPERATIONS' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 8 Cols: Match Timer & Kotak Bonus */}
            <div className="lg:col-span-8 space-y-6">
              {/* Match Control Card */}
              <div className="rounded-2xl bg-[#1D273B] border border-white/15 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      Kendali Waktu &amp; Jalannya Pertandingan
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Atur durasi babak sebelum menekan Mulai, atau jeda dan tambah waktu saat acara berlangsung.
                    </p>
                  </div>
                  <span className="font-mono text-xl font-extrabold text-white tabular-nums bg-[#111827] px-3 py-1.5 rounded-xl border border-white/10">
                    {formatTimer(liveSeconds)}
                  </span>
                </div>

                {/* Duration Selector */}
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#0BC2CF]" aria-hidden="true" />
                    <span>Durasi Awal Pertandingan</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {[5, 10, 15, 20, 30, 45].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCustomMinutes(m)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition-colors min-h-[40px] active:scale-[0.96] ${
                          customMinutes === m
                            ? 'bg-[#0BC2CF] text-[#06282E]'
                            : 'bg-[#161E2D] border border-white/10 text-slate-200 hover:bg-[#24314A]'
                        }`}
                      >
                        {m} Menit
                      </button>
                    ))}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <input
                        type="number"
                        min={1}
                        max={180}
                        aria-label="Durasi custom dalam menit"
                        value={customMinutes}
                        onChange={(e) => setCustomMinutes(Number(e.target.value) || 30)}
                        className="w-20 bg-[#111827] border border-white/15 text-white font-mono text-sm px-2.5 py-1.5 rounded-xl text-center focus:border-[#0BC2CF] focus:outline-none min-h-[40px]"
                      />
                      <span className="text-xs text-slate-400 font-semibold">Menit</span>
                    </div>
                  </div>
                </div>

                {/* Primary Match State Actions */}
                <div className="pt-1 flex flex-wrap gap-3">
                  {eventState.status === 'WAITING' || eventState.status === 'STOPPED' ? (
                    <button
                      type="button"
                      disabled={isActionLoading}
                      onClick={handleStartEvent}
                      className="flex-1 arcade-btn-lime py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Mulai Pertandingan ({customMinutes} Menit)</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={handleTogglePause}
                        className="arcade-btn-amber py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {eventState.status === 'PAUSED' ? (
                          <>
                            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                            <span>Lanjutkan Timer</span>
                          </>
                        ) : (
                          <>
                            <Pause className="w-4 h-4 fill-current" aria-hidden="true" />
                            <span>Jeda Timer</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => handleAddTime(2)}
                        className="arcade-btn-slate py-3 px-3.5 text-xs font-mono flex items-center justify-center gap-1 disabled:opacity-50"
                        title="Tambah 2 menit ke waktu tersisa"
                      >
                        +2 Menit
                      </button>

                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={() => handleAddTime(5)}
                        className="arcade-btn-slate py-3 px-3.5 text-xs font-mono flex items-center justify-center gap-1 disabled:opacity-50"
                        title="Tambah 5 menit ke waktu tersisa"
                      >
                        +5 Menit
                      </button>

                      <button
                        type="button"
                        disabled={isActionLoading}
                        onClick={handleStopEvent}
                        className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 min-h-[44px] active:scale-[0.96] transition-transform disabled:opacity-50 ml-auto"
                      >
                        <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Akhiri Acara</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Bonus Box (Kotak Bonus) Trigger Card */}
              <div className="rounded-2xl bg-[#1D273B] border border-amber-400/35 p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <h2 className="font-extrabold text-sm text-white">
                      Luncurkan Kotak Bonus (Air Drop)
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-amber-300 font-bold">
                    Jendela klaim: 12 detik • Kuota 3 tercepat
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Kirim Kotak Bonus ke layar semua peserta yang sedang bertanding. Hanya 3 peserta pertama yang berhasil menekan Ambil yang berhak memilih Kartu Aksi.
                </p>
                <button
                  type="button"
                  disabled={isActionLoading || eventState.status !== 'RUNNING'}
                  onClick={handleTriggerAirDrop}
                  className="w-full arcade-btn-amber py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  <Package className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {eventState.status === 'RUNNING'
                      ? 'Luncurkan Kotak Bonus ke Semua Peserta'
                      : 'Aktif Saat Pertandingan Berlangsung'}
                  </span>
                </button>
              </div>
            </div>

            {/* Right 4 Cols: Tournament Reset Controls */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-[#1D273B] border border-rose-500/35 p-5 space-y-4">
                <div className="flex items-center gap-2 text-rose-300 border-b border-white/10 pb-3">
                  <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h2 className="font-extrabold text-sm text-white">Reset &amp; Bersihkan Arena</h2>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Sebelum dikosongkan, hasil dan peringkat sesi saat ini otomatis tersimpan ke{' '}
                  <Link href="/history" className="text-[#0BC2CF] underline font-semibold">
                    Riwayat Juara
                  </Link>
                  .
                </p>

                <div className="space-y-2 p-3.5 rounded-xl bg-[#161E2D] border border-white/10">
                  <span className="text-xs font-extrabold text-white block">
                    1. Reset Skor &amp; Progres Saja
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Semua skor dan soal dikembalikan ke awal, sedangkan daftar peserta di lobi tetap dipertahankan.
                  </p>
                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={() =>
                      setConfirmModal({
                        isOpen: true,
                        mode: 'SCORES_ONLY',
                        title: 'Konfirmasi Reset Skor Peserta',
                        description:
                          'Skor, progres soal, dan riwayat submit semua peserta akan dikembalikan ke Level 1 dengan 0 Poin. Nama peserta tetap tersimpan.',
                      })
                    }
                    className="w-full mt-1 py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Skor Semua Peserta</span>
                  </button>
                </div>

                <div className="space-y-2 p-3.5 rounded-xl bg-[#161E2D] border border-rose-500/25">
                  <span className="text-xs font-extrabold text-rose-300 block">
                    2. Kosongkan Arena (Sesi Baru)
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Arsipkan klasemen sekarang lalu hapus semua peserta dari sesi aktif agar acara berikutnya dimulai dari nol.
                  </p>
                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={() =>
                      setConfirmModal({
                        isOpen: true,
                        mode: 'ALL_USERS',
                        title: 'Konfirmasi Kosongkan Arena',
                        description:
                          'Semua nama peserta dan jawaban pada sesi aktif akan dihapus dan sesi browser peserta dikembalikan ke halaman daftar.',
                      })
                    }
                    className="w-full mt-1 py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 min-h-[40px] active:scale-[0.96] transition-transform"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Arsipkan &amp; Kosongkan Arena</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === 'PARTICIPANTS' ? (
          <AdminParticipantsPanel
            users={users}
            onRefresh={() => syncLiveState(false)}
            onNotify={showNotification}
          />
        ) : activeTab === 'QUESTIONS' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-white">Daftar Soal Kompetisi</h2>
                <p className="text-xs text-slate-400">
                  Mendukung soal Isian Kata/Flag maupun Pilihan Ganda (A, B, C, D).
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setQuestionModal({
                    isOpen: true,
                    isEditing: false,
                    level: challenges.length + 1,
                    category: 'Pengetahuan TDI HMIF',
                    question_type: 'FLAG',
                    question_text: '',
                    options: ['', '', '', ''],
                    flag_answer: '',
                    points: 100,
                    hint: '',
                  })
                }
                className="arcade-btn-lime px-4 py-2 text-xs flex items-center gap-1.5 min-h-[42px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Tambah Soal Baru</span>
              </button>
            </div>

            <div className="rounded-2xl bg-[#161E2D] border border-white/15 p-0 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-[#1D273B] text-slate-300 font-bold">
                    <th className="py-3 px-3">No</th>
                    <th className="py-3 px-3">Tipe</th>
                    <th className="py-3 px-3 hidden lg:table-cell">Topik</th>
                    <th className="py-3 px-3">Teks Soal</th>
                    <th className="py-3 px-3">Kunci</th>
                    <th className="py-3 px-3 text-right">Poin</th>
                    <th className="py-3 px-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {challenges.map((ch) => (
                    <tr key={ch.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3 font-mono font-bold text-[#0BC2CF] tabular-nums">
                        {ch.level < 10 ? `0${ch.level}` : ch.level}
                      </td>
                      <td className="py-3 px-3">
                        {ch.question_type === 'MULTIPLE_CHOICE' ? (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                            <ListChecks className="w-3 h-3" aria-hidden="true" /> Pilihan Ganda
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-[#A3EA2A]/15 border border-[#A3EA2A]/30 text-[#A3EA2A] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                            <Key className="w-3 h-3" aria-hidden="true" /> Isian Singkat
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-300 font-medium hidden lg:table-cell">
                        {ch.category || 'Umum IT'}
                      </td>
                      <td className="py-3 px-3 text-slate-100 leading-relaxed max-w-[180px] sm:max-w-[260px] lg:max-w-sm">
                        <div className="truncate">{ch.question_text}</div>
                        <div className="text-[11px] text-slate-400 lg:hidden truncate">
                          {ch.category || 'Umum IT'}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-amber-300 font-bold whitespace-nowrap">
                        {ch.flag_answer}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#A3EA2A] font-bold tabular-nums whitespace-nowrap">
                        +{ch.points}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setQuestionModal({
                                isOpen: true,
                                isEditing: true,
                                id: ch.id,
                                level: ch.level,
                                category: ch.category || 'Pengetahuan Umum',
                                question_type: ch.question_type || 'FLAG',
                                question_text: ch.question_text,
                                options: ch.options && ch.options.length > 0 ? ch.options : ['', '', '', ''],
                                flag_answer: ch.flag_answer,
                                points: ch.points,
                                hint: ch.hint || '',
                              })
                            }
                            className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                            title="Ubah Soal"
                            aria-label={`Ubah Soal ${ch.level}`}
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(ch.id, ch.level)}
                            className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                            title="Hapus Soal"
                            aria-label={`Hapus Soal ${ch.level}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <AdminArchivesPanel onNotify={showNotification} />
        )}
      </main>

      {/* 2-STEP CONFIRMATION MODAL FOR RESET OPERATIONS */}
      {confirmModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={confirmModal.title}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
        >
          <div className="w-full max-w-[440px] rounded-2xl bg-[#1D273B] border border-rose-500/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-rose-300">
              <ShieldAlert className="w-6 h-6 shrink-0" aria-hidden="true" />
              <h3 className="font-extrabold text-base text-white">{confirmModal.title}</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {confirmModal.description}
            </p>

            <div className="p-3.5 rounded-xl bg-[#111827] border border-white/10 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-200 block">
                  Judul Arsip Hasil Pertandingan
                </label>
                <input
                  type="text"
                  disabled={skipArchiveOnReset}
                  value={archiveTitleInput}
                  onChange={(e) => setArchiveTitleInput(e.target.value)}
                  placeholder="Contoh: Mini CTF Generatics Sesi 1"
                  className="w-full bg-[#161E2D] border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:border-[#0BC2CF] focus:outline-none disabled:opacity-40"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipArchiveOnReset}
                  onChange={(e) => setSkipArchiveOnReset(e.target.checked)}
                  className="w-4 h-4 rounded accent-rose-500"
                />
                <span>Kosongkan tanpa menyimpan ke arsip (khusus uji coba)</span>
              </label>
            </div>

            <div className="pt-1 flex gap-2.5">
              <button
                type="button"
                disabled={isActionLoading}
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="flex-1 arcade-btn-slate py-2.5 px-4 text-xs"
              >
                Batalkan
              </button>
              <button
                type="button"
                disabled={isActionLoading}
                onClick={handleExecuteReset}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 min-h-[44px] active:scale-[0.96] transition-transform"
              >
                {isActionLoading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
                <span>Ya, Reset Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUESTION EDITOR MODAL */}
      {questionModal.isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={questionModal.isEditing ? `Ubah Soal Level ${questionModal.level}` : 'Tambah Soal Baru'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto"
        >
          <div className="w-full max-w-[560px] rounded-2xl bg-[#1D273B] border border-white/15 p-5 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                {questionModal.isEditing ? (
                  <Pencil className="w-4 h-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4 text-[#A3EA2A]" aria-hidden="true" />
                )}
                <span>{questionModal.isEditing ? `Ubah Soal Level ${questionModal.level}` : 'Tambah Soal Baru'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setQuestionModal((prev) => ({ ...prev, isOpen: false }))}
                className="w-9 h-9 rounded-xl bg-white/5 text-slate-300 hover:text-white flex items-center justify-center"
                aria-label="Tutup editor soal"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestionSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-200 block">Nomor Urut Soal</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={questionModal.level}
                    onChange={(e) => setQuestionModal({ ...questionModal, level: Number(e.target.value) || 1 })}
                    className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white font-mono focus:border-[#0BC2CF] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-200 block">Bobot Poin</label>
                  <input
                    type="number"
                    min={10}
                    step={10}
                    required
                    value={questionModal.points}
                    onChange={(e) => setQuestionModal({ ...questionModal, points: Number(e.target.value) || 100 })}
                    className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white font-mono focus:border-[#0BC2CF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-200 block">Topik / Kategori</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Pengetahuan TDI HMIF / Kriptografi"
                  value={questionModal.category}
                  onChange={(e) => setQuestionModal({ ...questionModal, category: e.target.value })}
                  className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white focus:border-[#0BC2CF] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-200 block">Tipe Soal</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="qType"
                      checked={questionModal.question_type === 'FLAG'}
                      onChange={() => setQuestionModal({ ...questionModal, question_type: 'FLAG' })}
                      className="accent-[#0BC2CF]"
                    />
                    <span className="text-slate-200">Isian Kata / Flag</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="qType"
                      checked={questionModal.question_type === 'MULTIPLE_CHOICE'}
                      onChange={() => setQuestionModal({ ...questionModal, question_type: 'MULTIPLE_CHOICE' })}
                      className="accent-[#0BC2CF]"
                    />
                    <span className="text-slate-200">Pilihan Ganda (A, B, C, D)</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-200 block">Pertanyaan Soal</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ketik teks pertanyaan untuk peserta..."
                  value={questionModal.question_text}
                  onChange={(e) => setQuestionModal({ ...questionModal, question_text: e.target.value })}
                  className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white focus:border-[#0BC2CF] focus:outline-none leading-relaxed"
                />
              </div>

              {questionModal.question_type === 'MULTIPLE_CHOICE' ? (
                <div className="space-y-2 p-3.5 bg-[#161E2D] rounded-xl border border-white/10">
                  <label className="font-bold text-amber-300 block">4 Pilihan Jawaban</label>
                  {['A', 'B', 'C', 'D'].map((letter, idx) => (
                    <div key={letter} className="flex items-center gap-2">
                      <span className="w-5 font-mono font-bold text-slate-400">{letter}.</span>
                      <input
                        type="text"
                        required
                        placeholder={`Teks pilihan ${letter}`}
                        value={questionModal.options[idx]?.replace(/^[A-Z]\.\s*/, '') || ''}
                        onChange={(e) => {
                          const nextOpts = [...questionModal.options];
                          nextOpts[idx] = `${letter}. ${e.target.value}`;
                          setQuestionModal({ ...questionModal, options: nextOpts });
                        }}
                        className="flex-1 bg-[#111827] border border-white/15 rounded-xl p-2 text-white focus:border-[#0BC2CF] focus:outline-none"
                      />
                    </div>
                  ))}

                  <div className="pt-2">
                    <label className="font-bold text-[#A3EA2A] block mb-1">Kunci Jawaban Benar</label>
                    <select
                      value={questionModal.flag_answer.charAt(0).toUpperCase() || 'A'}
                      onChange={(e) => setQuestionModal({ ...questionModal, flag_answer: e.target.value })}
                      className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white font-mono focus:border-[#A3EA2A] focus:outline-none"
                    >
                      <option value="A">Opsi A</option>
                      <option value="B">Opsi B</option>
                      <option value="C">Opsi C</option>
                      <option value="D">Opsi D</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="font-bold text-[#A3EA2A] block">Kunci Jawaban (Tidak sensitif huruf besar/kecil)</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: RIDHA atau HTML"
                    value={questionModal.flag_answer}
                    onChange={(e) => setQuestionModal({ ...questionModal, flag_answer: e.target.value })}
                    className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white font-mono uppercase focus:border-[#A3EA2A] focus:outline-none"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="font-bold text-slate-200 block">Petunjuk Opsional</label>
                <input
                  type="text"
                  placeholder="Petunjuk singkat untuk membantu peserta..."
                  value={questionModal.hint}
                  onChange={(e) => setQuestionModal({ ...questionModal, hint: e.target.value })}
                  className="w-full bg-[#111827] border border-white/15 rounded-xl p-2.5 text-white focus:border-[#0BC2CF] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setQuestionModal((prev) => ({ ...prev, isOpen: false }))}
                  className="arcade-btn-slate py-2.5 px-4 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isActionLoading}
                  className="arcade-btn-lime py-2.5 px-4 text-xs flex items-center gap-1.5"
                >
                  {isActionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : null}
                  <span>Simpan Soal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Question Performance Analysis Modal */}
      <QuestionAnalysisModal
        isOpen={isAnalysisModalOpen}
        onClose={() => setIsAnalysisModalOpen(false)}
      />
    </div>
  );
}
