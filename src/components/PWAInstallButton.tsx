import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install app to home screen"
        className={`flex items-center justify-center gap-1.5 rounded-lg bg-[#0a1324]/92 border border-cyan-400/50 text-cyan-300 hover:border-cyan-300 hover:text-cyan-200 font-display font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'h-11 px-3 text-xs' : 'min-h-[40px] px-3.5 py-2 text-xs'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>INSTALL</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Add to Home Screen on iOS"
          className={`flex items-center justify-center gap-1.5 rounded-lg bg-[#0a1324]/92 border border-cyan-500/35 text-cyan-300 hover:border-cyan-400 font-display font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'h-11 px-3 text-xs' : 'min-h-[40px] px-3.5 py-2 text-xs'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>ADD APP</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[60] safe-area-screen flex items-center justify-center bg-[#04070e]/90 p-4">
            <div className="relative w-full max-w-sm max-h-[92%] flex flex-col rounded-2xl bg-[#081020] border border-cyan-500/40 p-5 shadow-[0_0_40px_rgba(6,182,212,0.22)] overflow-hidden">
              <div className="relative z-20 flex items-center justify-between gap-2 pb-3 border-b border-cyan-500/20 shrink-0">
                <h3 className="font-display font-bold text-base text-slate-100">
                  Add to Home Screen
                </h3>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowIOSGuide(false);
                  }}
                  aria-label="Close instructions"
                  className="relative z-20 w-10 h-10 rounded-full bg-[#0e1c36] hover:bg-rose-500/25 border border-slate-600/80 hover:border-rose-400 flex items-center justify-center text-slate-100 hover:text-white active:scale-90 transition-all cursor-pointer shrink-0 touch-manipulation shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 scroll-area pr-1">
                <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  1. Tap the <strong className="text-cyan-300">Share</strong> button in Safari.
                  <br />
                  2. Scroll down and tap <strong className="text-cyan-300">Add to Home Screen</strong>.
                  <br />
                  3. Launch from your home screen for fullscreen landscape play.
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowIOSGuide(false);
                  }}
                  className="mt-4 w-full min-h-[42px] rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-display font-bold text-sm cursor-pointer touch-manipulation"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
