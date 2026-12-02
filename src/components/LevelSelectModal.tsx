import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Gem,
  Lock,
  Play,
  Star,
  X,
} from 'lucide-react';
import { CHAPTERS, LEVELS } from '../game/levels';
import {
  getCompletedCount,
  getLevelStat,
  getTotalStars,
  isLevelUnlocked,
} from '../game/storage';
import { SaveData } from '../game/types';

interface LevelSelectModalProps {
  saveData: SaveData;
  onSelectLevel: (levelId: string) => void;
  onClose: () => void;
}

const PAGE_SIZE = 10;

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  saveData,
  onSelectLevel,
  onClose,
}) => {
  const totalPages = Math.ceil(LEVELS.length / PAGE_SIZE);
  const initialPage = Math.min(
    totalPages - 1,
    Math.floor((Math.max(1, saveData.highestUnlocked) - 1) / PAGE_SIZE),
  );
  const [page, setPage] = useState(initialPage);

  const visibleLevels = LEVELS.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalStars = getTotalStars(saveData);
  const maxStars = LEVELS.length * 3;
  const completedCount = getCompletedCount(saveData);
  const completionPct = Math.round((completedCount / LEVELS.length) * 100);
  const chA = CHAPTERS[page * 2];
  const chB = CHAPTERS[page * 2 + 1];
  const chapterSubtitle =
    chA && chB ? `${chA.name} & ${chB.name}` : chA?.name ?? 'Sectors';

  return (
    <div className="fixed inset-0 z-50 safe-area-screen flex items-center justify-center bg-[#04070e]/92">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="@container relative w-full max-w-5xl h-full max-h-[94%] @md:max-h-[680px] flex flex-col bg-[#081020] border border-cyan-500/40 rounded-2xl p-3 @md:p-6 shadow-[0_0_50px_rgba(6,182,212,0.16)] overflow-hidden"
      >
        {/* Header Bar */}
        <div className="relative z-20 flex items-center justify-between gap-2 @md:gap-3 pb-2.5 @md:pb-3 border-b border-cyan-500/20 shrink-0">
          <div className="flex items-center gap-2 @md:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Back from level selection"
              className="flex items-center gap-1 min-h-[38px] @md:min-h-[40px] px-2.5 rounded-lg bg-[#0d1930] border border-slate-700 text-slate-200 hover:border-cyan-400 hover:text-white active:scale-95 text-xs font-display font-semibold cursor-pointer shrink-0 touch-manipulation"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-base @md:text-2xl text-slate-100 tracking-wide truncate">
                  SECTOR SELECT
                </span>
                <span className="text-[11px] @md:text-xs font-mono-num px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 shrink-0">
                  {LEVELS.length} SECTORS
                </span>
              </div>
              <p className="text-[11px] @md:text-xs text-slate-400 mt-0.5 truncate">
                {chapterSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 @md:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 bg-[#0c172c] border border-slate-700/80 rounded-lg px-2.5 @md:px-3 py-1.5">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="font-mono-num text-xs @md:text-sm font-bold text-slate-100">
                {totalStars}/{maxStars}
              </span>
            </div>

            <div className="hidden @md:flex items-center gap-1.5 bg-[#0c172c] border border-slate-700/80 rounded-lg px-3 py-1.5">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono-num text-xs @md:text-sm font-bold text-amber-300">
                {saveData.coins.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close level selection"
              className="relative z-20 flex items-center justify-center w-10 h-10 @md:w-11 @md:h-11 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer shrink-0 touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 10-slot Page Grid (scrollable vertically on mobile) */}
        <div
          data-levels-scroll="true"
          className="flex-1 min-h-0 scroll-area py-3 pr-1.5"
        >
          <div className="grid grid-cols-2 @sm:grid-cols-3 @lg:grid-cols-5 gap-2.5 @md:gap-3">
            {visibleLevels.map((lvl) => {
              const unlocked = isLevelUnlocked(saveData, lvl.number);
              const stat = getLevelStat(saveData, lvl.id);
              const numLabel = String(lvl.number).padStart(2, '0');
              const isFinalBoss = Boolean(lvl.boss);

              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && onSelectLevel(lvl.id)}
                  className={`group relative flex flex-col justify-between text-left rounded-xl p-3 border transition-all min-h-[126px] @md:min-h-[144px] ${
                    unlocked
                      ? isFinalBoss
                        ? 'bg-[#12162b] border-amber-400/65 hover:border-amber-300 hover:bg-[#19203d] cursor-pointer shadow-[0_0_22px_rgba(251,191,36,0.16)]'
                        : stat.completed
                          ? 'bg-[#0c1a33] border-cyan-400/55 hover:border-cyan-300 hover:bg-[#102242] cursor-pointer shadow-[0_0_18px_rgba(34,211,238,0.1)]'
                          : 'bg-[#0e1b35] border-sky-400/75 hover:border-cyan-300 hover:bg-[#13264a] cursor-pointer shadow-[0_0_22px_rgba(56,189,248,0.16)]'
                      : 'bg-[#0a101d]/85 border-slate-800/90 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-display font-bold text-base @md:text-lg leading-none ${
                            unlocked
                              ? isFinalBoss
                                ? 'text-amber-300'
                                : 'text-cyan-300'
                              : 'text-slate-500'
                          }`}
                        >
                          {numLabel}
                        </span>
                        {isFinalBoss && (
                          <span className="text-[9px] font-display font-bold px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300">
                            BOSS
                          </span>
                        )}
                      </div>

                      {!unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : stat.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <span className="w-6 h-6 rounded-md bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center group-hover:bg-cyan-400 group-hover:text-slate-950 text-cyan-300 transition-colors">
                          <Play className="w-3 h-3 fill-current" />
                        </span>
                      )}
                    </div>

                    <div
                      className={`font-display font-bold text-xs @md:text-sm mt-2 leading-tight line-clamp-2 ${
                        unlocked ? 'text-slate-100' : 'text-slate-500'
                      }`}
                    >
                      {lvl.name}
                    </div>

                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {lvl.difficulty}
                    </div>
                  </div>

                  {/* Bottom Stats: Stars + Crystals + Best Score */}
                  <div className="mt-2.5 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= stat.stars
                                ? 'text-amber-400 fill-amber-400'
                                : unlocked
                                  ? 'text-slate-700'
                                  : 'text-slate-800'
                            }`}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-1 text-[11px] font-mono-num text-sky-300">
                        <Gem className="w-3 h-3" />
                        <span>
                          {stat.bestCrystals}/{lvl.crystals.length}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono-num mt-1">
                      <span className="text-slate-500">BEST</span>
                      <span className={stat.bestScore > 0 ? 'text-cyan-200 font-semibold' : 'text-slate-600'}>
                        {stat.bestScore > 0 ? stat.bestScore.toLocaleString() : unlocked ? 'READY' : 'LOCKED'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Pagination (5 groups of 10) & Campaign Progress */}
        <div className="flex flex-wrap items-center justify-between gap-2 @md:gap-3 pt-2.5 @md:pt-3 border-t border-cyan-500/20 shrink-0">
          {/* Progress Bar */}
          <div className="flex items-center gap-2.5 min-w-[160px]">
            <span className="font-mono-num text-xs font-bold text-cyan-300">
              {completionPct}%
            </span>
            <div className="w-24 @md:w-36 h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-sky-500 transition-all"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <span className="text-[11px] @md:text-xs text-slate-400">
              {completedCount}/{LEVELS.length} Cleared
            </span>
          </div>

          {/* Page Controls */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              aria-label="Previous sectors page"
              className="flex items-center justify-center w-9 h-9 @md:w-10 @md:h-10 rounded-lg bg-[#0d1930] border border-cyan-500/35 text-cyan-200 disabled:opacity-35 disabled:cursor-not-allowed hover:border-cyan-300 active:scale-95 transition-all cursor-pointer shrink-0 touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4 @md:w-5 @md:h-5" />
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const startNum = String(idx * PAGE_SIZE + 1).padStart(2, '0');
                const endNum = String(Math.min(LEVELS.length, (idx + 1) * PAGE_SIZE)).padStart(2, '0');
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={page === idx}
                    onClick={() => setPage(idx)}
                    className={`px-2 @md:px-3 h-9 @md:h-10 rounded-lg font-display font-bold text-[11px] @md:text-xs active:scale-95 transition-all cursor-pointer shrink-0 whitespace-nowrap touch-manipulation ${
                      page === idx
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-[#0d1930] border border-slate-700 text-slate-300 hover:border-cyan-400/60'
                    }`}
                  >
                    {startNum}–{endNum}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              aria-label="Next sectors page"
              className="flex items-center justify-center w-9 h-9 @md:w-10 @md:h-10 rounded-lg bg-[#0d1930] border border-cyan-500/35 text-cyan-200 disabled:opacity-35 disabled:cursor-not-allowed hover:border-cyan-300 active:scale-95 transition-all cursor-pointer shrink-0 touch-manipulation"
            >
              <ChevronRight className="w-4 h-4 @md:w-5 @md:h-5" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
