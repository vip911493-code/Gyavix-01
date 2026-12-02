import { useEffect, useState } from 'react';

export interface ViewportState {
  width: number;
  height: number;
  isLandscape: boolean;
  isCompactLandscape: boolean;
  isMobileTouch: boolean;
  isPortraitBlocked: boolean;
  isFullscreen: boolean;
  orientationAngle: number;
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  mozFullScreenElement?: Element | null;
  msFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};

type OrientationLockCapable = ScreenOrientation & {
  lock?: (
    orientation:
      | 'any'
      | 'natural'
      | 'landscape'
      | 'portrait'
      | 'portrait-primary'
      | 'portrait-secondary'
      | 'landscape-primary'
      | 'landscape-secondary',
  ) => Promise<void>;
  unlock?: () => void;
};

type WakeLockSentinelLike = {
  released?: boolean;
  release?: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
};

let activeWakeLock: WakeLockSentinelLike | null = null;

export function isCssPortraitRotated(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(orientation: portrait)').matches ?? false;
}

export function detectMobileTouch(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return coarse || uaMobile;
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDoc;
  return Boolean(
    doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement,
  );
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as FullscreenEl;
  return Boolean(
    el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen,
  );
}

export async function tryLockLandscape(): Promise<boolean> {
  if (typeof screen === 'undefined' || !screen.orientation) return false;
  const orient = screen.orientation as OrientationLockCapable;
  if (typeof orient.lock !== 'function') return false;
  try {
    await orient.lock('landscape');
    return true;
  } catch {
    return false;
  }
}

export async function requestScreenWakeLock(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithWakeLock;
  if (!nav.wakeLock || typeof nav.wakeLock.request !== 'function') return false;
  if (activeWakeLock && !activeWakeLock.released) return true;
  try {
    const sentinel = await nav.wakeLock.request('screen');
    activeWakeLock = sentinel;
    sentinel.addEventListener?.('release', () => {
      if (activeWakeLock === sentinel) {
        activeWakeLock = null;
      }
    });
    return true;
  } catch {
    return false;
  }
}

export async function releaseScreenWakeLock(): Promise<void> {
  if (!activeWakeLock) return;
  try {
    await activeWakeLock.release?.();
  } catch {
    // ignore
  } finally {
    activeWakeLock = null;
  }
}

function waitForFullscreenChange(timeoutMs = 350): Promise<void> {
  if (typeof document === 'undefined' || isFullscreenActive()) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      document.removeEventListener('fullscreenchange', finish);
      document.removeEventListener('webkitfullscreenchange', finish);
      document.removeEventListener('mozfullscreenchange', finish);
      document.removeEventListener('MSFullscreenChange', finish);
      resolve();
    };
    document.addEventListener('fullscreenchange', finish, { once: true });
    document.addEventListener('webkitfullscreenchange', finish, { once: true });
    document.addEventListener('mozfullscreenchange', finish, { once: true });
    document.addEventListener('MSFullscreenChange', finish, { once: true });
    window.setTimeout(finish, timeoutMs);
  });
}

/**
 * Enters native-style fullscreen landscape mode and keeps screen awake:
 * 1) document.documentElement.requestFullscreen({ navigationUI: 'hide' })
 * 2) screen.orientation.lock('landscape')
 * 3) navigator.wakeLock.request('screen')
 * All errors are caught silently so unsupported browsers/iframes continue smoothly.
 */
export async function enterGameMode(preferLandscape = true): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as FullscreenEl;
  let entered = isFullscreenActive();

  if (!entered) {
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
        entered = true;
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        await waitForFullscreenChange();
        entered = isFullscreenActive();
      } else if (el.mozRequestFullScreen) {
        await el.mozRequestFullScreen();
        await waitForFullscreenChange();
        entered = isFullscreenActive();
      } else if (el.msRequestFullscreen) {
        await el.msRequestFullscreen();
        await waitForFullscreenChange();
        entered = isFullscreenActive();
      }
    } catch {
      // Browser/iframe blocked fullscreen; continue cleanly
    }
  }

  if (typeof window !== 'undefined') {
    try {
      window.scrollTo(0, 0);
    } catch {
      // ignore
    }
  }

  if (preferLandscape) {
    try {
      await waitForFullscreenChange(120);
      const orient = screen?.orientation as OrientationLockCapable | undefined;
      if (orient && typeof orient.lock === 'function') {
        await orient.lock('landscape');
      }
    } catch {
      // Orientation lock unsupported or rejected
    }
  }

  await requestScreenWakeLock();

  return entered;
}

export async function requestImmersiveMode(preferLandscape = true): Promise<boolean> {
  return enterGameMode(preferLandscape);
}

export async function exitImmersiveMode(): Promise<void> {
  if (typeof document === 'undefined') return;
  const doc = document as FullscreenDoc;
  try {
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    } else if (doc.mozFullScreenElement && doc.mozCancelFullScreen) {
      await doc.mozCancelFullScreen();
    } else if (doc.msFullscreenElement && doc.msExitFullscreen) {
      await doc.msExitFullscreen();
    }
  } catch {
    // ignore
  }
  try {
    const orient = screen.orientation as OrientationLockCapable | undefined;
    if (orient && typeof orient.unlock === 'function') {
      orient.unlock();
    }
  } catch {
    // ignore
  }
}

function readViewportState(): ViewportState {
  if (typeof window === 'undefined') {
    return {
      width: 1280,
      height: 720,
      isLandscape: true,
      isCompactLandscape: false,
      isMobileTouch: false,
      isPortraitBlocked: false,
      isFullscreen: false,
      orientationAngle: 0,
    };
  }
  const cssRotated = isCssPortraitRotated();
  const vv = cssRotated ? null : window.visualViewport;
  const width = Math.round(vv?.width ?? window.innerWidth);
  const height = Math.round(vv?.height ?? window.innerHeight);
  const isLandscape = width >= height;
  const isCompactLandscape = isLandscape && height <= 500;
  const isMobileTouch = detectMobileTouch();
  const isPortraitBlocked = false;
  const angle =
    typeof screen !== 'undefined' && screen.orientation
      ? screen.orientation.angle
      : 0;

  return {
    width,
    height,
    isLandscape,
    isCompactLandscape,
    isMobileTouch,
    isPortraitBlocked,
    isFullscreen: isFullscreenActive(),
    orientationAngle: angle,
  };
}

export function useViewportOrientation(preferLandscape = true): ViewportState {
  const [state, setState] = useState<ViewportState>(() => readViewportState());

  useEffect(() => {
    let rafId = 0;
    const timers: number[] = [];

    const sync = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setState(readViewportState());
      });
    };

    const delayedSync = () => {
      sync();
      timers.push(window.setTimeout(sync, 80));
      timers.push(window.setTimeout(sync, 200));
      timers.push(window.setTimeout(sync, 450));
    };

    const onFullscreenChange = () => {
      if (isFullscreenActive() && preferLandscape) {
        void tryLockLandscape();
      }
      delayedSync();
    };

    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', delayedSync);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFullscreenChange);
    document.addEventListener('MSFullscreenChange', onFullscreenChange);
    screen.orientation?.addEventListener?.('change', delayedSync);
    window.visualViewport?.addEventListener('resize', sync);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((id) => clearTimeout(id));
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', delayedSync);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      document.removeEventListener('mozfullscreenchange', onFullscreenChange);
      document.removeEventListener('MSFullscreenChange', onFullscreenChange);
      screen.orientation?.removeEventListener?.('change', delayedSync);
      window.visualViewport?.removeEventListener('resize', sync);
    };
  }, [preferLandscape]);

  return state;
}
