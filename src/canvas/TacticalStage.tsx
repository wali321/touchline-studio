import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Stage } from 'react-konva';
import type Konva from 'konva';
import { Maximize2, Minimize2, Pencil, Scan } from 'lucide-react';
import {
  computeOnionSkins,
  getPhaseStartTimeSec,
  getTotalDurationSec,
  samplePlaybackFrame,
} from '../choreography/interpolation';
import {
  canvasToMeters,
  computeViewportTransform,
  getPitchSpec,
  metersToCanvas,
} from '../geometry/pitches';
import { usePlayStore } from '../store/usePlayStore';
import { PitchLayer } from './PitchLayer';
import { EntityLayer, type ActiveDragLoupe } from './EntityLayer';
import { ShiftLoupe } from './ShiftLoupe';
import { snapQuickShape, type Point2D } from './quickShape';
import { useStageGestures } from './useStageGestures';

let drawCounter = 1;
let stageExporter: (() => string | null) | null = null;

/** Exports the currently mounted Konva stage as a crisp 2× PNG data URL. */
export function exportCurrentStagePng(): string | null {
  return stageExporter ? stageExporter() : null;
}

export function TacticalStage() {
  const containerRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const rawStrokeRef = useRef<Point2D[]>([]);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [loupe, setLoupe] = useState<ActiveDragLoupe | null>(null);
  const [drawingPreviewPx, setDrawingPreviewPx] = useState<number[] | null>(null);
  const [drawingSnapped, setDrawingSnapped] = useState(false);

  const preset = usePlayStore((s) => s.preset);
  const customTurf = usePlayStore((s) => s.customTurf);
  const phases = usePlayStore((s) => s.phases);
  const activePhaseIndex = usePlayStore((s) => s.activePhaseIndex);
  const animationEnabled = usePlayStore((s) => s.animationEnabled);
  const onionSkinEnabled = usePlayStore((s) => s.onionSkinEnabled);
  const isScrubbing = usePlayStore((s) => s.isScrubbing);
  const activeTool = usePlayStore((s) => s.activeTool);
  const activeVectorKind = usePlayStore((s) => s.activeVectorKind);
  const activeZoneSubTool = usePlayStore((s) => s.activeZoneSubTool);
  const selectedEntityId = usePlayStore((s) => s.selectedEntityId);
  const selectedKind = usePlayStore((s) => s.selectedKind);
  const isFullscreen = usePlayStore((s) => s.isFullscreen);
  const stageViewport = usePlayStore((s) => s.stageViewport);
  const playback = usePlayStore((s) => s.playback);
  const defenseMode = usePlayStore((s) => s.defenseMode);

  const setSelectedEntity = usePlayStore((s) => s.setSelectedEntity);
  const setActiveDrawer = usePlayStore((s) => s.setActiveDrawer);
  const setPlayback = usePlayStore((s) => s.setPlayback);
  const applyDefenseMode = usePlayStore((s) => s.applyDefenseMode);
  const moveEntity = usePlayStore((s) => s.moveEntity);
  const moveBall = usePlayStore((s) => s.moveBall);
  const moveZone = usePlayStore((s) => s.moveZone);
  const addEntity = usePlayStore((s) => s.addEntity);
  const addVector = usePlayStore((s) => s.addVector);
  const addZone = usePlayStore((s) => s.addZone);
  const toggleFullscreen = usePlayStore((s) => s.toggleFullscreen);
  const resetStageViewport = usePlayStore((s) => s.resetStageViewport);

  useStageGestures(containerRef);

  // Register PNG exporter callback for Share drawer
  useEffect(() => {
    stageExporter = () => {
      const stage = stageRef.current;
      if (!stage) return null;
      try {
        return stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
      } catch {
        return null;
      }
    };
    return () => {
      stageExporter = null;
    };
  }, []);

  // Smooth 60fps requestAnimationFrame playback loop (UI state only, never enters zundo history)
  useEffect(() => {
    if (!playback.isPlaying) return;
    const total = getTotalDurationSec(phases);
    if (total <= 0) return;

    const current = usePlayStore.getState().playback.currentTimeSec;
    if (current >= total - 0.01) {
      usePlayStore.getState().setPlayback({ currentTimeSec: 0 });
    }

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      const state = usePlayStore.getState();
      if (!state.playback.isPlaying) return;

      const totalDur = getTotalDurationSec(state.phases);
      const nextTime = state.playback.currentTimeSec + dt * state.playback.speed;
      if (nextTime >= totalDur) {
        if (state.playback.loop) {
          state.setPlayback({ currentTimeSec: nextTime % Math.max(0.2, totalDur) });
        } else {
          state.setPlayback({ isPlaying: false, currentTimeSec: totalDur });
          state.setActivePhaseIndex(state.phases.length - 1);
          return;
        }
      } else {
        state.setPlayback({ currentTimeSec: nextTime });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playback.isPlaying, phases]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setSize((prev) => {
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        return prev.width === w && prev.height === h ? prev : { width: w, height: h };
      });
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const spec = useMemo(() => getPitchSpec(preset, customTurf), [preset, customTurf]);
  // Give clean top/bottom clearance on desktop so HUD badges stay cleanly in the Obsidian frame
  const paddingPx = size.width >= 768 ? 34 : 18;
  const transform = useMemo(
    () => computeViewportTransform(spec, size.width, size.height, paddingPx),
    [spec, size.width, size.height, paddingPx]
  );

  const safePhaseIndex = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));
  const staticPhase = phases[safePhaseIndex] ?? phases[0];
  const activeKeyframeTimeSec = useMemo(
    () => getPhaseStartTimeSec(phases, safePhaseIndex),
    [phases, safePhaseIndex]
  );
  const isBetweenKeyframes =
    animationEnabled &&
    phases.length > 1 &&
    Math.abs(playback.currentTimeSec - activeKeyframeTimeSec) > 0.02;
  const isSampling = playback.isPlaying || isScrubbing || isBetweenKeyframes;

  const sampledFrame = useMemo(() => {
    if (!isSampling) return null;
    return samplePlaybackFrame(phases, playback.currentTimeSec);
  }, [isSampling, playback.currentTimeSec, phases]);

  const phase = sampledFrame
    ? {
        ...staticPhase,
        entities: sampledFrame.entities,
        ball: sampledFrame.ball,
        vectors: sampledFrame.vectors,
        zones: sampledFrame.zones,
        note: sampledFrame.note,
      }
    : staticPhase;

  const onionSkins = useMemo(
    () =>
      !animationEnabled || !onionSkinEnabled || isSampling
        ? []
        : computeOnionSkins(phases, safePhaseIndex),
    [animationEnabled, onionSkinEnabled, isSampling, phases, safePhaseIndex]
  );

  const totalDurationSec = useMemo(() => getTotalDurationSec(phases), [phases]);
  const displayTimeSec = isSampling
    ? Math.max(0, Math.min(totalDurationSec, playback.currentTimeSec))
    : activeKeyframeTimeSec;
  const timestampBadge =
    phases.length <= 1
      ? `${displayTimeSec.toFixed(1)}S`
      : `${displayTimeSec.toFixed(1)}S / ${totalDurationSec.toFixed(1)}S`;

  const cycleSpeed = () => {
    const next: 0.5 | 1 | 1.5 =
      playback.speed === 0.5 ? 1 : playback.speed === 1 ? 1.5 : 0.5;
    setPlayback({ speed: next });
  };

  const pauseIfPlaying = useCallback(() => {
    const state = usePlayStore.getState();
    if (state.playback.isPlaying) {
      state.setPlayback({ isPlaying: false });
    }
    if (state.isScrubbing) {
      state.setScrubbing(false);
    }
    if (state.animationEnabled && state.phases.length > 1) {
      const kfTime = getPhaseStartTimeSec(state.phases, state.activePhaseIndex);
      if (Math.abs(state.playback.currentTimeSec - kfTime) > 0.02) {
        state.setPlayback({ currentTimeSec: kfTime });
      }
    }
  }, []);

  const handleToggleDefense = () => {
    pauseIfPlaying();
    const next = defenseMode === 'zonal' ? 'man' : 'zonal';
    applyDefenseMode(next);
  };

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHoldTimer, [clearHoldTimer]);

  const toLocalUnzoomed = useCallback(
    (stage: Konva.Stage): { x: number; y: number } | null => {
      const pos = stage.getPointerPosition();
      if (!pos) return null;
      return {
        x: (pos.x - stageViewport.panX) / stageViewport.zoom,
        y: (pos.y - stageViewport.panY) / stageViewport.zoom,
      };
    },
    [stageViewport.panX, stageViewport.panY, stageViewport.zoom]
  );

  const handlePointerDown = (e: Konva.KonvaEventObject<PointerEvent>) => {
    if (e.evt.button !== 0 && e.evt.pointerType === 'mouse') return;
    const stage = e.target.getStage();
    if (!stage) return;

    const pt = toLocalUnzoomed(stage);
    if (!pt) return;
    const meters = canvasToMeters(pt.x, pt.y, transform);

    if (activeTool === 'move') {
      // Tap empty canvas background deselects
      if (e.target === stage) {
        setSelectedEntity(null);
      }
      return;
    }

    pauseIfPlaying();

    if (activeTool === 'zone') {
      if (activeZoneSubTool === 'add-home') {
        addEntity('home', meters.x, meters.y);
      } else if (activeZoneSubTool === 'add-away') {
        addEntity('away', meters.x, meters.y);
      } else {
        drawCounter += 1;
        addZone({
          id: `zone-${Date.now()}-${drawCounter}`,
          shape: 'circle',
          points: [meters.x, meters.y],
          radius: Math.max(1.8, Math.min(3.8, spec.widthMeters * 0.065)),
        });
      }
      return;
    }

    if (activeTool === 'draw') {
      clearHoldTimer();
      setDrawingSnapped(false);
      rawStrokeRef.current = [meters];
      setDrawingPreviewPx([pt.x, pt.y, pt.x, pt.y]);
      if (e.evt.pointerType === 'touch') {
        const rawPos = stage.getPointerPosition();
        if (rawPos) {
          setLoupe({
            screenX: rawPos.x,
            screenY: rawPos.y,
            meterX: meters.x,
            meterY: meters.y,
            label: '',
            shape: 'cursor',
            color: '#B8DF3E',
          });
        }
      }
    }
  };

  const handlePointerMove = (e: Konva.KonvaEventObject<PointerEvent>) => {
    if (activeTool !== 'draw' || rawStrokeRef.current.length === 0) return;
    const stage = e.target.getStage();
    if (!stage) return;
    const pt = toLocalUnzoomed(stage);
    if (!pt) return;

    const meters = canvasToMeters(pt.x, pt.y, transform);
    rawStrokeRef.current.push(meters);
    setDrawingSnapped(false);

    if (e.evt.pointerType === 'touch') {
      const rawPos = stage.getPointerPosition();
      if (rawPos) {
        setLoupe({
          screenX: rawPos.x,
          screenY: rawPos.y,
          meterX: meters.x,
          meterY: meters.y,
          label: '',
          shape: 'cursor',
          color: '#B8DF3E',
        });
      }
    }

    const flatPx: number[] = [];
    for (const p of rawStrokeRef.current) {
      const c = metersToCanvas(p.x, p.y, transform);
      flatPx.push(c.x, c.y);
    }
    setDrawingPreviewPx(flatPx);

    // Draw-and-hold QuickShape snapping after 350ms stillness
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      const snapped = snapQuickShape(rawStrokeRef.current, activeVectorKind);
      if (!snapped) return;
      const preview: number[] = [];
      for (let i = 0; i < snapped.points.length; i += 2) {
        const c = metersToCanvas(snapped.points[i], snapped.points[i + 1], transform);
        preview.push(c.x, c.y);
      }
      setDrawingPreviewPx(preview);
      setDrawingSnapped(true);
    }, 350);
  };

  const handlePointerUp = () => {
    if (activeTool !== 'draw' || rawStrokeRef.current.length === 0) return;
    clearHoldTimer();
    setLoupe(null);

    const snapped = snapQuickShape(rawStrokeRef.current, activeVectorKind);
    rawStrokeRef.current = [];
    setDrawingPreviewPx(null);
    setDrawingSnapped(false);

    if (snapped) {
      drawCounter += 1;
      addVector({
        id: `vec-${Date.now()}-${drawCounter}`,
        kind: activeVectorKind,
        points: snapped.points,
        curved: snapped.curved,
      });
    }
  };

  const handleSelect = (
    id: string | null,
    kind: 'entity' | 'vector' | 'zone' | null
  ) => {
    setSelectedEntity(id, kind);
  };

  const handleInspect = (id: string, kind: 'entity' | 'vector' | 'zone') => {
    setSelectedEntity(id, kind);
    setActiveDrawer('inspector');
  };

  // Determine clear label for the Edit button when an item is selected
  const selectedEntity =
    selectedKind === 'entity'
      ? staticPhase.entities.find((e) => e.id === selectedEntityId)
      : undefined;
  const hasValidSelection = Boolean(
    selectedEntityId &&
      !isFullscreen &&
      (selectedEntity ||
        staticPhase.vectors.some((v) => v.id === selectedEntityId) ||
        staticPhase.zones.some((z) => z.id === selectedEntityId))
  );
  const inspectLabel = selectedEntity
    ? `Edit ${selectedEntity.name?.trim() || `#${selectedEntity.number}`}`
    : selectedKind === 'vector'
      ? 'Edit Arrow'
      : 'Edit Zone';

  return (
    <main
      ref={containerRef}
      id="tactical-stage-region"
      aria-label="Tactical pitch stage"
      className="relative flex-1 min-h-0 w-full overflow-hidden bg-[#0E1114]"
      style={{ touchAction: activeTool === 'draw' ? 'none' : 'pan-x pan-y' }}
    >
      {size.width > 0 && size.height > 0 && (
        <Stage
          ref={stageRef}
          width={size.width}
          height={size.height}
          scaleX={stageViewport.zoom}
          scaleY={stageViewport.zoom}
          x={stageViewport.panX}
          y={stageViewport.panY}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <PitchLayer spec={spec} transform={transform} />
          <EntityLayer
            entities={phase.entities}
            ball={phase.ball}
            vectors={phase.vectors}
            zones={phase.zones}
            onionSkins={onionSkins}
            transform={transform}
            activeTool={activeTool}
            selectedId={selectedEntityId}
            drawingPreviewPx={drawingPreviewPx}
            drawingSnapped={drawingSnapped}
            onSelect={handleSelect}
            onInspect={handleInspect}
            onPausePlayback={pauseIfPlaying}
            onMoveEntity={moveEntity}
            onMoveBall={moveBall}
            onMoveZone={moveZone}
            onLoupeUpdate={setLoupe}
          />
        </Stage>
      )}

      {/* Floating Shift Finger-Occlusion Loupe (touch drags only) */}
      <ShiftLoupe loupe={loupe} stageWidth={size.width} stageHeight={size.height} />

      {/* Subtle corner HUD metadata badges framed over Obsidian background */}
      <div className="pointer-events-none absolute top-2 left-2.5 flex items-center gap-1.5">
        <span className="tabular-mono text-[10px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-[6px] bg-[rgba(22,27,32,0.88)] text-[#F4F5F0] border border-[#2B343E]">
          {spec.shortLabel}
        </span>
        <span className="tabular-mono text-[10px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-[6px] bg-[rgba(22,27,32,0.88)] text-[#9AA4B0] border border-[#2B343E]">
          {spec.widthMeters}×{spec.lengthMeters}M
        </span>
        {spec.reboundWalls && (
          <span className="tabular-mono text-[10px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-[6px] bg-[rgba(230,174,53,0.16)] text-[#E6AE35] border border-[rgba(230,174,53,0.45)]">
            WALLS
          </span>
        )}
      </div>

      {animationEnabled && (
        <div className="pointer-events-none absolute top-2 right-2.5">
          <span
            id="timestamp-hud-badge"
            className="tabular-mono text-[10px] font-semibold tracking-[0.04em] px-2 py-0.5 rounded-[6px] bg-[rgba(22,27,32,0.88)] text-[#B8DF3E] border border-[rgba(184,223,62,0.35)]"
          >
            {timestampBadge}
          </span>
        </div>
      )}

      {/* Clickable Play / Phase Instruction Cue Pill */}
      {!isFullscreen && (
        <button
          id="coaching-cue-pill"
          type="button"
          onClick={() => setActiveDrawer('phase')}
          aria-label={animationEnabled ? 'Edit phase instructions and timing' : 'Edit play instructions'}
          className="absolute bottom-[62px] left-1/2 -translate-x-1/2 z-20 max-w-[92%] min-h-[36px] px-3 py-1.5 rounded-[10px] bg-[rgba(22,27,32,0.92)] border border-[#2B343E] hover:border-[#B8DF3E] text-[#F4F5F0] text-[11px] leading-[1.3] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <span className="text-center">
            {phase.note.trim().length > 0
              ? phase.note
              : animationEnabled
                ? 'Tap to add phase instructions...'
                : 'Tap to add play instructions...'}
          </span>
          <Pencil className="w-3 h-3 shrink-0 text-[#9AA4B0]" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}

      {/* Bottom-left accessible Man/Zonal Defense toggle (+ Speed when Animate is ON) */}
      {!isFullscreen && (
        <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-2">
          {animationEnabled && (
            <button
              id="speed-toggle-btn"
              type="button"
              onClick={cycleSpeed}
              aria-label={`Playback speed ${playback.speed}x`}
              className="min-w-[48px] h-[48px] px-2.5 rounded-[12px] border border-[#2B343E] bg-[rgba(22,27,32,0.9)] text-[#F4F5F0] tabular-mono text-[11px] font-semibold flex items-center justify-center cursor-pointer hover:border-[#9AA4B0]"
            >
              {playback.speed}×
            </button>
          )}
          <button
            id="defense-toggle-btn"
            type="button"
            onClick={handleToggleDefense}
            aria-label={`Defense shape ${defenseMode === 'zonal' ? 'Zonal' : 'Man-Marking'}. Tap to switch.`}
            className={`min-w-[58px] h-[48px] px-2.5 rounded-[12px] border tabular-mono text-[11px] font-semibold flex items-center justify-center cursor-pointer transition-colors ${
              defenseMode === 'man'
                ? 'border-[#E85D4A] bg-[rgba(232,93,74,0.18)] text-[#E85D4A]'
                : 'border-[#2B343E] bg-[rgba(22,27,32,0.9)] text-[#F4F5F0] hover:border-[#9AA4B0]'
            }`}
          >
            {defenseMode === 'zonal' ? 'ZONAL' : 'MAN'}
          </button>
        </div>
      )}

      {/* Visible 48×48px single-tap gesture equivalents (Edit Selected, Fit Reset, Fullscreen) */}
      <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-2">
        {hasValidSelection && (
          <button
            id="inspect-selected-btn"
            type="button"
            onClick={() => setActiveDrawer('inspector')}
            aria-label={inspectLabel}
            title={inspectLabel}
            className="min-w-[48px] h-[48px] px-3 rounded-[12px] border border-[#B8DF3E] bg-[rgba(22,27,32,0.94)] text-[#B8DF3E] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer max-w-[132px] truncate"
          >
            <Pencil className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">{inspectLabel}</span>
          </button>
        )}
        <button
          id="fit-reset-btn"
          type="button"
          onClick={resetStageViewport}
          aria-label="Reset zoom and fit pitch"
          title="Reset Fit"
          className="w-[48px] h-[48px] rounded-[12px] border border-[#2B343E] bg-[rgba(22,27,32,0.9)] text-[#F4F5F0] flex items-center justify-center cursor-pointer hover:border-[#9AA4B0]"
        >
          <Scan className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button
          id="fullscreen-toggle-btn"
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen mode' : 'Enter locker-room fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className="w-[48px] h-[48px] rounded-[12px] border border-[#2B343E] bg-[rgba(22,27,32,0.9)] text-[#F4F5F0] flex items-center justify-center cursor-pointer hover:border-[#9AA4B0]"
        >
          {isFullscreen ? (
            <Minimize2 className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Maximize2 className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
    </main>
  );
}
