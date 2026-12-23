import { describe, expect, it } from 'vitest';
import {
  canvasToMeters,
  clampToPitchApron,
  computeBasketballThreePointCornerY,
  computePenaltyArcIntersection,
  computeViewportTransform,
  getPitchSpec,
  metersToCanvas,
  rescalePhasesToPitch,
} from './pitches';
import { PRESET_META_LIST } from '../types/play';
import { STARTER_TEMPLATES } from '../templates/starterTemplates';

const DEFAULT_CUSTOM_TURF = { widthMeters: 25, lengthMeters: 42, reboundWalls: true };

describe('parametric pitch geometry engine', () => {
  it('computes exact IFAB 11v11 penalty arc intersection (±7.312m, 53.05°)', () => {
    const res = computePenaltyArcIntersection(11.0, 16.5, 9.15);
    expect(Math.abs(res.halfChordMeters - 7.3125)).toBeLessThan(0.002);
    expect(Math.abs(res.halfAngleDeg - 53.05)).toBeLessThan(0.02);
    expect(Math.abs(res.sweepAngleDeg - 106.1)).toBeLessThan(0.04);
    expect(res.startAngleDeg).toBeCloseTo(90 - res.halfAngleDeg, 6);
  });

  it('computes exact FIBA 3pt straight corner line intersection (y = 2.990m)', () => {
    const res = computeBasketballThreePointCornerY(1.575, 6.75, 7.5, 0.9);
    expect(Math.abs(res.cornerY - 2.9901)).toBeLessThan(0.002);
    expect(res.halfAngleDeg).toBeGreaterThan(75);
    expect(res.halfAngleDeg).toBeLessThan(80);
  });

  it('returns valid positive dimensions and apron for all 11 presets + custom turf', () => {
    const keys = [...PRESET_META_LIST.map((p) => p.key), 'custom-turf' as const];
    expect(keys.length).toBe(12);

    for (const key of keys) {
      const spec = getPitchSpec(key, DEFAULT_CUSTOM_TURF);
      expect(spec.widthMeters).toBeGreaterThan(0);
      expect(spec.lengthMeters).toBeGreaterThan(0);
      expect(spec.apronMeters).toBeGreaterThan(0);
      expect(spec.apronMeters).toBeLessThanOrEqual(2.5);
    }
  });

  it('round-trips metersToCanvas <-> canvasToMeters accurately on mobile and desktop', () => {
    const spec = getPitchSpec('football-11v11-half', DEFAULT_CUSTOM_TURF);
    const viewports = [
      { w: 390, h: 662 },
      { w: 1120, h: 847 },
    ];
    const points = [
      { x: 0, y: 0 },
      { x: 34, y: 11 },
      { x: 34 + 7.3125, y: 16.5 },
      { x: 68, y: 52.5 },
    ];

    for (const vp of viewports) {
      const tx = computeViewportTransform(spec, vp.w, vp.h, 14);
      // Verify Obsidian margin remains around the pitch + apron
      const topLeft = metersToCanvas(-spec.apronMeters, -spec.apronMeters, tx);
      const botRight = metersToCanvas(
        spec.widthMeters + spec.apronMeters,
        spec.lengthMeters + spec.apronMeters,
        tx
      );
      expect(topLeft.x).toBeGreaterThanOrEqual(13.99);
      expect(topLeft.y).toBeGreaterThanOrEqual(13.99);
      expect(botRight.x).toBeLessThanOrEqual(vp.w - 13.99);
      expect(botRight.y).toBeLessThanOrEqual(vp.h - 13.99);

      for (const pt of points) {
        const px = metersToCanvas(pt.x, pt.y, tx);
        const back = canvasToMeters(px.x, px.y, tx);
        expect(Math.abs(back.x - pt.x)).toBeLessThan(1e-9);
        expect(Math.abs(back.y - pt.y)).toBeLessThan(1e-9);
      }
    }
  });

  it('clamps custom turf markings safely inside small dimensions (15 × 24 m)', () => {
    const spec = getPitchSpec('custom-turf', {
      widthMeters: 15,
      lengthMeters: 24,
      reboundWalls: true,
    });
    expect(spec.sport).toBe('football');
    if (spec.sport === 'football') {
      expect(spec.reboundWalls).toBe(true);
      expect(spec.penaltyBoxWidthMeters).toBeLessThan(spec.widthMeters);
      expect(spec.penaltyBoxDepthMeters).toBeLessThan(spec.lengthMeters / 2);
      expect(spec.penaltySpotMeters).toBeLessThan(spec.penaltyBoxDepthMeters);
      expect(spec.goalWidthMeters).toBeLessThan(spec.penaltyBoxWidthMeters);
    }
  });

  it('verifies youth 7v7 dashed build-out line lies between box and halfway line', () => {
    const spec = getPitchSpec('football-7v7-youth', DEFAULT_CUSTOM_TURF);
    expect(spec.sport).toBe('football');
    if (spec.sport === 'football') {
      expect(spec.buildOutLineMeters).toBeDefined();
      expect(spec.buildOutLineMeters!).toBeGreaterThan(spec.penaltyBoxDepthMeters);
      expect(spec.buildOutLineMeters!).toBeLessThan(spec.lengthMeters / 2);
    }
  });

  it('clamps coordinates safely inside pitch plus apron', () => {
    const spec = getPitchSpec('basketball-fiba-half', DEFAULT_CUSTOM_TURF);
    expect(clampToPitchApron(-99, 999, spec)).toEqual({
      x: -spec.apronMeters,
      y: spec.lengthMeters + spec.apronMeters,
    });
    expect(clampToPitchApron(Number.NaN, 5, spec)).toEqual({
      x: spec.widthMeters / 2,
      y: 5,
    });
  });

  it('rescales all entities, ball, vectors, and zones cleanly when switching 11v11 -> FIBA Half', () => {
    const oldSpec = getPitchSpec('football-11v11-half', DEFAULT_CUSTOM_TURF);
    const newSpec = getPitchSpec('basketball-fiba-half', DEFAULT_CUSTOM_TURF);
    const rescaled = rescalePhasesToPitch(STARTER_TEMPLATES[0].document.phases, oldSpec, newSpec);

    for (const phase of rescaled) {
      expect(phase.ball.x).toBeGreaterThanOrEqual(0);
      expect(phase.ball.x).toBeLessThanOrEqual(newSpec.widthMeters);
      expect(phase.ball.y).toBeGreaterThanOrEqual(0);
      expect(phase.ball.y).toBeLessThanOrEqual(newSpec.lengthMeters);
      for (const e of phase.entities) {
        expect(e.x).toBeGreaterThanOrEqual(0);
        expect(e.x).toBeLessThanOrEqual(newSpec.widthMeters);
        expect(e.y).toBeGreaterThanOrEqual(0);
        expect(e.y).toBeLessThanOrEqual(newSpec.lengthMeters);
      }
      for (const v of phase.vectors) {
        for (let i = 0; i + 1 < v.points.length; i += 2) {
          expect(v.points[i]).toBeGreaterThanOrEqual(-newSpec.apronMeters);
          expect(v.points[i]).toBeLessThanOrEqual(newSpec.widthMeters + newSpec.apronMeters);
          expect(v.points[i + 1]).toBeGreaterThanOrEqual(-newSpec.apronMeters);
          expect(v.points[i + 1]).toBeLessThanOrEqual(newSpec.lengthMeters + newSpec.apronMeters);
        }
      }
      for (const z of phase.zones) {
        if (z.radius !== undefined) {
          expect(z.radius).toBeGreaterThanOrEqual(1.0);
          expect(z.radius).toBeLessThanOrEqual(Math.min(newSpec.widthMeters, newSpec.lengthMeters) * 0.25);
        }
      }
    }
  });
});
