import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { isCssPortraitRotated, ViewportState } from '../game/fullscreen';
import { GravityDir } from '../game/types';

interface MobileControlsProps {
  activeGravity: GravityDir;
  sensitivity: number;
  visible: boolean;
  viewport: ViewportState;
  onJoystickMove: (x: number, y: number) => void;
  onShiftGravity: (dir: GravityDir) => void;
  onJump: () => void;
}

const GRAVITY_BUTTON_THEMES: Record<
  GravityDir,
  {
    label: string;
    short: string;
    activeClass: string;
    ringColor: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  up: {
    label: 'Gravity Up',
    short: 'UP',
    activeClass:
      'bg-violet-500/95 border-violet-300 text-slate-950 shadow-[0_0_18px_rgba(167,139,250,0.55)]',
    ringColor: 'border-violet-400',
    Icon: ArrowUp,
  },
  down: {
    label: 'Gravity Down',
    short: 'DN',
    activeClass:
      'bg-cyan-400/95 border-cyan-200 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.55)]',
    ringColor: 'border-cyan-400',
    Icon: ArrowDown,
  },
  left: {
    label: 'Gravity Left',
    short: 'LT',
    activeClass:
      'bg-sky-400/95 border-sky-200 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.55)]',
    ringColor: 'border-sky-400',
    Icon: ArrowLeft,
  },
  right: {
    label: 'Gravity Right',
    short: 'RT',
    activeClass:
      'bg-amber-400/95 border-amber-200 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.55)]',
    ringColor: 'border-amber-400',
    Icon: ArrowRight,
  },
};

export const MobileControls: React.FC<MobileControlsProps> = ({
  activeGravity,
  sensitivity,
  visible,
  viewport,
  onJoystickMove,
  onShiftGravity,
  onJump,
}) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const activeTouchId = useRef<number | null>(null);
  const inputModeRef = useRef<'pointer' | 'touch' | null>(null);
  const onJoystickMoveRef = useRef(onJoystickMove);
  onJoystickMoveRef.current = onJoystickMove;
  const sensitivityRef = useRef(sensitivity);
  sensitivityRef.current = sensitivity;

  const lastGravTapRef = useRef<Partial<Record<GravityDir, number>>>({});
  const lastJumpTapRef = useRef<number>(0);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [pulseSeq, setPulseSeq] = useState<{ dir: GravityDir; key: number } | null>(null);
  const [jumpSeq, setJumpSeq] = useState(0);

  const isUltraCompact = viewport.height <= 390;
  const isCompactLandscape = viewport.isCompactLandscape || viewport.height <= 480;
  const maxRadius = isUltraCompact ? 26 : isCompactLandscape ? 34 : 36;
  const maxRadiusRef = useRef(maxRadius);
  maxRadiusRef.current = maxRadius;

  const resetJoystick = () => {
    activePointerId.current = null;
    activeTouchId.current = null;
    inputModeRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMoveRef.current(0, 0);
  };

  useEffect(() => {
    if (!visible) {
      resetJoystick();
    }
  }, [visible]);

  useEffect(() => {
    return () => {
      activePointerId.current = null;
      activeTouchId.current = null;
      inputModeRef.current = null;
      onJoystickMoveRef.current(0, 0);
    };
  }, []);

  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const radius = maxRadiusRef.current;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const sdx = clientX - cx;
    const sdy = clientY - cy;
    const rotated = isCssPortraitRotated();
    const dx = rotated ? sdy : sdx;
    const dy = rotated ? -sdx : sdy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, radius);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 0 ? Math.cos(angle) * clamped : 0;
    const ny = dist > 0 ? Math.sin(angle) * clamped : 0;

    setKnobOffset({ x: nx, y: ny });

    const rawNormX = nx / radius;
    const rawNormY = -ny / radius;
    const mag = Math.hypot(rawNormX, rawNormY);
    if (mag < 0.12) {
      onJoystickMoveRef.current(0, 0);
    } else {
      const scaled = Math.min(1, mag * sensitivityRef.current);
      const factor = scaled / mag;
      onJoystickMoveRef.current(rawNormX * factor, rawNormY * factor);
    }
  };

  // Window-level pointer & touch tracking + non-passive touchstart/touchmove prevention
  useEffect(() => {
    if (!visible) return;
    const el = baseRef.current;
    if (!el) return;

    const onWindowPointerMove = (e: PointerEvent) => {
      if (inputModeRef.current !== 'pointer' || activePointerId.current !== e.pointerId) return;
      updateJoystickFromPointer(e.clientX, e.clientY);
    };

    const onWindowPointerEnd = (e: PointerEvent) => {
      if (inputModeRef.current !== 'pointer' || activePointerId.current !== e.pointerId) return;
      try {
        if (el.hasPointerCapture?.(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      resetJoystick();
    };

    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      if (inputModeRef.current === 'pointer') return;
      if (activeTouchId.current !== null) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      inputModeRef.current = 'touch';
      activeTouchId.current = touch.identifier;
      setIsDragging(true);
      updateJoystickFromPointer(touch.clientX, touch.clientY);
    };

    const onTouchMove = (e: TouchEvent) => {
      const targetNode = e.target as Node | null;
      if (targetNode && el.contains(targetNode)) {
        e.preventDefault();
      }
      if (inputModeRef.current !== 'touch' || activeTouchId.current === null) return;
      e.preventDefault();
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.identifier === activeTouchId.current) {
          updateJoystickFromPointer(t.clientX, t.clientY);
          break;
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (inputModeRef.current !== 'touch' || activeTouchId.current === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId.current) {
          e.preventDefault();
          resetJoystick();
          break;
        }
      }
    };

    const onWindowBlur = () => {
      if (activePointerId.current !== null || activeTouchId.current !== null) {
        resetJoystick();
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onTouchEnd, { passive: false });
    window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', onWindowPointerEnd, { passive: true });
    window.addEventListener('pointercancel', onWindowPointerEnd, { passive: true });
    window.addEventListener('blur', onWindowBlur);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [visible]);

  if (!visible) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (inputModeRef.current === 'touch') return;
    if (activePointerId.current !== null) return;
    e.preventDefault();
    inputModeRef.current = 'pointer';
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore WebView pointer capture edge failures
    }
    activePointerId.current = e.pointerId;
    setIsDragging(true);
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (inputModeRef.current !== 'pointer' || activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    updateJoystickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (inputModeRef.current !== 'pointer' || activePointerId.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    resetJoystick();
  };

  const triggerGravityTap = (dir: GravityDir) => {
    const now = performance.now();
    if (now - (lastGravTapRef.current[dir] ?? 0) < 140) return;
    lastGravTapRef.current[dir] = now;
    setPulseSeq({ dir, key: Date.now() + Math.random() });
    onShiftGravity(dir);
  };

  const triggerJumpTap = () => {
    const now = performance.now();
    if (now - lastJumpTapRef.current < 140) return;
    lastJumpTapRef.current = now;
    setJumpSeq((s) => s + 1);
    onJump();
  };

  const gravBtnSize = isUltraCompact
    ? 'w-11 h-11'
    : isCompactLandscape
      ? 'w-11 h-11 sm:w-12 sm:h-12'
      : 'w-12 h-12 sm:w-[54px] sm:h-[54px]';

  const renderGravityBtn = (dir: GravityDir) => {
    const theme = GRAVITY_BUTTON_THEMES[dir];
    const Icon = theme.Icon;
    const active = activeGravity === dir;
    const pulsing = pulseSeq?.dir === dir;

    return (
      <motion.button
        key={dir}
        type="button"
        whileTap={{ scale: 0.88 }}
        animate={{ scale: active ? 1.06 : 1 }}
        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
        onPointerDown={(e) => {
          e.preventDefault();
          triggerGravityTap(dir);
        }}
        onClick={() => triggerGravityTap(dir)}
        aria-label={theme.label}
        aria-pressed={active}
        className={`relative flex flex-col items-center justify-center ${gravBtnSize} rounded-xl border transition-colors touch-none select-none cursor-pointer active:scale-90 ${
          active
            ? theme.activeClass
            : 'bg-[#09111f]/82 border-slate-500/75 text-slate-200 hover:border-cyan-400/60'
        }`}
      >
        {pulsing && (
          <motion.span
            key={pulseSeq?.key}
            initial={{ scale: 0.85, opacity: 0.9 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className={`absolute inset-0 rounded-xl border-2 pointer-events-none ${theme.ringColor}`}
          />
        )}
        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
        <span className="text-[9px] font-display font-bold leading-none mt-0.5 tracking-wider">
          {theme.short}
        </span>
      </motion.button>
    );
  };

  const joystickSize = isUltraCompact
    ? 'w-24 h-24'
    : isCompactLandscape
      ? 'w-28 h-28'
      : 'w-28 h-28 sm:w-32 sm:h-32';

  const jumpSize = isUltraCompact
    ? 'w-14 h-14'
    : isCompactLandscape
      ? 'w-16 h-16'
      : 'w-16 h-16 sm:w-20 sm:h-20';

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 safe-area-controls pb-3 sm:pb-4 flex items-end justify-between gap-2 pointer-events-none">
      {/* Left: Free Fire-Style Floating Virtual Joystick */}
      <div
        ref={baseRef}
        data-joystick="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handlePointerUp}
        aria-label="Movement joystick"
        className={`pointer-events-auto relative ${joystickSize} rounded-full bg-[#09111f]/68 border-2 border-cyan-400/35 flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing shadow-[0_0_24px_rgba(6,182,212,0.16)]`}
      >
        <div
          className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border pointer-events-none transition-colors ${
            isDragging ? 'border-cyan-400/70' : 'border-slate-600/70'
          }`}
        />
        <div
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className={`absolute w-11 h-11 sm:w-14 sm:h-14 rounded-full border-2 pointer-events-none transition-colors ${
            isDragging
              ? 'bg-cyan-400/95 border-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.65)]'
              : 'bg-slate-700/85 border-cyan-300/60'
          }`}
        />
      </div>

      {/* Right: 4-Direction Gravity Diamond + Tactical Jump Button */}
      <div className="pointer-events-auto flex items-end gap-3 sm:gap-5 touch-none select-none">
        <div className="grid grid-cols-3 grid-rows-3 gap-1 sm:gap-1.5 items-center justify-items-center">
          <div />
          {renderGravityBtn('up')}
          <div />

          {renderGravityBtn('left')}

          <div className="w-10 h-10 rounded-lg bg-[#09111f]/75 border border-slate-700/70 flex items-center justify-center text-[9px] font-display font-bold text-slate-400">
            GRAV
          </div>

          {renderGravityBtn('right')}

          <div />
          {renderGravityBtn('down')}
          <div />
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          transition={{ duration: 0.12 }}
          onPointerDown={(e) => {
            e.preventDefault();
            triggerJumpTap();
          }}
          onClick={() => triggerJumpTap()}
          aria-label="Jump"
          className={`relative ${jumpSize} rounded-2xl bg-emerald-500/92 hover:bg-emerald-400 active:scale-90 border-2 border-emerald-200/90 text-slate-950 font-display font-bold text-xs sm:text-sm tracking-wider shadow-[0_0_20px_rgba(16,185,129,0.42)] transition-colors touch-none select-none cursor-pointer flex items-center justify-center`}
        >
          {jumpSeq > 0 && (
            <motion.span
              key={jumpSeq}
              initial={{ scale: 0.9, opacity: 0.85 }}
              animate={{ scale: 1.45, opacity: 0 }}
              transition={{ duration: 0.26, ease: 'easeOut' }}
              className="absolute inset-0 rounded-2xl border-2 border-emerald-300 pointer-events-none"
            />
          )}
          <span>JUMP</span>
        </motion.button>
      </div>
    </div>
  );
};
