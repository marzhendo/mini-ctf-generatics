'use client';

import React from 'react';
import {
  CHIBI_AVATARS,
  AVATAR_BG_SWATCHES,
  getChibiPreset,
} from '@/lib/avatars';
import { ChibiAvatar } from '@/components/ui/ChibiAvatar';
import { sound } from '@/lib/audio';
import { Check } from 'lucide-react';

interface ChibiPickerProps {
  selectedAvatarId: string;
  selectedColor: string;
  onSelectAvatar: (avatarId: string) => void;
  onSelectColor: (colorHex: string) => void;
  compact?: boolean;
}

export function ChibiPicker({
  selectedAvatarId,
  selectedColor,
  onSelectAvatar,
  onSelectColor,
  compact = false,
}: ChibiPickerProps) {
  const activePreset = getChibiPreset(selectedAvatarId);

  return (
    <div className="space-y-3">
      {/* Live Character Preview Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#111827] border border-white/10">
        <div className="flex items-center gap-3.5 min-w-0">
          <ChibiAvatar
            avatarId={selectedAvatarId}
            bgColor={selectedColor}
            size={compact ? 52 : 60}
            animateHop
          />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-white">
              {activePreset.name}
            </div>
            <p className="text-xs text-slate-400">
              {activePreset.tagline}
            </p>
          </div>
        </div>

        {/* Color Swatches */}
        <div className="flex items-center gap-2 sm:justify-end">
          {AVATAR_BG_SWATCHES.map((swatch) => {
            const isSelected = selectedColor === swatch.hex;
            return (
              <button
                key={swatch.id}
                type="button"
                onClick={() => {
                  sound.playBeep(950, 0.03);
                  onSelectColor(swatch.hex);
                }}
                aria-label={`Pilih warna latar ${swatch.label}`}
                className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-transform active:scale-95 ${
                  isSelected ? 'border-white scale-110' : 'border-black/40 opacity-85'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {isSelected && <Check className="w-3.5 h-3.5 text-[#111827] stroke-[3]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8 Pixel Chibi Grid */}
      <div className="grid grid-cols-4 gap-2">
        {CHIBI_AVATARS.map((avatar) => {
          const isSelected = avatar.id === selectedAvatarId;
          return (
            <button
              key={avatar.id}
              type="button"
              onClick={() => {
                sound.playBeep(1050, 0.03);
                onSelectAvatar(avatar.id);
              }}
              className={`p-2 rounded-xl border-2 flex flex-col items-center gap-1.5 transition-transform active:scale-95 min-h-[44px] ${
                isSelected
                  ? 'bg-[#24314A] border-[#A3EA2A] text-white'
                  : 'bg-[#161E2D] border-white/10 text-slate-300'
              }`}
            >
              <ChibiAvatar
                avatarId={avatar.id}
                bgColor={isSelected ? selectedColor : '#24314A'}
                size={compact ? 38 : 42}
              />
              <span className="text-[11px] font-semibold leading-tight text-center truncate w-full">
                {avatar.name.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
