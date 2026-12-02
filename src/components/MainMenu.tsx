import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  CheckCircle2,
  Coins,
  Gem,
  Gift,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  ShoppingBag,
  Skull,
  Star,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { isFullscreenSupported, ViewportState } from '../game/fullscreen';
import { LEVELS } from '../game/levels';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  coins: number;
  crystals: number;
  totalStars: number;
  completedCount: number;
  continueLevelNumber: number;
  continueLevelName: string;
  equippedSkinName: string;
  claimableRewardsCount: number;
  dailyAvailable: boolean;
  defeatedBossCount: number;
  audioEnabled: boolean;
  viewport: ViewportState;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenCharacters: () => void;
  onOpenShop: () => void;
  onOpenAchievements: () => void;
  onOpenDailyRewards: () => void;
  onOpenBosses: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  coins,
  crystals,
  totalStars,
  completedCount,
  continueLevelNumber,
  continueLevelName,
  equippedSkinName,
  claimableRewardsCount,
  dailyAvailable,
  defeatedBossCount,
  audioEnabled,
  viewport,
  onPlay,
  onOpenLevels,
  onOpenCharacters,
  onOpenShop,
  onOpenAchievements,
  onOpenDailyRewards,
  onOpenBosses,
  onOpenSettings,
  onToggleMute,
  onToggleFullscreen,
}) => {
  const [logoError, setLogoError] = useState(false);
  const paddedContinue = String(continueLevelNumber).padStart(2, '0');
  const isCompact = viewport.isCompactLandscape || viewport.height <= 500;
  const isUltraCompact = viewport.height <= 405;
  const fsSupported = isFullscreenSupported();

  const navBtnClass = isUltraCompact
    ? 'min-h-[34px] px-3 py-1 text-[11px] gap-2 rounded-lg'
    : isCompact
      ? 'min-h-[38px] px-3.5 py-1.5 text-xs gap-2 rounded-lg'
      : 'min-h-[44px] px-4 py-2 text-sm gap-2.5 rounded-xl';

  return (
    <div className="fixed inset-0 w-full h-full z-20 safe-area-screen flex flex-col justify-between pointer-events-none">
      {/* Subtle Corner Scrims Only — Keep Center 3D Floating World & Hero Clear */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 52% 48%, rgba(5,9,18,0) 32%, rgba(4,8,16,0.68) 100%)',
        }}
      />

      {/* Top HUD Strip: Currencies & Progress (Left) + Rewards / Bosses / Utilities (Right) */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        {/* Left: Progress + Currencies */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 bg-[#070f20]/88 border border-amber-400/40 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5">
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-300">
              {coins.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-[#070f20]/88 border border-sky-400/40 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5">
            <Gem className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-bold text-sky-200">
              {crystals.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1.5 bg-[#070f20]/88 border border-violet-400/35 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-400 shrink-0" />
            <span className="font-mono-num text-xs sm:text-sm font-semibold text-slate-100 whitespace-nowrap">
              {completedCount}/{LEVELS.length}
            </span>
            <span className="hidden sm:inline text-slate-500" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 font-mono-num text-xs sm:text-sm font-semibold text-amber-200">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              {totalStars}/{LEVELS.length * 3}
            </span>
          </div>
        </div>

        {/* Right: Daily Rewards, Bosses, Install, Fullscreen, Sound, Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onOpenDailyRewards}
            className={`relative flex items-center justify-center gap-1.5 h-10 sm:h-11 px-2.5 sm:px-3 rounded-lg border font-display font-bold text-xs tracking-wide transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
              dailyAvailable
                ? 'bg-[#171c36]/92 border-amber-400/80 text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
                : 'bg-[#070f20]/88 border-violet-400/40 text-slate-200 hover:border-cyan-400'
            }`}
          >
            <Gift className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="hidden md:inline">DAILY</span>
            {claimableRewardsCount > 0 && (
              <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 leading-none">
                {claimableRewardsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenBosses}
            className="flex items-center justify-center gap-1.5 h-10 sm:h-11 px-2.5 sm:px-3 rounded-lg bg-[#070f20]/88 border border-rose-400/45 hover:border-rose-300 text-rose-200 font-display font-bold text-xs tracking-wide transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
          >
            <Skull className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="hidden sm:inline">BOSSES</span>
            <span className="font-mono-num text-[11px] text-rose-300">
              {defeatedBossCount}/3
            </span>
          </button>

          <PWAInstallButton compact />

          {fsSupported && (
            <button
              type="button"
              data-fullscreen-toggle="true"
              onClick={onToggleFullscreen}
              aria-label={viewport.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#070f20]/88 border border-cyan-500/35 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-all active:scale-95 cursor-pointer shrink-0 touch-manipulation"
            >
              {viewport.isFullscreen ? (
                <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />
              ) : (
                <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={audioEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-pressed={!audioEnabled}
            className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[#070f20]/88 border border-cyan-500/35 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-all active:scale-95 cursor-pointer shrink-0 touch-manipulation"
          >
            {audioEnabled ? (
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-300" />
            ) : (
              <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className="hidden sm:flex items-center justify-center w-11 h-11 rounded-lg bg-[#070f20]/88 border border-cyan-500/35 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 transition-all active:scale-95 cursor-pointer shrink-0 touch-manipulation"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Middle + Bottom Row: Left Lobby Rail (Logo + Buttons) & Bottom-Right PLAY CTA */}
      <div className="relative z-10 flex-1 min-h-0 flex items-end justify-between gap-3 pt-1 sm:pt-2">
        {/* Left Column: Standalone Transparent GRAVYX Logo + Lobby Buttons */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="h-full flex flex-col justify-between items-start w-[166px] sm:w-[208px] lg:w-[232px] shrink-0"
        >
          {/* Standalone Game Logo Asset (not merged into background artwork) */}
          <div className="pointer-events-none select-none shrink-0 -mt-1">
            {!logoError ? (
              <img
                src="/gravyx-logo.png"
                alt="GRAVYX — Beyond Gravity"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className={`w-auto object-contain drop-shadow-[0_6px_22px_rgba(4,9,20,0.92)] ${
                  isUltraCompact
                    ? 'h-[86px]'
                    : isCompact
                      ? 'h-[100px]'
                      : 'h-[146px] lg:h-[170px]'
                }`}
              />
            ) : (
              <div className="py-1">
                <div className="font-display font-bold text-2xl sm:text-3xl tracking-wider text-white drop-shadow-[0_2px_12px_rgba(34,211,238,0.45)]">
                  GRAVYX
                </div>
                <div className="font-display text-[10px] sm:text-xs tracking-[0.28em] text-cyan-300">
                  BEYOND GRAVITY
                </div>
              </div>
            )}
          </div>

          {/* Left Navigation Buttons */}
          <nav
            aria-label="Lobby navigation"
            className="w-full flex flex-col gap-1 sm:gap-1.5 pointer-events-auto my-auto"
          >
            <button
              type="button"
              onClick={onOpenLevels}
              className={`w-full flex items-center bg-[#081226]/90 hover:bg-[#112244] active:scale-[0.98] border border-cyan-400/50 hover:border-cyan-300 text-slate-100 font-display font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_16px_rgba(6,182,212,0.12)] ${navBtnClass}`}
            >
              <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>LEVELS</span>
            </button>

            <button
              type="button"
              onClick={onOpenCharacters}
              className={`w-full flex items-center bg-[#081226]/90 hover:bg-[#1a1a42] active:scale-[0.98] border border-violet-400/55 hover:border-violet-300 text-slate-100 font-display font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_16px_rgba(139,92,246,0.14)] ${navBtnClass}`}
            >
              <User className="w-4 h-4 text-violet-400 shrink-0" />
              <span>CHARACTERS</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className={`w-full flex items-center bg-[#081226]/90 hover:bg-[#0d2738] active:scale-[0.98] border border-emerald-400/50 hover:border-emerald-300 text-slate-100 font-display font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_16px_rgba(16,185,129,0.12)] ${navBtnClass}`}
            >
              <ShoppingBag className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>SHOP</span>
            </button>

            <button
              type="button"
              onClick={onOpenAchievements}
              className={`w-full flex items-center justify-between bg-[#081226]/90 hover:bg-[#1d1c32] active:scale-[0.98] border border-amber-400/50 hover:border-amber-300 text-slate-100 font-display font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-[0_4px_16px_rgba(251,191,36,0.12)] ${navBtnClass}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">ACHIEVEMENTS</span>
              </span>
              {claimableRewardsCount > 0 && (
                <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 leading-none shrink-0">
                  {claimableRewardsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className={`w-full flex items-center bg-[#081226]/90 hover:bg-[#132240] active:scale-[0.98] border border-slate-600/75 hover:border-cyan-400/70 text-slate-200 font-display font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap shrink-0 ${navBtnClass}`}
            >
              <Settings className="w-4 h-4 text-sky-400 shrink-0" />
              <span>SETTINGS</span>
            </button>
          </nav>

          {/* Quiet Interactive Hint */}
          {!isUltraCompact && (
            <div className="text-[11px] text-slate-300/80 whitespace-nowrap pointer-events-none">
              {viewport.isMobileTouch
                ? 'Drag hero to rotate · Tap to pulse'
                : 'Drag hero to rotate · Enter to launch'}
            </div>
          )}
        </motion.div>

        {/* Bottom-Right Hero PLAY Launch Block */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-end gap-1.5 sm:gap-2 pointer-events-auto shrink-0"
        >
          {/* Active Sector & Suit Metadata (Clean unboxed typography with strong shadow) */}
          <div
            className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold text-slate-100 whitespace-nowrap"
            style={{ textShadow: '0 2px 10px rgba(3, 7, 18, 0.95), 0 0 4px rgba(3, 7, 18, 0.95)' }}
          >
            <span className="font-mono-num font-bold text-cyan-300">
              SECTOR {paddedContinue}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-white max-w-[140px] sm:max-w-[200px] truncate">
              {continueLevelName}
            </span>
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-violet-200">{equippedSkinName}</span>
          </div>

          <button
            type="button"
            onClick={onPlay}
            className={`flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-amber-300 hover:to-yellow-300 active:scale-[0.97] text-slate-950 font-display font-bold tracking-widest transition-all shadow-[0_0_32px_rgba(251,191,36,0.45)] cursor-pointer whitespace-nowrap shrink-0 ${
              isUltraCompact
                ? 'min-h-[46px] px-7 text-base'
                : isCompact
                  ? 'min-h-[50px] px-8 text-lg'
                  : 'min-h-[58px] px-11 text-xl'
            }`}
          >
            <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-slate-950 shrink-0" />
            <span>PLAY</span>
          </button>
        </motion.div>
      </div>
    </div>
  );
};
