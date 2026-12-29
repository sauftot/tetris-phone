import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PIECE_COLORS, PIECE_SHAPES } from '../game/constants';
import { TetrominoType } from '../game/types';

interface MiniPieceProps {
  type: TetrominoType | null;
  cellSize?: number;
  dimmed?: boolean;
}

export const MiniPiece: React.FC<MiniPieceProps> = React.memo(
  ({ type, cellSize = 13, dimmed = false }) => {
    if (!type) {
      return <View style={{ width: cellSize * 4, height: cellSize * 2 }} />;
    }

    const shape = PIECE_SHAPES[type][0];
    const colors = PIECE_COLORS[type];
    const minRow = Math.min(...shape.map(([r]) => r));
    const maxRow = Math.max(...shape.map(([r]) => r));
    const minCol = Math.min(...shape.map(([, c]) => c));
    const maxCol = Math.max(...shape.map(([, c]) => c));

    const rows = maxRow - minRow + 1;
    const cols = maxCol - minCol + 1;
    const gap = 1.5;

    return (
      <View
        style={[
          styles.container,
          {
            width: cols * (cellSize + gap),
            height: rows * (cellSize + gap),
            opacity: dimmed ? 0.35 : 1,
          },
        ]}
      >
        {shape.map(([r, c], idx) => (
          <View
            key={idx}
            style={{
              position: 'absolute',
              top: (r - minRow) * (cellSize + gap),
              left: (c - minCol) * (cellSize + gap),
              width: cellSize,
              height: cellSize,
              borderRadius: Math.max(2, cellSize * 0.2),
              backgroundColor: colors.fill,
              borderTopWidth: Math.max(1.5, cellSize * 0.16),
              borderLeftWidth: Math.max(1.5, cellSize * 0.16),
              borderBottomWidth: Math.max(1.5, cellSize * 0.16),
              borderRightWidth: Math.max(1.5, cellSize * 0.16),
              borderTopColor: colors.light,
              borderLeftColor: colors.light,
              borderBottomColor: colors.dark,
              borderRightColor: colors.dark,
            }}
          />
        ))}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
});
