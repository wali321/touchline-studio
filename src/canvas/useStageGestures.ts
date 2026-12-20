import { useEffect, useRef } from 'react';
import { usePlayStore } from '../store/usePlayStore';

interface GestureState {
  startTime: number;
  maxTouches: number;
  moved: boolean;
  startPositions: Map<number, { x: number; y: number }>;
  startDist: number;
  startZoom: number;
  startMid: { x: number; y: number };
  startPan: { x: number; y: number };
}

function getTouchDistance(t1: Touch, t2: Touch): number {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

function getTouchMid(t1: Touch, t2: Touch): { x: number; y: number } {
  return {
    x: (t1.clientX + t2.clientX) / 2,
    y: (t1.clientY + t2.clientY) / 2,
  };
}

/**
 * Procreate-style multi-touch canvas gestures + desktop keyboard shortcuts:
 * - 2-finger tap: Undo (up to 100 steps)
 * - 3-finger tap: Redo
 * - 4-finger tap: Toggle Locker-Room Fullscreen
 * - Pinch / 2-finger drag: Zoom (1.0x–3.0x) and Pan
 * - Quick-pinch inward: Reset Fit
 * Every gesture has a visible 48x48px single-tap button equivalent in the UI.
 */
export function useStageGestures(containerRef: React.RefObject<HTMLElement | null>) {
  const gestureRef = useRef<GestureState | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length < 2) return;
      const startPositions = new Map<number, { x: number; y: number }>();
      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        startPositions.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
      const vp = usePlayStore.getState().stageViewport;
      const prev = gestureRef.current;
      gestureRef.current = {
        startTime: prev ? prev.startTime : Date.now(),
        maxTouches: Math.max(prev ? prev.maxTouches : 0, e.touches.length),
        moved: prev ? prev.moved : false,
        startPositions,
        startDist: getTouchDistance(e.touches[0], e.touches[1]),
        startZoom: vp.zoom,
        startMid: getTouchMid(e.touches[0], e.touches[1]),
        startPan: { x: vp.panX, y: vp.panY },
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (!g || e.touches.length < 2) return;

      for (let i = 0; i < e.touches.length; i += 1) {
        const t = e.touches[i];
        const orig = g.startPositions.get(t.identifier);
        if (orig && Math.hypot(t.clientX - orig.x, t.clientY - orig.y) > 12) {
          g.moved = true;
        }
      }

      if (g.moved && e.touches.length === 2 && g.startDist > 10) {
        e.preventDefault();
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        const mid = getTouchMid(e.touches[0], e.touches[1]);
        const ratio = dist / g.startDist;
        const nextZoom = Math.max(1, Math.min(3, g.startZoom * ratio));

        // Quick-pinch inward below 0.72 resets viewport fit cleanly
        if (ratio < 0.72 && Date.now() - g.startTime < 280) {
          usePlayStore.getState().resetStageViewport();
          return;
        }

        usePlayStore.getState().setStageViewport({
          zoom: nextZoom,
          panX: nextZoom <= 1.01 ? 0 : g.startPan.x + (mid.x - g.startMid.x),
          panY: nextZoom <= 1.01 ? 0 : g.startPan.y + (mid.y - g.startMid.y),
        });
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (!g || e.touches.length > 0) return;
      const elapsed = Date.now() - g.startTime;
      gestureRef.current = null;

      if (!g.moved && elapsed < 260) {
        const temporal = usePlayStore.temporal.getState();
        if (g.maxTouches === 2 && temporal.pastStates.length > 0) {
          temporal.undo();
          usePlayStore.getState().setToast('Undo');
        } else if (g.maxTouches === 3 && temporal.futureStates.length > 0) {
          temporal.redo();
          usePlayStore.getState().setToast('Redo');
        } else if (g.maxTouches >= 4) {
          usePlayStore.getState().toggleFullscreen();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const vp = usePlayStore.getState().stageViewport;
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      const nextZoom = Math.max(1, Math.min(3, vp.zoom + delta));
      usePlayStore.getState().setStageViewport({
        zoom: nextZoom,
        panX: nextZoom <= 1.01 ? 0 : vp.panX,
        panY: nextZoom <= 1.01 ? 0 : vp.panY,
      });
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  }, [containerRef]);

  // Global keyboard shortcuts (undo/redo/escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          usePlayStore.temporal.getState().redo();
        } else {
          usePlayStore.temporal.getState().undo();
        }
        return;
      }

      if (e.key === 'Escape') {
        const s = usePlayStore.getState();
        if (s.isFullscreen) s.setFullscreen(false);
        else if (s.selectedEntityId) s.setSelectedEntity(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
