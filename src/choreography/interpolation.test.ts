import { describe, expect, it } from 'vitest';
import {
  applyDefenseShape,
  computeGhostTrails,
  computeOnionSkins,
  easeInOutCubic,
  getPhaseStartTimeSec,
  getTotalDurationSec,
  samplePlaybackFrame,
} from './interpolation';
import { getPitchSpec } from '../geometry/pitches';
import { STARTER_TEMPLATES } from '../templates/starterTemplates';
import type { ChoreographyPhase } from '../types/play';

const SAMPLE_PHASES: ChoreographyPhase[] = [
  {
    id: 'p1',
    label: 'P1',
    durationSec: 2.0,
    note: 'Setup',
    entities: [
      { id: 'h9', team: 'home', number: '09', role: 'ST', x: 10, y: 10 },
      { id: 'a1', team: 'away', number: '01', role: 'GK', x: 34, y: 2 },
      { id: 'a4', team: 'away', number: '04', role: 'CB', x: 30, y: 8 },
    ],
    ball: { x: 0, y: 0 },
    vectors: [],
    zones: [],
  },
  {
    id: 'p2',
    label: 'P2',
    durationSec: 1.0,
    note: 'Run',
    entities: [
      { id: 'h9', team: 'home', number: '09', role: 'ST', x: 20, y: 10 },
      { id: 'a1', team: 'away', number: '01', role: 'GK', x: 34, y: 2 },
      { id: 'a4', team: 'away', number: '04', role: 'CB', x: 30, y: 8 },
    ],
    ball: { x: 10, y: 4 },
    vectors: [],
    zones: [],
  },
];

describe('choreography interpolation engine', () => {
  it('computes symmetric cubic easing clamped to [0, 1]', () => {
    expect(easeInOutCubic(-0.5)).toBe(0);
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 6);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(1.5)).toBe(1);
    expect(easeInOutCubic(0.25) + easeInOutCubic(0.75)).toBeCloseTo(1, 6);
  });

  it('interpolates entities and ball smoothly across phases and clamps boundaries', () => {
    expect(getTotalDurationSec(SAMPLE_PHASES)).toBeCloseTo(2.0, 5);
    expect(getPhaseStartTimeSec(SAMPLE_PHASES, 1)).toBeCloseTo(2.0, 5);

    const start = samplePlaybackFrame(SAMPLE_PHASES, 0);
    expect(start.entities[0].x).toBeCloseTo(10, 5);
    expect(start.ball.x).toBeCloseTo(0, 5);

    const mid = samplePlaybackFrame(SAMPLE_PHASES, 1.0);
    expect(mid.entities[0].x).toBeCloseTo(15, 5);
    expect(mid.ball.x).toBeCloseTo(5, 5);
    expect(mid.ball.y).toBeCloseTo(2, 5);

    const end = samplePlaybackFrame(SAMPLE_PHASES, 99);
    expect(end.entities[0].x).toBeCloseTo(20, 5);
    expect(end.activePhaseIndex).toBe(1);
    expect(end.progress).toBe(1);
  });

  it('computes ghost trails only for entities and ball that moved > 0.35 m', () => {
    expect(computeGhostTrails(SAMPLE_PHASES, 0)).toEqual([]);
    const trails = computeGhostTrails(SAMPLE_PHASES, 1);
    const ids = trails.map((t) => t.id);
    expect(ids).toContain('ghost-h9');
    expect(ids).toContain('ghost-ball');
    expect(ids).not.toContain('ghost-a1');
    expect(ids).not.toContain('ghost-a4');
  });

  it('computes up to 2 translucent onion-skin layers with decreasing opacity', () => {
    const threePhases = STARTER_TEMPLATES[0].document.phases;
    expect(computeOnionSkins(threePhases, 0)).toEqual([]);

    const at1 = computeOnionSkins(threePhases, 1);
    expect(at1.length).toBe(1);
    expect(at1[0].depth).toBe(1);
    expect(at1[0].opacity).toBeCloseTo(0.38, 4);
    expect(at1[0].trails.length).toBeGreaterThan(0);

    const at2 = computeOnionSkins(threePhases, 2);
    expect(at2.length).toBe(2);
    expect(at2[0].depth).toBe(2);
    expect(at2[0].opacity).toBeCloseTo(0.16, 4);
    expect(at2[0].trails.length).toBe(0);
    expect(at2[1].depth).toBe(1);
    expect(at2[1].opacity).toBeCloseTo(0.38, 4);
    expect(at2[1].trails.length).toBeGreaterThan(0);
  });

  it('repositions outfield away defenders for Man vs Zonal while protecting GK', () => {
    const spec = getPitchSpec('football-11v11-half', {
      widthMeters: 25,
      lengthMeters: 42,
      reboundWalls: true,
    });
    const base = STARTER_TEMPLATES[0].document.phases[0].entities;
    const gkBefore = base.find((e) => e.role === 'GK')!;

    const man = applyDefenseShape(base, 'man', spec);
    const zonal = applyDefenseShape(base, 'zonal', spec);

    expect(man.find((e) => e.id === gkBefore.id)?.x).toBe(gkBefore.x);
    expect(zonal.find((e) => e.id === gkBefore.id)?.x).toBe(gkBefore.x);
    // Outfield defender moves between zonal and man modes
    const manCb = man.find((e) => e.id === 'away-4')!;
    const zonalCb = zonal.find((e) => e.id === 'away-4')!;
    expect(Math.hypot(manCb.x - zonalCb.x, manCb.y - zonalCb.y)).toBeGreaterThan(1);
  });

  it('validates all 7 starter templates have 3 phases and in-bounds coordinates', () => {
    expect(STARTER_TEMPLATES.length).toBe(7);

    for (const tpl of STARTER_TEMPLATES) {
      expect(tpl.document.phases.length).toBe(3);
      const spec = getPitchSpec(tpl.document.preset, tpl.document.customTurf);
      for (const phase of tpl.document.phases) {
        expect(phase.durationSec).toBeGreaterThanOrEqual(0.5);
        expect(phase.note.trim().length).toBeGreaterThan(0);
        for (const e of phase.entities) {
          expect(e.x).toBeGreaterThanOrEqual(0);
          expect(e.x).toBeLessThanOrEqual(spec.widthMeters);
          expect(e.y).toBeGreaterThanOrEqual(0);
          expect(e.y).toBeLessThanOrEqual(spec.lengthMeters);
        }
      }
    }
  });
});
