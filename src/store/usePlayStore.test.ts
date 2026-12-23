import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_DOCUMENT, redoPlay, undoPlay, usePlayStore } from './usePlayStore';

describe('usePlayStore zundo partialize & bug-fix regression tests', () => {
  beforeEach(() => {
    usePlayStore.getState().resetDocument(INITIAL_DOCUMENT);
    usePlayStore.getState().setTheme('dark');
    usePlayStore.getState().setActiveTool('move');
    usePlayStore.getState().setActiveVectorKind('pass');
    usePlayStore.getState().setActiveZoneSubTool('zone');
    usePlayStore.getState().setActiveDrawer(null);
    usePlayStore.getState().setSelectedEntity(null);
    usePlayStore.getState().setAnimationEnabled(false);
    usePlayStore.getState().setFullscreen(false);
    usePlayStore.getState().resetStageViewport();
    usePlayStore.getState().setPlayback({ isPlaying: false, speed: 1, loop: false, currentTimeSec: 0 });
    usePlayStore.getState().setToast(null);
    usePlayStore.temporal.getState().clear();
  });

  it('records tactical document mutations and supports undo/redo', () => {
    const store = usePlayStore.getState();
    const initialPhases = store.phases.length;
    store.setTitle('FAR-POST TRAIN OVERLOAD');
    store.setPreset('football-7v7-turf');
    store.addPhase();

    expect(usePlayStore.temporal.getState().pastStates.length).toBe(3);

    undoPlay();
    expect(usePlayStore.getState().phases.length).toBe(initialPhases);

    undoPlay();
    expect(usePlayStore.getState().preset).toBe('football-11v11-half');

    undoPlay();
    expect(usePlayStore.getState().title).toBe('NEAR-POST SCREEN CORNER');

    redoPlay();
    expect(usePlayStore.getState().title).toBe('FAR-POST TRAIN OVERLOAD');
  });

  it('rescales all phases inside FIBA Half bounds and resets viewport on setPreset', () => {
    const store = usePlayStore.getState();
    store.setStageViewport({ zoom: 2.0, panX: 40, panY: -20 });
    store.setPreset('basketball-fiba-half');

    const state = usePlayStore.getState();
    expect(state.preset).toBe('basketball-fiba-half');
    expect(state.stageViewport).toEqual({ zoom: 1, panX: 0, panY: 0 });
    for (const phase of state.phases) {
      for (const e of phase.entities) {
        expect(e.x).toBeGreaterThanOrEqual(0);
        expect(e.x).toBeLessThanOrEqual(15);
        expect(e.y).toBeGreaterThanOrEqual(0);
        expect(e.y).toBeLessThanOrEqual(14);
      }
      expect(phase.ball.x).toBeLessThanOrEqual(15);
      expect(phase.ball.y).toBeLessThanOrEqual(14);
    }
  });

  it('syncs player name, role, number, and instruction across all phases', () => {
    const store = usePlayStore.getState();
    const targetId = store.phases[0].entities[0].id;
    store.updateEntity(targetId, {
      name: 'SAKA',
      number: '07',
      role: 'RW',
      instruction: 'Whip near post on signal',
    });

    for (const phase of usePlayStore.getState().phases) {
      const token = phase.entities.find((e) => e.id === targetId);
      expect(token?.name).toBe('SAKA');
      expect(token?.instruction).toBe('Whip near post on signal');
    }
  });

  it('adds and deletes players across all phases so no orphan ghosts remain', () => {
    const store = usePlayStore.getState();
    const initialCount = store.phases[0].entities.length;
    const addedId = store.addEntity('home', 22, 14);
    for (const phase of usePlayStore.getState().phases) {
      expect(phase.entities.length).toBe(initialCount + 1);
      expect(phase.entities.some((e) => e.id === addedId)).toBe(true);
    }

    store.deleteEntity(addedId);
    for (const phase of usePlayStore.getState().phases) {
      expect(phase.entities.length).toBe(initialCount);
      expect(phase.entities.some((e) => e.id === addedId)).toBe(false);
    }
  });

  it('clamps activePhaseIndex safely when undoing addPhase()', () => {
    const store = usePlayStore.getState();
    expect(store.phases.length).toBe(1);
    store.addPhase();
    expect(usePlayStore.getState().activePhaseIndex).toBe(1);
    expect(usePlayStore.getState().phases.length).toBe(2);

    undoPlay();
    expect(usePlayStore.getState().phases.length).toBe(1);
    expect(usePlayStore.getState().activePhaseIndex).toBe(0);
  });

  it('rescales 11v11 Half cleanly inside 7V7 TURF (30×50m) with zero off-pitch tokens', () => {
    usePlayStore.getState().setPreset('football-7v7-turf');
    const state = usePlayStore.getState();
    for (const phase of state.phases) {
      expect(phase.ball.x).toBeGreaterThanOrEqual(0);
      expect(phase.ball.x).toBeLessThanOrEqual(30);
      expect(phase.ball.y).toBeGreaterThanOrEqual(0);
      expect(phase.ball.y).toBeLessThanOrEqual(50);
      for (const e of phase.entities) {
        expect(e.x).toBeGreaterThanOrEqual(0);
        expect(e.x).toBeLessThanOrEqual(30);
        expect(e.y).toBeGreaterThanOrEqual(0);
        expect(e.y).toBeLessThanOrEqual(50);
      }
      for (const v of phase.vectors) {
        for (let i = 0; i + 1 < v.points.length; i += 2) {
          expect(v.points[i]).toBeGreaterThanOrEqual(-2.5);
          expect(v.points[i]).toBeLessThanOrEqual(32.5);
          expect(v.points[i + 1]).toBeGreaterThanOrEqual(-2.5);
          expect(v.points[i + 1]).toBeLessThanOrEqual(52.5);
        }
      }
    }
  });

  it('synthesizes a 6-number control/bounce point when toggling curved or rebound on a straight vector', () => {
    const store = usePlayStore.getState();
    store.addVector({ id: 'vec-straight', kind: 'pass', points: [10, 10, 30, 10], curved: false });
    store.updateVector('vec-straight', { curved: true });

    let vec = usePlayStore.getState().phases[0].vectors.find((v) => v.id === 'vec-straight')!;
    expect(vec.curved).toBe(true);
    expect(vec.points.length).toBe(6);

    store.updateVector('vec-straight', { curved: false });
    vec = usePlayStore.getState().phases[0].vectors.find((v) => v.id === 'vec-straight')!;
    expect(vec.curved).toBe(false);
    expect(vec.points.length).toBe(4);

    store.updateVector('vec-straight', { kind: 'rebound' });
    vec = usePlayStore.getState().phases[0].vectors.find((v) => v.id === 'vec-straight')!;
    expect(vec.kind).toBe('rebound');
    expect(vec.points.length).toBe(6);
  });

  it('records entity, vector, and zone mutations in undo history', () => {
    const store = usePlayStore.getState();
    const initialCount = store.phases[0].entities.length;
    const addedId = store.addEntity('home', 22, 14);
    expect(usePlayStore.getState().phases[0].entities.length).toBe(initialCount + 1);

    store.moveEntity(addedId, 28, 12);
    store.addVector({ id: 'vec-test', kind: 'pass', points: [28, 12, 34, 8], curved: false });
    store.addZone({ id: 'zone-test', shape: 'circle', points: [34, 8], radius: 3 });

    expect(usePlayStore.temporal.getState().pastStates.length).toBe(4);

    undoPlay();
    expect(usePlayStore.getState().phases[0].zones.find((z) => z.id === 'zone-test')).toBeUndefined();

    undoPlay();
    expect(usePlayStore.getState().phases[0].vectors.find((v) => v.id === 'vec-test')).toBeUndefined();

    undoPlay();
    undoPlay();
    expect(usePlayStore.getState().phases[0].entities.length).toBe(initialCount);
  });

  it('does NOT record UI state changes in undo/redo history', () => {
    const store = usePlayStore.getState();
    store.setActiveTool('draw');
    store.setActiveVectorKind('rebound');
    store.setActiveZoneSubTool('add-home');
    store.toggleTheme();
    store.setActiveDrawer('plays');
    store.setPlaysTab('playbook');
    store.setSelectedEntity('home-9', 'entity');
    store.setFullscreen(true);
    store.setStageViewport({ zoom: 1.8, panX: 20, panY: -10 });
    store.setPlayback({ isPlaying: true, speed: 1.5, loop: true });
    store.setToast('Saved locally');

    expect(usePlayStore.temporal.getState().pastStates.length).toBe(0);
    expect(usePlayStore.temporal.getState().futureStates.length).toBe(0);

    store.setTitle('NEW CORNER');
    expect(usePlayStore.temporal.getState().pastStates.length).toBe(1);

    undoPlay();
    expect(usePlayStore.getState().title).toBe('NEAR-POST SCREEN CORNER');
    expect(usePlayStore.getState().activeTool).toBe('draw');
    expect(usePlayStore.getState().activeVectorKind).toBe('rebound');
    expect(usePlayStore.getState().activeZoneSubTool).toBe('add-home');
    expect(usePlayStore.getState().theme).toBe('daylight');
    expect(usePlayStore.getState().activeDrawer).toBe('plays');
    expect(usePlayStore.getState().selectedEntityId).toBe('home-9');
    expect(usePlayStore.getState().isFullscreen).toBe(true);
    expect(usePlayStore.getState().stageViewport.zoom).toBe(1.8);
    expect(usePlayStore.getState().playback.speed).toBe(1.5);
    expect(usePlayStore.getState().toast?.message).toBe('Saved locally');
  });

  it('defaults animationEnabled to false and onionSkinEnabled to true, excluding both from undo history', () => {
    expect(usePlayStore.getState().animationEnabled).toBe(false);
    expect(usePlayStore.getState().onionSkinEnabled).toBe(true);
    const phaseCount = usePlayStore.getState().phases.length;
    expect(phaseCount).toBe(1);

    usePlayStore.getState().toggleAnimationEnabled();
    expect(usePlayStore.getState().animationEnabled).toBe(true);
    usePlayStore.getState().toggleOnionSkin();
    expect(usePlayStore.getState().onionSkinEnabled).toBe(false);
    usePlayStore.getState().setPlayback({ isPlaying: true });

    usePlayStore.getState().toggleAnimationEnabled();
    expect(usePlayStore.getState().animationEnabled).toBe(false);
    expect(usePlayStore.getState().playback.isPlaying).toBe(false);
    expect(usePlayStore.getState().phases.length).toBe(phaseCount);
    expect(usePlayStore.temporal.getState().pastStates.length).toBe(0);
  });

  it('caps undo history at 100 steps', () => {
    for (let i = 1; i <= 120; i += 1) {
      usePlayStore.getState().setTitle(`PLAY ${i}`);
    }
    expect(usePlayStore.temporal.getState().pastStates.length).toBe(100);
  });
});
