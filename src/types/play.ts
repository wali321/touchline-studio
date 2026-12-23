export type SportPresetKey =
  | 'football-11v11-full'
  | 'football-11v11-half'
  | 'football-9v9'
  | 'football-7v7-turf'
  | 'football-7v7-youth'
  | 'football-5v5-cage'
  | 'futsal-5v5'
  | 'basketball-fiba-full'
  | 'basketball-fiba-half'
  | 'basketball-nba-half'
  | 'basketball-fiba-3x3'
  | 'custom-turf';

export interface CustomTurfConfig {
  widthMeters: number;
  lengthMeters: number;
  reboundWalls: boolean;
}

export interface PlayerToken {
  id: string;
  team: 'home' | 'away';
  number: string;
  name?: string;
  role?: string;
  instruction?: string;
  /** X position in real-world meters */
  x: number;
  /** Y position in real-world meters */
  y: number;
}

export interface BallState {
  /** X position in real-world meters */
  x: number;
  /** Y position in real-world meters */
  y: number;
}

export type VectorKind = 'pass' | 'run' | 'dribble' | 'screen' | 'rebound';

export interface TacticalVector {
  id: string;
  kind: VectorKind;
  /** Flat coordinate array in real-world meters [x1, y1, x2, y2, ...] */
  points: number[];
  curved?: boolean;
}

export interface DeliveryZone {
  id: string;
  shape: 'circle' | 'polygon';
  /** Flat coordinate array in real-world meters */
  points: number[];
  radius?: number;
  label?: string;
}

export interface ChoreographyPhase {
  id: string;
  label: string;
  durationSec: number;
  note: string;
  entities: PlayerToken[];
  ball: BallState;
  vectors: TacticalVector[];
  zones: DeliveryZone[];
}

export interface AnnotationNote {
  id: string;
  text: string;
  x: number;
  y: number;
}

/** ONLY these fields are tracked by zundo undo/redo history */
export interface TacticalDocumentState {
  title: string;
  preset: SportPresetKey;
  customTurf: CustomTurfConfig;
  entities: PlayerToken[];
  phases: ChoreographyPhase[];
  annotations: AnnotationNote[];
}

export type ToolId = 'move' | 'draw' | 'zone';

export type DrawerId = null | 'surface' | 'plays' | 'share' | 'inspector' | 'phase';

export type PlaysTab = 'templates' | 'playbook';

export type ThemeMode = 'dark' | 'daylight';

export interface PlaybackState {
  isPlaying: boolean;
  speed: 0.5 | 1 | 1.5;
  loop: boolean;
  currentTimeSec: number;
}

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'neutral' | 'error';
}

export interface PresetMeta {
  key: SportPresetKey;
  label: string;
  shortLabel: string;
  widthMeters: number;
  lengthMeters: number;
  surface: 'grass' | 'turf' | 'futsal' | 'court';
}

export const PRESET_META_LIST: PresetMeta[] = [
  { key: 'football-11v11-half', label: '11v11 Attacking Half', shortLabel: '11V11 HALF', widthMeters: 68, lengthMeters: 52.5, surface: 'grass' },
  { key: 'football-11v11-full', label: '11v11 Full Pitch', shortLabel: '11V11 FULL', widthMeters: 68, lengthMeters: 105, surface: 'grass' },
  { key: 'football-9v9', label: '9v9 Pitch', shortLabel: '9V9 PITCH', widthMeters: 46, lengthMeters: 73, surface: 'grass' },
  { key: 'football-7v7-turf', label: '7v7 Commercial Turf', shortLabel: '7V7 TURF', widthMeters: 30, lengthMeters: 50, surface: 'turf' },
  { key: 'football-7v7-youth', label: '7v7 Youth Build-Out', shortLabel: '7V7 YOUTH', widthMeters: 36.6, lengthMeters: 54.9, surface: 'grass' },
  { key: 'football-5v5-cage', label: '5v5 Rebound Cage', shortLabel: '5V5 CAGE', widthMeters: 22, lengthMeters: 36, surface: 'turf' },
  { key: 'futsal-5v5', label: 'FIFA Futsal 5v5', shortLabel: 'FUTSAL 5V5', widthMeters: 20, lengthMeters: 40, surface: 'futsal' },
  { key: 'basketball-fiba-half', label: 'FIBA Half-Court', shortLabel: 'FIBA HALF', widthMeters: 15, lengthMeters: 14, surface: 'court' },
  { key: 'basketball-fiba-full', label: 'FIBA Full Court', shortLabel: 'FIBA FULL', widthMeters: 15, lengthMeters: 28, surface: 'court' },
  { key: 'basketball-nba-half', label: 'NBA Half-Court', shortLabel: 'NBA HALF', widthMeters: 15.24, lengthMeters: 14.33, surface: 'court' },
  { key: 'basketball-fiba-3x3', label: 'FIBA 3×3 Court', shortLabel: 'FIBA 3X3', widthMeters: 15, lengthMeters: 11, surface: 'court' },
];

export function getPresetMeta(key: SportPresetKey, customTurf: CustomTurfConfig): PresetMeta {
  if (key === 'custom-turf') {
    return {
      key: 'custom-turf',
      label: `Custom Turf (${customTurf.lengthMeters}×${customTurf.widthMeters} m)`,
      shortLabel: 'CUSTOM TURF',
      widthMeters: customTurf.widthMeters,
      lengthMeters: customTurf.lengthMeters,
      surface: 'turf',
    };
  }
  return PRESET_META_LIST.find((p) => p.key === key) ?? PRESET_META_LIST[0];
}
