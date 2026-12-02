import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Gem,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  RotateCcw,
  Shield,
  Unlock,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { isFullscreenSupported, ViewportState } from '../game/fullscreen';
import { GravityDir, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  coins: number;
  audioEnabled: boolean;
  viewport: ViewportState;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

const GRAVITY_META: Record<
  GravityDir,
  { label: string; colorClass: string; Icon: React.FC<{ className?: string }> }
> = {
  down: { label: 'DOWN', colorClass: 'text-cyan-300', Icon: ArrowDown },
  up: { label: 'UP', colorClass: 'text-violet-300', Icon: ArrowUp },
  left: { label: 'LEFT', colorClass: 'text-sky-300', Icon: ArrowLeft },
  right: { label: 'RIGHT', colorClass: 'text-amber-300', Icon: ArrowRight },
};

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  coins,
  audioEnabled,
  viewport,
  onPause,
  onRestart,
  onToggleMute,
  onToggleFullscreen,
}) => {
  const gMeta = GRAVITY_META[hud.gravity];
  const GravityIcon = gMeta.Icon;
  const levelCode = String(hud.levelNumber).padStart(2, '0');
  const fsSupported = isFullscreenSupported();

  const isCompact = viewport.isCompactLandscape;
  const btnSize = isCompact ? 'w-10 h-10' : 'w-11 h-11';

  return (
    <div className="fixed inset-x-0 top-0 z-20 safe-area-hud pointer-events-none flex flex-col gap-1.5">
      {/* Landscape HUD: Stats Top-Left, Buttons Top-Right */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        {/* Top-Left Telemetry Cluster */}
        <div
          className={`flex items-center gap-x-2 gap-y-1 bg-[#081122]/88 border border-cyan-500/35 rounded-xl px-2.5 ${
            isCompact ? 'py-1 text-xs' : 'py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm'
          } pointer-events-auto shadow-[0_4px_20px_rgba(6,182,212,0.12)] overflow-x-auto min-w-0 max-w-full`}
        >
          <div className="flex items-center gap-1.5 font-display font-bold text-slate-100 whitespace-nowrap">
            <span className={hud.boss ? 'text-rose-400' : 'text-cyan-400'}>
              {hud.boss && hud.levelNumber > 100
                ? `BOSS 0${Math.max(1, hud.levelNumber - 100)}`
                : `SEC ${levelCode}`}
            </span>
            <span className="hidden md:inline text-slate-200">{hud.levelName}</span>
          </div>

          <span className="text-slate-700" aria-hidden="true">|</span>

          {/* Active Gravity Polarity */}
          <div
            className={`flex items-center gap-1 font-display font-bold whitespace-nowrap ${gMeta.colorClass}`}
          >
            <GravityIcon className="w-3.5 h-3.5" />
            <span>{gMeta.label}</span>
          </div>

          <span className="text-slate-700" aria-hidden="true">|</span>

          {/* Integrity Shields */}
          <div
            className="flex items-center gap-0.5 sm:gap-1 whitespace-nowrap"
            aria-label={`Shield integrity ${hud.shields} of ${hud.maxShields}`}
          >
            {Array.from({ length: hud.maxShields }).map((_, i) => (
              <Shield
                key={i}
                className={`w-3.5 h-3.5 ${
                  i < hud.shields
                    ? 'text-cyan-400 fill-cyan-400/35'
                    : 'text-slate-700'
                }`}
              />
            ))}
          </div>

          <span className="text-slate-700" aria-hidden="true">|</span>

          {/* Crystal Counter */}
          <div
            className="flex items-center gap-1 whitespace-nowrap"
            title="Sector Energy Crystals"
          >
            <Gem className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono-num font-bold text-slate-100">
              {hud.crystalsCollected}/{hud.totalCrystals}
            </span>
          </div>

          {hud.totalCoins > 0 && (
            <>
              <span className="text-slate-700" aria-hidden="true">|</span>
              <div
                className="flex items-center gap-1 whitespace-nowrap"
                title="Sector Gold Coins"
              >
                <Coins className="w-3.5 h-3.5 text-yellow-300" />
                <span className="font-mono-num font-bold text-yellow-200">
                  {hud.coinsCollected}/{hud.totalCoins}
                </span>
              </div>
            </>
          )}

          {hud.totalSwitches > 0 && (
            <>
              <span className="text-slate-700" aria-hidden="true">|</span>
              <div className="flex items-center gap-1 whitespace-nowrap">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-mono-num font-bold text-slate-100">
                  {hud.switchesActive}/{hud.totalSwitches}
                </span>
              </div>
            </>
          )}

          {/* Portal Status (campaign sectors) */}
          {(!hud.boss || hud.levelNumber <= 100) && (
            <>
              <span className="hidden sm:inline text-slate-700" aria-hidden="true">|</span>
              <div
                className={`hidden sm:flex items-center gap-1 font-display font-semibold whitespace-nowrap ${
                  hud.portalLocked ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {hud.portalLocked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
                <span>{hud.portalLocked ? 'Locked' : 'Open'}</span>
              </div>
            </>
          )}

          {/* Score */}
          <span className="hidden md:inline text-slate-700" aria-hidden="true">|</span>
          <div className="hidden md:flex items-center gap-1 whitespace-nowrap">
            <span className="font-mono-num font-bold text-cyan-200">
              {String(hud.score).padStart(4, '0')}
            </span>
          </div>

          {/* Clock */}
          <span className="hidden lg:inline text-slate-700" aria-hidden="true">|</span>
          <span className="hidden lg:inline font-mono-num text-slate-300">
            {formatClock(hud.elapsedTime)}
          </span>

          {/* Persistent Total Coins Wallet (visible on all screen sizes) */}
          <span className="text-slate-700" aria-hidden="true">|</span>
          <div
            className="flex items-center gap-1 whitespace-nowrap"
            title="Total Coin Balance"
          >
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-mono-num font-bold text-amber-300">
              {coins.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto shrink-0">
          {fsSupported && (
            <button
              type="button"
              data-fullscreen-toggle="true"
              onClick={onToggleFullscreen}
              aria-label={viewport.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className={`flex items-center justify-center ${btnSize} rounded-xl bg-[#081122]/88 border border-cyan-500/35 text-slate-200 hover:border-cyan-400 active:scale-95 transition-all cursor-pointer touch-manipulation`}
            >
              {viewport.isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-cyan-300" />
              ) : (
                <Maximize2 className="w-4 h-4 text-cyan-300" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={audioEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-pressed={!audioEnabled}
            className={`flex items-center justify-center ${btnSize} rounded-xl bg-[#081122]/88 border border-cyan-500/35 text-slate-200 hover:border-cyan-400 active:scale-95 transition-all cursor-pointer touch-manipulation`}
          >
            {audioEnabled ? (
              <Volume2 className="w-4 h-4 text-cyan-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart sector"
            className={`flex items-center justify-center ${btnSize} rounded-xl bg-[#081122]/88 border border-cyan-500/35 text-slate-200 hover:border-amber-400 hover:text-amber-300 active:scale-95 transition-all cursor-pointer touch-manipulation`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className={`flex items-center justify-center gap-1.5 ${
              isCompact ? 'h-10 px-2.5' : 'h-11 px-3'
            } rounded-xl bg-[#0c1a34]/95 border border-cyan-400/50 text-slate-100 hover:border-cyan-300 active:scale-95 font-display font-semibold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap touch-manipulation`}
          >
            <Pause className="w-4 h-4 text-cyan-300" />
            <span className="hidden sm:inline">PAUSE</span>
          </button>
        </div>
      </div>

      {/* Contextual Tutorial Guidance Banner */}
      {hud.activeCueTitle && (
        <div className="mx-auto max-w-md bg-[#081122]/92 border border-cyan-400/45 rounded-xl px-3.5 py-1.5 text-center shadow-lg">
          <div className="font-display font-bold text-xs sm:text-sm text-cyan-300">
            {hud.activeCueTitle}
          </div>
          {hud.activeCueSubtitle && (
            <div className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
              {hud.activeCueSubtitle}
            </div>
          )}
        </div>
      )}

      {/* Portal Unlock Hint */}
      {!hud.activeCueTitle && hud.portalLocked && hud.portalStatusNote && (
        <div className="mx-auto bg-[#081122]/90 border border-rose-500/45 rounded-lg px-3 py-1 text-center text-[11px] sm:text-xs font-medium text-rose-200">
          {hud.portalStatusNote}
        </div>
      )}
    </div>
  );
};
