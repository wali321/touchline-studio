import type { VectorKind } from '../types/play';

export interface Point2D {
  x: number;
  y: number;
}

export interface SnappedQuickShape {
  points: number[];
  curved: boolean;
}

/**
 * Pure draw-and-hold QuickShape stroke analyzer (decoupled from React/Konva).
 * Snaps shaky freehand strokes into clean straight vectors, quadratic Bezier arcs,
 * or 3-point wall-rebound bank passes.
 */
export function snapQuickShape(
  rawPoints: Point2D[],
  kind: VectorKind
): SnappedQuickShape | null {
  if (rawPoints.length < 2) return null;

  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const chord = Math.hypot(dx, dy);

  // Reject tiny accidental taps (< 0.8 m)
  if (chord < 0.8 && rawPoints.length < 4) {
    return null;
  }

  let maxDev = 0;
  let peak = rawPoints[Math.floor(rawPoints.length / 2)];
  for (let i = 1; i < rawPoints.length - 1; i += 1) {
    const pt = rawPoints[i];
    const dev =
      chord > 1e-6
        ? Math.abs(dy * pt.x - dx * pt.y + end.x * start.y - end.y * start.x) / chord
        : Math.hypot(pt.x - start.x, pt.y - start.y);
    if (dev > maxDev) {
      maxDev = dev;
      peak = pt;
    }
  }

  // Reject strokes whose total extent is still tiny
  if (chord < 0.8 && maxDev < 0.8) {
    return null;
  }

  if (kind === 'rebound') {
    return {
      points: [start.x, start.y, peak.x, peak.y, end.x, end.y],
      curved: false,
    };
  }

  if (kind === 'screen' || chord < 0.8 || maxDev / chord < 0.11) {
    return {
      points: [start.x, start.y, end.x, end.y],
      curved: false,
    };
  }

  // Quadratic Bezier control point chosen so curve passes through `peak` at t = 0.5
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const ctrlX = 2 * peak.x - midX;
  const ctrlY = 2 * peak.y - midY;

  return {
    points: [start.x, start.y, ctrlX, ctrlY, end.x, end.y],
    curved: true,
  };
}

/**
 * Generates a UEFA serpentine/wavy dribble path between `start` and `end`.
 */
export function sampleWavyPath(
  start: Point2D,
  end: Point2D,
  amplitude = 4.5,
  wavelength = 16
): number[] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) {
    return [start.x, start.y, end.x, end.y];
  }

  const ux = dx / length;
  const uy = dy / length;
  const nx = -uy;
  const ny = ux;
  const steps = Math.max(12, Math.ceil(length / 2.5));
  const out: number[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const dist = t * length;
    // Smooth fade-in/out near endpoints so arrow tip aligns cleanly
    const envelope = Math.sin(Math.PI * t);
    const wave = Math.sin((dist / wavelength) * Math.PI * 2) * amplitude * Math.min(1, envelope * 2.2);
    out.push(start.x + ux * dist + nx * wave, start.y + uy * dist + ny * wave);
  }
  return out;
}
