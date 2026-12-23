import type { ChoreographyPhase, CustomTurfConfig, SportPresetKey } from '../types/play';

export type SurfaceKind = 'grass' | 'turf' | 'futsal' | 'court';

export interface PenaltyArcIntersection {
  halfChordMeters: number;
  halfAngleDeg: number;
  /** Konva/canvas screen-space clockwise start angle (0° = +x, 90° = +y down) for top-end arc */
  startAngleDeg: number;
  sweepAngleDeg: number;
}

export interface BasketballCornerIntersection {
  /** Distance from baseline (y = 0) where straight corner 3pt line meets arc */
  cornerY: number;
  /** Angle measured from straight-down (+y) toward sidelines */
  halfAngleDeg: number;
}

/**
 * Pure IFAB penalty arc ("D") intersection with the penalty box front line.
 * For IFAB 11v11 (spot=11.0, box=16.5, r=9.15):
 *   dy = 5.5 -> halfChord ≈ 7.3125 m, halfAngle ≈ 53.05°
 */
export function computePenaltyArcIntersection(
  spotDistMeters: number,
  boxDepthMeters: number,
  arcRadiusMeters: number
): PenaltyArcIntersection {
  const dy = boxDepthMeters - spotDistMeters;
  if (arcRadiusMeters <= dy || dy < 0) {
    return {
      halfChordMeters: 0,
      halfAngleDeg: 0,
      startAngleDeg: 90,
      sweepAngleDeg: 0,
    };
  }
  const halfChordMeters = Math.sqrt(arcRadiusMeters * arcRadiusMeters - dy * dy);
  const halfAngleDeg = (Math.acos(dy / arcRadiusMeters) * 180) / Math.PI;
  return {
    halfChordMeters,
    halfAngleDeg,
    // Bottom of top-end circle (pointing toward +y = 90°)
    startAngleDeg: 90 - halfAngleDeg,
    sweepAngleDeg: halfAngleDeg * 2,
  };
}

/**
 * Computes where a basketball 3pt/2pt straight corner line meets the circular arc.
 * For FIBA (rim=1.575, r=6.75, halfWidth=7.5, cornerInset=0.90):
 *   dx = 6.60 -> dy ≈ 1.4151 -> cornerY ≈ 2.9901 m
 */
export function computeBasketballThreePointCornerY(
  rimFromBaselineMeters: number,
  arcRadiusMeters: number,
  halfWidthMeters: number,
  cornerInsetMeters: number
): BasketballCornerIntersection {
  const dx = halfWidthMeters - cornerInsetMeters;
  if (arcRadiusMeters <= dx || dx <= 0) {
    return { cornerY: rimFromBaselineMeters, halfAngleDeg: 90 };
  }
  const dy = Math.sqrt(arcRadiusMeters * arcRadiusMeters - dx * dx);
  const halfAngleDeg = (Math.asin(dx / arcRadiusMeters) * 180) / Math.PI;
  return {
    cornerY: rimFromBaselineMeters + dy,
    halfAngleDeg,
  };
}

interface BasePitchSpec {
  key: SportPresetKey;
  label: string;
  shortLabel: string;
  widthMeters: number;
  lengthMeters: number;
  apronMeters: number;
  isHalf: boolean;
  surface: SurfaceKind;
  colorA: string;
  colorB: string;
  reboundWalls: boolean;
}

export interface FootballPitchSpec extends BasePitchSpec {
  sport: 'football';
  variant: 'standard' | 'cage';
  stripeCount: number;
  goalWidthMeters: number;
  goalDepthMeters: number;
  /** Standard box; omitted for cage D-arc variant */
  penaltyBoxWidthMeters: number;
  penaltyBoxDepthMeters: number;
  goalAreaWidthMeters: number;
  goalAreaDepthMeters: number;
  penaltySpotMeters: number;
  penaltyArcRadiusMeters: number;
  centerCircleRadiusMeters: number;
  cornerArcRadiusMeters: number;
  buildOutLineMeters?: number;
  cageArcRadiusMeters?: number;
}

export interface FutsalPitchSpec extends BasePitchSpec {
  sport: 'futsal';
  goalWidthMeters: number;
  goalDepthMeters: number;
  penaltyArcRadiusMeters: number;
  penaltySpotMeters: number;
  secondPenaltySpotMeters: number;
  centerCircleRadiusMeters: number;
  cornerArcRadiusMeters: number;
}

export interface BasketballCourtSpec extends BasePitchSpec {
  sport: 'basketball';
  keyWidthMeters: number;
  keyDepthMeters: number;
  freeThrowRadiusMeters: number;
  rimFromBaselineMeters: number;
  backboardFromBaselineMeters: number;
  backboardWidthMeters: number;
  threePointRadiusMeters: number;
  threePointCornerInsetMeters: number;
  noChargeRadiusMeters: number;
  centerCircleRadiusMeters: number;
  is3x3?: boolean;
}

export type PitchSpec = FootballPitchSpec | FutsalPitchSpec | BasketballCourtSpec;

const GRASS_A = '#153224';
const GRASS_B = '#193B2A';
const TURF_A = '#122B24';
const TURF_B = '#16332B';
const FUTSAL_BG = '#1A2938';
const COURT_BG = '#23252A';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getPitchSpec(
  preset: SportPresetKey,
  customTurf: CustomTurfConfig
): PitchSpec {
  switch (preset) {
    case 'football-11v11-full':
      return {
        sport: 'football',
        variant: 'standard',
        key: 'football-11v11-full',
        label: '11v11 Full Pitch',
        shortLabel: '11V11 FULL',
        widthMeters: 68.0,
        lengthMeters: 105.0,
        apronMeters: 2.5,
        isHalf: false,
        surface: 'grass',
        colorA: GRASS_A,
        colorB: GRASS_B,
        stripeCount: 18,
        reboundWalls: false,
        goalWidthMeters: 7.32,
        goalDepthMeters: 2.2,
        penaltyBoxWidthMeters: 40.32,
        penaltyBoxDepthMeters: 16.5,
        goalAreaWidthMeters: 18.32,
        goalAreaDepthMeters: 5.5,
        penaltySpotMeters: 11.0,
        penaltyArcRadiusMeters: 9.15,
        centerCircleRadiusMeters: 9.15,
        cornerArcRadiusMeters: 1.0,
      };

    case 'football-11v11-half':
      return {
        sport: 'football',
        variant: 'standard',
        key: 'football-11v11-half',
        label: '11v11 Attacking Half',
        shortLabel: '11V11 HALF',
        widthMeters: 68.0,
        lengthMeters: 52.5,
        apronMeters: 2.5,
        isHalf: true,
        surface: 'grass',
        colorA: GRASS_A,
        colorB: GRASS_B,
        stripeCount: 9,
        reboundWalls: false,
        goalWidthMeters: 7.32,
        goalDepthMeters: 2.2,
        penaltyBoxWidthMeters: 40.32,
        penaltyBoxDepthMeters: 16.5,
        goalAreaWidthMeters: 18.32,
        goalAreaDepthMeters: 5.5,
        penaltySpotMeters: 11.0,
        penaltyArcRadiusMeters: 9.15,
        centerCircleRadiusMeters: 9.15,
        cornerArcRadiusMeters: 1.0,
      };

    case 'football-9v9':
      return {
        sport: 'football',
        variant: 'standard',
        key: 'football-9v9',
        label: '9v9 Pitch',
        shortLabel: '9V9 PITCH',
        widthMeters: 46.0,
        lengthMeters: 73.0,
        apronMeters: 2.5,
        isHalf: false,
        surface: 'grass',
        colorA: GRASS_A,
        colorB: GRASS_B,
        stripeCount: 12,
        reboundWalls: false,
        goalWidthMeters: 4.88,
        goalDepthMeters: 1.8,
        penaltyBoxWidthMeters: 29.3,
        penaltyBoxDepthMeters: 11.9,
        goalAreaWidthMeters: 13.0,
        goalAreaDepthMeters: 4.0,
        penaltySpotMeters: 8.2,
        penaltyArcRadiusMeters: 7.3,
        centerCircleRadiusMeters: 7.3,
        cornerArcRadiusMeters: 1.0,
      };

    case 'football-7v7-turf':
      return {
        sport: 'football',
        variant: 'standard',
        key: 'football-7v7-turf',
        label: '7v7 Commercial Turf',
        shortLabel: '7V7 TURF',
        widthMeters: 30.0,
        lengthMeters: 50.0,
        apronMeters: 2.5,
        isHalf: false,
        surface: 'turf',
        colorA: TURF_A,
        colorB: TURF_B,
        stripeCount: 10,
        reboundWalls: true,
        goalWidthMeters: 4.0,
        goalDepthMeters: 1.5,
        penaltyBoxWidthMeters: 18.0,
        penaltyBoxDepthMeters: 9.0,
        goalAreaWidthMeters: 0,
        goalAreaDepthMeters: 0,
        penaltySpotMeters: 7.5,
        penaltyArcRadiusMeters: 5.5,
        centerCircleRadiusMeters: 5.5,
        cornerArcRadiusMeters: 0.75,
      };

    case 'football-7v7-youth':
      return {
        sport: 'football',
        variant: 'standard',
        key: 'football-7v7-youth',
        label: '7v7 Youth Build-Out',
        shortLabel: '7V7 YOUTH',
        widthMeters: 36.6,
        lengthMeters: 54.9,
        apronMeters: 2.5,
        isHalf: false,
        surface: 'grass',
        colorA: GRASS_A,
        colorB: GRASS_B,
        stripeCount: 10,
        reboundWalls: false,
        goalWidthMeters: 5.49,
        goalDepthMeters: 1.6,
        penaltyBoxWidthMeters: 22.0,
        penaltyBoxDepthMeters: 11.0,
        goalAreaWidthMeters: 7.3,
        goalAreaDepthMeters: 3.7,
        penaltySpotMeters: 9.1,
        penaltyArcRadiusMeters: 7.3,
        centerCircleRadiusMeters: 7.3,
        cornerArcRadiusMeters: 0.9,
        // US Soccer build-out line equidistant between penalty box and halfway line
        buildOutLineMeters: (11.0 + 54.9 / 2) / 2,
      };

    case 'football-5v5-cage':
      return {
        sport: 'football',
        variant: 'cage',
        key: 'football-5v5-cage',
        label: '5v5 Rebound Cage',
        shortLabel: '5V5 CAGE',
        widthMeters: 22.0,
        lengthMeters: 36.0,
        apronMeters: 2.0,
        isHalf: false,
        surface: 'turf',
        colorA: TURF_A,
        colorB: TURF_B,
        stripeCount: 8,
        reboundWalls: true,
        goalWidthMeters: 3.0,
        goalDepthMeters: 1.2,
        penaltyBoxWidthMeters: 0,
        penaltyBoxDepthMeters: 0,
        goalAreaWidthMeters: 0,
        goalAreaDepthMeters: 0,
        penaltySpotMeters: 6.0,
        penaltyArcRadiusMeters: 5.5,
        cageArcRadiusMeters: 5.5,
        centerCircleRadiusMeters: 3.0,
        cornerArcRadiusMeters: 0.5,
      };

    case 'futsal-5v5':
      return {
        sport: 'futsal',
        key: 'futsal-5v5',
        label: 'FIFA Futsal 5v5',
        shortLabel: 'FUTSAL 5V5',
        widthMeters: 20.0,
        lengthMeters: 40.0,
        apronMeters: 2.0,
        isHalf: false,
        surface: 'futsal',
        colorA: FUTSAL_BG,
        colorB: FUTSAL_BG,
        reboundWalls: false,
        goalWidthMeters: 3.0,
        goalDepthMeters: 1.0,
        penaltyArcRadiusMeters: 6.0,
        penaltySpotMeters: 6.0,
        secondPenaltySpotMeters: 10.0,
        centerCircleRadiusMeters: 3.0,
        cornerArcRadiusMeters: 0.25,
      };

    case 'basketball-fiba-full':
      return {
        sport: 'basketball',
        key: 'basketball-fiba-full',
        label: 'FIBA Full Court',
        shortLabel: 'FIBA FULL',
        widthMeters: 15.0,
        lengthMeters: 28.0,
        apronMeters: 2.0,
        isHalf: false,
        surface: 'court',
        colorA: COURT_BG,
        colorB: COURT_BG,
        reboundWalls: false,
        keyWidthMeters: 4.9,
        keyDepthMeters: 5.8,
        freeThrowRadiusMeters: 1.8,
        rimFromBaselineMeters: 1.575,
        backboardFromBaselineMeters: 1.2,
        backboardWidthMeters: 1.8,
        threePointRadiusMeters: 6.75,
        threePointCornerInsetMeters: 0.9,
        noChargeRadiusMeters: 1.25,
        centerCircleRadiusMeters: 1.8,
      };

    case 'basketball-fiba-half':
      return {
        sport: 'basketball',
        key: 'basketball-fiba-half',
        label: 'FIBA Half-Court',
        shortLabel: 'FIBA HALF',
        widthMeters: 15.0,
        lengthMeters: 14.0,
        apronMeters: 2.0,
        isHalf: true,
        surface: 'court',
        colorA: COURT_BG,
        colorB: COURT_BG,
        reboundWalls: false,
        keyWidthMeters: 4.9,
        keyDepthMeters: 5.8,
        freeThrowRadiusMeters: 1.8,
        rimFromBaselineMeters: 1.575,
        backboardFromBaselineMeters: 1.2,
        backboardWidthMeters: 1.8,
        threePointRadiusMeters: 6.75,
        threePointCornerInsetMeters: 0.9,
        noChargeRadiusMeters: 1.25,
        centerCircleRadiusMeters: 1.8,
      };

    case 'basketball-nba-half':
      return {
        sport: 'basketball',
        key: 'basketball-nba-half',
        label: 'NBA Half-Court',
        shortLabel: 'NBA HALF',
        widthMeters: 15.24,
        lengthMeters: 14.33,
        apronMeters: 2.0,
        isHalf: true,
        surface: 'court',
        colorA: COURT_BG,
        colorB: COURT_BG,
        reboundWalls: false,
        keyWidthMeters: 4.88,
        keyDepthMeters: 5.79,
        freeThrowRadiusMeters: 1.83,
        rimFromBaselineMeters: 1.6,
        backboardFromBaselineMeters: 1.22,
        backboardWidthMeters: 1.83,
        threePointRadiusMeters: 7.24,
        threePointCornerInsetMeters: 0.91,
        noChargeRadiusMeters: 1.22,
        centerCircleRadiusMeters: 1.83,
      };

    case 'basketball-fiba-3x3':
      return {
        sport: 'basketball',
        key: 'basketball-fiba-3x3',
        label: 'FIBA 3×3 Court',
        shortLabel: 'FIBA 3X3',
        widthMeters: 15.0,
        lengthMeters: 11.0,
        apronMeters: 2.0,
        isHalf: true,
        is3x3: true,
        surface: 'court',
        colorA: COURT_BG,
        colorB: COURT_BG,
        reboundWalls: false,
        keyWidthMeters: 4.9,
        keyDepthMeters: 5.8,
        freeThrowRadiusMeters: 1.8,
        rimFromBaselineMeters: 1.575,
        backboardFromBaselineMeters: 1.2,
        backboardWidthMeters: 1.8,
        threePointRadiusMeters: 6.75,
        threePointCornerInsetMeters: 0.9,
        noChargeRadiusMeters: 1.25,
        centerCircleRadiusMeters: 0,
      };

    case 'custom-turf': {
      const w = clamp(Number.isFinite(customTurf.widthMeters) ? customTurf.widthMeters : 25, 10, 90);
      const l = clamp(Number.isFinite(customTurf.lengthMeters) ? customTurf.lengthMeters : 42, 16, 130);
      const boxW = Math.min(w * 0.62, 22);
      const boxD = Math.min(l * 0.2, 11);
      const spot = boxD * 0.78;
      return {
        sport: 'football',
        variant: 'standard',
        key: 'custom-turf',
        label: `Custom Turf (${w}×${l} m)`,
        shortLabel: 'CUSTOM TURF',
        widthMeters: w,
        lengthMeters: l,
        apronMeters: 2.5,
        isHalf: false,
        surface: 'turf',
        colorA: TURF_A,
        colorB: TURF_B,
        stripeCount: Math.max(6, Math.round(l / 5)),
        reboundWalls: customTurf.reboundWalls,
        goalWidthMeters: clamp(w * 0.14, 2.5, 5.5),
        goalDepthMeters: 1.2,
        penaltyBoxWidthMeters: boxW,
        penaltyBoxDepthMeters: boxD,
        goalAreaWidthMeters: 0,
        goalAreaDepthMeters: 0,
        penaltySpotMeters: spot,
        penaltyArcRadiusMeters: Math.min(boxD * 0.55, 5.5),
        centerCircleRadiusMeters: clamp(Math.min(w, l) * 0.16, 2.5, 6.0),
        cornerArcRadiusMeters: 0.6,
      };
    }
  }
}

export interface ViewportTransform {
  /** Pixels per meter */
  scale: number;
  /** Canvas X pixel coordinate of world origin (0, 0) */
  originX: number;
  /** Canvas Y pixel coordinate of world origin (0, 0) */
  originY: number;
  stageWidth: number;
  stageHeight: number;
}

/**
 * Fits the full playing surface + run-off apron cleanly inside the stage viewport
 * with equal aspect ratio and Obsidian frame margin around all four sides.
 */
export function computeViewportTransform(
  spec: PitchSpec,
  stageWidth: number,
  stageHeight: number,
  paddingPx = 18
): ViewportTransform {
  const safeW = Math.max(stageWidth, 1);
  const safeH = Math.max(stageHeight, 1);
  const totalW = spec.widthMeters + spec.apronMeters * 2;
  const totalL = spec.lengthMeters + spec.apronMeters * 2;

  const availW = Math.max(safeW - paddingPx * 2, 1);
  const availH = Math.max(safeH - paddingPx * 2, 1);

  const scale = Math.min(availW / totalW, availH / totalL);
  const renderedW = spec.widthMeters * scale;
  const renderedL = spec.lengthMeters * scale;

  return {
    scale,
    originX: (safeW - renderedW) / 2,
    originY: (safeH - renderedL) / 2,
    stageWidth: safeW,
    stageHeight: safeH,
  };
}

export function metersToCanvas(
  xMeters: number,
  yMeters: number,
  tx: ViewportTransform
): { x: number; y: number } {
  return {
    x: tx.originX + xMeters * tx.scale,
    y: tx.originY + yMeters * tx.scale,
  };
}

export function canvasToMeters(
  xPx: number,
  yPx: number,
  tx: ViewportTransform
): { x: number; y: number } {
  return {
    x: (xPx - tx.originX) / tx.scale,
    y: (yPx - tx.originY) / tx.scale,
  };
}

/**
 * Clamps a real-world coordinate inside the pitch plus its run-off apron.
 */
export function clampToPitchApron(
  x: number,
  y: number,
  spec: PitchSpec
): { x: number; y: number } {
  const safeX = Number.isFinite(x) ? x : spec.widthMeters / 2;
  const safeY = Number.isFinite(y) ? y : spec.lengthMeters / 2;
  return {
    x: clamp(safeX, -spec.apronMeters, spec.widthMeters + spec.apronMeters),
    y: clamp(safeY, -spec.apronMeters, spec.lengthMeters + spec.apronMeters),
  };
}

/**
 * Proportionally rescales every phase's entities, ball, vectors, and zones when
 * switching between any two playground/court dimensions so nothing falls off-screen.
 */
export function rescalePhasesToPitch(
  phases: ChoreographyPhase[],
  oldSpec: PitchSpec,
  newSpec: PitchSpec
): ChoreographyPhase[] {
  const oldW = Math.max(oldSpec.widthMeters, 1);
  const oldL = Math.max(oldSpec.lengthMeters, 1);
  const newW = Math.max(newSpec.widthMeters, 1);
  const newL = Math.max(newSpec.lengthMeters, 1);
  const sx = newW / oldW;
  const sy = newL / oldL;
  const sr = (sx + sy) / 2;

  const padX = Math.min(0.6, newW * 0.05);
  const padY = Math.min(0.6, newL * 0.05);

  const mapX = (x: number) => clamp((Number.isFinite(x) ? x : oldW / 2) * sx, padX, newW - padX);
  const mapY = (y: number) => clamp((Number.isFinite(y) ? y : oldL / 2) * sy, padY, newL - padY);
  const mapApronX = (x: number) =>
    clamp((Number.isFinite(x) ? x : oldW / 2) * sx, -newSpec.apronMeters, newW + newSpec.apronMeters);
  const mapApronY = (y: number) =>
    clamp((Number.isFinite(y) ? y : oldL / 2) * sy, -newSpec.apronMeters, newL + newSpec.apronMeters);

  const maxZoneR = Math.min(newW, newL) * 0.25;

  return phases.map((phase) => ({
    ...phase,
    entities: phase.entities.map((e) => ({
      ...e,
      x: mapX(e.x),
      y: mapY(e.y),
    })),
    ball: {
      x: mapX(phase.ball.x),
      y: mapY(phase.ball.y),
    },
    vectors: phase.vectors.map((v) => {
      const nextPts: number[] = [];
      for (let i = 0; i + 1 < v.points.length; i += 2) {
        nextPts.push(mapApronX(v.points[i]), mapApronY(v.points[i + 1]));
      }
      return {
        ...v,
        points: nextPts,
      };
    }),
    zones: phase.zones.map((z) => {
      const nextPts: number[] = [];
      for (let i = 0; i + 1 < z.points.length; i += 2) {
        nextPts.push(mapX(z.points[i]), mapY(z.points[i + 1]));
      }
      return {
        ...z,
        points: nextPts,
        radius:
          z.radius !== undefined
            ? clamp((Number.isFinite(z.radius) ? z.radius : 2.5) * sr, 1.0, maxZoneR)
            : undefined,
      };
    }),
  }));
}

/**
 * Defensively clamps every entity, ball, vector, and zone in all phases
 * inside the active pitch bounds + run-off apron (protects legacy saved plays).
 */
export function clampPhasesToPitch(
  phases: ChoreographyPhase[],
  spec: PitchSpec
): ChoreographyPhase[] {
  const padX = Math.min(0.6, spec.widthMeters * 0.05);
  const padY = Math.min(0.6, spec.lengthMeters * 0.05);
  const maxZoneR = Math.min(spec.widthMeters, spec.lengthMeters) * 0.25;

  return phases.map((phase) => ({
    ...phase,
    entities: phase.entities.map((e) => ({
      ...e,
      x: clamp(Number.isFinite(e.x) ? e.x : spec.widthMeters / 2, padX, spec.widthMeters - padX),
      y: clamp(Number.isFinite(e.y) ? e.y : spec.lengthMeters / 2, padY, spec.lengthMeters - padY),
    })),
    ball: {
      x: clamp(Number.isFinite(phase.ball.x) ? phase.ball.x : spec.widthMeters / 2, padX, spec.widthMeters - padX),
      y: clamp(Number.isFinite(phase.ball.y) ? phase.ball.y : spec.lengthMeters / 2, padY, spec.lengthMeters - padY),
    },
    vectors: phase.vectors.map((v) => {
      const nextPts: number[] = [];
      for (let i = 0; i + 1 < v.points.length; i += 2) {
        const c = clampToPitchApron(v.points[i], v.points[i + 1], spec);
        nextPts.push(c.x, c.y);
      }
      return { ...v, points: nextPts };
    }),
    zones: phase.zones.map((z) => {
      const nextPts: number[] = [];
      for (let i = 0; i + 1 < z.points.length; i += 2) {
        nextPts.push(
          clamp(Number.isFinite(z.points[i]) ? z.points[i] : spec.widthMeters / 2, padX, spec.widthMeters - padX),
          clamp(Number.isFinite(z.points[i + 1]) ? z.points[i + 1] : spec.lengthMeters / 2, padY, spec.lengthMeters - padY)
        );
      }
      return {
        ...z,
        points: nextPts,
        radius:
          z.radius !== undefined
            ? clamp(Number.isFinite(z.radius) ? z.radius : 2.5, 1.0, maxZoneR)
            : undefined,
      };
    }),
  }));
}
