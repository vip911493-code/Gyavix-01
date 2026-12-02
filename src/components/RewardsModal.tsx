import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  CalendarCheck,
  Check,
  Coins,
  Compass,
  Gem,
  Gift,
  Layers,
  Lock,
  Shield,
  ShoppingBag,
  Skull,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  canClaimDailyToday,
  DAILY_REWARD_TIERS,
  getAchievementProgress,
  getActiveDailyDay,
  isAchievementClaimed,
  isAchievementUnlocked,
} from '../game/economy';
import {
  AchievementDef,
  AchievementIconId,
  DailyRewardTier,
  SaveData,
} from '../game/types';

const ACHIEVEMENT_ICONS: Record<AchievementIconId, React.FC<{ className?: string }>> = {
  trophy: Trophy,
  coins: Coins,
  layers: Layers,
  skull: Skull,
  compass: Compass,
  gem: Gem,
  shield: Shield,
  star: Star,
  bag: ShoppingBag,
};

interface RewardsModalProps {
  saveData: SaveData;
  initialTab?: 'daily' | 'achievements';
  onClaimDaily: () => DailyRewardTier | null;
  onClaimAchievement: (achId: string) => AchievementDef | null;
  onClose: () => void;
}

export const RewardsModal: React.FC<RewardsModalProps> = ({
  saveData,
  initialTab = 'daily',
  onClaimDaily,
  onClaimAchievement,
  onClose,
}) => {
  const [tab, setTab] = useState<'daily' | 'achievements'>(initialTab);
  const [banner, setBanner] = useState<string | null>(null);

  const dailyAvailable = canClaimDailyToday(saveData);
  const activeDay = getActiveDailyDay(saveData);
  const claimedInCycle = saveData.dailyRewards.claimedDaysInCycle;

  const handleDailyClaim = () => {
    const claimed = onClaimDaily();
    if (claimed) {
      setBanner(
        `Day ${claimed.day} claimed: +${claimed.coins} Coins & +${claimed.crystals} Energy Crystals`,
      );
    }
  };

  const handleAchievementClaim = (achId: string) => {
    const claimed = onClaimAchievement(achId);
    if (claimed) {
      setBanner(
        `${claimed.title} unlocked: +${claimed.rewardCoins} Coins & +${claimed.rewardCrystals} Energy Crystals`,
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 safe-area-screen flex items-center justify-center bg-[#04070e]/92">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-4xl h-full max-h-[94%] sm:max-h-[640px] flex flex-col bg-[#081020] border border-cyan-500/40 rounded-2xl p-3.5 sm:p-5 shadow-[0_0_55px_rgba(6,182,212,0.2)] overflow-hidden"
      >
        {/* Header */}
        <div className="relative z-20 flex items-center justify-between gap-2 sm:gap-3 pb-3 border-b border-cyan-500/20 shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Back from rewards"
              className="flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg bg-[#0d1930] border border-slate-700 text-slate-200 hover:border-cyan-400 hover:text-white active:scale-95 text-xs font-display font-semibold cursor-pointer shrink-0 touch-manipulation"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK</span>
            </button>
            <Gift className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
            <h2 className="font-display font-bold text-base sm:text-xl text-slate-100 tracking-wide truncate">
              REWARDS & ACHIEVEMENTS
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 bg-[#0c172c] border border-amber-500/35 rounded-lg px-2.5 py-1.5">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-300">
                {saveData.coins.toLocaleString()}
              </span>
            </div>

            <div className="flex items-center gap-1.5 bg-[#0c172c] border border-sky-500/35 rounded-lg px-2.5 py-1.5">
              <Gem className="w-4 h-4 text-sky-400" />
              <span className="font-mono-num text-xs sm:text-sm font-bold text-sky-200">
                {saveData.crystals.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close rewards"
              className="relative z-20 flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer shrink-0 touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Claim Feedback */}
        <div className="flex flex-wrap items-center justify-between gap-2 my-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#0c172c] border border-slate-800 rounded-xl">
            <button
              type="button"
              aria-pressed={tab === 'daily'}
              onClick={() => setTab('daily')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-display font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap min-h-[38px] touch-manipulation ${
                tab === 'daily'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
              <span>7-Day Daily Supply</span>
            </button>
            <button
              type="button"
              aria-pressed={tab === 'achievements'}
              onClick={() => setTab('achievements')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-display font-semibold transition-all active:scale-95 cursor-pointer whitespace-nowrap min-h-[38px] touch-manipulation ${
                tab === 'achievements'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Achievements</span>
            </button>
          </div>

          {banner && (
            <motion.div
              key={banner}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-xs font-medium text-emerald-300"
            >
              {banner}
            </motion.div>
          )}
        </div>

        {/* Content */}
        {tab === 'daily' ? (
          <div className="flex-1 min-h-0 scroll-area pr-1.5 pb-2 flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {DAILY_REWARD_TIERS.map((tier) => {
                const alreadyClaimed = claimedInCycle.includes(tier.day);
                const isTodayTarget = tier.day === activeDay;
                const canClaimThis = dailyAvailable && isTodayTarget && !alreadyClaimed;

                return (
                  <motion.div
                    key={tier.day}
                    whileHover={canClaimThis ? { y: -2 } : undefined}
                    className={`flex flex-col justify-between rounded-xl p-3 border transition-colors ${
                      canClaimThis
                        ? 'bg-[#10213d] border-amber-400/80 shadow-[0_0_24px_rgba(251,191,36,0.2)]'
                        : alreadyClaimed
                          ? 'bg-[#0a1628] border-emerald-500/40'
                          : tier.isMilestone
                            ? 'bg-[#0d172c] border-cyan-500/35'
                            : 'bg-[#0b1322] border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 text-xs">
                        <span className="font-display font-bold text-slate-200">
                          DAY {tier.day}
                        </span>
                        {alreadyClaimed ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : !canClaimThis ? (
                          <Lock className="w-3.5 h-3.5 text-slate-600" />
                        ) : null}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {tier.title}
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-amber-300 font-mono-num text-sm font-bold">
                        <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>+{tier.coins}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-sky-200 font-mono-num text-xs font-bold">
                        <Gem className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span>+{tier.crystals} Crystals</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] font-display font-semibold">
                      {alreadyClaimed ? (
                        <span className="text-emerald-400">CLAIMED</span>
                      ) : canClaimThis ? (
                        <span className="text-amber-300">READY TODAY</span>
                      ) : (
                        <span className="text-slate-500">LOCKED</span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-auto flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#0c172c] border border-slate-800 rounded-xl p-4 shrink-0">
              <div className="text-xs sm:text-sm text-slate-300">
                {dailyAvailable ? (
                  <>
                    Day {activeDay} supply drop is ready. Claim your escalating Coins and Energy Crystals before tomorrow.
                  </>
                ) : (
                  <>
                    Today&apos;s supply drop has been claimed. Total claims: <span className="font-mono-num font-bold text-cyan-300">{saveData.dailyRewards.totalClaims}</span> · Return tomorrow for Day {activeDay}.
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={!dailyAvailable}
                onClick={handleDailyClaim}
                className={`min-h-[46px] px-6 py-2.5 rounded-xl font-display font-bold text-sm tracking-wide transition-all active:scale-95 whitespace-nowrap shrink-0 touch-manipulation ${
                  dailyAvailable
                    ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.35)] cursor-pointer'
                    : 'bg-slate-800 border border-slate-700 text-slate-400 cursor-not-allowed active:scale-100'
                }`}
              >
                {dailyAvailable ? `CLAIM DAY ${activeDay} REWARD` : 'CLAIMED TODAY'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 scroll-area pr-1.5 pb-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 content-start">
            {ACHIEVEMENTS.map((ach) => {
              const progress = getAchievementProgress(ach, saveData);
              const unlocked = isAchievementUnlocked(ach, saveData);
              const claimed = isAchievementClaimed(ach.id, saveData);
              const pct = Math.min(100, Math.round((progress / ach.target) * 100));
              const AchIcon = ACHIEVEMENT_ICONS[ach.icon] ?? Trophy;

              return (
                <div
                  key={ach.id}
                  className={`flex flex-col justify-between rounded-xl p-4 border ${
                    claimed
                      ? 'bg-[#091424] border-emerald-500/35'
                      : unlocked
                        ? 'bg-[#0e1e38] border-amber-400/65'
                        : 'bg-[#0b1528] border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                            claimed
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                              : unlocked
                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                                : 'bg-[#0d1930] border-slate-700 text-cyan-300'
                          }`}
                        >
                          <AchIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display font-bold text-sm sm:text-base text-slate-100">
                            {ach.title}
                          </h3>
                          <p className="text-xs text-slate-400 mt-0.5">{ach.description}</p>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-cyan-300 shrink-0">
                        {Math.min(progress, ach.target)}/{ach.target}
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden mt-3">
                      <div
                        className={`h-full transition-all duration-300 ${
                          claimed
                            ? 'bg-emerald-400'
                            : unlocked
                              ? 'bg-amber-400'
                              : 'bg-cyan-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-slate-800/80">
                    <div className="flex items-center gap-3 text-xs font-mono-num font-bold">
                      <span className="flex items-center gap-1 text-amber-300">
                        <Coins className="w-3.5 h-3.5 text-amber-400" />
                        +{ach.rewardCoins}
                      </span>
                      <span className="flex items-center gap-1 text-sky-200">
                        <Gem className="w-3.5 h-3.5 text-sky-400" />
                        +{ach.rewardCrystals}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked || claimed}
                      onClick={() => handleAchievementClaim(ach.id)}
                      className={`min-h-[38px] px-4 rounded-lg font-display font-bold text-xs transition-colors whitespace-nowrap shrink-0 ${
                        claimed
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                          : unlocked
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? 'CLAIMED' : unlocked ? 'CLAIM' : 'IN PROGRESS'}
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
