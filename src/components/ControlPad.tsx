import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface ControlPadProps {
  leftHanded: boolean;
  canHold: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onRotateCW: () => void;
  onRotateCCW: () => void;
  onHold: () => void;
}

interface RepeatButtonProps {
  label: string;
  sublabel?: string;
  onTrigger: () => void;
  repeatDelayMs?: number;
  repeatIntervalMs?: number;
  accent?: 'cyan' | 'purple' | 'amber' | 'neutral';
  disabled?: boolean;
  wide?: boolean;
  tall?: boolean;
}

const RepeatButton: React.FC<RepeatButtonProps> = ({
  label,
  sublabel,
  onTrigger,
  repeatDelayMs,
  repeatIntervalMs,
  accent = 'neutral',
  disabled = false,
  wide = false,
  tall = false,
}) => {
  const triggerRef = useRef(onTrigger);
  triggerRef.current = onTrigger;

  const delayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopRepeat = () => {
    if (delayTimer.current) {
      clearTimeout(delayTimer.current);
      delayTimer.current = null;
    }
    if (intervalTimer.current) {
      clearInterval(intervalTimer.current);
      intervalTimer.current = null;
    }
  };

  useEffect(() => stopRepeat, []);

  const handlePressIn = () => {
    if (disabled) return;
    triggerRef.current();
    if (repeatDelayMs !== undefined && repeatIntervalMs !== undefined) {
      stopRepeat();
      delayTimer.current = setTimeout(() => {
        intervalTimer.current = setInterval(() => {
          triggerRef.current();
        }, repeatIntervalMs);
      }, repeatDelayMs);
    }
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={stopRepeat}
      onTouchCancel={stopRepeat}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        accent === 'cyan' && styles.btnCyan,
        accent === 'purple' && styles.btnPurple,
        accent === 'amber' && styles.btnAmber,
        wide && styles.btnWide,
        tall && styles.btnTall,
        disabled && styles.btnDisabled,
        pressed && !disabled && styles.btnPressed,
      ]}
    >
      <Text
        style={[
          styles.btnLabel,
          accent === 'cyan' && styles.btnLabelCyan,
          accent === 'purple' && styles.btnLabelPurple,
          accent === 'amber' && styles.btnLabelAmber,
        ]}
      >
        {label}
      </Text>
      {sublabel ? <Text style={styles.btnSublabel}>{sublabel}</Text> : null}
    </Pressable>
  );
};

export const ControlPad: React.FC<ControlPadProps> = ({
  leftHanded,
  canHold,
  onMoveLeft,
  onMoveRight,
  onSoftDrop,
  onHardDrop,
  onRotateCW,
  onRotateCCW,
  onHold,
}) => {
  const movementCluster = (
    <View style={styles.cluster}>
      <View style={styles.row}>
        <RepeatButton
          label="◀"
          onTrigger={onMoveLeft}
          repeatDelayMs={140}
          repeatIntervalMs={40}
        />
        <RepeatButton
          label="▼"
          sublabel="SOFT"
          onTrigger={onSoftDrop}
          repeatDelayMs={90}
          repeatIntervalMs={45}
        />
        <RepeatButton
          label="▶"
          onTrigger={onMoveRight}
          repeatDelayMs={140}
          repeatIntervalMs={40}
        />
      </View>
      <View style={styles.row}>
        <RepeatButton
          label="⤓ DROP"
          onTrigger={onHardDrop}
          accent="cyan"
          wide
        />
      </View>
    </View>
  );

  const actionCluster = (
    <View style={styles.cluster}>
      <View style={styles.row}>
        <RepeatButton
          label="↺"
          sublabel="CCW"
          onTrigger={onRotateCCW}
          accent="purple"
        />
        <RepeatButton
          label="↻"
          sublabel="CW"
          onTrigger={onRotateCW}
          accent="purple"
        />
      </View>
      <View style={styles.row}>
        <RepeatButton
          label="⇄ HOLD"
          onTrigger={onHold}
          accent="amber"
          disabled={!canHold}
          wide
        />
      </View>
    </View>
  );

  return (
    <View style={styles.padContainer}>
      {leftHanded ? (
        <>
          {actionCluster}
          {movementCluster}
        </>
      ) : (
        <>
          {movementCluster}
          {actionCluster}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  padContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 4,
    gap: 10,
  },
  cluster: {
    gap: 7,
    alignItems: 'stretch',
  },
  row: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
  },
  btn: {
    minWidth: 54,
    height: 48,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#151C32',
    borderWidth: 1,
    borderColor: 'rgba(148, 184, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 4,
  },
  btnCyan: {
    backgroundColor: 'rgba(0, 216, 245, 0.16)',
    borderColor: 'rgba(0, 216, 245, 0.5)',
  },
  btnPurple: {
    backgroundColor: 'rgba(181, 75, 255, 0.16)',
    borderColor: 'rgba(181, 75, 255, 0.45)',
  },
  btnAmber: {
    backgroundColor: 'rgba(255, 138, 31, 0.15)',
    borderColor: 'rgba(255, 138, 31, 0.42)',
  },
  btnWide: {
    flex: 1,
    minWidth: 116,
    height: 42,
  },
  btnTall: {
    height: 54,
  },
  btnDisabled: {
    opacity: 0.38,
  },
  btnPressed: {
    transform: [{ scale: 0.94 }],
    backgroundColor: '#243154',
  },
  btnLabel: {
    color: '#EAF1FF',
    fontSize: 18,
    fontWeight: '800',
  },
  btnLabelCyan: {
    color: '#7CF2FF',
    fontSize: 14,
    letterSpacing: 1,
  },
  btnLabelPurple: {
    color: '#E7B8FF',
    fontSize: 20,
  },
  btnLabelAmber: {
    color: '#FFC88A',
    fontSize: 13,
    letterSpacing: 1,
  },
  btnSublabel: {
    color: 'rgba(218, 232, 255, 0.6)',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: -2,
  },
});
