import { create } from 'zustand';
import { temporal } from 'zundo';
import { applyDefenseShape, getPhaseStartTimeSec } from '../choreography/interpolation';
import {
  clampPhasesToPitch,
  clampToPitchApron,
  getPitchSpec,
  rescalePhasesToPitch,
} from '../geometry/pitches';
import { STARTER_TEMPLATES } from '../templates/starterTemplates';
import type {
  AnnotationNote,
  ChoreographyPhase,
  CustomTurfConfig,
  DeliveryZone,
  DrawerId,
  PlaybackState,
  PlayerToken,
  PlaysTab,
  SportPresetKey,
  TacticalDocumentState,
  TacticalVector,
  ThemeMode,
  ToastMessage,
  ToolId,
  VectorKind,
} from '../types/play';

export type ZoneSubTool = 'zone' | 'add-home' | 'add-away';
export type SelectedKind = 'entity' | 'vector' | 'zone' | null;
export type DefenseMode = 'zonal' | 'man';

export interface StageViewport {
  zoom: number;
  panX: number;
  panY: number;
}

export interface PlayUIState {
  theme: ThemeMode;
  activeTool: ToolId;
  activeVectorKind: VectorKind;
  activeZoneSubTool: ZoneSubTool;
  activeDrawer: DrawerId;
  playsTab: PlaysTab;
  selectedEntityId: string | null;
  selectedKind: SelectedKind;
  activePhaseIndex: number;
  animationEnabled: boolean;
  onionSkinEnabled: boolean;
  isScrubbing: boolean;
  defenseMode: DefenseMode;
  isFullscreen: boolean;
  stageViewport: StageViewport;
  playback: PlaybackState;
  toast: ToastMessage | null;
}

export type EntityMetadataPatch = Partial<
  Pick<PlayerToken, 'number' | 'name' | 'role' | 'team' | 'instruction'>
>;

export interface PlayStoreActions {
  // Tactical document mutations (recorded in zundo history via partialize)
  setTitle: (title: string) => void;
  setPreset: (preset: SportPresetKey) => void;
  setCustomTurf: (config: CustomTurfConfig) => void;
  setEntities: (entities: PlayerToken[]) => void;
  setAnnotations: (annotations: AnnotationNote[]) => void;
  addPhase: () => void;
  deletePhase: (phaseIndex: number) => void;
  updatePhaseNote: (phaseIndex: number, note: string) => void;
  updatePhaseDuration: (phaseIndex: number, durationSec: number) => void;
  applyDefenseMode: (mode: DefenseMode) => void;
  loadTemplate: (doc: TacticalDocumentState) => void;
  createBlankPlay: () => void;
  moveEntity: (id: string, x: number, y: number) => void;
  updateEntity: (id: string, patch: EntityMetadataPatch) => void;
  addEntity: (team: 'home' | 'away', x: number, y: number) => string;
  deleteEntity: (id: string) => void;
  moveBall: (x: number, y: number) => void;
  addVector: (vector: TacticalVector) => void;
  updateVector: (id: string, patch: Partial<Pick<TacticalVector, 'kind' | 'curved'>>) => void;
  deleteVector: (id: string) => void;
  clearPhaseVectors: () => void;
  addZone: (zone: DeliveryZone) => void;
  moveZone: (id: string, x: number, y: number) => void;
  updateZone: (id: string, patch: Partial<Pick<DeliveryZone, 'label' | 'radius'>>) => void;
  deleteZone: (id: string) => void;
  resetDocument: (doc: TacticalDocumentState) => void;

  // UI mutations (excluded from zundo history via partialize)
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setActiveTool: (tool: ToolId) => void;
  setActiveVectorKind: (kind: VectorKind) => void;
  setActiveZoneSubTool: (sub: ZoneSubTool) => void;
  setActiveDrawer: (drawer: DrawerId) => void;
  setPlaysTab: (tab: PlaysTab) => void;
  setSelectedEntity: (id: string | null, kind?: SelectedKind) => void;
  setActivePhaseIndex: (index: number) => void;
  setAnimationEnabled: (enabled: boolean) => void;
  toggleAnimationEnabled: () => void;
  setOnionSkinEnabled: (enabled: boolean) => void;
  toggleOnionSkin: () => void;
  setScrubbing: (scrubbing: boolean) => void;
  setFullscreen: (value: boolean) => void;
  toggleFullscreen: () => void;
  setStageViewport: (viewport: Partial<StageViewport>) => void;
  resetStageViewport: () => void;
  setPlayback: (patch: Partial<PlaybackState>) => void;
  setToast: (message: string | null, tone?: 'neutral' | 'error') => void;
}

export type PlayStoreState = TacticalDocumentState & PlayUIState & PlayStoreActions;

function cloneDoc(doc: TacticalDocumentState): TacticalDocumentState {
  return {
    title: doc.title,
    preset: doc.preset,
    customTurf: { ...doc.customTurf },
    entities: doc.entities.map((e) => ({ ...e })),
    phases: doc.phases.map((p) => ({
      ...p,
      entities: p.entities.map((e) => ({ ...e })),
      ball: { ...p.ball },
      vectors: p.vectors.map((v) => ({ ...v, points: [...v.points] })),
      zones: p.zones.map((z) => ({ ...z, points: [...z.points] })),
    })),
    annotations: doc.annotations.map((a) => ({ ...a })),
  };
}

const STARTER_BASE = cloneDoc(STARTER_TEMPLATES[0].document);
export const INITIAL_DOCUMENT: TacticalDocumentState = {
  ...STARTER_BASE,
  phases: [
    {
      ...STARTER_BASE.phases[0],
      label: '0.0s',
      durationSec: 2.0,
    },
  ],
};
const INITIAL_PHASE: ChoreographyPhase = INITIAL_DOCUMENT.phases[0];

const DEFAULT_VIEWPORT: StageViewport = { zoom: 1, panX: 0, panY: 0 };

let toastCounter = 0;
let entityCounter = 100;

function applyThemeToDom(theme: ThemeMode) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = theme;
  }
}

function updateActivePhase(
  phases: ChoreographyPhase[],
  activePhaseIndex: number,
  updater: (phase: ChoreographyPhase) => ChoreographyPhase
): ChoreographyPhase[] {
  const safeIdx = Math.max(0, Math.min(activePhaseIndex, phases.length - 1));
  return phases.map((phase, idx) => (idx === safeIdx ? updater(phase) : phase));
}

function synthesizeControlPoint(points: number[]): number[] {
  if (points.length < 4) return points;
  const x1 = points[0];
  const y1 = points[1];
  const x2 = points[points.length - 2];
  const y2 = points[points.length - 1];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const offset = len > 0.5 ? Math.min(Math.max(len * 0.25, 1.5), 8) : 2;
  const nx = len > 1e-6 ? -dy / len : 0;
  const ny = len > 1e-6 ? dx / len : -1;
  const midX = (x1 + x2) / 2 + nx * offset;
  const midY = (y1 + y2) / 2 + ny * offset;
  return [x1, y1, midX, midY, x2, y2];
}

export const usePlayStore = create<PlayStoreState>()(
  temporal(
    (set, get) => ({
      ...INITIAL_DOCUMENT,

      // UI state (excluded from undo/redo history)
      theme: 'dark',
      activeTool: 'move',
      activeVectorKind: 'pass',
      activeZoneSubTool: 'zone',
      activeDrawer: null,
      playsTab: 'templates',
      selectedEntityId: null,
      selectedKind: null,
      activePhaseIndex: 0,
      animationEnabled: false,
      onionSkinEnabled: true,
      isScrubbing: false,
      defenseMode: 'zonal',
      isFullscreen: false,
      stageViewport: DEFAULT_VIEWPORT,
      playback: {
        isPlaying: false,
        speed: 1,
        loop: false,
        currentTimeSec: 0,
      },
      toast: null,

      // Tactical document mutations
      setTitle: (title) => set({ title }),
      setPreset: (preset) => {
        const state = get();
        if (preset === state.preset) return;
        const oldSpec = getPitchSpec(state.preset, state.customTurf);
        const newSpec = getPitchSpec(preset, state.customTurf);
        const nextPhases = rescalePhasesToPitch(state.phases, oldSpec, newSpec);
        set({
          preset,
          phases: nextPhases,
          entities: (nextPhases[0]?.entities ?? []).map((e) => ({ ...e })),
          stageViewport: DEFAULT_VIEWPORT,
          selectedEntityId: null,
          selectedKind: null,
          playback: { ...state.playback, isPlaying: false, currentTimeSec: 0 },
        });
      },
      setCustomTurf: (customTurf) => {
        const state = get();
        const oldSpec = getPitchSpec(state.preset, state.customTurf);
        const newSpec = getPitchSpec('custom-turf', customTurf);
        const nextPhases = rescalePhasesToPitch(state.phases, oldSpec, newSpec);
        set({
          customTurf,
          preset: 'custom-turf',
          phases: nextPhases,
          entities: (nextPhases[0]?.entities ?? []).map((e) => ({ ...e })),
          stageViewport: DEFAULT_VIEWPORT,
          selectedEntityId: null,
          selectedKind: null,
          playback: { ...state.playback, isPlaying: false, currentTimeSec: 0 },
        });
      },
      setEntities: (entities) => set({ entities }),
      setAnnotations: (annotations) => set({ annotations }),
      addPhase: () => {
        const phases = get().phases;
        const source = phases[get().activePhaseIndex] ?? phases[phases.length - 1] ?? INITIAL_PHASE;
        const nextNum = phases.length + 1;
        const cloned: ChoreographyPhase = {
          id: `phase-${Date.now()}-${nextNum}`,
          label: `K${nextNum}`,
          durationSec: source.durationSec,
          note: '',
          entities: source.entities.map((e) => ({ ...e })),
          ball: { ...source.ball },
          vectors: source.vectors.map((v) => ({ ...v, points: [...v.points] })),
          zones: source.zones.map((z) => ({ ...z, points: [...z.points] })),
        };
        const nextPhases = [...phases, cloned];
        const nextIdx = nextPhases.length - 1;
        set({
          phases: nextPhases,
          activePhaseIndex: nextIdx,
          playback: {
            ...get().playback,
            isPlaying: false,
            currentTimeSec: getPhaseStartTimeSec(nextPhases, nextIdx),
          },
        });
      },
      deletePhase: (phaseIndex) => {
        const phases = get().phases;
        if (phases.length <= 1) return;
        const nextPhases = phases
          .filter((_, idx) => idx !== phaseIndex)
          .map((p, idx) => ({ ...p, label: `${getPhaseStartTimeSec(phases.filter((_, j) => j !== phaseIndex), idx).toFixed(1)}s` }));
        const nextActive = Math.max(0, Math.min(get().activePhaseIndex, nextPhases.length - 1));
        set({
          phases: nextPhases,
          activePhaseIndex: nextActive,
          playback: {
            ...get().playback,
            isPlaying: false,
            currentTimeSec: getPhaseStartTimeSec(nextPhases, nextActive),
          },
        });
      },
      updatePhaseNote: (phaseIndex, note) =>
        set((state) => ({
          phases: state.phases.map((p, i) => (i === phaseIndex ? { ...p, note } : p)),
        })),
      updatePhaseDuration: (phaseIndex, durationSec) =>
        set((state) => ({
          phases: state.phases.map((p, i) =>
            i === phaseIndex ? { ...p, durationSec: Math.max(0.5, Math.min(6, durationSec)) } : p
          ),
        })),
      applyDefenseMode: (mode) => {
        const state = get();
        const spec = getPitchSpec(state.preset, state.customTurf);
        set({
          defenseMode: mode,
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            entities: applyDefenseShape(phase.entities, mode, spec),
          })),
        });
      },
      loadTemplate: (doc) => {
        const cloned = cloneDoc(doc);
        const spec = getPitchSpec(cloned.preset, cloned.customTurf);
        const safePhases = clampPhasesToPitch(cloned.phases, spec);
        set({
          ...cloned,
          phases: safePhases,
          entities: (safePhases[0]?.entities ?? []).map((e) => ({ ...e })),
          activePhaseIndex: 0,
          selectedEntityId: null,
          selectedKind: null,
          defenseMode: 'zonal',
          stageViewport: DEFAULT_VIEWPORT,
          playback: { ...get().playback, isPlaying: false, currentTimeSec: 0 },
          activeDrawer: null,
        });
      },
      createBlankPlay: () => {
        const state = get();
        const spec = getPitchSpec(state.preset, state.customTurf);
        const w = spec.widthMeters;
        const l = spec.lengthMeters;
        const starterEntities: PlayerToken[] = [
          { id: 'home-1', team: 'home', number: '09', role: 'ST', x: w * 0.5, y: l * 0.36 },
          { id: 'home-2', team: 'home', number: '07', role: 'RW', x: w * 0.72, y: l * 0.42 },
          { id: 'home-3', team: 'home', number: '10', role: 'AM', x: w * 0.28, y: l * 0.42 },
          { id: 'away-1', team: 'away', number: '01', role: 'GK', x: w * 0.5, y: Math.max(1.4, l * 0.08) },
          { id: 'away-2', team: 'away', number: '04', role: 'CB', x: w * 0.38, y: l * 0.2 },
          { id: 'away-3', team: 'away', number: '05', role: 'CB', x: w * 0.62, y: l * 0.2 },
        ];
        const phase: ChoreographyPhase = {
          id: `phase-${Date.now()}-1`,
          label: 'P1',
          durationSec: 1.8,
          note: '',
          entities: starterEntities,
          ball: { x: w * 0.5, y: l * 0.5 },
          vectors: [],
          zones: [],
        };
        set({
          title: 'NEW PLAY',
          entities: starterEntities.map((e) => ({ ...e })),
          phases: [phase],
          annotations: [],
          activePhaseIndex: 0,
          selectedEntityId: null,
          selectedKind: null,
          activeDrawer: null,
          defenseMode: 'zonal',
          stageViewport: DEFAULT_VIEWPORT,
          playback: { ...state.playback, isPlaying: false, currentTimeSec: 0 },
        });
      },
      moveEntity: (id, x, y) =>
        set((state) => {
          const spec = getPitchSpec(state.preset, state.customTurf);
          const clamped = clampToPitchApron(x, y, spec);
          return {
            phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
              ...phase,
              entities: phase.entities.map((e) =>
                e.id === id ? { ...e, x: clamped.x, y: clamped.y } : e
              ),
            })),
          };
        }),
      updateEntity: (id, patch) =>
        set((state) => {
          const nextPhases = state.phases.map((phase) => ({
            ...phase,
            entities: phase.entities.map((e) => (e.id === id ? { ...e, ...patch } : e)),
          }));
          return {
            phases: nextPhases,
            entities: (nextPhases[0]?.entities ?? state.entities).map((e) => ({ ...e })),
          };
        }),
      addEntity: (team, x, y) => {
        entityCounter += 1;
        const state = get();
        const spec = getPitchSpec(state.preset, state.customTurf);
        const clamped = clampToPitchApron(x, y, spec);
        const phase = state.phases[Math.min(state.activePhaseIndex, state.phases.length - 1)] ?? INITIAL_PHASE;
        const teamCount = phase.entities.filter((e) => e.team === team).length;
        const num = String(teamCount + 1).padStart(2, '0');
        const id = `${team}-${Date.now()}-${entityCounter}`;
        const token: PlayerToken = { id, team, number: num, x: clamped.x, y: clamped.y };
        const nextPhases = state.phases.map((p) => ({
          ...p,
          entities: [...p.entities, { ...token }],
        }));
        set({
          phases: nextPhases,
          entities: (nextPhases[0]?.entities ?? []).map((e) => ({ ...e })),
          selectedEntityId: id,
          selectedKind: 'entity',
        });
        return id;
      },
      deleteEntity: (id) =>
        set((state) => {
          const nextPhases = state.phases.map((phase) => ({
            ...phase,
            entities: phase.entities.filter((e) => e.id !== id),
          }));
          return {
            phases: nextPhases,
            entities: (nextPhases[0]?.entities ?? []).map((e) => ({ ...e })),
            selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
            selectedKind: state.selectedEntityId === id ? null : state.selectedKind,
            activeDrawer:
              state.selectedEntityId === id && state.activeDrawer === 'inspector'
                ? null
                : state.activeDrawer,
          };
        }),
      moveBall: (x, y) =>
        set((state) => {
          const spec = getPitchSpec(state.preset, state.customTurf);
          const clamped = clampToPitchApron(x, y, spec);
          return {
            phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
              ...phase,
              ball: { x: clamped.x, y: clamped.y },
            })),
          };
        }),
      addVector: (vector) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            vectors: [...phase.vectors, vector],
          })),
          selectedEntityId: vector.id,
          selectedKind: 'vector',
        })),
      updateVector: (id, patch) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            vectors: phase.vectors.map((v) => {
              if (v.id !== id) return v;
              const nextKind = patch.kind ?? v.kind;
              const wantsCurved = patch.curved ?? (nextKind === 'rebound' ? false : v.curved);
              let nextPoints = [...v.points];
              let nextCurved = Boolean(wantsCurved);

              if (nextKind === 'rebound') {
                nextCurved = false;
                if (nextPoints.length < 6) {
                  nextPoints = synthesizeControlPoint(nextPoints);
                }
              } else if (nextKind === 'screen') {
                nextCurved = false;
                if (nextPoints.length >= 6) {
                  nextPoints = [
                    nextPoints[0],
                    nextPoints[1],
                    nextPoints[nextPoints.length - 2],
                    nextPoints[nextPoints.length - 1],
                  ];
                }
              } else if (nextCurved) {
                if (nextPoints.length < 6) {
                  nextPoints = synthesizeControlPoint(nextPoints);
                }
              } else if (nextPoints.length >= 6) {
                nextPoints = [
                  nextPoints[0],
                  nextPoints[1],
                  nextPoints[nextPoints.length - 2],
                  nextPoints[nextPoints.length - 1],
                ];
              }

              return {
                ...v,
                kind: nextKind,
                curved: nextCurved,
                points: nextPoints,
              };
            }),
          })),
        })),
      deleteVector: (id) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            vectors: phase.vectors.filter((v) => v.id !== id),
          })),
          selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
          selectedKind: state.selectedEntityId === id ? null : state.selectedKind,
          activeDrawer:
            state.selectedEntityId === id && state.activeDrawer === 'inspector'
              ? null
              : state.activeDrawer,
        })),
      clearPhaseVectors: () =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            vectors: [],
          })),
          selectedEntityId: state.selectedKind === 'vector' ? null : state.selectedEntityId,
          selectedKind: state.selectedKind === 'vector' ? null : state.selectedKind,
        })),
      addZone: (zone) =>
        set((state) => {
          const spec = getPitchSpec(state.preset, state.customTurf);
          const nextPts = [...zone.points];
          if (nextPts.length >= 2) {
            const c = clampToPitchApron(nextPts[0], nextPts[1], spec);
            nextPts[0] = c.x;
            nextPts[1] = c.y;
          }
          return {
            phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
              ...phase,
              zones: [...phase.zones, { ...zone, points: nextPts }],
            })),
            selectedEntityId: zone.id,
            selectedKind: 'zone',
          };
        }),
      moveZone: (id, x, y) =>
        set((state) => {
          const spec = getPitchSpec(state.preset, state.customTurf);
          const clamped = clampToPitchApron(x, y, spec);
          return {
            phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
              ...phase,
              zones: phase.zones.map((z) => {
                if (z.id !== id || z.points.length < 2) return z;
                if (z.shape === 'circle') {
                  return { ...z, points: [clamped.x, clamped.y] };
                }
                const dx = clamped.x - z.points[0];
                const dy = clamped.y - z.points[1];
                const shifted: number[] = [];
                for (let i = 0; i + 1 < z.points.length; i += 2) {
                  shifted.push(z.points[i] + dx, z.points[i + 1] + dy);
                }
                return { ...z, points: shifted };
              }),
            })),
          };
        }),
      updateZone: (id, patch) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            zones: phase.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)),
          })),
        })),
      deleteZone: (id) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            zones: phase.zones.filter((z) => z.id !== id),
          })),
          selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
          selectedKind: state.selectedEntityId === id ? null : state.selectedKind,
          activeDrawer:
            state.selectedEntityId === id && state.activeDrawer === 'inspector'
              ? null
              : state.activeDrawer,
        })),
      resetDocument: (doc) =>
        set({
          ...cloneDoc(doc),
          activePhaseIndex: 0,
          selectedEntityId: null,
          selectedKind: null,
        }),

      // UI mutations
      setTheme: (theme) => {
        applyThemeToDom(theme);
        set({ theme });
      },
      toggleTheme: () => {
        const next: ThemeMode = get().theme === 'dark' ? 'daylight' : 'dark';
        applyThemeToDom(next);
        set({ theme: next });
      },
      setActiveTool: (activeTool) => set({ activeTool }),
      setActiveVectorKind: (activeVectorKind) => set({ activeVectorKind }),
      setActiveZoneSubTool: (activeZoneSubTool) => set({ activeZoneSubTool }),
      setActiveDrawer: (activeDrawer) => set({ activeDrawer }),
      setPlaysTab: (playsTab) => set({ playsTab }),
      setSelectedEntity: (selectedEntityId, kind = null) =>
        set({
          selectedEntityId,
          selectedKind: selectedEntityId === null ? null : (kind ?? 'entity'),
        }),
      setActivePhaseIndex: (activePhaseIndex) =>
        set((state) => ({
          activePhaseIndex: Math.max(0, Math.min(activePhaseIndex, state.phases.length - 1)),
        })),
      setAnimationEnabled: (animationEnabled) =>
        set((state) => ({
          animationEnabled,
          playback: animationEnabled ? state.playback : { ...state.playback, isPlaying: false },
        })),
      toggleAnimationEnabled: () =>
        set((state) => {
          const next = !state.animationEnabled;
          return {
            animationEnabled: next,
            isScrubbing: false,
            playback: next ? state.playback : { ...state.playback, isPlaying: false },
          };
        }),
      setOnionSkinEnabled: (onionSkinEnabled) => set({ onionSkinEnabled }),
      toggleOnionSkin: () => set((state) => ({ onionSkinEnabled: !state.onionSkinEnabled })),
      setScrubbing: (isScrubbing) => set({ isScrubbing }),
      setFullscreen: (isFullscreen) => set({ isFullscreen }),
      toggleFullscreen: () => set((state) => ({ isFullscreen: !state.isFullscreen })),
      setStageViewport: (patch) =>
        set((state) => ({
          stageViewport: {
            zoom: Math.max(1, Math.min(3, patch.zoom ?? state.stageViewport.zoom)),
            panX: patch.panX ?? state.stageViewport.panX,
            panY: patch.panY ?? state.stageViewport.panY,
          },
        })),
      resetStageViewport: () => set({ stageViewport: DEFAULT_VIEWPORT }),
      setPlayback: (patch) =>
        set((state) => ({
          playback: { ...state.playback, ...patch },
        })),
      setToast: (message, tone = 'neutral') => {
        if (message === null) {
          set({ toast: null });
          return;
        }
        toastCounter += 1;
        set({ toast: { id: toastCounter, message, tone } });
      },
    }),
    {
      limit: 100,
      partialize: (state): TacticalDocumentState => ({
        title: state.title,
        preset: state.preset,
        customTurf: state.customTurf,
        entities: state.entities,
        phases: state.phases,
        annotations: state.annotations,
      }),
      equality: (pastState, currentState) =>
        JSON.stringify(pastState) === JSON.stringify(currentState),
    }
  )
);

/**
 * Safely performs Undo while stopping playback and clamping activePhaseIndex
 * so undoing addPhase() never leaves an out-of-bounds phase index.
 */
export function undoPlay(): boolean {
  const temporal = usePlayStore.temporal.getState();
  if (temporal.pastStates.length === 0) return false;
  temporal.undo();
  const s = usePlayStore.getState();
  const clampedIdx = Math.max(0, Math.min(s.activePhaseIndex, s.phases.length - 1));
  usePlayStore.setState({
    activePhaseIndex: clampedIdx,
    playback: { ...s.playback, isPlaying: false },
  });
  return true;
}

/**
 * Safely performs Redo while stopping playback and clamping activePhaseIndex.
 */
export function redoPlay(): boolean {
  const temporal = usePlayStore.temporal.getState();
  if (temporal.futureStates.length === 0) return false;
  temporal.redo();
  const s = usePlayStore.getState();
  const clampedIdx = Math.max(0, Math.min(s.activePhaseIndex, s.phases.length - 1));
  usePlayStore.setState({
    activePhaseIndex: clampedIdx,
    playback: { ...s.playback, isPlaying: false },
  });
  return true;
}
