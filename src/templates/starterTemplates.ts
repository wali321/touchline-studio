import type { ChoreographyPhase, PlayerToken, TacticalDocumentState } from '../types/play';

export interface StarterTemplate {
  id: string;
  title: string;
  category: '11v11 Football' | 'Small-Sided Turf' | 'Futsal' | 'Basketball';
  badge: string;
  summary: string;
  document: TacticalDocumentState;
}

const DEFAULT_CUSTOM_TURF = {
  widthMeters: 25,
  lengthMeters: 42,
  reboundWalls: true,
};

function moveById(
  base: PlayerToken[],
  deltas: Record<string, { x: number; y: number }>
): PlayerToken[] {
  return base.map((p) => (deltas[p.id] ? { ...p, x: deltas[p.id].x, y: deltas[p.id].y } : { ...p }));
}

function makeDoc(
  title: string,
  preset: TacticalDocumentState['preset'],
  phases: ChoreographyPhase[]
): TacticalDocumentState {
  return {
    title,
    preset,
    customTurf: DEFAULT_CUSTOM_TURF,
    entities: phases[0].entities.map((e) => ({ ...e })),
    phases,
    annotations: [],
  };
}

// 1. 11v11 Near-Post Screen Corner (vs. Zonal)
const t1Base: PlayerToken[] = [
  { id: 'home-7', team: 'home', number: '07', role: 'RW', x: 64.0, y: 4.5 },
  { id: 'home-9', team: 'home', number: '09', role: 'ST', x: 40.0, y: 14.2 },
  { id: 'home-4', team: 'home', number: '04', role: 'CB', x: 26.5, y: 14.8 },
  { id: 'home-5', team: 'home', number: '05', role: 'CB', x: 33.8, y: 19.6 },
  { id: 'home-10', team: 'home', number: '10', role: 'AM', x: 50.5, y: 20.5 },
  { id: 'away-1', team: 'away', number: '01', role: 'GK', x: 34.0, y: 2.8 },
  { id: 'away-2', team: 'away', number: '02', role: 'RB', x: 47.0, y: 8.5 },
  { id: 'away-4', team: 'away', number: '04', role: 'CB', x: 36.2, y: 8.6 },
  { id: 'away-5', team: 'away', number: '05', role: 'CB', x: 26.0, y: 8.4 },
  { id: 'away-6', team: 'away', number: '06', role: 'DM', x: 31.8, y: 13.8 },
];
const t1P2 = moveById(t1Base, {
  'home-4': { x: 31.0, y: 11.2 },
  'home-9': { x: 41.2, y: 9.8 },
  'home-5': { x: 36.0, y: 14.2 },
  'away-4': { x: 37.8, y: 7.4 },
  'away-6': { x: 32.5, y: 12.2 },
});
const t1P3 = moveById(t1P2, {
  'home-9': { x: 41.6, y: 5.8 },
  'home-5': { x: 34.2, y: 8.2 },
  'home-10': { x: 44.5, y: 17.5 },
  'away-1': { x: 37.2, y: 3.4 },
  'away-2': { x: 44.2, y: 6.4 },
});

// 2. 11v11 Far-Post Train Overload
const t2Base: PlayerToken[] = [
  { id: 'home-11', team: 'home', number: '11', role: 'LW', x: 4.5, y: 4.5 },
  { id: 'home-4', team: 'home', number: '04', role: 'CB', x: 33.5, y: 13.5 },
  { id: 'home-5', team: 'home', number: '05', role: 'CB', x: 35.8, y: 16.5 },
  { id: 'home-9', team: 'home', number: '09', role: 'ST', x: 38.0, y: 19.5 },
  { id: 'home-8', team: 'home', number: '08', role: 'CM', x: 22.0, y: 20.5 },
  { id: 'away-1', team: 'away', number: '01', role: 'GK', x: 34.0, y: 2.6 },
  { id: 'away-2', team: 'away', number: '02', role: 'RB', x: 24.5, y: 7.5 },
  { id: 'away-4', team: 'away', number: '04', role: 'CB', x: 31.0, y: 7.6 },
  { id: 'away-5', team: 'away', number: '05', role: 'CB', x: 38.5, y: 7.8 },
  { id: 'away-6', team: 'away', number: '06', role: 'DM', x: 34.0, y: 11.8 },
];
const t2P2 = moveById(t2Base, {
  'home-4': { x: 27.5, y: 9.0 },
  'home-5': { x: 36.2, y: 10.6 },
  'home-9': { x: 43.2, y: 11.5 },
  'away-4': { x: 28.8, y: 7.2 },
  'away-5': { x: 40.2, y: 7.5 },
});
const t2P3 = moveById(t2P2, {
  'home-9': { x: 44.5, y: 5.8 },
  'home-5': { x: 35.2, y: 6.2 },
  'home-8': { x: 31.5, y: 17.8 },
  'away-1': { x: 38.5, y: 3.2 },
});

// 3. 11v11 Edge-of-Box Worked Free Kick
const t3Base: PlayerToken[] = [
  { id: 'home-10', team: 'home', number: '10', role: 'AM', x: 34.0, y: 21.8 },
  { id: 'home-8', team: 'home', number: '08', role: 'CM', x: 31.2, y: 23.2 },
  { id: 'home-7', team: 'home', number: '07', role: 'RW', x: 46.8, y: 19.2 },
  { id: 'home-9', team: 'home', number: '09', role: 'ST', x: 39.5, y: 16.0 },
  { id: 'away-1', team: 'away', number: '01', role: 'GK', x: 31.5, y: 2.5 },
  { id: 'away-4', team: 'away', number: '04', role: 'CB', x: 32.0, y: 13.5 },
  { id: 'away-5', team: 'away', number: '05', role: 'CB', x: 34.8, y: 13.5 },
  { id: 'away-6', team: 'away', number: '06', role: 'DM', x: 37.6, y: 13.5 },
  { id: 'away-2', team: 'away', number: '02', role: 'RB', x: 43.2, y: 12.2 },
];
const t3P2 = moveById(t3Base, {
  'home-8': { x: 35.2, y: 18.8 },
  'home-7': { x: 46.2, y: 11.4 },
  'home-9': { x: 36.2, y: 10.2 },
  'away-2': { x: 44.5, y: 10.8 },
});
const t3P3 = moveById(t3P2, {
  'home-7': { x: 44.0, y: 7.4 },
  'home-9': { x: 36.5, y: 5.8 },
  'home-10': { x: 36.0, y: 17.5 },
  'away-1': { x: 37.0, y: 3.1 },
});

// 4. 7v7 Astro-Turf Short-Corner Cutback
const t4Base: PlayerToken[] = [
  { id: 'home-7', team: 'home', number: '07', role: 'RW', x: 27.6, y: 4.0 },
  { id: 'home-10', team: 'home', number: '10', role: 'AM', x: 24.5, y: 9.8 },
  { id: 'home-9', team: 'home', number: '09', role: 'ST', x: 15.2, y: 11.5 },
  { id: 'home-4', team: 'home', number: '04', role: 'CB', x: 11.8, y: 19.0 },
  { id: 'away-1', team: 'away', number: '01', role: 'GK', x: 15.0, y: 2.2 },
  { id: 'away-2', team: 'away', number: '02', role: 'RB', x: 21.8, y: 7.2 },
  { id: 'away-4', team: 'away', number: '04', role: 'CB', x: 15.2, y: 7.6 },
  { id: 'away-5', team: 'away', number: '05', role: 'LB', x: 10.2, y: 8.5 },
];
const t4P2 = moveById(t4Base, {
  'home-10': { x: 26.8, y: 7.5 },
  'home-7': { x: 26.2, y: 10.8 },
  'away-2': { x: 24.8, y: 6.2 },
  'home-9': { x: 16.0, y: 8.2 },
});
const t4P3 = moveById(t4P2, {
  'home-10': { x: 25.0, y: 4.2 },
  'home-9': { x: 15.6, y: 6.2 },
  'home-4': { x: 13.8, y: 14.5 },
  'away-1': { x: 17.4, y: 2.4 },
});

// 5. 5v5 Cage Wall-Bounce Kick-In
const t5Base: PlayerToken[] = [
  { id: 'home-8', team: 'home', number: '08', role: 'FIX', x: 20.4, y: 12.0 },
  { id: 'home-9', team: 'home', number: '09', role: 'PIV', x: 11.0, y: 10.5 },
  { id: 'home-10', team: 'home', number: '10', role: 'ALA', x: 5.5, y: 14.0 },
  { id: 'away-1', team: 'away', number: '01', role: 'GK', x: 11.0, y: 2.0 },
  { id: 'away-2', team: 'away', number: '02', role: 'DEF', x: 14.8, y: 8.2 },
  { id: 'away-3', team: 'away', number: '03', role: 'DEF', x: 8.2, y: 9.2 },
];
const t5P2 = moveById(t5Base, {
  'home-9': { x: 13.8, y: 12.4 },
  'home-10': { x: 6.2, y: 7.4 },
  'away-2': { x: 15.2, y: 10.8 },
});
const t5P3 = moveById(t5P2, {
  'home-10': { x: 8.4, y: 5.2 },
  'home-8': { x: 16.5, y: 11.0 },
  'away-1': { x: 12.6, y: 2.2 },
});

// 6. Futsal 4-0 Diagonal Kick-In
const t6Base: PlayerToken[] = [
  { id: 'home-7', team: 'home', number: '07', role: 'ALA', x: 18.8, y: 13.5 },
  { id: 'home-10', team: 'home', number: '10', role: 'ALA', x: 12.5, y: 15.5 },
  { id: 'home-4', team: 'home', number: '04', role: 'FIX', x: 7.5, y: 15.5 },
  { id: 'home-9', team: 'home', number: '09', role: 'PIV', x: 3.5, y: 13.0 },
  { id: 'away-1', team: 'away', number: '01', role: 'GK', x: 10.0, y: 1.8 },
  { id: 'away-2', team: 'away', number: '02', role: 'DEF', x: 13.5, y: 9.5 },
  { id: 'away-3', team: 'away', number: '03', role: 'DEF', x: 8.2, y: 9.8 },
  { id: 'away-4', team: 'away', number: '04', role: 'DEF', x: 11.0, y: 13.2 },
];
const t6P2 = moveById(t6Base, {
  'home-10': { x: 10.5, y: 12.8 },
  'home-4': { x: 14.2, y: 17.5 },
  'home-9': { x: 4.5, y: 7.8 },
  'away-2': { x: 14.0, y: 11.4 },
});
const t6P3 = moveById(t6P2, {
  'home-9': { x: 6.2, y: 4.8 },
  'home-10': { x: 11.0, y: 8.2 },
  'away-1': { x: 8.6, y: 2.0 },
});

// 7. FIBA Basketball Horns BLOB (15 × 14 m half court)
const t7Base: PlayerToken[] = [
  { id: 'home-1', team: 'home', number: '01', role: 'PG', x: 4.2, y: 1.0 },
  { id: 'home-4', team: 'home', number: '04', role: 'PF', x: 5.0, y: 5.8 },
  { id: 'home-5', team: 'home', number: '05', role: 'C', x: 10.0, y: 5.8 },
  { id: 'home-2', team: 'home', number: '02', role: 'SG', x: 6.0, y: 9.2 },
  { id: 'home-3', team: 'home', number: '03', role: 'SF', x: 13.0, y: 3.8 },
  { id: 'away-4', team: 'away', number: '04', role: 'PF', x: 5.5, y: 4.2 },
  { id: 'away-5', team: 'away', number: '05', role: 'C', x: 9.4, y: 4.2 },
  { id: 'away-2', team: 'away', number: '02', role: 'SG', x: 6.4, y: 7.5 },
  { id: 'away-3', team: 'away', number: '03', role: 'SF', x: 10.8, y: 2.3 },
];
const t7P2 = moveById(t7Base, {
  'home-2': { x: 3.2, y: 4.8 },
  'home-4': { x: 5.8, y: 4.8 },
  'home-5': { x: 8.8, y: 4.2 },
  'home-3': { x: 13.6, y: 2.2 },
});
const t7P3 = moveById(t7P2, {
  'home-2': { x: 1.6, y: 2.3 },
  'home-5': { x: 7.8, y: 2.2 },
  'away-5': { x: 8.6, y: 3.1 },
});

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'tpl-11v11-near-post-screen',
    title: '11v11 Near-Post Screen Corner',
    category: '11v11 Football',
    badge: '11V11 HALF · 3P',
    summary: 'CB sets a legal screen on the zonal blocker to free #09 into the near-post 6-yard channel.',
    document: makeDoc('NEAR-POST SCREEN CORNER', 'football-11v11-half', [
      {
        id: 'phase-1',
        label: 'P1',
        durationSec: 1.8,
        note: 'Start with #09 outside the zonal crowd and #04 ready to block #06.',
        entities: t1Base,
        ball: { x: 67.2, y: 0.9 },
        vectors: [
          { id: 'v-t1-p1-s', kind: 'screen', points: [26.5, 14.8, 30.2, 14.0], curved: false },
          { id: 'v-t1-p1-r', kind: 'run', points: [40.0, 14.2, 41.2, 9.8], curved: false },
        ],
        zones: [{ id: 'z-t1-1', shape: 'circle', points: [41.5, 5.5], radius: 3.3, label: 'NP' }],
      },
      {
        id: 'phase-2',
        label: 'P2',
        durationSec: 1.5,
        note: 'Hold the screen as #09 accelerates past the front zonal marker.',
        entities: t1P2,
        ball: { x: 67.2, y: 0.9 },
        vectors: [
          { id: 'v-t1-p2-s', kind: 'screen', points: [31.0, 11.2, 32.8, 12.0], curved: false },
          { id: 'v-t1-p2-pass', kind: 'pass', points: [67.2, 0.9, 55.0, 2.2, 41.5, 5.6], curved: true },
          { id: 'v-t1-p2-run', kind: 'run', points: [41.2, 9.8, 41.6, 5.8], curved: false },
        ],
        zones: [{ id: 'z-t1-2', shape: 'circle', points: [41.5, 5.5], radius: 3.3, label: 'NP' }],
      },
      {
        id: 'phase-3',
        label: 'P3',
        durationSec: 1.6,
        note: 'Whip inswinging delivery onto #09 attacking the near post; #05 holds cutback.',
        entities: t1P3,
        ball: { x: 41.6, y: 5.5 },
        vectors: [
          { id: 'v-t1-p3-shot', kind: 'pass', points: [41.6, 5.5, 34.5, 0.8], curved: false },
        ],
        zones: [{ id: 'z-t1-3', shape: 'circle', points: [41.5, 5.5], radius: 3.3, label: 'NP' }],
      },
    ]),
  },
  {
    id: 'tpl-11v11-far-post-train',
    title: '11v11 Far-Post Train Overload',
    category: '11v11 Football',
    badge: '11V11 HALF · 3P',
    summary: 'Three central runners stack in a vertical train, then peel opposite ways to isolate the back post.',
    document: makeDoc('FAR-POST TRAIN OVERLOAD', 'football-11v11-half', [
      {
        id: 't2-p1',
        label: 'P1',
        durationSec: 1.8,
        note: 'Stack #04, #05, and #09 vertically around the penalty spot.',
        entities: t2Base,
        ball: { x: 0.9, y: 0.9 },
        vectors: [
          { id: 'v-t2-1', kind: 'run', points: [33.5, 13.5, 27.5, 9.0], curved: false },
          { id: 'v-t2-2', kind: 'run', points: [38.0, 19.5, 43.2, 11.5], curved: false },
        ],
        zones: [{ id: 'z-t2-1', shape: 'circle', points: [44.2, 5.8], radius: 3.4, label: 'FP' }],
      },
      {
        id: 't2-p2',
        label: 'P2',
        durationSec: 1.5,
        note: 'Front runner darts near post to drag #04; #09 peels wide to the far post.',
        entities: t2P2,
        ball: { x: 0.9, y: 0.9 },
        vectors: [
          { id: 'v-t2-3', kind: 'pass', points: [0.9, 0.9, 22.0, 1.8, 44.2, 5.8], curved: true },
          { id: 'v-t2-4', kind: 'run', points: [43.2, 11.5, 44.5, 5.8], curved: false },
        ],
        zones: [{ id: 'z-t2-2', shape: 'circle', points: [44.2, 5.8], radius: 3.4, label: 'FP' }],
      },
      {
        id: 't2-p3',
        label: 'P3',
        durationSec: 1.6,
        note: 'Looped ball hangs over the keeper for #09 to attack or nod across #05.',
        entities: t2P3,
        ball: { x: 44.5, y: 5.8 },
        vectors: [
          { id: 'v-t2-5', kind: 'pass', points: [44.5, 5.8, 35.5, 5.6], curved: false },
        ],
        zones: [{ id: 'z-t2-3', shape: 'circle', points: [44.2, 5.8], radius: 3.4, label: 'FP' }],
      },
    ]),
  },
  {
    id: 'tpl-11v11-worked-fk',
    title: '11v11 Edge-of-Box Worked Free Kick',
    category: '11v11 Football',
    badge: '11V11 HALF · 3P',
    summary: 'Dummy over-run pins the defensive wall while #10 slips a pass into the blindside pocket.',
    document: makeDoc('EDGE-OF-BOX WORKED FK', 'football-11v11-half', [
      {
        id: 't3-p1',
        label: 'P1',
        durationSec: 1.8,
        note: 'Two takers stand over the ball; #07 holds wide shoulder on the back line.',
        entities: t3Base,
        ball: { x: 34.0, y: 20.6 },
        vectors: [
          { id: 'v-t3-1', kind: 'run', points: [46.8, 19.2, 46.2, 11.4], curved: false },
          { id: 'v-t3-2', kind: 'run', points: [31.2, 23.2, 35.2, 18.8], curved: false },
        ],
        zones: [{ id: 'z-t3-1', shape: 'circle', points: [44.5, 8.2], radius: 3.0, label: 'PKT' }],
      },
      {
        id: 't3-p2',
        label: 'P2',
        durationSec: 1.4,
        note: '#08 runs over the ball as a decoy; #10 disguises the slip pass around the wall.',
        entities: t3P2,
        ball: { x: 34.0, y: 20.6 },
        vectors: [
          { id: 'v-t3-3', kind: 'pass', points: [34.0, 20.6, 44.5, 8.2], curved: false },
          { id: 'v-t3-4', kind: 'run', points: [36.2, 10.2, 36.5, 5.8], curved: false },
        ],
        zones: [{ id: 'z-t3-2', shape: 'circle', points: [44.5, 8.2], radius: 3.0, label: 'PKT' }],
      },
      {
        id: 't3-p3',
        label: 'P3',
        durationSec: 1.5,
        note: 'First-time low cutback from #07 to #09 across the six-yard line.',
        entities: t3P3,
        ball: { x: 44.0, y: 7.4 },
        vectors: [
          { id: 'v-t3-5', kind: 'pass', points: [44.0, 7.4, 36.5, 5.8], curved: false },
        ],
        zones: [{ id: 'z-t3-3', shape: 'circle', points: [36.5, 5.8], radius: 2.6, label: 'FIN' }],
      },
    ]),
  },
  {
    id: 'tpl-7v7-short-corner',
    title: '7v7 Astro-Turf Short-Corner Cutback',
    category: 'Small-Sided Turf',
    badge: '7V7 TURF · 3P',
    summary: 'Quick short combination draws the pressing defender out, opening the near-side byline lane.',
    document: makeDoc('7V7 SHORT-CORNER CUTBACK', 'football-7v7-turf', [
      {
        id: 't4-p1',
        label: 'P1',
        durationSec: 1.6,
        note: '#10 drops short to pull #02 away from the turf corner box.',
        entities: t4Base,
        ball: { x: 29.2, y: 0.9 },
        vectors: [
          { id: 'v-t4-1', kind: 'pass', points: [29.2, 0.9, 26.8, 7.5], curved: false },
          { id: 'v-t4-2', kind: 'run', points: [24.5, 9.8, 26.8, 7.5], curved: false },
        ],
        zones: [{ id: 'z-t4-1', shape: 'circle', points: [15.6, 6.2], radius: 2.4, label: 'CUT' }],
      },
      {
        id: 't4-p2',
        label: 'P2',
        durationSec: 1.4,
        note: 'Return wall pass slips #10 up the line behind the jumping defender.',
        entities: t4P2,
        ball: { x: 26.8, y: 7.5 },
        vectors: [
          { id: 'v-t4-3', kind: 'dribble', points: [26.8, 7.5, 25.0, 4.2], curved: false },
        ],
        zones: [{ id: 'z-t4-2', shape: 'circle', points: [15.6, 6.2], radius: 2.4, label: 'CUT' }],
      },
      {
        id: 't4-p3',
        label: 'P3',
        durationSec: 1.5,
        note: 'Drive a low cutback across the penalty spot for #09 arriving late.',
        entities: t4P3,
        ball: { x: 25.0, y: 4.2 },
        vectors: [
          { id: 'v-t4-4', kind: 'pass', points: [25.0, 4.2, 15.6, 6.2], curved: false },
        ],
        zones: [{ id: 'z-t4-3', shape: 'circle', points: [15.6, 6.2], radius: 2.4, label: 'CUT' }],
      },
    ]),
  },
  {
    id: 'tpl-5v5-cage-rebound',
    title: '5v5 Cage Wall-Bounce Kick-In',
    category: 'Small-Sided Turf',
    badge: '5V5 CAGE · 3P',
    summary: 'Uses the active rebound wall to bank the pass behind the defensive line for a far-post tap-in.',
    document: makeDoc('5V5 CAGE WALL-BOUNCE', 'football-5v5-cage', [
      {
        id: 't5-p1',
        label: 'P1',
        durationSec: 1.6,
        note: '#09 pins the defender centrally to open the right rebound board angle.',
        entities: t5Base,
        ball: { x: 21.0, y: 12.0 },
        vectors: [
          { id: 'v-t5-1', kind: 'run', points: [5.5, 14.0, 6.2, 7.4], curved: false },
        ],
        zones: [{ id: 'z-t5-1', shape: 'circle', points: [8.4, 5.2], radius: 2.2, label: 'BP' }],
      },
      {
        id: 't5-p2',
        label: 'P2',
        durationSec: 1.3,
        note: 'Strike firm off the rebound wall behind #02 into #10’s back-post run.',
        entities: t5P2,
        ball: { x: 21.8, y: 6.2 },
        vectors: [
          { id: 'v-t5-2', kind: 'rebound', points: [20.4, 12.0, 21.9, 6.2, 8.4, 5.2], curved: false },
        ],
        zones: [{ id: 'z-t5-2', shape: 'circle', points: [8.4, 5.2], radius: 2.2, label: 'BP' }],
      },
      {
        id: 't5-p3',
        label: 'P3',
        durationSec: 1.4,
        note: '#10 finishes first-time across the keeper from the rebound delivery.',
        entities: t5P3,
        ball: { x: 8.4, y: 5.2 },
        vectors: [
          { id: 'v-t5-3', kind: 'pass', points: [8.4, 5.2, 10.6, 0.8], curved: false },
        ],
        zones: [{ id: 'z-t5-3', shape: 'circle', points: [8.4, 5.2], radius: 2.2, label: 'BP' }],
      },
    ]),
  },
  {
    id: 'tpl-futsal-4-0',
    title: 'Futsal 4-0 Diagonal Kick-In',
    category: 'Futsal',
    badge: 'FUTSAL 5V5 · 3P',
    summary: '4-0 line clears the central corridor so the weak-side ALA cuts diagonally behind the pivot.',
    document: makeDoc('FUTSAL 4-0 DIAGONAL', 'futsal-5v5', [
      {
        id: 't6-p1',
        label: 'P1',
        durationSec: 1.6,
        note: 'Hold flat 4-0 line across the court to pull defenders out of the 6m arc.',
        entities: t6Base,
        ball: { x: 19.6, y: 13.5 },
        vectors: [
          { id: 'v-t6-1', kind: 'run', points: [3.5, 13.0, 4.5, 7.8], curved: false },
          { id: 'v-t6-2', kind: 'pass', points: [19.6, 13.5, 10.5, 12.8], curved: false },
        ],
        zones: [{ id: 'z-t6-1', shape: 'circle', points: [6.2, 4.8], radius: 2.0, label: 'FP' }],
      },
      {
        id: 't6-p2',
        label: 'P2',
        durationSec: 1.4,
        note: '#10 receives centrally and opens hips to hit the diagonal lane to #09.',
        entities: t6P2,
        ball: { x: 10.5, y: 12.8 },
        vectors: [
          { id: 'v-t6-3', kind: 'pass', points: [10.5, 12.8, 6.2, 4.8], curved: false },
        ],
        zones: [{ id: 'z-t6-2', shape: 'circle', points: [6.2, 4.8], radius: 2.0, label: 'FP' }],
      },
      {
        id: 't6-p3',
        label: 'P3',
        durationSec: 1.5,
        note: 'Quick toe-poke or square tap-in beats the sliding futsal keeper.',
        entities: t6P3,
        ball: { x: 6.2, y: 4.8 },
        vectors: [
          { id: 'v-t6-4', kind: 'pass', points: [6.2, 4.8, 9.8, 0.7], curved: false },
        ],
        zones: [{ id: 'z-t6-3', shape: 'circle', points: [6.2, 4.8], radius: 2.0, label: 'FP' }],
      },
    ]),
  },
  {
    id: 'tpl-fiba-horns-blob',
    title: 'FIBA Basketball Horns BLOB',
    category: 'Basketball',
    badge: 'FIBA HALF · 3P',
    summary: 'Double elbow stagger screen frees #02 for a corner 3 while #05 slips hard to the rim.',
    document: makeDoc('FIBA HORNS BLOB', 'basketball-fiba-half', [
      {
        id: 't7-p1',
        label: 'P1',
        durationSec: 1.6,
        note: 'High Horns alignment at the elbows; #01 triggers from the baseline.',
        entities: t7Base,
        ball: { x: 4.2, y: 0.3 },
        vectors: [
          { id: 'v-t7-1', kind: 'run', points: [6.0, 9.2, 3.2, 4.8], curved: false },
          { id: 'v-t7-2', kind: 'screen', points: [5.0, 5.8, 5.8, 4.8], curved: false },
        ],
        zones: [{ id: 'z-t7-1', shape: 'circle', points: [1.6, 2.3], radius: 1.4, label: '3PT' }],
      },
      {
        id: 't7-p2',
        label: 'P2',
        durationSec: 1.4,
        note: '#04 seals the first screen; #05 sets the second pick and prepares to slip.',
        entities: t7P2,
        ball: { x: 4.2, y: 0.3 },
        vectors: [
          { id: 'v-t7-3', kind: 'screen', points: [8.8, 4.2, 7.6, 3.4], curved: false },
          { id: 'v-t7-4', kind: 'run', points: [3.2, 4.8, 1.6, 2.3], curved: false },
          { id: 'v-t7-5', kind: 'pass', points: [4.2, 0.3, 1.6, 2.3], curved: true },
        ],
        zones: [{ id: 'z-t7-2', shape: 'circle', points: [1.6, 2.3], radius: 1.4, label: '3PT' }],
      },
      {
        id: 't7-p3',
        label: 'P3',
        durationSec: 1.5,
        note: 'Read the help defender: kick to #02 in the corner or lob to #05 diving.',
        entities: t7P3,
        ball: { x: 1.6, y: 2.3 },
        vectors: [
          { id: 'v-t7-6', kind: 'pass', points: [1.6, 2.3, 7.5, 1.6], curved: false },
        ],
        zones: [{ id: 'z-t7-3', shape: 'circle', points: [7.5, 2.0], radius: 1.4, label: 'RIM' }],
      },
    ]),
  },
];
