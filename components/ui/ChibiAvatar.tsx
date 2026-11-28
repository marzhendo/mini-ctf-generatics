'use client';

import React, { useMemo } from 'react';
import { getChibiPreset, DEFAULT_AVATAR_COLOR } from '@/lib/avatars';

interface ChibiAvatarProps {
  avatarId?: string | null;
  bgColor?: string | null;
  size?: number;
  className?: string;
  animateHop?: boolean;
}

interface PixelRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

export function ChibiAvatar({
  avatarId,
  bgColor = DEFAULT_AVATAR_COLOR,
  size = 48,
  className = '',
  animateHop = false,
}: ChibiAvatarProps) {
  const preset = getChibiPreset(avatarId);

  const rects = useMemo(() => {
    const out: PixelRect[] = [];
    preset.grid.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        const color = preset.palette[ch];
        if (!color) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < row.length && row[x + w] === ch) {
          w++;
        }
        out.push({ x, y, w, fill: color });
        x += w;
      }
    });
    return out;
  }, [preset]);

  const resolvedBg = bgColor || DEFAULT_AVATAR_COLOR;

  return (
    <div
      className={`inline-flex items-center justify-center rounded-xl border-2 border-black/30 overflow-hidden shrink-0 select-none ${
        animateHop ? 'animate-chibi-hop' : ''
      } ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: resolvedBg,
        boxShadow: 'inset 0 -3px 0 rgba(0, 0, 0, 0.25)',
      }}
      aria-label={preset.name}
    >
      <svg
        viewBox="0 0 16 16"
        width={Math.round(size * 0.86)}
        height={Math.round(size * 0.86)}
        shapeRendering="crispEdges"
        className="pixel-crisp block"
        role="img"
        aria-hidden="true"
      >
        {rects.map((r, idx) => (
          <rect key={idx} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
        ))}
      </svg>
    </div>
  );
}
