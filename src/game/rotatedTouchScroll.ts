/**
 * Enables smooth one-finger vertical touch scrolling (with momentum) inside `.scroll-area`
 * containers when `#gameRoot` is CSS-rotated 90deg in portrait orientation, where Chromium
 * mobile does not translate physical horizontal swipes into rotated vertical scrollTop.
 *
 * In native landscape orientation, this listener is a no-op and native browser touch
 * scrolling handles `.scroll-area` directly.
 */
export function installRotatedTouchScroll(): () => void {
  let activeId: number | null = null;
  let activeEl: HTMLElement | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0; // px per ms in scrollTop direction
  let dragging = false;
  let rafId = 0;
  let suppressClickUntil = 0;

  const isPortraitRotated = (): boolean =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(orientation: portrait)').matches);

  const stopMomentum = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const findScrollArea = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    if (target.tagName === 'CANVAS' || target.closest('[data-joystick="true"]')) {
      return null;
    }
    let cur = target.closest('.scroll-area') as HTMLElement | null;
    while (cur) {
      if (cur.scrollHeight > cur.clientHeight + 1) {
        return cur;
      }
      cur = cur.parentElement?.closest('.scroll-area') as HTMLElement | null;
    }
    return null;
  };

  const findTouchById = (list: TouchList, id: number): Touch | null => {
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  };

  const onTouchStart = (e: TouchEvent) => {
    if (!isPortraitRotated()) return;
    if (e.touches.length !== 1) {
      activeId = null;
      activeEl = null;
      dragging = false;
      stopMomentum();
      return;
    }

    const touch = e.changedTouches[0];
    const scrollEl = findScrollArea(e.target);
    if (!scrollEl || !touch) return;

    stopMomentum();
    activeId = touch.identifier;
    activeEl = scrollEl;
    startX = touch.clientX;
    startY = touch.clientY;
    lastX = touch.clientX;
    lastTime = performance.now();
    velocity = 0;
    dragging = false;
  };

  const onTouchMove = (e: TouchEvent) => {
    if (activeId === null || !activeEl) return;
    if (!isPortraitRotated()) {
      activeId = null;
      activeEl = null;
      dragging = false;
      return;
    }

    const touch = findTouchById(e.touches, activeId);
    if (!touch) return;

    const now = performance.now();
    const dt = Math.max(1, now - lastTime);
    const dx = touch.clientX - lastX;
    const totalDx = Math.abs(touch.clientX - startX);
    const totalDy = Math.abs(touch.clientY - startY);

    if (!dragging) {
      // Wait for small touch slop; if user clearly swipes along local X (e.g. tab strip), bail out
      if (totalDy > 10 && totalDy > totalDx * 1.4) {
        activeId = null;
        activeEl = null;
        return;
      }
      if (totalDx > 6) {
        dragging = true;
      } else {
        return;
      }
    }

    if (e.cancelable) {
      e.preventDefault();
    }

    const maxScroll = Math.max(0, activeEl.scrollHeight - activeEl.clientHeight);
    activeEl.scrollTop = Math.max(0, Math.min(maxScroll, activeEl.scrollTop + dx));

    const instVel = dx / dt;
    velocity = velocity * 0.4 + instVel * 0.6;
    lastX = touch.clientX;
    lastTime = now;
  };

  const onTouchEndOrCancel = (e: TouchEvent) => {
    if (activeId === null || !activeEl) return;
    const ended = findTouchById(e.changedTouches, activeId);
    if (!ended) return;

    const targetEl = activeEl;
    const wasDragging = dragging;
    let v = velocity;

    activeId = null;
    activeEl = null;
    dragging = false;

    if (!wasDragging) return;

    suppressClickUntil = performance.now() + 140;

    if (Math.abs(v) > 0.12) {
      let prevTs = performance.now();
      const step = (ts: number) => {
        const dt = Math.min(32, Math.max(1, ts - prevTs));
        prevTs = ts;
        const maxScroll = Math.max(0, targetEl.scrollHeight - targetEl.clientHeight);
        const nextTop = targetEl.scrollTop + v * dt;
        if (nextTop <= 0) {
          targetEl.scrollTop = 0;
          rafId = 0;
          return;
        }
        if (nextTop >= maxScroll) {
          targetEl.scrollTop = maxScroll;
          rafId = 0;
          return;
        }
        targetEl.scrollTop = nextTop;
        v *= Math.pow(0.92, dt / 16);
        if (Math.abs(v) > 0.03) {
          rafId = requestAnimationFrame(step);
        } else {
          rafId = 0;
        }
      };
      rafId = requestAnimationFrame(step);
    }
  };

  const onClickCapture = (e: MouseEvent) => {
    if (performance.now() < suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
  document.addEventListener('touchend', onTouchEndOrCancel, { passive: true, capture: true });
  document.addEventListener('touchcancel', onTouchEndOrCancel, { passive: true, capture: true });
  document.addEventListener('click', onClickCapture, { capture: true });

  return () => {
    stopMomentum();
    document.removeEventListener('touchstart', onTouchStart, true);
    document.removeEventListener('touchmove', onTouchMove, true);
    document.removeEventListener('touchend', onTouchEndOrCancel, true);
    document.removeEventListener('touchcancel', onTouchEndOrCancel, true);
    document.removeEventListener('click', onClickCapture, true);
  };
}
