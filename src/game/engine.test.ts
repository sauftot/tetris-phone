import { describe, expect, it } from 'vitest';
import {
  ALL_TETROMINOES,
  BOARD_COLS,
  BUFFER_ROWS,
  LINE_CLEAR_FLASH_MS,
  LOCK_DELAY_MS,
  TOTAL_ROWS,
} from './constants';
import {
  createEmptyBoard,
  createShuffledBag,
  detectTSpin,
  getGhostRow,
  getPieceCells,
  hardDrop,
  holdCurrentPiece,
  movePiece,
  rotatePiece,
  startGame,
  tickGame,
  togglePause,
} from './engine';
import { GameState } from './types';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('Tetris SRS Game Engine', () => {
  it('generates valid 7-bag permutations containing every tetromino once', () => {
    const rng = makeSeededRng(123);
    for (let i = 0; i < 20; i++) {
      const bag = createShuffledBag(rng);
      expect(bag).toHaveLength(7);
      expect([...bag].sort()).toEqual([...ALL_TETROMINOES].sort());
    }
  });

  it('spawns an active piece and populates queue on startGame', () => {
    const rng = makeSeededRng(7);
    const { state, events } = startGame(1, rng);
    expect(events).toEqual([]);
    expect(state.status).toBe('playing');
    expect(state.activePiece).not.toBeNull();
    expect(state.queue.length).toBeGreaterThanOrEqual(7);
    expect(state.board).toHaveLength(TOTAL_ROWS);
    expect(state.board[0]).toHaveLength(BOARD_COLS);
  });

  it('moves left/right within bounds and blocks outside walls', () => {
    const { state: initial } = startGame(1, makeSeededRng(1));
    let state = initial;
    for (let i = 0; i < 15; i++) {
      state = movePiece(state, -1, 0).state;
    }
    const leftCells = getPieceCells(state.activePiece!);
    expect(Math.min(...leftCells.map(([, c]) => c))).toBe(0);

    for (let i = 0; i < 15; i++) {
      state = movePiece(state, 1, 0).state;
    }
    const rightCells = getPieceCells(state.activePiece!);
    expect(Math.max(...rightCells.map(([, c]) => c))).toBe(BOARD_COLS - 1);
  });

  it('performs SRS wall kicks for I-piece and T-piece near walls', () => {
    const base = startGame(1, makeSeededRng(5)).state;
    // Put vertical I piece flush against left wall (col = -1 in 4x4 box where rotation 3 puts col+1=0)
    const iState: GameState = {
      ...base,
      activePiece: { type: 'I', rotation: 3, row: 10, col: -1 },
    };
    const rot = rotatePiece(iState, 1); // 3 -> 0 (horizontal, must wall-kick right!)
    expect(rot.events).toEqual(['rotate']);
    expect(rot.state.activePiece!.rotation).toBe(0);
    const cells = getPieceCells(rot.state.activePiece!);
    expect(cells.every(([, c]) => c >= 0 && c < BOARD_COLS)).toBe(true);
  });

  it('awards hard drop distance points, locks piece, and clears full rows (Tetris)', () => {
    const rng = makeSeededRng(99);
    const base = startGame(1, rng).state;
    const board = createEmptyBoard();
    // Fill bottom 4 rows except column 9
    for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS - 1; c++) {
        board[r][c] = 'J';
      }
    }
    // Vertical I-piece aligned with column 9 (rotation 1 has colOffset = 2 -> col = 7 gives col 9)
    const ready: GameState = {
      ...base,
      board,
      activePiece: { type: 'I', rotation: 1, row: 5, col: 7 },
    };
    expect(getGhostRow(board, ready.activePiece!)).toBe(TOTAL_ROWS - 4);

    const drop = hardDrop(ready, rng);
    expect(drop.events).toContain('hardDrop');
    expect(drop.events).toContain('tetris');
    expect(drop.events).toContain('perfectClear');
    expect(drop.state.clearingRows).toEqual([
      TOTAL_ROWS - 4,
      TOTAL_ROWS - 3,
      TOTAL_ROWS - 2,
      TOTAL_ROWS - 1,
    ]);
    expect(drop.state.lines).toBe(4);
    expect(drop.state.tetrises).toBe(1);
    expect(drop.state.backToBack).toBe(true);
    // 800 for Tetris + 2000 for Perfect Clear + 2 * dropDistance (15 * 2 = 30)
    expect(drop.state.score).toBe(800 + 2000 + (TOTAL_ROWS - 4 - 5) * 2);

    // Advance past line clear flash duration in <= 100ms chunks
    let after = tickGame(drop.state, 80, rng).state;
    after = tickGame(after, LINE_CLEAR_FLASH_MS, rng).state;
    expect(after.clearingRows).toEqual([]);
    expect(after.activePiece).not.toBeNull();
    // All bottom 4 rows should now be empty!
    expect(after.board[TOTAL_ROWS - 1].every((c) => c === null)).toBe(true);
  });

  it('detects full T-Spin via 3-corner rule', () => {
    const board = createEmptyBoard();
    // Build a T-Spin overhang slot around center (row 21, col 4)
    board[20][3] = 'L'; // NW corner
    board[20][5] = 'L'; // NE corner
    board[22][3] = 'L'; // SW corner
    const tPiece = { type: 'T' as const, rotation: 0 as const, row: 20, col: 3 };
    expect(detectTSpin(board, tPiece, true, 0)).toBe('full');
    expect(detectTSpin(board, tPiece, false, 0)).toBe('none');
  });

  it('enforces hold piece swap once per piece lock', () => {
    const rng = makeSeededRng(11);
    const { state: s0 } = startGame(1, rng);
    const firstType = s0.activePiece!.type;

    const h1 = holdCurrentPiece(s0, rng);
    expect(h1.events).toEqual(['hold']);
    expect(h1.state.holdPiece).toBe(firstType);
    expect(h1.state.canHold).toBe(false);

    // Second hold before lock is ignored
    const h2 = holdCurrentPiece(h1.state, rng);
    expect(h2.events).toEqual([]);
    expect(h2.state.holdPiece).toBe(firstType);

    // After hard drop locks piece, canHold resets to true
    const afterDrop = hardDrop(h1.state, rng);
    expect(afterDrop.state.canHold).toBe(true);
  });

  it('respects lock delay and move resets before locking', () => {
    const rng = makeSeededRng(3);
    const base = startGame(1, rng).state;
    const groundedRow = getGhostRow(base.board, base.activePiece!);
    let s: GameState = {
      ...base,
      activePiece: { ...base.activePiece!, row: groundedRow },
      lowestRowReached: groundedRow,
    };

    // Tick 400ms (< 500ms) -> still not locked
    for (let i = 0; i < 4; i++) {
      s = tickGame(s, 100, rng).state;
    }
    expect(s.lockTimerMs).toBe(400);

    // Moving horizontally resets lock timer!
    s = movePiece(s, 1, 0).state;
    expect(s.lockTimerMs).toBe(0);
    expect(s.lockResets).toBe(1);

    // Tick full LOCK_DELAY_MS -> locks and spawns next piece
    let locked = false;
    for (let i = 0; i < Math.ceil(LOCK_DELAY_MS / 100) + 1; i++) {
      const res = tickGame(s, 100, rng);
      s = res.state;
      if (res.events.includes('lock')) {
        locked = true;
        break;
      }
    }
    expect(locked).toBe(true);
  });

  it('pauses and resumes cleanly without advancing timers', () => {
    const { state } = startGame(1, makeSeededRng(10));
    const paused = togglePause(state);
    expect(paused.status).toBe('paused');
    const ticked = tickGame(paused, 100);
    expect(ticked.state).toEqual(paused);
    expect(togglePause(paused).status).toBe('playing');
  });

  it('triggers gameOver when locking completely above visible playfield', () => {
    const rng = makeSeededRng(20);
    const base = startGame(1, rng).state;
    const board = createEmptyBoard();
    // Fill visible top row so piece rests above BUFFER_ROWS
    for (let c = 0; c < BOARD_COLS; c++) {
      board[BUFFER_ROWS][c] = 'Z';
    }
    const topped: GameState = {
      ...base,
      board,
      activePiece: { type: 'O', rotation: 0, row: BUFFER_ROWS - 2, col: 3 },
    };
    const res = hardDrop(topped, rng);
    expect(res.state.status).toBe('gameover');
    expect(res.events).toContain('gameOver');
  });
});
