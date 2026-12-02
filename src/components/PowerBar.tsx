import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { Clock, Lock, Orbit, Shield, Zap } from 'lucide-react';
import { POWER_DEFS } from '../game/economy';
import { ViewportState } from '../game/fullscreen';
import { PowerHudSlot, PowerId } from '../game/types';

interface PowerBarProps {
  powers: PowerHudSlot[];
  viewport: ViewportState;
  introBlocking: boolean;
  onTriggerPower: (id: PowerId) => void;
}

const POWER_ICONS: Record<PowerId, React.FC<{ className?: string }>> = {
  blast: Orbit,
  shield: Shield,
  freeze: Clock,
  dash: Zap,
};

export const PowerBar: React.FC<PowerBarProps> = ({
  powers,
  viewport,
  introBlocking,
  onTriggerPower,
}) => {
  const isCompact = viewport.isCompactLandscape || viewport.height <= 460;
  const isNarrow = isCompact || viewport.width < 760;
  const lastTriggerRef = useRef<Partial<Record<PowerId, number>>>({});

  const firePower = (id: PowerId, disabled: boolean) => {
    if (disabled) return;
    const now = performance.now();
    const prev = lastTriggerRef.current[id] ?? 0;
    if (now - prev < 260) return;
    lastTriggerRef.current[id] = now;
    onTriggerPower(id);
  };

  return (
    <div
      className={`fixed bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-[25] pointer-events-auto flex items-center ${
        isNarrow ? 'gap-1 px-1.5 py-1' : 'gap-1.5 sm:gap-2 px-2 py-1.5'
      } rounded-2xl bg-[#071020]/94 border border-cyan-500/35 shadow-[0_6px_26px_rgba(6,182,212,0.18)] touch-none select-none`}
      role="group"
      aria-label="Special Gravity Powers"
    >
      {powers.map((slot) => {
        const def = POWER_DEFS[slot.id];
        const Icon = POWER_ICONS[slot.id];
        const isActive = slot.activeRemaining > 0;
        const onCooldown = slot.cooldownRemaining > 0;
        const disabled = !slot.unlocked || onCooldown || introBlocking;

        const cdRatio =
          slot.cooldownTotal > 0
            ? Math.min(1, Math.max(0, slot.cooldownRemaining / slot.cooldownTotal))
            : 0;
        const activeRatio =
          slot.activeTotal > 0
            ? Math.min(1, Math.max(0, slot.activeRemaining / slot.activeTotal))
            : 0;

        return (
          <motion.button
            key={slot.id}
            type="button"
            whileHover={!disabled ? { scale: 1.05 } : undefined}
            whileTap={!disabled ? { scale: 0.9 } : undefined}
            disabled={disabled}
            onPointerDown={(e) => {
              if (disabled) return;
              e.preventDefault();
              firePower(slot.id, disabled);
            }}
            onClick={() => firePower(slot.id, disabled)}
            onKeyDown={(e) => {
              if (disabled) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                firePower(slot.id, disabled);
              }
            }}
            title={
              slot.unlocked
                ? `${def.name} (${def.keyHint}) — ${def.description}`
                : `${def.name} (Locked) — ${def.unlockMilestoneText}`
            }
            aria-label={`${def.name} ${!slot.unlocked ? 'locked' : onCooldown ? `recharging ${slot.cooldownRemaining.toFixed(1)}s` : 'ready'}`}
            className={`relative overflow-hidden flex flex-col items-center justify-center ${
              isNarrow ? 'w-11 h-11' : 'w-14 h-14 sm:w-[60px] sm:h-[60px]'
            } rounded-xl border transition-colors touch-none select-none ${
              !slot.unlocked
                ? 'bg-[#08101f]/80 border-slate-800 text-slate-600 cursor-not-allowed'
                : isActive
                  ? 'bg-[#0d223f] border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.45)] cursor-pointer'
                  : onCooldown
                    ? 'bg-[#091325] border-slate-700 text-slate-400 cursor-not-allowed'
                    : 'bg-[#0c1a32] hover:bg-[#13284b] border-cyan-400/60 text-slate-100 cursor-pointer shadow-[0_0_12px_rgba(34,211,238,0.16)]'
            }`}
            style={
              slot.unlocked && !onCooldown && !isActive
                ? { borderColor: `${def.accentHex}88` }
                : undefined
            }
          >
            {/* Cooldown fill sweep */}
            {slot.unlocked && onCooldown && (
              <div
                className="absolute inset-x-0 bottom-0 bg-slate-950/75 pointer-events-none transition-[height] duration-75"
                style={{ height: `${Math.round(cdRatio * 100)}%` }}
              />
            )}

            {/* Active duration bar */}
            {isActive && (
              <div
                className="absolute inset-x-0 bottom-0 h-1 pointer-events-none"
                style={{
                  width: `${Math.round(activeRatio * 100)}%`,
                  backgroundColor: def.accentHex,
                }}
              />
            )}

            {/* Keyboard shortcut tag */}
            {!isCompact && (
              <span className="absolute top-0.5 right-1 text-[8px] font-mono-num font-bold text-slate-400 pointer-events-none">
                {def.keyHint === 'SHIFT' ? 'SH' : def.keyHint}
              </span>
            )}

            <div className="relative z-10 flex flex-col items-center justify-center gap-0.5 pointer-events-none">
              {!slot.unlocked ? (
                <Lock className="w-4 h-4 text-slate-600" />
              ) : onCooldown ? (
                <span className="font-mono-num text-xs sm:text-sm font-bold text-cyan-200">
                  {slot.cooldownRemaining >= 10
                    ? Math.ceil(slot.cooldownRemaining)
                    : slot.cooldownRemaining.toFixed(1)}
                </span>
              ) : (
                <span style={{ color: def.accentHex }}>
                  <Icon className={isCompact ? 'w-4 h-4' : 'w-5 h-5'} />
                </span>
              )}

              <span className="text-[8px] sm:text-[9px] font-display font-bold tracking-wider leading-none uppercase">
                {!slot.unlocked ? 'LOCK' : isActive ? `${slot.activeRemaining.toFixed(1)}s` : def.shortLabel}
              </span>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
};
