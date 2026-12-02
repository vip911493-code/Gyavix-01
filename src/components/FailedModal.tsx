import React from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, Home, Layers, RotateCcw, X } from 'lucide-react';
import { FailSummary } from '../game/types';

interface FailedModalProps {
  summary: FailSummary;
  onRetry: () => void;
  onOpenLevels: () => void;
  onMainMenu: () => void;
}

export const FailedModal: React.FC<FailedModalProps> = ({
  summary,
  onRetry,
  onOpenLevels,
  onMainMenu,
}) => {
  const isBossArena = Boolean(summary.isBoss && summary.levelNumber > 100);
  const code = String(
    isBossArena ? Math.max(1, summary.levelNumber - 100) : summary.levelNumber,
  ).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-40 safe-area-screen flex items-center justify-center bg-[#04070e]/90">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md max-h-[94%] flex flex-col bg-[#081020] border border-rose-500/55 rounded-2xl p-5 sm:p-6 shadow-[0_0_45px_rgba(244,63,94,0.22)] overflow-hidden"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onMainMenu();
          }}
          aria-label="Close failed screen"
          className="absolute top-3.5 right-3.5 z-20 flex items-center justify-center w-10 h-10 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex-1 min-h-0 scroll-area pr-1.5">
        <div className="px-10 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/50 flex items-center justify-center mb-3">
            <AlertTriangle className="w-7 h-7 text-rose-400" />
          </div>

          <div className="text-xs font-display font-semibold text-rose-400 tracking-wider">
            {isBossArena
              ? `BOSS ARENA ${code} · ${summary.bossName ?? summary.levelName.toUpperCase()}`
              : `SECTOR ${code} · ${summary.levelName.toUpperCase()}`}
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-100 mt-1">
            {summary.isBoss ? 'BOSS DEFEAT' : 'SECTOR FAILED'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
            {summary.reason}
          </p>
        </div>

        {/* Attempt Summary */}
        <div className="grid grid-cols-3 gap-2.5 mt-5">
          <div className="bg-[#0d172b] border border-slate-800 rounded-xl p-3 text-center">
            <div className="text-[11px] text-slate-400">
              {summary.isBoss && summary.bossHpRemainingPct !== undefined
                ? 'Boss HP Left'
                : 'Crystals'}
            </div>
            <div
              className={`font-mono-num text-sm sm:text-base font-bold mt-0.5 ${
                summary.isBoss && summary.bossHpRemainingPct !== undefined
                  ? 'text-rose-300'
                  : 'text-sky-300'
              }`}
            >
              {summary.isBoss && summary.bossHpRemainingPct !== undefined
                ? `${summary.bossHpRemainingPct}%`
                : `${summary.crystalsCollected}/${summary.totalCrystals}`}
            </div>
          </div>

          <div className="bg-[#0d172b] border border-slate-800 rounded-xl p-3 text-center">
            <div className="text-[11px] text-slate-400">Time</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-slate-100 mt-0.5">
              {summary.elapsedTime.toFixed(1)}s
            </div>
          </div>

          <div className="bg-[#0d172b] border border-slate-800 rounded-xl p-3 text-center">
            <div className="text-[11px] text-slate-400">Score</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-cyan-300 mt-0.5">
              {summary.score}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 mt-6">
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center justify-center gap-2 w-full min-h-[48px] py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 active:scale-[0.97] text-slate-950 font-display font-bold text-sm tracking-wide transition-all cursor-pointer touch-manipulation"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{summary.isBoss ? 'REMATCH BOSS' : 'RETRY SECTOR'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenLevels}
              className="flex items-center justify-center gap-2 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0e1a30] hover:bg-[#142544] active:scale-[0.97] border border-slate-700 text-slate-100 font-display font-semibold text-xs sm:text-sm transition-all cursor-pointer touch-manipulation"
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>{isBossArena ? 'BOSS ARENAS' : 'SECTORS'}</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex items-center justify-center gap-2 min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0e1a30] hover:bg-[#142544] active:scale-[0.97] border border-slate-700 text-slate-200 font-display font-semibold text-xs sm:text-sm transition-all cursor-pointer touch-manipulation"
            >
              <Home className="w-4 h-4 text-slate-400" />
              <span>MAIN MENU</span>
            </button>
          </div>
        </div>
        </div>
      </motion.div>
    </div>
  );
};
