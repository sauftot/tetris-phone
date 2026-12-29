import {
  ALL_TETROMINOES,
  BOARD_COLS,
  BUFFER_ROWS,
  getGravityMs,
  I_KICKS,
  JLSTZ_KICKS,
  LINE_CLEAR_FLASH_MS,
  LINES_PER_LEVEL,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  PIECE_COLORS,
  PIECE_SHAPES,
  TOTAL_ROWS,
} from './constants';
import {
  ActivePiece,
  Board,
  Callout,
  EngineResult,
  GameEventType,
  GameState,
  RotationState,
  TetrominoType,
  TSpinType,
} from './types';

export type RngFn = () => number;

export function createEmptyBoard(): Board {
  return Array.from({ length: TOTAL_ROWS }, () =>
    Array.from({ length: BOARD_COLS }, () => null)
  );
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

export function createShuffledBag(rng: RngFn = Math.random): TetrominoType[] {
  const bag: TetrominoType[] = [...ALL_TETROMINOES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = bag[i];
    bag[i] = bag[j];
    bag[j] = tmp;
  }
  return bag;
}

function ensureQueue(queue: TetrominoType[], rng: RngFn): TetrominoType[] {
  const next = [...queue];
  while (next.length < 14) {
    next.push(...createShuffledBag(rng));
  }
  return next;
}

export function getPieceCells(piece: ActivePiece): [number, number][] {
  const shape = PIECE_SHAPES[piece.type][piece.rotation];
  return shape.map(([dr, dc]) => [piece.row + dr, piece.col + dc]);
}

export function isValidPosition(board: Board, piece: ActivePiece): boolean {
  const cells = getPieceCells(piece);
  for (const [r, c] of cells) {
    if (c < 0 || c >= BOARD_COLS || r < 0 || r >= TOTAL_ROWS) {
      return false;
    }
    if (board[r][c] !== null) {
      return false;
    }
  }
  return true;
}

export function isPieceGrounded(board: Board, piece: ActivePiece): boolean {
  return !isValidPosition(board, { ...piece, row: piece.row + 1 });
}

export function getGhostRow(board: Board, piece: ActivePiece): number {
  let row = piece.row;
  while (isValidPosition(board, { ...piece, row: row + 1 })) {
    row++;
  }
  return row;
}

function createSpawnPiece(type: TetrominoType): ActivePiece {
  // Spawn immediately visible in the top row(s) of the playfield
  // (I-piece uses rowOffset=1 so row=BUFFER_ROWS-1 places it right at row BUFFER_ROWS)
  return {
    type,
    rotation: 0,
    row: BUFFER_ROWS - 1,
    col: 3,
  };
}

export function createInitialState(
  startLevel = 1,
  rng: RngFn = Math.random
): GameState {
  const level = Math.max(1, Math.min(startLevel, 15));
  const queue = ensureQueue([], rng);
  return {
    board: createEmptyBoard(),
    activePiece: null,
    holdPiece: null,
    canHold: true,
    queue,
    score: 0,
    lines: 0,
    level,
    startLevel: level,
    combo: -1,
    backToBack: false,
    tSpins: 0,
    tetrises: 0,
    maxCombo: 0,
    status: 'idle',
    gravityAccumulatorMs: 0,
    lockTimerMs: 0,
    lockResets: 0,
    lowestRowReached: 0,
    lastActionWasRotation: false,
    lastKickIndex: 0,
    clearingRows: [],
    clearTimerMs: 0,
    callout: null,
    hardDropEffect: null,
    nextEffectId: 1,
  };
}

function spawnNextPiece(
  state: GameState,
  rng: RngFn
): { state: GameState; gameOver: boolean } {
  const queue = ensureQueue(state.queue, rng);
  const [nextType, ...rest] = queue;
  const replenished = ensureQueue(rest, rng);
  let piece = createSpawnPiece(nextType);

  // If spawn row is blocked, try one row higher in the buffer zone before declaring top-out
  if (!isValidPosition(state.board, piece)) {
    const elevated: ActivePiece = { ...piece, row: piece.row - 1 };
    if (isValidPosition(state.board, elevated)) {
      piece = elevated;
    } else {
      return {
        state: {
          ...state,
          activePiece: null,
          queue: replenished,
          status: 'gameover',
        },
        gameOver: true,
      };
    }
  }

  return {
    state: {
      ...state,
      activePiece: piece,
      queue: replenished,
      canHold: true,
      gravityAccumulatorMs: 0,
      lockTimerMs: 0,
      lockResets: 0,
      lowestRowReached: piece.row,
      lastActionWasRotation: false,
      lastKickIndex: 0,
    },
    gameOver: false,
  };
}

export function startGame(
  startLevel = 1,
  rng: RngFn = Math.random
): EngineResult {
  const base = createInitialState(startLevel, rng);
  const playingBase: GameState = { ...base, status: 'playing' };
  const { state, gameOver } = spawnNextPiece(playingBase, rng);
  return {
    state,
    events: gameOver ? ['gameOver'] : [],
  };
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'playing') {
    return { ...state, status: 'paused' };
  }
  if (state.status === 'paused') {
    return { ...state, status: 'playing' };
  }
  return state;
}

/**
 * Official Guideline 3-corner T-Spin detection.
 */
export function detectTSpin(
  board: Board,
  piece: ActivePiece,
  lastActionWasRotation: boolean,
  lastKickIndex: number
): TSpinType {
  if (piece.type !== 'T' || !lastActionWasRotation) {
    return 'none';
  }

  // Center of the T piece in its 3x3 box is (piece.row + 1, piece.col + 1)
  const centerR = piece.row + 1;
  const centerC = piece.col + 1;

  const isOccupied = (r: number, c: number): boolean => {
    if (c < 0 || c >= BOARD_COLS || r < 0 || r >= TOTAL_ROWS) return true;
    return board[r][c] !== null;
  };

  // Corners relative to center: NW, NE, SE, SW
  const nw = isOccupied(centerR - 1, centerC - 1);
  const ne = isOccupied(centerR - 1, centerC + 1);
  const se = isOccupied(centerR + 1, centerC + 1);
  const sw = isOccupied(centerR + 1, centerC - 1);

  const occupiedCount =
    (nw ? 1 : 0) + (ne ? 1 : 0) + (se ? 1 : 0) + (sw ? 1 : 0);
  if (occupiedCount < 3) {
    return 'none';
  }

  // Front two corners depend on T orientation
  let frontFilled = 0;
  switch (piece.rotation) {
    case 0:
      frontFilled = (nw ? 1 : 0) + (ne ? 1 : 0);
      break;
    case 1:
      frontFilled = (ne ? 1 : 0) + (se ? 1 : 0);
      break;
    case 2:
      frontFilled = (se ? 1 : 0) + (sw ? 1 : 0);
      break;
    case 3:
      frontFilled = (sw ? 1 : 0) + (nw ? 1 : 0);
      break;
  }

  // Full T-spin if both front corners are occupied OR the 5th SRS kick test (index 4) was used
  if (frontFilled === 2 || lastKickIndex === 4) {
    return 'full';
  }
  return 'mini';
}

function isBoardEmpty(board: Board): boolean {
  for (let r = 0; r < TOTAL_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
}

function removeClearedRows(board: Board, clearedRows: number[]): Board {
  const clearedSet = new Set(clearedRows);
  const remaining = board.filter((_, idx) => !clearedSet.has(idx));
  const emptyRows = Array.from({ length: clearedRows.length }, () =>
    Array.from({ length: BOARD_COLS }, () => null)
  );
  return [...emptyRows, ...remaining];
}

function lockActivePiece(state: GameState, rng: RngFn): EngineResult {
  if (!state.activePiece) {
    return { state, events: [] };
  }

  const piece = state.activePiece;
  const events: GameEventType[] = ['lock'];
  const tSpin = detectTSpin(
    state.board,
    piece,
    state.lastActionWasRotation,
    state.lastKickIndex
  );

  const board = cloneBoard(state.board);
  const cells = getPieceCells(piece);

  // Lock-out check: if every single cell of the locked piece is above the visible playfield
  const allAboveVisible = cells.every(([r]) => r < BUFFER_ROWS);

  for (const [r, c] of cells) {
    if (r >= 0 && r < TOTAL_ROWS && c >= 0 && c < BOARD_COLS) {
      board[r][c] = piece.type;
    }
  }

  if (allAboveVisible) {
    return {
      state: {
        ...state,
        board,
        activePiece: null,
        status: 'gameover',
      },
      events: ['gameOver'],
    };
  }

  const fullRows: number[] = [];
  for (let r = 0; r < TOTAL_ROWS; r++) {
    if (board[r].every((cell) => cell !== null)) {
      fullRows.push(r);
    }
  }

  const clearedCount = fullRows.length;
  let scoreGain = 0;
  let nextCombo = state.combo;
  let nextBackToBack = state.backToBack;
  let nextTSpins = state.tSpins;
  let nextTetrises = state.tetrises;
  let nextMaxCombo = state.maxCombo;
  let nextEffectId = state.nextEffectId;
  let callout: Callout | null = state.callout;

  const isDifficult =
    clearedCount === 4 || (tSpin !== 'none' && clearedCount > 0);
  const applyB2B = isDifficult && state.backToBack;

  if (tSpin === 'full') {
    nextTSpins++;
    events.push('tspin');
    const basePoints = [400, 800, 1200, 1600][clearedCount] ?? 1600;
    scoreGain += Math.round(basePoints * state.level * (applyB2B ? 1.5 : 1));
    const labels = [
      'T-SPIN',
      'T-SPIN SINGLE',
      'T-SPIN DOUBLE',
      'T-SPIN TRIPLE',
    ];
    callout = {
      id: nextEffectId++,
      text: labels[clearedCount] ?? 'T-SPIN',
      subtext: applyB2B ? 'BACK-TO-BACK' : undefined,
      color: PIECE_COLORS.T.fill,
    };
  } else if (tSpin === 'mini') {
    nextTSpins++;
    events.push('tspin');
    const basePoints = [100, 200, 400][clearedCount] ?? 400;
    scoreGain += Math.round(basePoints * state.level * (applyB2B ? 1.5 : 1));
    callout = {
      id: nextEffectId++,
      text: clearedCount > 0 ? 'T-SPIN MINI' : 'T-SPIN MINI',
      subtext: applyB2B ? 'BACK-TO-BACK' : undefined,
      color: PIECE_COLORS.T.light,
    };
  } else if (clearedCount > 0) {
    const basePoints = [0, 100, 300, 500, 800][clearedCount] ?? 800;
    scoreGain += Math.round(basePoints * state.level * (applyB2B ? 1.5 : 1));
    if (clearedCount === 4) {
      nextTetrises++;
      events.push('tetris');
      callout = {
        id: nextEffectId++,
        text: 'TETRIS!',
        subtext: applyB2B ? 'BACK-TO-BACK ×1.5' : undefined,
        color: PIECE_COLORS.I.fill,
      };
    } else {
      events.push('lineClear');
      if (clearedCount === 3) {
        callout = {
          id: nextEffectId++,
          text: 'TRIPLE',
          color: PIECE_COLORS.O.fill,
        };
      } else if (clearedCount === 2) {
        callout = {
          id: nextEffectId++,
          text: 'DOUBLE',
          color: PIECE_COLORS.S.fill,
        };
      }
    }
  }

  if (clearedCount > 0) {
    nextCombo = state.combo + 1;
    if (nextCombo > nextMaxCombo) {
      nextMaxCombo = nextCombo;
    }
    if (nextCombo >= 1) {
      scoreGain += 50 * nextCombo * state.level;
      if (!callout || callout.id < nextEffectId - 1) {
        callout = {
          id: nextEffectId++,
          text: `COMBO ×${nextCombo + 1}`,
          color: PIECE_COLORS.L.fill,
        };
      } else {
        callout = {
          ...callout,
          subtext: callout.subtext
            ? `${callout.subtext} · COMBO ×${nextCombo + 1}`
            : `COMBO ×${nextCombo + 1}`,
        };
      }
    }

    nextBackToBack = isDifficult;

    // Check Perfect Clear (after removing full rows)
    const afterClearBoard = removeClearedRows(board, fullRows);
    if (isBoardEmpty(afterClearBoard)) {
      const pcBonus = [0, 800, 1200, 1800, 2000][clearedCount] ?? 2000;
      scoreGain += pcBonus * state.level;
      events.push('perfectClear');
      callout = {
        id: nextEffectId++,
        text: 'PERFECT CLEAR!',
        subtext: `+${pcBonus * state.level}`,
        color: '#FFD426',
      };
    }
  } else {
    nextCombo = -1;
  }

  const nextLines = state.lines + clearedCount;
  const computedLevel =
    state.startLevel + Math.floor(nextLines / LINES_PER_LEVEL);
  const nextLevel = Math.max(state.level, computedLevel);
  if (nextLevel > state.level) {
    events.push('levelUp');
  }

  const updatedBase: GameState = {
    ...state,
    board,
    activePiece: null,
    score: state.score + scoreGain,
    lines: nextLines,
    level: nextLevel,
    combo: nextCombo,
    backToBack: nextBackToBack,
    tSpins: nextTSpins,
    tetrises: nextTetrises,
    maxCombo: nextMaxCombo,
    callout,
    nextEffectId,
  };

  // If rows are cleared, enter brief flash phase before collapsing rows & spawning next piece
  if (clearedCount > 0) {
    return {
      state: {
        ...updatedBase,
        clearingRows: fullRows,
        clearTimerMs: LINE_CLEAR_FLASH_MS,
      },
      events,
    };
  }

  const spawned = spawnNextPiece(updatedBase, rng);
  if (spawned.gameOver) {
    events.push('gameOver');
  }
  return { state: spawned.state, events };
}

function applyMoveReset(state: GameState, movedPiece: ActivePiece): GameState {
  let lowestRow = state.lowestRowReached;
  let lockResets = state.lockResets;
  let lockTimerMs = state.lockTimerMs;

  if (movedPiece.row > lowestRow) {
    lowestRow = movedPiece.row;
    lockResets = 0;
    lockTimerMs = 0;
  } else if (state.lockTimerMs > 0 && lockResets < MAX_LOCK_RESETS) {
    lockResets += 1;
    lockTimerMs = 0;
  }

  return {
    ...state,
    activePiece: movedPiece,
    lowestRowReached: lowestRow,
    lockResets,
    lockTimerMs,
  };
}

export function movePiece(
  state: GameState,
  dCol: number,
  dRow: number,
  isSoftDrop = false
): EngineResult {
  if (
    state.status !== 'playing' ||
    !state.activePiece ||
    state.clearingRows.length > 0
  ) {
    return { state, events: [] };
  }

  const candidate: ActivePiece = {
    ...state.activePiece,
    col: state.activePiece.col + dCol,
    row: state.activePiece.row + dRow,
  };

  if (!isValidPosition(state.board, candidate)) {
    return { state, events: [] };
  }

  let next = applyMoveReset(state, candidate);
  next = {
    ...next,
    lastActionWasRotation: false,
    lastKickIndex: 0,
    score: isSoftDrop && dRow > 0 ? next.score + dRow : next.score,
    gravityAccumulatorMs: dRow > 0 ? 0 : next.gravityAccumulatorMs,
  };

  return {
    state: next,
    events: [isSoftDrop ? 'softDrop' : 'move'],
  };
}

export function rotatePiece(
  state: GameState,
  direction: 1 | -1
): EngineResult {
  if (
    state.status !== 'playing' ||
    !state.activePiece ||
    state.clearingRows.length > 0
  ) {
    return { state, events: [] };
  }

  const piece = state.activePiece;
  const from = piece.rotation;
  const to = (((from + direction) % 4) + 4) % 4 as RotationState;

  if (piece.type === 'O') {
    return {
      state: {
        ...state,
        activePiece: { ...piece, rotation: to },
        lastActionWasRotation: true,
        lastKickIndex: 0,
      },
      events: ['rotate'],
    };
  }

  const key = `${from}>${to}` as const;
  const kicks = piece.type === 'I' ? I_KICKS[key] : JLSTZ_KICKS[key];

  for (let i = 0; i < kicks.length; i++) {
    const [dRow, dCol] = kicks[i];
    const candidate: ActivePiece = {
      ...piece,
      rotation: to,
      row: piece.row + dRow,
      col: piece.col + dCol,
    };
    if (isValidPosition(state.board, candidate)) {
      let next = applyMoveReset(state, candidate);
      next = {
        ...next,
        lastActionWasRotation: true,
        lastKickIndex: i,
      };
      return { state: next, events: ['rotate'] };
    }
  }

  return { state, events: [] };
}

export function hardDrop(
  state: GameState,
  rng: RngFn = Math.random
): EngineResult {
  if (
    state.status !== 'playing' ||
    !state.activePiece ||
    state.clearingRows.length > 0
  ) {
    return { state, events: [] };
  }

  const piece = state.activePiece;
  const targetRow = getGhostRow(state.board, piece);
  const distance = Math.max(0, targetRow - piece.row);

  const cells = getPieceCells(piece);
  const cols = Array.from(new Set(cells.map(([, c]) => c)));

  const droppedState: GameState = {
    ...state,
    activePiece: { ...piece, row: targetRow },
    score: state.score + distance * 2,
    lastActionWasRotation: distance === 0 ? state.lastActionWasRotation : false,
    hardDropEffect:
      distance > 0
        ? {
            id: state.nextEffectId,
            cols,
            startRow: piece.row,
            endRow: targetRow,
            color: PIECE_COLORS[piece.type].fill,
          }
        : state.hardDropEffect,
    nextEffectId: distance > 0 ? state.nextEffectId + 1 : state.nextEffectId,
  };

  const locked = lockActivePiece(droppedState, rng);
  return {
    state: locked.state,
    events: ['hardDrop', ...locked.events],
  };
}

export function holdCurrentPiece(
  state: GameState,
  rng: RngFn = Math.random
): EngineResult {
  if (
    state.status !== 'playing' ||
    !state.activePiece ||
    !state.canHold ||
    state.clearingRows.length > 0
  ) {
    return { state, events: [] };
  }

  const currentType = state.activePiece.type;

  if (state.holdPiece === null) {
    const base: GameState = {
      ...state,
      holdPiece: currentType,
      activePiece: null,
    };
    const spawned = spawnNextPiece(base, rng);
    return {
      state: {
        ...spawned.state,
        canHold: false,
      },
      events: spawned.gameOver ? ['hold', 'gameOver'] : ['hold'],
    };
  }

  const swappedType = state.holdPiece;
  let swappedPiece = createSpawnPiece(swappedType);
  if (!isValidPosition(state.board, swappedPiece)) {
    const elevated = { ...swappedPiece, row: swappedPiece.row - 1 };
    if (isValidPosition(state.board, elevated)) {
      swappedPiece = elevated;
    } else {
      return {
        state: {
          ...state,
          holdPiece: currentType,
          activePiece: null,
          canHold: false,
          status: 'gameover',
        },
        events: ['hold', 'gameOver'],
      };
    }
  }

  return {
    state: {
      ...state,
      holdPiece: currentType,
      activePiece: swappedPiece,
      canHold: false,
      gravityAccumulatorMs: 0,
      lockTimerMs: 0,
      lockResets: 0,
      lowestRowReached: swappedPiece.row,
      lastActionWasRotation: false,
      lastKickIndex: 0,
    },
    events: ['hold'],
  };
}

export function tickGame(
  state: GameState,
  deltaMs: number,
  rng: RngFn = Math.random
): EngineResult {
  if (state.status !== 'playing' || deltaMs <= 0) {
    return { state, events: [] };
  }

  // Cap large deltas (e.g. backgrounding app) to avoid instant death jumps
  const dt = Math.min(deltaMs, 100);

  // Handle line clear flash countdown
  if (state.clearingRows.length > 0) {
    const remaining = state.clearTimerMs - dt;
    if (remaining > 0) {
      return {
        state: { ...state, clearTimerMs: remaining },
        events: [],
      };
    }
    const collapsed = removeClearedRows(state.board, state.clearingRows);
    const clearedState: GameState = {
      ...state,
      board: collapsed,
      clearingRows: [],
      clearTimerMs: 0,
    };
    const spawned = spawnNextPiece(clearedState, rng);
    return {
      state: spawned.state,
      events: spawned.gameOver ? ['gameOver'] : [],
    };
  }

  if (!state.activePiece) {
    return { state, events: [] };
  }

  let current = state;
  const gravityMs = getGravityMs(current.level);

  // If currently grounded, advance lock delay timer
  if (isPieceGrounded(current.board, current.activePiece!)) {
    const nextLockTimer = current.lockTimerMs + dt;
    if (nextLockTimer >= LOCK_DELAY_MS) {
      return lockActivePiece(current, rng);
    }
    return {
      state: {
        ...current,
        lockTimerMs: nextLockTimer,
        gravityAccumulatorMs: 0,
      },
      events: [],
    };
  }

  // Advance gravity
  let acc = current.gravityAccumulatorMs + dt;
  let piece = current.activePiece!;
  let lowestRow = current.lowestRowReached;
  let lockResets = current.lockResets;
  let moved = false;

  while (acc >= gravityMs) {
    const candidate: ActivePiece = { ...piece, row: piece.row + 1 };
    if (isValidPosition(current.board, candidate)) {
      piece = candidate;
      acc -= gravityMs;
      moved = true;
      if (piece.row > lowestRow) {
        lowestRow = piece.row;
        lockResets = 0;
      }
    } else {
      acc = 0;
      break;
    }
  }

  const nextState: GameState = {
    ...current,
    activePiece: piece,
    gravityAccumulatorMs: acc,
    lowestRowReached: lowestRow,
    lockResets,
    lockTimerMs: moved ? 0 : current.lockTimerMs,
    lastActionWasRotation: moved ? false : current.lastActionWasRotation,
  };

  return { state: nextState, events: [] };
}
