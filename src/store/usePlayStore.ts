import { create } from 'zustand';
import { temporal } from 'zundo';
import { applyDefenseShape } from '../choreography/interpolation';
import { getPitchSpec } from '../geometry/pitches';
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
  defenseMode: DefenseMode;
  isFullscreen: boolean;
  stageViewport: StageViewport;
  playback: PlaybackState;
  toast: ToastMessage | null;
}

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
  moveEntity: (id: string, x: number, y: number) => void;
  updateEntity: (id: string, patch: Partial<Pick<PlayerToken, 'number' | 'role' | 'team'>>) => void;
  addEntity: (team: 'home' | 'away', x: number, y: number) => string;
  deleteEntity: (id: string) => void;
  moveBall: (x: number, y: number) => void;
  addVector: (vector: TacticalVector) => void;
  updateVector: (id: string, patch: Partial<Pick<TacticalVector, 'kind' | 'curved'>>) => void;
  deleteVector: (id: string) => void;
  addZone: (zone: DeliveryZone) => void;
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

export const INITIAL_DOCUMENT: TacticalDocumentState = cloneDoc(STARTER_TEMPLATES[0].document);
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
      setPreset: (preset) => set({ preset }),
      setCustomTurf: (customTurf) => set({ customTurf, preset: 'custom-turf' }),
      setEntities: (entities) => set({ entities }),
      setAnnotations: (annotations) => set({ annotations }),
      addPhase: () => {
        const phases = get().phases;
        const source = phases[get().activePhaseIndex] ?? phases[phases.length - 1] ?? INITIAL_PHASE;
        const nextNum = phases.length + 1;
        const cloned: ChoreographyPhase = {
          id: `phase-${Date.now()}-${nextNum}`,
          label: `P${nextNum}`,
          durationSec: source.durationSec,
          note: '',
          entities: source.entities.map((e) => ({ ...e })),
          ball: { ...source.ball },
          vectors: source.vectors.map((v) => ({ ...v, points: [...v.points] })),
          zones: source.zones.map((z) => ({ ...z, points: [...z.points] })),
        };
        set({
          phases: [...phases, cloned],
          activePhaseIndex: phases.length,
        });
      },
      deletePhase: (phaseIndex) => {
        const phases = get().phases;
        if (phases.length <= 1) return;
        const nextPhases = phases
          .filter((_, idx) => idx !== phaseIndex)
          .map((p, idx) => ({ ...p, label: `P${idx + 1}` }));
        const nextActive = Math.max(0, Math.min(get().activePhaseIndex, nextPhases.length - 1));
        set({ phases: nextPhases, activePhaseIndex: nextActive });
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
        set({
          ...cloned,
          activePhaseIndex: 0,
          selectedEntityId: null,
          selectedKind: null,
          defenseMode: 'zonal',
          playback: { ...get().playback, isPlaying: false, currentTimeSec: 0 },
          activeDrawer: null,
        });
      },
      moveEntity: (id, x, y) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            entities: phase.entities.map((e) => (e.id === id ? { ...e, x, y } : e)),
          })),
        })),
      updateEntity: (id, patch) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            entities: phase.entities.map((e) => (e.id === id ? { ...e, ...patch } : e)),
          })),
        })),
      addEntity: (team, x, y) => {
        entityCounter += 1;
        const phase = get().phases[get().activePhaseIndex] ?? INITIAL_PHASE;
        const teamCount = phase.entities.filter((e) => e.team === team).length;
        const num = String(teamCount + 1).padStart(2, '0');
        const id = `${team}-${entityCounter}`;
        const token: PlayerToken = { id, team, number: num, x, y };
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (p) => ({
            ...p,
            entities: [...p.entities, token],
          })),
          selectedEntityId: id,
          selectedKind: 'entity',
        }));
        return id;
      },
      deleteEntity: (id) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            entities: phase.entities.filter((e) => e.id !== id),
          })),
          selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
          selectedKind: state.selectedEntityId === id ? null : state.selectedKind,
          activeDrawer: state.selectedEntityId === id && state.activeDrawer === 'inspector' ? null : state.activeDrawer,
        })),
      moveBall: (x, y) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            ball: { x, y },
          })),
        })),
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
            vectors: phase.vectors.map((v) => (v.id === id ? { ...v, ...patch } : v)),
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
          activeDrawer: state.selectedEntityId === id && state.activeDrawer === 'inspector' ? null : state.activeDrawer,
        })),
      addZone: (zone) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            zones: [...phase.zones, zone],
          })),
          selectedEntityId: zone.id,
          selectedKind: 'zone',
        })),
      deleteZone: (id) =>
        set((state) => ({
          phases: updateActivePhase(state.phases, state.activePhaseIndex, (phase) => ({
            ...phase,
            zones: phase.zones.filter((z) => z.id !== id),
          })),
          selectedEntityId: state.selectedEntityId === id ? null : state.selectedEntityId,
          selectedKind: state.selectedEntityId === id ? null : state.selectedKind,
          activeDrawer: state.selectedEntityId === id && state.activeDrawer === 'inspector' ? null : state.activeDrawer,
        })),
      resetDocument: (doc) =>
        set({
          ...doc,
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
