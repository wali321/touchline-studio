import { describe, expect, it } from 'vitest';
import { sampleWavyPath, snapQuickShape } from './quickShape';

describe('quickShape stroke analyzer', () => {
  it('rejects degenerate short strokes (< 0.8 m)', () => {
    expect(snapQuickShape([{ x: 10, y: 10 }, { x: 10.2, y: 10.3 }], 'pass')).toBeNull();
    expect(snapQuickShape([{ x: 10, y: 10 }], 'run')).toBeNull();
  });

  it('snaps near-linear strokes to crisp straight vectors', () => {
    const res = snapQuickShape(
      [
        { x: 10, y: 10 },
        { x: 15, y: 10.3 },
        { x: 20, y: 10 },
      ],
      'pass'
    );
    expect(res).not.toBeNull();
    expect(res!.curved).toBe(false);
    expect(res!.points).toEqual([10, 10, 20, 10]);
  });

  it('snaps bowed strokes to quadratic Bezier curves passing through peak', () => {
    const res = snapQuickShape(
      [
        { x: 0, y: 0 },
        { x: 5, y: 4 },
        { x: 10, y: 0 },
      ],
      'pass'
    );
    expect(res).not.toBeNull();
    expect(res!.curved).toBe(true);
    expect(res!.points.length).toBe(6);
    // Midpoint at t=0.5 for [0,0], [5,8], [10,0] equals (5,4)
    expect(res!.points[2]).toBeCloseTo(5, 5);
    expect(res!.points[3]).toBeCloseTo(8, 5);
  });

  it('snaps rebound bank-passes to 3-point polylines through wall bounce point', () => {
    const res = snapQuickShape(
      [
        { x: 4, y: 20 },
        { x: 0.2, y: 14 },
        { x: 8, y: 8 },
      ],
      'rebound'
    );
    expect(res).not.toBeNull();
    expect(res!.curved).toBe(false);
    expect(res!.points).toEqual([4, 20, 0.2, 14, 8, 8]);
  });

  it('forces screen markers to snap straight even if drawn with curvature', () => {
    const res = snapQuickShape(
      [
        { x: 0, y: 0 },
        { x: 5, y: 4 },
        { x: 10, y: 0 },
      ],
      'screen'
    );
    expect(res).not.toBeNull();
    expect(res!.curved).toBe(false);
    expect(res!.points).toEqual([0, 0, 10, 0]);
  });

  it('samples a multi-point serpentine dribble path between endpoints', () => {
    const pts = sampleWavyPath({ x: 0, y: 0 }, { x: 100, y: 0 }, 5, 20);
    expect(pts.length).toBeGreaterThan(20);
    expect(pts[0]).toBeCloseTo(0, 5);
    expect(pts[1]).toBeCloseTo(0, 5);
    expect(pts[pts.length - 2]).toBeCloseTo(100, 5);
    expect(pts[pts.length - 1]).toBeCloseTo(0, 5);
    // Contains nonzero lateral oscillation
    const maxAbsY = Math.max(...pts.filter((_, i) => i % 2 === 1).map(Math.abs));
    expect(maxAbsY).toBeGreaterThan(3);
  });
});
