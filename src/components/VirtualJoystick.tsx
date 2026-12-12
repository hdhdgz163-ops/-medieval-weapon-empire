import React, { useRef, useState } from 'react';
import { JoystickSize } from '../game/settings';

interface VirtualJoystickProps {
  onChange: (dx: number, dy: number) => void;
  size?: JoystickSize;
  opacity?: number;
  ariaLabel?: string;
}

const SIZE_CONFIG: Record<JoystickSize, { boxClass: string; ringClass: string; knobClass: string; maxRadius: number }> = {
  small: {
    boxClass: 'w-[84px] h-[84px]',
    ringClass: 'w-[54px] h-[54px]',
    knobClass: 'w-9 h-9',
    maxRadius: 26,
  },
  medium: {
    boxClass: 'w-[100px] h-[100px]',
    ringClass: 'w-[64px] h-[64px]',
    knobClass: 'w-11 h-11',
    maxRadius: 32,
  },
  large: {
    boxClass: 'w-[118px] h-[118px]',
    ringClass: 'w-[76px] h-[76px]',
    knobClass: 'w-12 h-12',
    maxRadius: 40,
  },
};

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  onChange,
  size = 'medium',
  opacity = 0.88,
  ariaLabel = 'Movement Joystick',
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const cfg = SIZE_CONFIG[size];

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > cfg.maxRadius) {
      dx = (dx / dist) * cfg.maxRadius;
      dy = (dy / dist) * cfg.maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    // Screen +X is right, screen -Y is up/forward
    onChange(dx / cfg.maxRadius, -dy / cfg.maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const resetStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      dir="ltr"
      role="application"
      aria-label={ariaLabel}
      data-testid="virtual-joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetStick}
      onPointerCancel={resetStick}
      className={`pointer-events-auto relative ${cfg.boxClass} rounded-full flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing transition-transform duration-100`}
      style={{
        opacity,
        background: 'radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.34), rgba(29, 39, 71, 0.26))',
        border: active ? '3px solid #ffffff' : '3px solid rgba(255, 255, 255, 0.82)',
        boxShadow: active
          ? 'inset 0 2px 6px rgba(29, 39, 71, 0.28), 0 0 0 3px rgba(47, 115, 230, 0.4), 0 6px 14px rgba(10, 14, 30, 0.32)'
          : 'inset 0 2px 6px rgba(29, 39, 71, 0.25), 0 4px 12px rgba(10, 14, 30, 0.28)',
      }}
    >
      {/* Inner clean guide ring */}
      <div
        className={`${cfg.ringClass} rounded-full border-2 border-dashed border-white/55 pointer-events-none`}
      />

      {/* Glossy Arcade Thumb Knob */}
      <div
        className={`absolute ${cfg.knobClass} rounded-full pointer-events-none flex items-center justify-center`}
        style={{
          background: 'linear-gradient(180deg, #6cb6ff 0%, #2f73e6 100%)',
          border: '3px solid #ffffff',
          boxShadow: 'inset 0 2px 2px rgba(255,255,255,0.55), 0 3px 0 #1a4596, 0 6px 12px rgba(10,14,30,0.35)',
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px) scale(${active ? 1.07 : 1})`,
          transition: active ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div className="w-3.5 h-2 rounded-full bg-white/55 -translate-y-1.5" />
      </div>
    </div>
  );
};
