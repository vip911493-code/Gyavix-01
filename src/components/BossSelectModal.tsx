import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Coins, Gem, Lock, Skull, Swords, X } from 'lucide-react';
import { BOSS_DEFS, isBossUnlocked } from '../game/bosses';
import { BossId, SaveData } from '../game/types';

interface BossSelectModalProps {
  saveData: SaveData;
  onSelectBoss: (bossId: BossId) => void;
  onClose: () => void;
}

export const BossSelectModal: React.FC<BossSelectModalProps> = ({
  saveData,
  onSelectBoss,
  onClose,
}) => {
  const defeatedCount = saveData.defeatedBossIds.length;

  return (
    <div className="fixed inset-0 z-50 safe-area-screen flex items-center justify-center bg-[#04070e]/92">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl h-full max-h-[94%] sm:max-h-[620px] flex flex-col bg-[#081020] border border-rose-500/45 rounded-2xl p-3.5 sm:p-5 shadow-[0_0_55px_rgba(244,63,94,0.2)] overflow-hidden"
      >
        {/* Header */}
        <div className="relative z-20 flex items-center justify-between gap-3 pb-3 border-b border-rose-500/20 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Back from boss arenas"
              className="flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg bg-[#0d1930] border border-slate-700 text-slate-200 hover:border-rose-400 hover:text-white active:scale-95 text-xs font-display font-semibold cursor-pointer shrink-0 touch-manipulation"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK</span>
            </button>
            <Skull className="w-5 h-5 text-rose-400 shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-xl text-slate-100 tracking-wide truncate">
                BOSS ARENAS
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Defeat orbital guardians to unlock Gravity Powers and earn high coin bounties ({defeatedCount}/{BOSS_DEFS.length} defeated)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close boss arenas"
            className="relative z-20 flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer shrink-0 touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Boss Cards */}
        <div className="flex-1 min-h-0 scroll-area pr-1.5 pb-2 mt-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 content-start">
          {BOSS_DEFS.map((boss) => {
            const unlocked = isBossUnlocked(saveData, boss);
            const stat = saveData.bossStats[boss.id];
            const defeated = Boolean(stat?.defeated || saveData.defeatedBossIds.includes(boss.id));

            return (
              <div
                key={boss.id}
                className={`flex flex-col justify-between rounded-xl p-4 border transition-colors ${
                  !unlocked
                    ? 'bg-[#070d1a] border-slate-800/80 opacity-85'
                    : defeated
                      ? 'bg-[#0b1829] border-emerald-500/45'
                      : 'bg-[#0d1529] border-rose-500/45 hover:border-rose-400/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-bold text-rose-300">
                      BOSS 0{boss.number} · {boss.difficulty.toUpperCase()}
                    </span>
                    {defeated ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : !unlocked ? (
                      <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : null}
                  </div>

                  <h3 className="font-display font-bold text-lg text-slate-100 mt-1">
                    {boss.name}
                  </h3>
                  <div className="text-xs font-medium text-cyan-300">{boss.title}</div>

                  <p className="text-xs text-slate-300 leading-relaxed mt-2.5">
                    {boss.description}
                  </p>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#081020] border border-slate-800 rounded-lg p-2.5">
                    <div>
                      <div className="text-[10px] text-slate-400">Hull HP</div>
                      <div className="font-mono-num font-bold text-rose-300">{boss.maxHp}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">
                        {stat?.bestTime ? 'Best Clear' : 'Nodes'}
                      </div>
                      <div className="font-mono-num font-bold text-cyan-200">
                        {stat?.bestTime ? `${stat.bestTime.toFixed(1)}s` : `${boss.nodes.length} Active`}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 font-mono-num font-bold">
                      <span className="flex items-center gap-1 text-amber-300">
                        <Coins className="w-3.5 h-3.5 text-amber-400" />
                        +{boss.rewardCoins}
                        {!defeated ? ` (+${boss.firstClearBonusCoins})` : ''}
                      </span>
                      <span className="flex items-center gap-1 text-sky-200">
                        <Gem className="w-3.5 h-3.5 text-sky-400" />
                        +{boss.rewardCrystals}
                      </span>
                    </div>
                  </div>

                  {!unlocked && (
                    <div className="text-[11px] text-amber-300/90 font-medium">
                      Unlock: {boss.unlockRequirementText}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectBoss(boss.id)}
                    className={`w-full flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl font-display font-bold text-xs sm:text-sm tracking-wide transition-colors whitespace-nowrap ${
                      !unlocked
                        ? 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
                        : defeated
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-200 cursor-pointer'
                          : 'bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 shadow-[0_0_22px_rgba(244,63,94,0.3)] cursor-pointer'
                    }`}
                  >
                    <Swords className="w-4 h-4" />
                    <span>
                      {!unlocked
                        ? 'LOCKED'
                        : defeated
                          ? 'REMATCH BOSS'
                          : 'FIGHT BOSS'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
