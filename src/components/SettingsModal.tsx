import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  Sliders,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { isFullscreenSupported } from '../game/fullscreen';
import {
  CameraMode,
  GameSettings,
  GraphicsQuality,
  TouchControlsMode,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  settings: GameSettings;
  isFullscreen: boolean;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onToggleFullscreen: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  isFullscreen,
  onUpdate,
  onToggleFullscreen,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const fsSupported = isFullscreenSupported();

  const segBtn = (active: boolean) =>
    `px-3 py-2 text-xs font-display font-semibold rounded-lg transition-all active:scale-95 cursor-pointer whitespace-nowrap min-h-[36px] touch-manipulation ${
      active
        ? 'bg-cyan-500 text-slate-950 font-bold'
        : 'text-slate-300 hover:text-white'
    }`;

  const musicPct = Math.round((settings.musicEnabled ? settings.musicVolume : 0) * 100);
  const sfxPct = Math.round((settings.sfxEnabled ? settings.sfxVolume : 0) * 100);

  return (
    <div className="fixed inset-0 z-50 safe-area-screen flex items-center justify-center bg-[#04070e]/90">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-xl h-full max-h-[94%] sm:max-h-[660px] flex flex-col bg-[#081020] border border-cyan-500/40 rounded-2xl p-4 sm:p-6 shadow-[0_0_50px_rgba(6,182,212,0.18)] overflow-hidden"
      >
        <div className="relative z-20 flex items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-cyan-500/20 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Back from settings"
              className="flex items-center gap-1 min-h-[40px] px-2.5 rounded-lg bg-[#0d1930] border border-slate-700 text-slate-200 hover:border-cyan-400 hover:text-white active:scale-95 text-xs font-display font-semibold cursor-pointer shrink-0 touch-manipulation"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>BACK</span>
            </button>
            <Sliders className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2 className="font-display font-bold text-lg sm:text-xl text-slate-100 tracking-wide truncate">
              SETTINGS
            </h2>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close settings"
            className="relative z-20 flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer shrink-0 touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 scroll-area space-y-4 mt-4 pr-1.5 pb-2">
          {/* Music Volume */}
          <div className="bg-[#0c172c] border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-medium text-slate-100">Music Volume</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono-num text-xs font-bold text-cyan-300 w-10 text-right">
                  {musicPct}%
                </span>
                <button
                  type="button"
                  aria-label="Music ON/OFF"
                  aria-pressed={settings.musicEnabled}
                  onClick={() => {
                    const nextEnabled = !settings.musicEnabled;
                    const nextVol =
                      nextEnabled && settings.musicVolume <= 0.01 ? 0.45 : settings.musicVolume;
                    soundEngine.unlock();
                    soundEngine.setMusicVolume(nextVol);
                    soundEngine.setMusicEnabled(nextEnabled);
                    onUpdate({
                      musicEnabled: nextEnabled,
                      ...(nextEnabled && settings.musicVolume <= 0.01
                        ? { musicVolume: 0.45 }
                        : {}),
                    });
                  }}
                  className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-display font-bold transition-transform active:scale-95 cursor-pointer touch-manipulation ${
                    settings.musicEnabled
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {settings.musicEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              aria-label="Music volume"
              value={settings.musicEnabled ? settings.musicVolume : 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                soundEngine.unlock();
                soundEngine.setMusicVolume(val);
                soundEngine.setMusicEnabled(val > 0.01);
                onUpdate({ musicVolume: val, musicEnabled: val > 0.01 });
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Sound Effects Volume */}
          <div className="bg-[#0c172c] border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-sky-400" />
                <span className="text-sm font-medium text-slate-100">
                  Sound Effects Volume
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono-num text-xs font-bold text-cyan-300 w-10 text-right">
                  {sfxPct}%
                </span>
                <button
                  type="button"
                  aria-label="Sound effects ON/OFF"
                  aria-pressed={settings.sfxEnabled}
                  onClick={() => {
                    const nextEnabled = !settings.sfxEnabled;
                    const nextVol =
                      nextEnabled && settings.sfxVolume <= 0.01 ? 0.75 : settings.sfxVolume;
                    soundEngine.unlock();
                    soundEngine.setSfxVolume(nextVol);
                    soundEngine.setSfxEnabled(nextEnabled);
                    onUpdate({
                      sfxEnabled: nextEnabled,
                      ...(nextEnabled && settings.sfxVolume <= 0.01
                        ? { sfxVolume: 0.75 }
                        : {}),
                    });
                  }}
                  className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-display font-bold transition-transform active:scale-95 cursor-pointer touch-manipulation ${
                    settings.sfxEnabled
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {settings.sfxEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              aria-label="Sound effects volume"
              value={settings.sfxEnabled ? settings.sfxVolume : 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                soundEngine.unlock();
                soundEngine.setSfxVolume(val);
                soundEngine.setSfxEnabled(val > 0.01);
                onUpdate({ sfxVolume: val, sfxEnabled: val > 0.01 });
                if (val > 0.01) {
                  soundEngine.playCoinCollect();
                }
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Immersive Fullscreen & Landscape Display */}
          <div className="bg-[#0c172c] border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-slate-100">
                  Immersive Fullscreen
                </div>
                <div className="text-xs text-slate-400">
                  Automatically hide browser bars & lock landscape when starting a sector
                </div>
              </div>
              <button
                type="button"
                data-no-autofullscreen="true"
                aria-label="Immersive Fullscreen AUTO/MANUAL"
                aria-pressed={settings.autoFullscreen}
                onClick={() => onUpdate({ autoFullscreen: !settings.autoFullscreen })}
                className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-display font-bold active:scale-95 cursor-pointer shrink-0 touch-manipulation ${
                  settings.autoFullscreen
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {settings.autoFullscreen ? 'AUTO' : 'MANUAL'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
              <div>
                <div className="text-sm font-medium text-slate-100">
                  Prefer Landscape Play
                </div>
                <div className="text-xs text-slate-400">
                  Allows both landscape left and landscape right orientations
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Prefer Landscape ON/OFF"
                  aria-pressed={settings.preferLandscape}
                  onClick={() => onUpdate({ preferLandscape: !settings.preferLandscape })}
                  className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-display font-bold active:scale-95 cursor-pointer touch-manipulation ${
                    settings.preferLandscape
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {settings.preferLandscape ? 'ON' : 'OFF'}
                </button>
                {fsSupported && (
                  <button
                    type="button"
                    data-fullscreen-toggle="true"
                    onClick={onToggleFullscreen}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-cyan-500/35 text-xs font-display font-semibold text-cyan-300 cursor-pointer"
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize2 className="w-3.5 h-3.5" />
                        <span>Exit</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Fullscreen</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
              <div>
                <div className="text-sm font-medium text-slate-100">
                  Home Screen App
                </div>
                <div className="text-xs text-slate-400">
                  Install for native fullscreen landscape launch
                </div>
              </div>
              <PWAInstallButton />
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Graphics Quality</span>
              </div>
              <div className="text-xs text-slate-400">
                Adjusts resolution scale, dynamic shadows, and ambient particles
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#0c172c] border border-slate-800 rounded-xl self-start sm:self-auto">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdate({ graphicsQuality: q })}
                  className={segBtn(settings.graphicsQuality === q)}
                >
                  {q === 'low' ? 'Low' : q === 'medium' ? 'Medium' : 'High'}
                </button>
              ))}
            </div>
          </div>

          {/* Control Sensitivity */}
          <div className="bg-[#0c172c] border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="font-medium text-slate-100">Control Sensitivity</span>
              <span className="font-mono-num text-xs font-bold text-cyan-300">
                {settings.joystickSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.5"
              step="0.1"
              aria-label="Control sensitivity"
              value={settings.joystickSensitivity}
              onChange={(e) =>
                onUpdate({ joystickSensitivity: parseFloat(e.target.value) })
              }
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Camera Mode */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-slate-100">Camera Orientation</div>
              <div className="text-xs text-slate-400">
                World View keeps walls upright; Gravity Roll rotates camera
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#0c172c] border border-slate-800 rounded-xl self-start sm:self-auto">
              {(['world', 'roll'] as CameraMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdate({ cameraMode: mode })}
                  className={segBtn(settings.cameraMode === mode)}
                >
                  {mode === 'world' ? 'World View' : 'Gravity Roll'}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Controls Visibility */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-slate-100">On-Screen Touch Pad</div>
              <div className="text-xs text-slate-400">
                Virtual joystick, gravity pad, and jump button
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#0c172c] border border-slate-800 rounded-xl self-start sm:self-auto">
              {(['auto', 'always', 'off'] as TouchControlsMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdate({ touchControls: mode })}
                  className={segBtn(settings.touchControls === mode)}
                >
                  {mode === 'auto' ? 'Auto' : mode === 'always' ? 'Show' : 'Hide'}
                </button>
              ))}
            </div>
          </div>

          {/* Reset Saved Progress */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-400">
              Clear unlocked sectors, coins, and best scores
            </span>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 text-rose-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Save</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
