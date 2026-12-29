import { GameSettings, RotationState, TetrominoType } from './types';

export const BOARD_COLS = 10;
export const VISIBLE_ROWS = 20;
export const BUFFER_ROWS = 4;
export const TOTAL_ROWS = VISIBLE_ROWS + BUFFER_ROWS;

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const LINE_CLEAR_FLASH_MS = 140;
export const LINES_PER_LEVEL = 10;
export const MAX_START_LEVEL = 15;

export const ALL_TETROMINOES: readonly TetrominoType[] = [
  'I',
  'O',
  'T',
  'S',
  'Z',
  'J',
  'L',
] as const;

export interface PieceColors {
  fill: string;
  light: string;
  dark: string;
  glow: string;
  ghostBorder: string;
  ghostFill: string;
}

export const PIECE_COLORS: Record<TetrominoType, PieceColors> = {
  I: {
    fill: '#00D8F5',
    light: '#7CF2FF',
    dark: '#008EA8',
    glow: 'rgba(0, 216, 245, 0.55)',
    ghostBorder: 'rgba(0, 216, 245, 0.55)',
    ghostFill: 'rgba(0, 216, 245, 0.12)',
  },
  O: {
    fill: '#FFD426',
    light: '#FFF08F',
    dark: '#C49400',
    glow: 'rgba(255, 212, 38, 0.55)',
    ghostBorder: 'rgba(255, 212, 38, 0.55)',
    ghostFill: 'rgba(255, 212, 38, 0.12)',
  },
  T: {
    fill: '#B54BFF',
    light: '#DF9EFF',
    dark: '#7518BD',
    glow: 'rgba(181, 75, 255, 0.55)',
    ghostBorder: 'rgba(181, 75, 255, 0.55)',
    ghostFill: 'rgba(181, 75, 255, 0.12)',
  },
  S: {
    fill: '#2BE06B',
    light: '#8FFFB5',
    dark: '#149944',
    glow: 'rgba(43, 224, 107, 0.55)',
    ghostBorder: 'rgba(43, 224, 107, 0.55)',
    ghostFill: 'rgba(43, 224, 107, 0.12)',
  },
  Z: {
    fill: '#FF3B5C',
    light: '#FF94A7',
    dark: '#B81432',
    glow: 'rgba(255, 59, 92, 0.55)',
    ghostBorder: 'rgba(255, 59, 92, 0.55)',
    ghostFill: 'rgba(255, 59, 92, 0.12)',
  },
  J: {
    fill: '#3B7BFF',
    light: '#94B8FF',
    dark: '#1849B8',
    glow: 'rgba(59, 123, 255, 0.55)',
    ghostBorder: 'rgba(59, 123, 255, 0.55)',
    ghostFill: 'rgba(59, 123, 255, 0.12)',
  },
  L: {
    fill: '#FF8A1F',
    light: '#FFC285',
    dark: '#BA5600',
    glow: 'rgba(255, 138, 31, 0.55)',
    ghostBorder: 'rgba(255, 138, 31, 0.55)',
    ghostFill: 'rgba(255, 138, 31, 0.12)',
  },
};

/**
 * Official SRS piece shapes expressed as [rowOffset, colOffset] inside each piece's
 * bounding box (4x4 for I, 3x3 for J/L/S/T/Z, 2x2-in-4x3 for O).
 * Spawn position places the bounding box at col = 3, row = BUFFER_ROWS - 2 (= 2),
 * so row offset 1 lands on row 3 (just above visible top) and row offset 2 lands on row 4 (top visible row).
 */
export const PIECE_SHAPES: Record<
  TetrominoType,
  Record<RotationState, readonly [number, number][]>
> = {
  I: {
    0: [
      [1, 0],
      [1, 1],
      [1, 2],
      [1, 3],
    ],
    1: [
      [0, 2],
      [1, 2],
      [2, 2],
      [3, 2],
    ],
    2: [
      [2, 0],
      [2, 1],
      [2, 2],
      [2, 3],
    ],
    3: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  },
  O: {
    0: [
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
    ],
    2: [
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
    ],
    3: [
      [0, 1],
      [0, 2],
      [1, 1],
      [1, 2],
    ],
  },
  T: {
    0: [
      [0, 1],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    2: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    3: [
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  S: {
    0: [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 1],
    ],
    1: [
      [0, 1],
      [1, 1],
      [1, 2],
      [2, 2],
    ],
    2: [
      [1, 1],
      [1, 2],
      [2, 0],
      [2, 1],
    ],
    3: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  Z: {
    0: [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 2],
      [1, 1],
      [1, 2],
      [2, 1],
    ],
    2: [
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
    ],
    3: [
      [0, 1],
      [1, 0],
      [1, 1],
      [2, 0],
    ],
  },
  J: {
    0: [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [0, 2],
      [1, 1],
      [2, 1],
    ],
    2: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 2],
    ],
    3: [
      [0, 1],
      [1, 1],
      [2, 0],
      [2, 1],
    ],
  },
  L: {
    0: [
      [0, 2],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
    1: [
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 2],
    ],
    2: [
      [1, 0],
      [1, 1],
      [1, 2],
      [2, 0],
    ],
    3: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
};

/**
 * Official SRS Wall Kick data.
 * Standard SRS expresses kicks as (dx, dy) where +y is UP.
 * Here we store [dRow, dCol] where dRow = -dy (so +dRow is DOWN) and dCol = dx.
 */
type KickKey = `${RotationState}>${RotationState}`;

export const JLSTZ_KICKS: Record<KickKey, readonly [number, number][]> = {
  '0>1': [
    [0, 0],
    [0, -1],
    [-1, -1],
    [2, 0],
    [2, -1],
  ],
  '1>0': [
    [0, 0],
    [0, 1],
    [1, 1],
    [-2, 0],
    [-2, 1],
  ],
  '1>2': [
    [0, 0],
    [0, 1],
    [1, 1],
    [-2, 0],
    [-2, 1],
  ],
  '2>1': [
    [0, 0],
    [0, -1],
    [-1, -1],
    [2, 0],
    [2, -1],
  ],
  '2>3': [
    [0, 0],
    [0, 1],
    [-1, 1],
    [2, 0],
    [2, 1],
  ],
  '3>2': [
    [0, 0],
    [0, -1],
    [1, -1],
    [-2, 0],
    [-2, -1],
  ],
  '3>0': [
    [0, 0],
    [0, -1],
    [1, -1],
    [-2, 0],
    [-2, -1],
  ],
  '0>3': [
    [0, 0],
    [0, 1],
    [-1, 1],
    [2, 0],
    [2, 1],
  ],
  '0>0': [[0, 0]],
  '1>1': [[0, 0]],
  '2>2': [[0, 0]],
  '3>3': [[0, 0]],
  '0>2': [[0, 0]],
  '2>0': [[0, 0]],
  '1>3': [[0, 0]],
  '3>1': [[0, 0]],
};

export const I_KICKS: Record<KickKey, readonly [number, number][]> = {
  '0>1': [
    [0, 0],
    [0, -2],
    [0, 1],
    [1, -2],
    [-2, 1],
  ],
  '1>0': [
    [0, 0],
    [0, 2],
    [0, -1],
    [-1, 2],
    [2, -1],
  ],
  '1>2': [
    [0, 0],
    [0, -1],
    [0, 2],
    [-2, -1],
    [1, 2],
  ],
  '2>1': [
    [0, 0],
    [0, 1],
    [0, -2],
    [2, 1],
    [-1, -2],
  ],
  '2>3': [
    [0, 0],
    [0, 2],
    [0, -1],
    [-1, 2],
    [2, -1],
  ],
  '3>2': [
    [0, 0],
    [0, -2],
    [0, 1],
    [1, -2],
    [-2, 1],
  ],
  '3>0': [
    [0, 0],
    [0, 1],
    [0, -2],
    [2, 1],
    [-1, -2],
  ],
  '0>3': [
    [0, 0],
    [0, -1],
    [0, 2],
    [-2, -1],
    [1, 2],
  ],
  '0>0': [[0, 0]],
  '1>1': [[0, 0]],
  '2>2': [[0, 0]],
  '3>3': [[0, 0]],
  '0>2': [[0, 0]],
  '2>0': [[0, 0]],
  '1>3': [[0, 0]],
  '3>1': [[0, 0]],
};

/**
 * Official Tetris Guideline gravity interval in milliseconds per row drop.
 */
export function getGravityMs(level: number): number {
  const clamped = Math.max(1, Math.min(level, 20));
  const seconds = Math.pow(0.8 - (clamped - 1) * 0.007, clamped - 1);
  return Math.max(16, Math.round(seconds * 1000));
}

export const DEFAULT_SETTINGS: GameSettings = {
  haptics: true,
  sound: true,
  ghostPiece: true,
  showControls: true,
  tapToRotate: true,
  sensitivity: 2,
  startLevel: 1,
  leftHanded: false,
};
