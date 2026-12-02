import React from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Clock, FastForward, Shield, Skull } from 'lucide-react';
import { ViewportState } from '../game/fullscreen';
import { BossHudSnapshot } from '../game/types';

interface BossHudOverlayProps {
  boss: BossHudSnapshot | null;
  shieldActive: boolean;
  timeFrozen: boolean;
  viewport: ViewportState;
  onSkipIntro: () => void;
}

export const BossHudOverlay: React.FC<BossHudOverlayProps> = ({
  boss,
  shieldActive,
  timeFrozen,
  viewport,
  onSkipIntro,
}) => {
  if (!boss) return null;

  const hpPct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
  const isCompact = viewport.isCompactLandscape || viewport.height <= 460;

  return (
    <>
      {/* Top-center Boss Health Bar & Attack Telegraph Indicator */}
      {!boss.introActive && !boss.defeated && (
        <div
          className={`fixed ${
            isCompact ? 'top-12' : 'top-14 sm:top-16'
          } left-1/2 -translate-x-1/2 z-20 pointer-events-none w-[min(420px,82vw)] flex flex-col items-center gap-1.5`}
        >
          <div className="w-full bg-[#081122]/90 border border-rose-500/45 rounded-xl px-3 py-1.5 sm:py-2 shadow-[0_4px_24px_rgba(244,63,94,0.22)]">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs mb-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="font-display font-bold text-slate-100 tracking-wider truncate">
                  {boss.name}
                </span>
                <span className="text-[10px] font-display font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/35 shrink-0">
                  {boss.phase === 2 ? 'PHASE II' : 'PHASE I'}
                </span>
              </div>

              <span className="font-mono-num font-bold text-rose-200 shrink-0">
                {Math.ceil(boss.hp)}/{boss.maxHp}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-900 border border-slate-700/80 overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  boss.phase === 2
                    ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-rose-400'
                    : 'bg-gradient-to-r from-rose-600 via-rose-500 to-cyan-400'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {/* Attack Warning & Active Power Status */}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {boss.warningLabel && (
              <motion.div
                key={boss.warningLabel}
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-950/95 border border-rose-400/80 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.45)]"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="font-display font-bold text-[11px] sm:text-xs tracking-wider uppercase">
                  WARNING: {boss.warningLabel}
                </span>
              </motion.div>
            )}

            {shieldActive && (
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400/70 text-emerald-200 text-[11px] font-display font-bold">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span>SHIELD ACTIVE</span>
              </div>
            )}

            {timeFrozen && (
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-950/90 border border-violet-400/70 text-violet-200 text-[11px] font-display font-bold">
                <Clock className="w-3 h-3 text-violet-300" />
                <span>TIME FROZEN</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cinematic Skippable Boss Introduction Overlay */}
      {boss.introActive && (
        <div className="fixed inset-0 z-25 pointer-events-none flex items-center justify-center bg-[#040712]/45">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto max-w-md w-[90vw] bg-[#081022]/94 border border-rose-500/60 rounded-2xl p-5 text-center shadow-[0_0_55px_rgba(244,63,94,0.32)]"
          >
            <div className="text-xs font-display font-bold text-rose-400 tracking-[0.2em] uppercase">
              BOSS ENCOUNTER · {boss.title}
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-100 mt-1.5 tracking-wider">
              {boss.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              Strike glowing Resonance Nodes across the chamber or unleash Gravity Blast to damage the core.
            </p>
            <button
              type="button"
              onClick={onSkipIntro}
              className="mt-4 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/60 text-rose-100 font-display font-bold text-xs tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>ENGAGE NOW ({boss.introRemaining.toFixed(1)}s)</span>
            </button>
          </motion.div>
        </div>
      )}
    </>
  );
};
