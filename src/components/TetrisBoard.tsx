import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BOARD_COLS,
  BUFFER_ROWS,
  PIECE_COLORS,
  VISIBLE_ROWS,
} from '../game/constants';
import { getGhostRow, getPieceCells } from '../game/engine';
import { CellValue, GameSettings, GameState, TetrominoType } from '../game/types';

interface TetrisBoardProps {
  state: GameState;
  cellSize: number;
  settings: GameSettings;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onRotateCW: () => void;
  onRotateCCW: () => void;
  onHold: () => void;
}

interface CellProps {
  value: CellValue;
  ghostType: TetrominoType | null;
  isClearing: boolean;
  isActive: boolean;
  size: number;
}

const BoardCell: React.FC<CellProps> = React.memo(
  ({ value, ghostType, isClearing, isActive, size }) => {
    if (isClearing) {
      return (
        <View
          style={{
            width: size,
            height: size,
            backgroundColor: '#FFFFFF',
            borderWidth: 0.5,
            borderColor: '#7CF2FF',
          }}
        />
      );
    }

    if (value) {
      const c = PIECE_COLORS[value];
      const bevel = Math.max(2, Math.round(size * 0.14));
      const radius = Math.max(2.5, Math.round(size * 0.16));
      return (
        <View
          style={{
            width: size,
            height: size,
            padding: 0.75,
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: c.fill,
              borderRadius: radius,
              borderTopWidth: bevel,
              borderLeftWidth: bevel,
              borderBottomWidth: bevel,
              borderRightWidth: bevel,
              borderTopColor: c.light,
              borderLeftColor: c.light,
              borderBottomColor: c.dark,
              borderRightColor: c.dark,
              shadowColor: isActive ? c.fill : 'transparent',
              shadowOpacity: isActive ? 0.55 : 0,
              shadowRadius: isActive ? 4 : 0,
            }}
          >
            {/* Subtle specular inner sheen */}
            <View
              style={{
                position: 'absolute',
                top: 1,
                left: 1,
                right: '45%',
                height: '32%',
                borderRadius: 2,
                backgroundColor: 'rgba(255,255,255,0.22)',
              }}
            />
          </View>
        </View>
      );
    }

    if (ghostType) {
      const c = PIECE_COLORS[ghostType];
      const radius = Math.max(2.5, Math.round(size * 0.16));
      return (
        <View
          style={{
            width: size,
            height: size,
            padding: 1.5,
          }}
        >
          <View
            style={{
              flex: 1,
              borderRadius: radius,
              borderWidth: 1.5,
              borderColor: c.ghostBorder,
              backgroundColor: c.ghostFill,
            }}
          />
        </View>
      );
    }

    return (
      <View
        style={{
          width: size,
          height: size,
          borderWidth: 0.5,
          borderColor: 'rgba(255, 255, 255, 0.045)',
        }}
      />
    );
  }
);

export const TetrisBoard: React.FC<TetrisBoardProps> = ({
  state,
  cellSize,
  settings,
  onMoveLeft,
  onMoveRight,
  onSoftDrop,
  onHardDrop,
  onRotateCW,
  onRotateCCW,
  onHold,
}) => {
  const boardWidth = cellSize * BOARD_COLS;
  const boardHeight = cellSize * VISIBLE_ROWS;

  // Board bounce animation on Hard Drop
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const calloutOpacity = useRef(new Animated.Value(0)).current;
  const calloutTranslateY = useRef(new Animated.Value(10)).current;
  const lastDropId = useRef<number>(0);
  const lastCalloutId = useRef<number>(0);

  useEffect(() => {
    if (state.hardDropEffect && state.hardDropEffect.id !== lastDropId.current) {
      lastDropId.current = state.hardDropEffect.id;
      bounceAnim.setValue(0);
      Animated.sequence([
        Animated.timing(bounceAnim, {
          toValue: 4.5,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.spring(bounceAnim, {
          toValue: 0,
          friction: 6,
          tension: 260,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [state.hardDropEffect, bounceAnim]);

  useEffect(() => {
    if (state.callout && state.callout.id !== lastCalloutId.current) {
      lastCalloutId.current = state.callout.id;
      calloutOpacity.setValue(1);
      calloutTranslateY.setValue(8);
      Animated.parallel([
        Animated.timing(calloutTranslateY, {
          toValue: -18,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(450),
          Animated.timing(calloutOpacity, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [state.callout, calloutOpacity, calloutTranslateY]);

  // Keep latest callbacks in ref so PanResponder never has stale closures
  const handlersRef = useRef({
    onMoveLeft,
    onMoveRight,
    onSoftDrop,
    onHardDrop,
    onRotateCW,
    onRotateCCW,
    onHold,
    cellSize,
    settings,
    boardWidth,
  });
  handlersRef.current = {
    onMoveLeft,
    onMoveRight,
    onSoftDrop,
    onHardDrop,
    onRotateCW,
    onRotateCCW,
    onHold,
    cellSize,
    settings,
    boardWidth,
  };

  const gestureStateRef = useRef({
    accumX: 0,
    accumY: 0,
    lastDx: 0,
    lastDy: 0,
    movedHorizontally: false,
    movedVertically: false,
    lockedFlick: false,
    startTime: 0,
    startLocationX: 0,
  });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          gestureStateRef.current = {
            accumX: 0,
            accumY: 0,
            lastDx: 0,
            lastDy: 0,
            movedHorizontally: false,
            movedVertically: false,
            lockedFlick: false,
            startTime: Date.now(),
            startLocationX: evt.nativeEvent.locationX,
          };
        },
        onPanResponderMove: (_evt, gs) => {
          const h = handlersRef.current;
          const g = gestureStateRef.current;
          if (g.lockedFlick) return;

          // Sensitivity scaling: 1=relaxed (1.15x cell), 2=balanced (0.92x), 3=snappy (0.72x)
          const mult =
            h.settings.sensitivity === 1
              ? 1.15
              : h.settings.sensitivity === 3
                ? 0.72
                : 0.92;
          const stepX = Math.max(14, h.cellSize * mult);
          const stepY = Math.max(16, h.cellSize * 0.95);

          const ddx = gs.dx - g.lastDx;
          const ddy = gs.dy - g.lastDy;
          g.lastDx = gs.dx;
          g.lastDy = gs.dy;
          g.accumX += ddx;
          g.accumY += ddy;

          // Horizontal cell-by-cell glide
          while (g.accumX >= stepX) {
            g.accumX -= stepX;
            g.movedHorizontally = true;
            h.onMoveRight();
          }
          while (g.accumX <= -stepX) {
            g.accumX += stepX;
            g.movedHorizontally = true;
            h.onMoveLeft();
          }

          // Downward soft-drop glide (only if primarily dragging down, not fast flick)
          if (gs.dy > stepY && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.15) {
            while (g.accumY >= stepY) {
              g.accumY -= stepY;
              g.movedVertically = true;
              h.onSoftDrop();
            }
          }
        },
        onPanResponderRelease: (_evt, gs) => {
          const h = handlersRef.current;
          const g = gestureStateRef.current;
          const elapsed = Date.now() - g.startTime;
          const absDx = Math.abs(gs.dx);
          const absDy = Math.abs(gs.dy);

          // Fast downward flick -> Hard Drop
          if (
            gs.dy > 44 &&
            gs.vy > 0.65 &&
            absDy > absDx * 1.5 &&
            !g.movedHorizontally
          ) {
            h.onHardDrop();
            return;
          }

          // Fast upward flick -> Hold piece
          if (
            gs.dy < -42 &&
            gs.vy < -0.5 &&
            absDy > absDx * 1.4 &&
            !g.movedHorizontally
          ) {
            h.onHold();
            return;
          }

          // Clean tap -> Rotate (left third = CCW, right two-thirds = CW)
          if (
            h.settings.tapToRotate &&
            !g.movedHorizontally &&
            !g.movedVertically &&
            absDx < 12 &&
            absDy < 12 &&
            elapsed < 260
          ) {
            if (g.startLocationX < h.boardWidth * 0.34) {
              h.onRotateCCW();
            } else {
              h.onRotateCW();
            }
          }
        },
      }),
    []
  );

  // Build quick lookup maps for active piece and ghost piece cells
  const activeMap = useMemo(() => {
    const map = new Map<string, TetrominoType>();
    if (state.activePiece) {
      for (const [r, c] of getPieceCells(state.activePiece)) {
        map.set(`${r},${c}`, state.activePiece.type);
      }
    }
    return map;
  }, [state.activePiece]);

  const ghostMap = useMemo(() => {
    const map = new Map<string, TetrominoType>();
    if (settings.ghostPiece && state.activePiece && state.status === 'playing') {
      const ghostRow = getGhostRow(state.board, state.activePiece);
      const ghostPiece = { ...state.activePiece, row: ghostRow };
      for (const [r, c] of getPieceCells(ghostPiece)) {
        const key = `${r},${c}`;
        if (!activeMap.has(key)) {
          map.set(key, state.activePiece.type);
        }
      }
    }
    return map;
  }, [settings.ghostPiece, state.activePiece, state.board, state.status, activeMap]);

  const clearingSet = useMemo(
    () => new Set(state.clearingRows),
    [state.clearingRows]
  );

  return (
    <Animated.View
      style={[
        styles.outerFrame,
        {
          width: boardWidth + 6,
          height: boardHeight + 6,
          transform: [{ translateY: bounceAnim }],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <View
        style={[
          styles.boardWell,
          { width: boardWidth, height: boardHeight },
        ]}
      >
        {Array.from({ length: VISIBLE_ROWS }, (_, vr) => {
          const r = vr + BUFFER_ROWS;
          const isClearing = clearingSet.has(r);
          return (
            <View key={r} style={styles.row}>
              {Array.from({ length: BOARD_COLS }, (_, c) => {
                const key = `${r},${c}`;
                const activeType = activeMap.get(key) ?? null;
                const val = activeType ?? state.board[r][c];
                const ghost = val ? null : (ghostMap.get(key) ?? null);
                return (
                  <BoardCell
                    key={c}
                    value={val}
                    ghostType={ghost}
                    isClearing={isClearing}
                    isActive={activeType !== null}
                    size={cellSize}
                  />
                );
              })}
            </View>
          );
        })}

        {/* Floating Action Callout (TETRIS!, T-SPIN!, COMBO!) */}
        {state.callout && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.calloutWrap,
              {
                opacity: calloutOpacity,
                transform: [{ translateY: calloutTranslateY }],
              },
            ]}
          >
            <Text
              style={[
                styles.calloutText,
                {
                  color: state.callout.color,
                  textShadowColor: 'rgba(0,0,0,0.85)',
                },
              ]}
            >
              {state.callout.text}
            </Text>
            {state.callout.subtext ? (
              <Text style={styles.calloutSubtext}>{state.callout.subtext}</Text>
            ) : null}
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerFrame: {
    borderRadius: 14,
    padding: 3,
    backgroundColor: '#161D33',
    borderWidth: 1,
    borderColor: 'rgba(130, 170, 255, 0.24)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.55,
    shadowRadius: 14,
    elevation: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardWell: {
    backgroundColor: '#090D18',
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  row: {
    flexDirection: 'row',
  },
  calloutWrap: {
    position: 'absolute',
    top: '30%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  calloutText: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.4,
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  calloutSubtext: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: '800',
    color: '#E2ECFF',
    letterSpacing: 1.2,
    backgroundColor: 'rgba(9, 13, 24, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
});
