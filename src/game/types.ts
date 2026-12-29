export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export type RotationState = 0 | 1 | 2 | 3;

export type CellValue = TetrominoType | null;

export type Board = CellValue[][];

export interface ActivePiece {
  type: TetrominoType;
  rotation: RotationState;
  /** Row index in full board (0..23; visible rows are 4..23) */
  row: number;
  /** Column index (0..9) */
  col: number;
}

export type TSpinType = 'none' | 'mini' | 'full';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'gameover';

export type GameEventType =
  | 'move'
  | 'rotate'
  | 'softDrop'
  | 'hardDrop'
  | 'hold'
  | 'lock'
  | 'lineClear'
  | 'tetris'
  | 'tspin'
  | 'levelUp'
  | 'gameOver'
  | 'perfectClear';

export interface Callout {
  id: number;
  text: string;
  subtext?: string;
  color: string;
}

export interface HardDropEffect {
  id: number;
  cols: number[];
  startRow: number;
  endRow: number;
  color: string;
}

export interface GameState {
  board: Board;
  activePiece: ActivePiece | null;
  holdPiece: TetrominoType | null;
  canHold: boolean;
  queue: TetrominoType[];
  score: number;
  lines: number;
  level: number;
  startLevel: number;
  combo: number;
  backToBack: boolean;
  tSpins: number;
  tetrises: number;
  maxCombo: number;
  status: GameStatus;
  gravityAccumulatorMs: number;
  lockTimerMs: number;
  lockResets: number;
  lowestRowReached: number;
  lastActionWasRotation: boolean;
  lastKickIndex: number;
  clearingRows: number[];
  clearTimerMs: number;
  callout: Callout | null;
  hardDropEffect: HardDropEffect | null;
  nextEffectId: number;
}

export interface EngineResult {
  state: GameState;
  events: GameEventType[];
}

export interface GameSettings {
  haptics: boolean;
  sound: boolean;
  ghostPiece: boolean;
  showControls: boolean;
  tapToRotate: boolean;
  /** 1 = relaxed, 2 = balanced (default), 3 = snappy */
  sensitivity: 1 | 2 | 3;
  startLevel: number;
  leftHanded: boolean;
}

export interface HighScoreEntry {
  score: number;
  level: number;
  lines: number;
  date: string;
}
