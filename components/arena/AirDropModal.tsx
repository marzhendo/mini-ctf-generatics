'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  X,
  Zap,
  Snowflake,
  Flame,
  Magnet,
  Crosshair,
  Loader2,
  CheckCircle2,
  Timer,
} from 'lucide-react';
import { SkillType, RivalUser } from '@/lib/types';
import { getTopRivals } from '@/app/actions/getTopRivals';
import { deploySkill } from '@/app/actions/deploySkill';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { sound } from '@/lib/audio';

interface AirDropModalProps {
  isOpen: boolean;
  userId: string;
  onClose: () => void;
  onSkillDeployed: (skillType: SkillType, newScore?: number) => void;
  durationSeconds?: number;
}

export function AirDropModal({
  isOpen,
  userId,
  onClose,
  onSkillDeployed,
  durationSeconds = 15,
}: AirDropModalProps) {
  const [selectedSkill, setSelectedSkill] = useState<SkillType>('DOUBLE_POINTS');
  const [rivals, setRivals] = useState<RivalUser[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [isLoadingRivals, setIsLoadingRivals] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(durationSeconds);
  const deployRef = useRef(false);

  useEffect(() => {
    if (!isOpen || !userId) return;

    sound.playAirDropAlert();
    let isMounted = true;
    deployRef.current = false;
    setSecondsRemaining(durationSeconds);

    async function fetchRivals() {
      setIsLoadingRivals(true);
      setErrorMsg(null);
      const res = await getTopRivals(userId);
      if (isMounted) {
        if (res && res.length > 0) {
          setRivals(res);
          setSelectedTargetId(res[0].id);
        } else {
          setRivals([]);
        }
        setIsLoadingRivals(false);
      }
    }

    fetchRivals();

    return () => {
      isMounted = false;
    };
  }, [isOpen, userId, durationSeconds]);

  useEffect(() => {
    if (!isOpen) return;

    const endTime = Date.now() + durationSeconds * 1000;
    const timer = setInterval(() => {
      const now = Date.now();
      const diff = Math.ceil((endTime - now) / 1000);
      if (diff <= 0) {
        clearInterval(timer);
        setSecondsRemaining(0);
        handleAutoDeploy();
      } else {
        setSecondsRemaining(diff);
      }
    }, 200);

    return () => clearInterval(timer);
  }, [isOpen, durationSeconds]);

  const handleAutoDeploy = async () => {
    if (deployRef.current) return;
    deployRef.current = true;
    setIsDeploying(true);

    try {
      const res = await deploySkill({
        actorId: userId,
        skillType: 'DOUBLE_POINTS',
      });

      if (res.success) {
        sound.playSuccess();
        onSkillDeployed('DOUBLE_POINTS', res.new_score);
        onClose();
      } else {
        onClose();
      }
    } catch {
      onClose();
    }
  };

  if (!isOpen) return null;

  const isOffensive = selectedSkill !== 'DOUBLE_POINTS';

  const handleDeploy = async () => {
    if (isDeploying || deployRef.current) return;
    if (isOffensive && rivals.length === 0) {
      setErrorMsg('Belum ada peserta lawan yang bisa ditarget. Pilih kartu Poin 2x Lipat untuk dirimu sendiri.');
      return;
    }
    if (isOffensive && !selectedTargetId) {
      setErrorMsg('Pilih salah satu peserta lawan sebagai target.');
      return;
    }

    deployRef.current = true;
    setIsDeploying(true);
    setErrorMsg(null);
    sound.playBeep(1200, 0.08);

    try {
      const res = await deploySkill({
        actorId: userId,
        skillType: selectedSkill,
        targetId: isOffensive ? selectedTargetId : undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error || 'Gagal memakai kartu aksi.');
        setIsDeploying(false);
        deployRef.current = false;
        sound.playError();
        return;
      }

      sound.playSuccess();
      onSkillDeployed(selectedSkill, res.new_score);
      onClose();
    } catch {
      setErrorMsg('Koneksi terganggu saat memakai kartu aksi.');
      setIsDeploying(false);
      deployRef.current = false;
    }
  };

  const percentage = Math.max(0, (secondsRemaining / durationSeconds) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 overflow-y-auto">
      <div className="w-full max-w-[420px] dev-card bg-[#1D273B] border-amber-400/40 p-0 overflow-hidden shadow-2xl my-auto">
        {/* Header */}
        <header className="px-4 py-3 bg-[#161E2D] border-b border-white/10 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <Image
              src="/img/assets/airdrop_crate_3d.png"
              alt="Kotak Bonus"
              width={26}
              height={26}
              className="object-contain"
            />
            <h3 className="text-sm font-extrabold text-white">
              Pilih Kartu Aksi
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playBeep(600, 0.03);
              onClose();
            }}
            aria-label="Tutup Kotak Bonus"
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white/5 text-slate-300 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Timer Strip */}
        <div className="bg-[#111827] px-4 py-2 border-b border-white/10">
          <div className="flex justify-between items-center text-xs text-slate-300 mb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-amber-300">
              <Timer className="w-3.5 h-3.5 text-amber-400" />
              <span>Sisa waktu pilih: <strong className="font-mono tabular-nums">{secondsRemaining} dtk</strong></span>
            </span>
            <span className="text-[11px] text-slate-400">Otomatis Poin 2x jika habis</span>
          </div>
          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-amber-400 h-full rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        <div className="p-4 space-y-4 max-h-[75dvh] overflow-y-auto">
          {/* 2x2 Action Card Grid (Zero purple) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                sound.playBeep(900, 0.04);
                setSelectedSkill('DOUBLE_POINTS');
              }}
              className={`text-left p-3 rounded-xl border-2 flex flex-col justify-between min-h-[108px] active:scale-[0.98] transition-transform ${
                selectedSkill === 'DOUBLE_POINTS'
                  ? 'bg-[#24314A] border-[#A3EA2A] text-white'
                  : 'bg-[#161E2D] border-white/10 text-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#A3EA2A]/15 text-[#A3EA2A]">
                    Bonus
                  </span>
                  <Zap className="w-4 h-4 text-[#A3EA2A]" />
                </div>
                <h4 className="text-xs font-extrabold text-white">Poin 2x Lipat</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-tight">
                  Gandakan poin pada soal berikutnya jika benar.
                </p>
              </div>
              <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] font-bold text-slate-400">
                Untuk diri sendiri
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playBeep(950, 0.04);
                setSelectedSkill('FREEZE_TIME');
              }}
              className={`text-left p-3 rounded-xl border-2 flex flex-col justify-between min-h-[108px] active:scale-[0.98] transition-transform ${
                selectedSkill === 'FREEZE_TIME'
                  ? 'bg-[#24314A] border-[#0BC2CF] text-white'
                  : 'bg-[#161E2D] border-white/10 text-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#0BC2CF]/15 text-[#0BC2CF]">
                    Kunci
                  </span>
                  <Snowflake className="w-4 h-4 text-[#0BC2CF]" />
                </div>
                <h4 className="text-xs font-extrabold text-white">Beku 15 Detik</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-tight">
                  Kunci layar salah satu lawan selama 15 detik.
                </p>
              </div>
              <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] font-bold text-slate-400">
                Pilih 1 lawan
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playBeep(1000, 0.04);
                setSelectedSkill('DEDUCT_POINTS');
              }}
              className={`text-left p-3 rounded-xl border-2 flex flex-col justify-between min-h-[108px] active:scale-[0.98] transition-transform ${
                selectedSkill === 'DEDUCT_POINTS'
                  ? 'bg-[#24314A] border-amber-400 text-white'
                  : 'bg-[#161E2D] border-white/10 text-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300">
                    Potong
                  </span>
                  <Flame className="w-4 h-4 text-amber-400" />
                </div>
                <h4 className="text-xs font-extrabold text-white">Kurangi 100</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-tight">
                  Potong 100 poin langsung dari skor lawan.
                </p>
              </div>
              <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] font-bold text-slate-400">
                Pilih 1 lawan
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playBeep(1050, 0.04);
                setSelectedSkill('STEAL_POINTS');
              }}
              className={`text-left p-3 rounded-xl border-2 flex flex-col justify-between min-h-[108px] active:scale-[0.98] transition-transform ${
                selectedSkill === 'STEAL_POINTS'
                  ? 'bg-[#24314A] border-rose-400 text-white'
                  : 'bg-[#161E2D] border-white/10 text-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-300">
                    Rebut
                  </span>
                  <Magnet className="w-4 h-4 text-rose-400" />
                </div>
                <h4 className="text-xs font-extrabold text-white">Curi 100 Poin</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-tight">
                  Ambil 100 poin lawan lalu tambahkan ke skormu.
                </p>
              </div>
              <div className="mt-2 pt-1.5 border-t border-white/10 text-[10px] font-bold text-slate-400">
                Pilih 1 lawan
              </div>
            </button>
          </div>

          {/* Target Selection */}
          {isOffensive && (
            <section className="rounded-xl bg-[#111827] border border-white/10 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4 text-[#0BC2CF]" />
                  <span>Pilih Lawan (5 Teratas)</span>
                </span>
              </div>

              {isLoadingRivals ? (
                <div className="py-4 flex items-center justify-center text-slate-400 text-xs gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0BC2CF]" />
                  <span>Memuat daftar peserta...</span>
                </div>
              ) : rivals.length === 0 ? (
                <div className="py-3 text-center text-slate-400 text-xs">
                  Belum ada peserta lain yang bisa ditarget.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {rivals.map((rival) => {
                    const isSelected = rival.id === selectedTargetId;
                    return (
                      <button
                        key={rival.id}
                        type="button"
                        onClick={() => {
                          sound.playBeep(850, 0.03);
                          setSelectedTargetId(rival.id);
                        }}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left min-h-[48px] transition-colors ${
                          isSelected
                            ? 'bg-[#24314A] border-[#0BC2CF] text-white'
                            : 'bg-[#161E2D] border-white/10 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ChibiAvatar
                            avatarId={rival.avatar_id}
                            bgColor={rival.avatar_color}
                            size={32}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">
                                {rival.name}
                              </span>
                              <span className="px-1.5 py-0.5 bg-white/10 text-slate-300 font-mono text-[10px] rounded">
                                #{rival.rank}
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400">
                              Soal {rival.current_level}
                              {rival.is_frozen ? ' • Sedang Beku' : ''}
                            </span>
                          </div>
                        </div>

                        <span className="font-mono text-xs text-amber-300 font-bold tabular-nums shrink-0">
                          {rival.score} Poin
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {!isOffensive && (
            <div className="p-3 rounded-xl bg-[#A3EA2A]/10 border border-[#A3EA2A]/30 flex items-center gap-2.5 text-[#A3EA2A] text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Poin jawaban benar pada soal berikutnya otomatis dikalikan 2.</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/35 rounded-xl text-rose-200 text-xs">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleDeploy}
            disabled={isDeploying || (isOffensive && !selectedTargetId && rivals.length > 0)}
            className="w-full arcade-btn-lime py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-40"
          >
            {isDeploying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#111827]" />
                <span>Mengaktifkan...</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Pakai Kartu Sekarang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
