import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_DOCUMENT, usePlayStore } from './usePlayStore';

describe('usePlayStore zundo partialize guardrail', () => {
  beforeEach(() => {
    usePlayStore.getState().resetDocument(INITIAL_DOCUMENT);
    usePlayStore.getState().setTheme('dark');
    usePlayStore.getState().setActiveTool('move');
    usePlayStore.getState().setActiveVectorKind('pass');
    usePlayStore.getState().setActiveZoneSubTool('zone');
    usePlayStore.getState().setActiveDrawer(null);
    usePlayStore.getState().setSelectedEntity(null);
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

    usePlayStore.temporal.getState().undo();
    expect(usePlayStore.getState().phases.length).toBe(initialPhases);

    usePlayStore.temporal.getState().undo();
    expect(usePlayStore.getState().preset).toBe('football-11v11-half');

    usePlayStore.temporal.getState().undo();
    expect(usePlayStore.getState().title).toBe('NEAR-POST SCREEN CORNER');

    usePlayStore.temporal.getState().redo();
    expect(usePlayStore.getState().title).toBe('FAR-POST TRAIN OVERLOAD');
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

    usePlayStore.temporal.getState().undo();
    expect(usePlayStore.getState().phases[0].zones.find((z) => z.id === 'zone-test')).toBeUndefined();

    usePlayStore.temporal.getState().undo();
    expect(usePlayStore.getState().phases[0].vectors.find((v) => v.id === 'vec-test')).toBeUndefined();

    usePlayStore.temporal.getState().undo();
    usePlayStore.temporal.getState().undo();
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

    usePlayStore.temporal.getState().undo();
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

  it('caps undo history at 100 steps', () => {
    for (let i = 1; i <= 120; i += 1) {
      usePlayStore.getState().setTitle(`PLAY ${i}`);
    }
    expect(usePlayStore.temporal.getState().pastStates.length).toBe(100);
  });
});
