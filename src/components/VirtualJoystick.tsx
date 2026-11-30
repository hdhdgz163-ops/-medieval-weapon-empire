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
    boxClass: 'w-[86px] h-[86px]',
    ringClass: 'w-[54px] h-[54px]',
    knobClass: 'w-9 h-9',
    maxRadius: 27,
  },
  medium: {
    boxClass: 'w-[106px] h-[106px]',
    ringClass: 'w-[68px] h-[68px]',
    knobClass: 'w-11 h-11',
    maxRadius: 34,
  },
  large: {
    boxClass: 'w-[126px] h-[126px]',
    ringClass: 'w-[82px] h-[82px]',
    knobClass: 'w-12 h-12',
    maxRadius: 42,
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
        background: 'radial-gradient(circle at 50% 42%, rgba(44, 31, 22, 0.92), rgba(18, 12, 8, 0.96))',
        border: active ? '2px solid rgba(243, 196, 93, 0.85)' : '2px solid rgba(217, 162, 67, 0.48)',
        boxShadow: active
          ? 'inset 0 2px 6px rgba(0,0,0,0.65), 0 0 18px rgba(243, 196, 93, 0.32)'
          : 'inset 0 2px 6px rgba(0,0,0,0.65), 0 8px 22px rgba(0,0,0,0.55)',
      }}
    >
      {/* Inner compass guide ring */}
      <div
        className={`${cfg.ringClass} rounded-full border border-dashed border-[#d9a243]/30 pointer-events-none`}
      />

      {/* Directional brass pips */}
      <span className="absolute top-1.5 text-[8px] text-[#d9a243]/70 pointer-events-none">▲</span>
      <span className="absolute bottom-1.5 text-[8px] text-[#d9a243]/70 pointer-events-none">▼</span>
      <span className="absolute left-2 text-[8px] text-[#d9a243]/70 pointer-events-none">◀</span>
      <span className="absolute right-2 text-[8px] text-[#d9a243]/70 pointer-events-none">▶</span>

      {/* Raised Golden Medallion Thumb Knob */}
      <div
        className={`absolute ${cfg.knobClass} rounded-full pointer-events-none flex items-center justify-center`}
        style={{
          background: 'linear-gradient(180deg, #f3c45d 0%, #c68526 100%)',
          border: '2px solid #ffe7a8',
          boxShadow: 'inset 0 2px 2px rgba(255,255,255,0.45), 0 4px 10px rgba(0,0,0,0.65)',
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px) scale(${active ? 1.06 : 1})`,
          transition: active ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div className="w-3.5 h-3.5 rounded-full border border-[#7a4b10]/50 bg-[#fff2c2]/35" />
      </div>
    </div>
  );
};
