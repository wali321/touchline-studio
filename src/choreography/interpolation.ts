import type { PitchSpec } from '../geometry/pitches';
import type {
  BallState,
  ChoreographyPhase,
  DeliveryZone,
  PlayerToken,
  TacticalVector,
} from '../types/play';

export interface InterpolatedFrame {
  activePhaseIndex: number;
  entities: PlayerToken[];
  ball: BallState;
  vectors: TacticalVector[];
  zones: DeliveryZone[];
  note: string;
  progress: number;
}

export interface GhostTrail {
  id: string;
  team: 'home' | 'away' | 'ball';
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface OnionSkinLayer {
  depth: 1 | 2;
  opacity: number;
  entities: PlayerToken[];
  ball: BallState;
  trails: GhostTrail[];
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Total playback duration spanning transitions P1 -> P2 -> ... -> PN.
 * Single-phase documents report that phase's durationSec.
 */
export function getTotalDurationSec(phases: ChoreographyPhase[]): number {
  if (phases.length === 0) return 0;
  if (phases.length === 1) return Math.max(0.2, phases[0].durationSec);
  let sum = 0;
  for (let i = 0; i < phases.length - 1; i += 1) {
    sum += Math.max(0.2, phases[i].durationSec);
  }
  return sum;
}

/**
 * Returns the cumulative start timestamp (seconds) for a given phase index.
 */
export function getPhaseStartTimeSec(phases: ChoreographyPhase[], index: number): number {
  const clampedIdx = Math.max(0, Math.min(index, Math.max(0, phases.length - 1)));
  let acc = 0;
  for (let i = 0; i < clampedIdx; i += 1) {
    acc += Math.max(0.2, phases[i].durationSec);
  }
  return acc;
}

export function samplePlaybackFrame(
  phases: ChoreographyPhase[],
  timeSec: number
): InterpolatedFrame {
  if (phases.length === 0) {
    return {
      activePhaseIndex: 0,
      entities: [],
      ball: { x: 0, y: 0 },
      vectors: [],
      zones: [],
      note: '',
      progress: 0,
    };
  }

  if (phases.length === 1) {
    const p = phases[0];
    return {
      activePhaseIndex: 0,
      entities: p.entities,
      ball: p.ball,
      vectors: p.vectors,
      zones: p.zones,
      note: p.note,
      progress: 1,
    };
  }

  const total = getTotalDurationSec(phases);
  const clampedTime = Math.max(0, Math.min(total, timeSec));

  if (clampedTime >= total) {
    const lastIdx = phases.length - 1;
    const last = phases[lastIdx];
    return {
      activePhaseIndex: lastIdx,
      entities: last.entities,
      ball: last.ball,
      vectors: last.vectors,
      zones: last.zones,
      note: last.note,
      progress: 1,
    };
  }

  let elapsed = 0;
  let segIndex = 0;
  let segDuration = Math.max(0.2, phases[0].durationSec);

  for (let i = 0; i < phases.length - 1; i += 1) {
    const dur = Math.max(0.2, phases[i].durationSec);
    if (clampedTime < elapsed + dur || i === phases.length - 2) {
      segIndex = i;
      segDuration = dur;
      break;
    }
    elapsed += dur;
  }

  const localT = Math.max(0, Math.min(1, (clampedTime - elapsed) / segDuration));
  const eased = easeInOutCubic(localT);
  const from = phases[segIndex];
  const to = phases[segIndex + 1];

  const toMap = new Map<string, PlayerToken>();
  for (const e of to.entities) {
    toMap.set(e.id, e);
  }

  const entities: PlayerToken[] = from.entities.map((e) => {
    const target = toMap.get(e.id);
    if (!target) return e;
    return {
      ...e,
      x: e.x + (target.x - e.x) * eased,
      y: e.y + (target.y - e.y) * eased,
    };
  });

  const ball: BallState = {
    x: from.ball.x + (to.ball.x - from.ball.x) * eased,
    y: from.ball.y + (to.ball.y - from.ball.y) * eased,
  };

  return {
    activePhaseIndex: localT >= 0.85 ? segIndex + 1 : segIndex,
    entities,
    ball,
    vectors: localT < 0.5 ? from.vectors : to.vectors,
    zones: localT < 0.5 ? from.zones : to.zones,
    note: localT < 0.5 ? from.note : to.note,
    progress: total > 0 ? clampedTime / total : 1,
  };
}

/**
 * Computes faint prior-phase ghost trails for every player/ball that moved > 0.35 m
 * between `phases[activePhaseIndex - 1]` and `phases[activePhaseIndex]`.
 */
export function computeGhostTrails(
  phases: ChoreographyPhase[],
  activePhaseIndex: number
): GhostTrail[] {
  if (activePhaseIndex <= 0 || activePhaseIndex >= phases.length) return [];
  const prev = phases[activePhaseIndex - 1];
  const curr = phases[activePhaseIndex];
  const trails: GhostTrail[] = [];

  const prevMap = new Map<string, PlayerToken>();
  for (const e of prev.entities) prevMap.set(e.id, e);

  for (const e of curr.entities) {
    const before = prevMap.get(e.id);
    if (!before) continue;
    if (Math.hypot(e.x - before.x, e.y - before.y) > 0.35) {
      trails.push({
        id: `ghost-${e.id}`,
        team: e.team,
        fromX: before.x,
        fromY: before.y,
        toX: e.x,
        toY: e.y,
      });
    }
  }

  if (Math.hypot(curr.ball.x - prev.ball.x, curr.ball.y - prev.ball.y) > 0.35) {
    trails.push({
      id: 'ghost-ball',
      team: 'ball',
      fromX: prev.ball.x,
      fromY: prev.ball.y,
      toX: curr.ball.x,
      toY: curr.ball.y,
    });
  }

  return trails;
}

/**
 * Returns translucent onion-skin layers for up to 2 prior timestamp keyframes:
 * - depth 2 (two keyframes back): opacity 0.16, ghost tokens + ball only
 * - depth 1 (previous keyframe): opacity 0.38, ghost tokens + ball + dotted trails
 */
export function computeOnionSkins(
  phases: ChoreographyPhase[],
  activePhaseIndex: number
): OnionSkinLayer[] {
  if (activePhaseIndex <= 0 || activePhaseIndex >= phases.length) return [];
  const layers: OnionSkinLayer[] = [];

  if (activePhaseIndex >= 2) {
    const prev2 = phases[activePhaseIndex - 2];
    layers.push({
      depth: 2,
      opacity: 0.16,
      entities: prev2.entities,
      ball: prev2.ball,
      trails: [],
    });
  }

  const prev1 = phases[activePhaseIndex - 1];
  layers.push({
    depth: 1,
    opacity: 0.38,
    entities: prev1.entities,
    ball: prev1.ball,
    trails: computeGhostTrails(phases, activePhaseIndex),
  });

  return layers;
}

/**
 * Repositions outfield opposition defenders between Zonal and Man-Marking shapes
 * while keeping Home tokens and the Away goalkeeper untouched.
 */
export function applyDefenseShape(
  entities: PlayerToken[],
  mode: 'zonal' | 'man',
  spec: PitchSpec
): PlayerToken[] {
  const w = spec.widthMeters;
  const l = spec.lengthMeters;
  const isGoalkeeper = (e: PlayerToken) =>
    e.team === 'away' && (e.role?.toUpperCase() === 'GK' || e.number === '01');

  const outfieldAway = entities.filter((e) => e.team === 'away' && !isGoalkeeper(e));
  if (outfieldAway.length === 0) return entities;

  // Target home attackers ordered from closest to the top goal/hoop downward
  const attackers = entities
    .filter((e) => e.team === 'home')
    .slice()
    .sort((a, b) => a.y - b.y);

  const updates = new Map<string, { x: number; y: number }>();

  if (mode === 'man') {
    const guardOffset = Math.max(0.9, Math.min(1.8, l * 0.032));
    outfieldAway.forEach((def, idx) => {
      const target = attackers[idx % Math.max(1, attackers.length)];
      if (!target) return;
      const gx = Math.max(1.5, Math.min(w - 1.5, target.x + (target.x < w / 2 ? 0.5 : -0.5)));
      const gy = Math.max(1.8, Math.min(l - 1.5, target.y - guardOffset));
      updates.set(def.id, { x: gx, y: gy });
    });
  } else {
    const zoneMinX = w * 0.24;
    const zoneMaxX = w * 0.76;
    const frontY = spec.sport === 'basketball' ? Math.min(l * 0.42, 5.4) : Math.min(l * 0.165, 8.2);
    const backY = spec.sport === 'basketball' ? Math.min(l * 0.24, 3.0) : Math.min(l * 0.11, 5.5);

    outfieldAway.forEach((def, idx) => {
      const frac = outfieldAway.length === 1 ? 0.5 : idx / (outfieldAway.length - 1);
      const x = zoneMinX + (zoneMaxX - zoneMinX) * frac;
      const y = idx % 2 === 0 ? frontY : backY;
      updates.set(def.id, { x, y });
    });
  }

  return entities.map((e) => {
    const patch = updates.get(e.id);
    return patch ? { ...e, x: patch.x, y: patch.y } : e;
  });
}
