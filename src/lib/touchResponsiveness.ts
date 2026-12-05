const INTERACTIVE_SELECTOR =
  'button, [role="button"], a[href], summary, [data-tap-target="true"], .cursor-pointer';

const NATIVE_FORM_SELECTOR = 'input, textarea, select, option, [contenteditable="true"]';

export const TOUCH_SLOP_MAX_PX = 14;
export const TOUCH_TAP_MAX_MS = 600;
export const TOUCH_EDGE_HALO_PX = 6;
export const TOUCH_LIFT_MARGIN_PX = 20;
export const NATIVE_CLICK_GRACE_MS = 55;

export interface TouchTapRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export function isPointWithinRect(
  x: number,
  y: number,
  rect: TouchTapRect,
  marginPx: number = 0
): boolean {
  return (
    x >= rect.left - marginPx &&
    x <= rect.right + marginPx &&
    y >= rect.top - marginPx &&
    y <= rect.bottom + marginPx
  );
}

export function isDisabledControl(el: Element | null | undefined): boolean {
  if (!el) return true;
  if ((el as HTMLButtonElement).disabled) return true;
  if (el.getAttribute('aria-disabled') === 'true') return true;
  if (el.closest('[data-no-touch-assist="true"]')) return true;
  return false;
}

export function isElementVisibleForTap(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const style = typeof window !== 'undefined' ? window.getComputedStyle(el) : null;
  if (style && (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none')) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function resolveDirectInteractiveTarget(rawTarget: EventTarget | null): HTMLElement | null {
  if (!rawTarget || !(rawTarget instanceof Element)) return null;
  if (rawTarget.closest(NATIVE_FORM_SELECTOR)) return null;
  const hit = rawTarget.closest(INTERACTIVE_SELECTOR);
  if (!hit || !(hit instanceof HTMLElement)) return null;
  if (isDisabledControl(hit)) return null;
  return hit;
}

export function findNearbyCompactInteractiveTarget(
  clientX: number,
  clientY: number,
  doc: Document = document
): HTMLElement | null {
  if (typeof doc.elementsFromPoint !== 'function') return null;
  const offsets: Array<[number, number]> = [
    [0, -TOUCH_EDGE_HALO_PX],
    [0, TOUCH_EDGE_HALO_PX],
    [-TOUCH_EDGE_HALO_PX, 0],
    [TOUCH_EDGE_HALO_PX, 0],
  ];
  let bestTarget: HTMLElement | null = null;
  let bestDistSq = Infinity;

  for (const [dx, dy] of offsets) {
    const stack = doc.elementsFromPoint(clientX + dx, clientY + dy);
    for (const node of stack) {
      if (!(node instanceof Element)) continue;
      if (node.closest(NATIVE_FORM_SELECTOR)) break;
      const candidate = node.closest(INTERACTIVE_SELECTOR);
      if (!candidate || !(candidate instanceof HTMLElement)) continue;
      if (isDisabledControl(candidate)) continue;
      const rect = candidate.getBoundingClientRect();
      // Only forgive slight edge misses for compact controls (buttons/chips/icons), not huge cards
      if (rect.width > 88 && rect.height > 48) continue;
      if (!isPointWithinRect(clientX, clientY, rect, TOUCH_EDGE_HALO_PX)) continue;
      const cx = Math.min(Math.max(clientX, rect.left), rect.right);
      const cy = Math.min(Math.max(clientY, rect.top), rect.bottom);
      const distSq = (clientX - cx) ** 2 + (clientY - cy) ** 2;
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestTarget = candidate;
      }
      break;
    }
  }
  return bestTarget;
}

export function shouldTriggerFallbackTap(params: {
  maxDist: number;
  elapsedMs: number;
  nativeClicked: boolean;
  endX: number;
  endY: number;
  rect: TouchTapRect;
}): boolean {
  if (params.nativeClicked) return false;
  if (params.maxDist > TOUCH_SLOP_MAX_PX) return false;
  if (params.elapsedMs < 0 || params.elapsedMs > TOUCH_TAP_MAX_MS) return false;
  return isPointWithinRect(params.endX, params.endY, params.rect, TOUCH_LIFT_MARGIN_PX);
}

interface ActiveTouchTap {
  identifier: number;
  target: HTMLElement;
  startX: number;
  startY: number;
  startTime: number;
  maxDist: number;
  nativeClicked: boolean;
  cancelledByScroll: boolean;
}

export function setupTouchResponsiveness(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let activeTap: ActiveTouchTap | null = null;
  let pendingTapSnapshot: ActiveTouchTap | null = null;
  let pendingTimer: number | null = null;
  let lastClickTarget: HTMLElement | null = null;
  let lastClickTime = 0;
  let lastSyntheticTarget: HTMLElement | null = null;
  let lastSyntheticTime = 0;
  const SYNTHETIC_CLICK_DEDUP_MS = 380;

  const clearPressVisual = (target: HTMLElement | null | undefined) => {
    if (target && target.dataset?.touchPressing === 'true') {
      delete target.dataset.touchPressing;
    }
  };

  const clearPendingTimer = () => {
    if (pendingTimer !== null) {
      window.clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    pendingTapSnapshot = null;
  };

  const findTouchById = (list: TouchList, id: number): Touch | null => {
    for (let i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  };

  const handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) {
      clearPressVisual(activeTap?.target);
      activeTap = null;
      return;
    }

    const touch = e.touches[0];
    if (!touch) return;

    let target = resolveDirectInteractiveTarget(e.target);
    if (!target) {
      target = findNearbyCompactInteractiveTarget(touch.clientX, touch.clientY, document);
    }
    if (!target || !isElementVisibleForTap(target)) {
      clearPressVisual(activeTap?.target);
      activeTap = null;
      return;
    }

    clearPendingTimer();
    clearPressVisual(activeTap?.target);
    target.dataset.touchPressing = 'true';

    activeTap = {
      identifier: touch.identifier,
      target,
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
      maxDist: 0,
      nativeClicked: false,
      cancelledByScroll: false,
    };
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!activeTap) return;
    const touch = findTouchById(e.touches, activeTap.identifier);
    if (!touch) return;
    const dist = Math.hypot(touch.clientX - activeTap.startX, touch.clientY - activeTap.startY);
    if (dist > activeTap.maxDist) {
      activeTap.maxDist = dist;
    }
    if (activeTap.maxDist > TOUCH_SLOP_MAX_PX && !activeTap.cancelledByScroll) {
      activeTap.cancelledByScroll = true;
      clearPressVisual(activeTap.target);
    }
  };

  const matchesTapTarget = (clicked: HTMLElement | null, tapTarget: HTMLElement) =>
    !clicked ||
    clicked === tapTarget ||
    tapTarget.contains(clicked) ||
    clicked.contains(tapTarget);

  const handleCaptureClick = (e: MouseEvent) => {
    const now = Date.now();
    const clickedInteractive = resolveDirectInteractiveTarget(e.target);

    // If our fallback timer already synthesized a click on this target, swallow a delayed native click
    if (
      e.isTrusted &&
      lastSyntheticTarget &&
      now - lastSyntheticTime < SYNTHETIC_CLICK_DEDUP_MS &&
      matchesTapTarget(clickedInteractive, lastSyntheticTarget)
    ) {
      lastSyntheticTarget = null;
      lastSyntheticTime = 0;
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }

    if (clickedInteractive) {
      lastClickTarget = clickedInteractive;
      lastClickTime = now;
    }
    if (activeTap && matchesTapTarget(clickedInteractive, activeTap.target)) {
      activeTap.nativeClicked = true;
      clearPendingTimer();
    }
    if (pendingTapSnapshot && matchesTapTarget(clickedInteractive, pendingTapSnapshot.target)) {
      pendingTapSnapshot.nativeClicked = true;
      clearPendingTimer();
    }
  };

  const handleTouchEnd = (e: TouchEvent) => {
    if (!activeTap) return;
    const touch = findTouchById(e.changedTouches, activeTap.identifier);
    if (!touch) return;

    const tapSnapshot = activeTap;
    activeTap = null;
    clearPressVisual(tapSnapshot.target);

    const endDist = Math.hypot(touch.clientX - tapSnapshot.startX, touch.clientY - tapSnapshot.startY);
    const maxDist = Math.max(tapSnapshot.maxDist, endDist);
    const elapsedMs = Date.now() - tapSnapshot.startTime;

    if (!tapSnapshot.target.isConnected || isDisabledControl(tapSnapshot.target)) return;
    const rect = tapSnapshot.target.getBoundingClientRect();

    if (
      !shouldTriggerFallbackTap({
        maxDist,
        elapsedMs,
        nativeClicked: tapSnapshot.nativeClicked,
        endX: touch.clientX,
        endY: touch.clientY,
        rect,
      })
    ) {
      return;
    }

    const endX = touch.clientX;
    const endY = touch.clientY;
    const targetRef = tapSnapshot.target;

    clearPendingTimer();
    pendingTapSnapshot = tapSnapshot;
    pendingTimer = window.setTimeout(() => {
      pendingTimer = null;
      pendingTapSnapshot = null;
      if (tapSnapshot.nativeClicked) return;
      if (!targetRef.isConnected || isDisabledControl(targetRef) || !isElementVisibleForTap(targetRef)) return;
      if (lastClickTarget === targetRef && Date.now() - lastClickTime < 450) return;

      // Ensure a modal or higher layer did not cover the target between touchstart and touchend
      if (typeof document.elementFromPoint === 'function') {
        const currentRect = targetRef.getBoundingClientRect();
        const probeX = Math.min(Math.max(endX, currentRect.left + 1), currentRect.right - 1);
        const probeY = Math.min(Math.max(endY, currentRect.top + 1), currentRect.bottom - 1);
        const topEl = document.elementFromPoint(probeX, probeY);
        if (
          topEl &&
          !targetRef.contains(topEl) &&
          !topEl.contains(targetRef) &&
          !isPointWithinRect(endX, endY, currentRect, TOUCH_EDGE_HALO_PX)
        ) {
          return;
        }
        if (topEl && !targetRef.contains(topEl) && !topEl.contains(targetRef)) {
          // If another modal overlay is sitting on top at the exact center, abort
          const centerEl = document.elementFromPoint(
            currentRect.left + currentRect.width / 2,
            currentRect.top + currentRect.height / 2
          );
          if (centerEl && !targetRef.contains(centerEl) && !centerEl.contains(targetRef)) {
            return;
          }
        }
      }

      lastClickTarget = targetRef;
      lastClickTime = Date.now();
      lastSyntheticTarget = targetRef;
      lastSyntheticTime = lastClickTime;
      targetRef.click();
    }, NATIVE_CLICK_GRACE_MS);
  };

  const handleTouchCancel = () => {
    if (!activeTap) return;
    clearPressVisual(activeTap.target);
    activeTap = null;
    clearPendingTimer();
  };

  document.addEventListener('touchstart', handleTouchStart, { capture: true, passive: true });
  document.addEventListener('touchmove', handleTouchMove, { capture: true, passive: true });
  document.addEventListener('touchend', handleTouchEnd, { capture: true, passive: true });
  document.addEventListener('touchcancel', handleTouchCancel, { capture: true, passive: true });
  document.addEventListener('click', handleCaptureClick, { capture: true });

  return () => {
    clearPendingTimer();
    clearPressVisual(activeTap?.target);
    activeTap = null;
    document.removeEventListener('touchstart', handleTouchStart, { capture: true });
    document.removeEventListener('touchmove', handleTouchMove, { capture: true });
    document.removeEventListener('touchend', handleTouchEnd, { capture: true });
    document.removeEventListener('touchcancel', handleTouchCancel, { capture: true });
    document.removeEventListener('click', handleCaptureClick, { capture: true });
  };
}
