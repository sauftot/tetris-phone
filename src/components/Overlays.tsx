import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { MAX_START_LEVEL, PIECE_COLORS } from '../game/constants';
import { GameSettings, GameState, HighScoreEntry } from '../game/types';

interface StartOverlayProps {
  bestScore: number;
  highScores: HighScoreEntry[];
  startLevel: number;
  onChangeStartLevel: (level: number) => void;
  onStart: () => void;
  onOpenSettings: () => void;
}

const LOGO_LETTERS: { char: string; color: string }[] = [
  { char: 'T', color: PIECE_COLORS.Z.fill },
  { char: 'E', color: PIECE_COLORS.L.fill },
  { char: 'T', color: PIECE_COLORS.O.fill },
  { char: 'R', color: PIECE_COLORS.S.fill },
  { char: 'I', color: PIECE_COLORS.I.fill },
  { char: 'S', color: PIECE_COLORS.T.fill },
];

export const StartOverlay: React.FC<StartOverlayProps> = ({
  bestScore,
  highScores,
  startLevel,
  onChangeStartLevel,
  onStart,
  onOpenSettings,
}) => {
  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <View style={styles.logoRow}>
          {LOGO_LETTERS.map((item, i) => (
            <View
              key={i}
              style={[
                styles.logoTile,
                {
                  backgroundColor: item.color,
                  shadowColor: item.color,
                },
              ]}
            >
              <Text style={styles.logoLetter}>{item.char}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.subtitle}>SRS EDITION · TOUCH & TAPTIC</Text>

        {bestScore > 0 && (
          <View style={styles.bestPill}>
            <Text style={styles.bestLabel}>BEST SCORE</Text>
            <Text style={styles.bestValue}>{bestScore.toLocaleString()}</Text>
          </View>
        )}

        <View style={styles.levelPicker}>
          <Text style={styles.pickerLabel}>START LEVEL</Text>
          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => onChangeStartLevel(Math.max(1, startLevel - 1))}
              style={({ pressed }) => [
                styles.stepperBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.stepperBtnText}>−</Text>
            </Pressable>
            <Text style={styles.stepperValue}>{startLevel}</Text>
            <Pressable
              onPress={() =>
                onChangeStartLevel(Math.min(MAX_START_LEVEL, startLevel + 1))
              }
              style={({ pressed }) => [
                styles.stepperBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.stepperBtnText}>+</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={onStart}
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryBtnText}>PLAY</Text>
        </Pressable>

        <Pressable
          onPress={onOpenSettings}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryBtnText}>SETTINGS & CONTROLS</Text>
        </Pressable>

        {highScores.length > 0 && (
          <View style={styles.scoresBox}>
            <Text style={styles.scoresHeader}>TOP RUNS</Text>
            {highScores.slice(0, 3).map((entry, idx) => (
              <View key={idx} style={styles.scoreRow}>
                <Text style={styles.scoreRank}>#{idx + 1}</Text>
                <Text style={styles.scoreNum}>
                  {entry.score.toLocaleString()}
                </Text>
                <Text style={styles.scoreMeta}>
                  LV {entry.level} · {entry.lines}L
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.hintsRow}>
          <Text style={styles.hintText}>
            Drag: Move · Tap: Rotate · Flick ↓: Drop · Swipe ↑: Hold
          </Text>
        </View>
      </View>
    </View>
  );
};

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  onResume,
  onRestart,
  onOpenSettings,
}) => (
  <View style={styles.backdrop}>
    <View style={styles.card}>
      <Text style={styles.modalTitle}>PAUSED</Text>

      <Pressable
        onPress={onResume}
        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
      >
        <Text style={styles.primaryBtnText}>RESUME</Text>
      </Pressable>

      <Pressable
        onPress={onRestart}
        style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
      >
        <Text style={styles.secondaryBtnText}>RESTART</Text>
      </Pressable>

      <Pressable
        onPress={onOpenSettings}
        style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
      >
        <Text style={styles.secondaryBtnText}>SETTINGS</Text>
      </Pressable>

      <View style={styles.gestureGuide}>
        <Text style={styles.guideTitle}>TOUCH GESTURES</Text>
        <Text style={styles.guideLine}>• Drag Left / Right → Slide piece</Text>
        <Text style={styles.guideLine}>
          • Tap Right / Left → Rotate CW / CCW
        </Text>
        <Text style={styles.guideLine}>• Drag Down → Soft Drop</Text>
        <Text style={styles.guideLine}>• Quick Flick Down → Hard Drop</Text>
        <Text style={styles.guideLine}>• Quick Swipe Up → Hold Piece</Text>
      </View>
    </View>
  </View>
);

interface GameOverOverlayProps {
  state: GameState;
  bestScore: number;
  isNewBest: boolean;
  onPlayAgain: () => void;
  onHome: () => void;
}

export const GameOverOverlay: React.FC<GameOverOverlayProps> = ({
  state,
  bestScore,
  isNewBest,
  onPlayAgain,
  onHome,
}) => (
  <View style={styles.backdrop}>
    <View style={styles.card}>
      <Text style={styles.gameOverTitle}>GAME OVER</Text>
      {isNewBest && (
        <View style={styles.newBestBadge}>
          <Text style={styles.newBestText}>★ NEW HIGH SCORE ★</Text>
        </View>
      )}

      <Text style={styles.finalScore}>{state.score.toLocaleString()}</Text>
      <Text style={styles.finalBest}>
        BEST: {Math.max(bestScore, state.score).toLocaleString()}
      </Text>

      <View style={styles.statsGrid}>
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>LEVEL</Text>
          <Text style={styles.statVal}>{state.level}</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>LINES</Text>
          <Text style={styles.statVal}>{state.lines}</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>TETRISES</Text>
          <Text style={styles.statVal}>{state.tetrises}</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>T-SPINS</Text>
          <Text style={styles.statVal}>{state.tSpins}</Text>
        </View>
      </View>

      <Pressable
        onPress={onPlayAgain}
        style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
      >
        <Text style={styles.primaryBtnText}>PLAY AGAIN</Text>
      </Pressable>

      <Pressable
        onPress={onHome}
        style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
      >
        <Text style={styles.secondaryBtnText}>TITLE SCREEN</Text>
      </Pressable>
    </View>
  </View>
);

interface SettingsModalProps {
  visible: boolean;
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  settings,
  onUpdate,
  onClose,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onClose}
  >
    <View style={styles.backdrop}>
      <View style={[styles.card, styles.settingsCard]}>
        <Text style={styles.modalTitle}>SETTINGS</Text>

        <ScrollView
          style={styles.settingsScroll}
          showsVerticalScrollIndicator={false}
        >
          <SettingToggle
            label="Haptic Feedback"
            description="Taptic Engine ticks & drop impact"
            value={settings.haptics}
            onChange={(v) => onUpdate({ haptics: v })}
          />
          <SettingToggle
            label="Sound Effects"
            description="Synthesized game audio (respects silent switch)"
            value={settings.sound}
            onChange={(v) => onUpdate({ sound: v })}
          />
          <SettingToggle
            label="Ghost Piece"
            description="Preview exact landing shadow"
            value={settings.ghostPiece}
            onChange={(v) => onUpdate({ ghostPiece: v })}
          />
          <SettingToggle
            label="On-Screen Control Pad"
            description="Ergonomic thumb buttons with DAS/ARR"
            value={settings.showControls}
            onChange={(v) => onUpdate({ showControls: v })}
          />
          <SettingToggle
            label="Tap Board to Rotate"
            description="Tap left third for CCW, right side for CW"
            value={settings.tapToRotate}
            onChange={(v) => onUpdate({ tapToRotate: v })}
          />
          <SettingToggle
            label="Left-Handed Controls"
            description="Swap rotate & movement clusters"
            value={settings.leftHanded}
            onChange={(v) => onUpdate({ leftHanded: v })}
          />

          <View style={styles.settingRowVertical}>
            <Text style={styles.settingLabel}>Touch Drag Sensitivity</Text>
            <View style={styles.segmentRow}>
              {(
                [
                  [1, 'Relaxed'],
                  [2, 'Balanced'],
                  [3, 'Snappy'],
                ] as const
              ).map(([val, label]) => (
                <Pressable
                  key={val}
                  onPress={() => onUpdate({ sensitivity: val })}
                  style={[
                    styles.segmentBtn,
                    settings.sensitivity === val && styles.segmentBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      settings.sensitivity === val && styles.segmentTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>

        <Pressable
          onPress={onClose}
          style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
        >
          <Text style={styles.primaryBtnText}>DONE</Text>
        </Pressable>
      </View>
    </View>
  </Modal>
);

const SettingToggle: React.FC<{
  label: string;
  description: string;
  value: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, description, value, onChange }) => (
  <View style={styles.settingRow}>
    <View style={styles.settingInfo}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Text style={styles.settingDesc}>{description}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ false: '#232D4B', true: '#00B8D4' }}
      thumbColor={value ? '#FFFFFF' : '#95A5C6'}
    />
  </View>
);

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(5, 8, 16, 0.84)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    zIndex: 50,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#101628',
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(130, 170, 255, 0.25)',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 16,
  },
  settingsCard: {
    maxHeight: '85%',
  },
  settingsScroll: {
    width: '100%',
    marginBottom: 14,
  },
  logoRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  logoTile: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopColor: 'rgba(255,255,255,0.45)',
    borderLeftColor: 'rgba(255,255,255,0.45)',
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomColor: 'rgba(0,0,0,0.35)',
    borderRightColor: 'rgba(0,0,0,0.35)',
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  logoLetter: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  subtitle: {
    color: '#8EA2CC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 16,
  },
  bestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 212, 38, 0.12)',
    borderColor: 'rgba(255, 212, 38, 0.35)',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    marginBottom: 14,
  },
  bestLabel: {
    color: '#FFD426',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  bestValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  levelPicker: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#161F38',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 16,
  },
  pickerLabel: {
    color: '#B5C5E8',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#233056',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 22,
  },
  stepperValue: {
    color: '#00D8F5',
    fontSize: 18,
    fontWeight: '900',
    minWidth: 26,
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 50,
    borderRadius: 14,
    backgroundColor: '#00C4E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#00D8F5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryBtnText: {
    color: '#06101D',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    backgroundColor: '#192340',
    borderWidth: 1,
    borderColor: 'rgba(148, 184, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  secondaryBtnText: {
    color: '#D4E2FF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  scoresBox: {
    width: '100%',
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  scoresHeader: {
    color: '#7B90BD',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 6,
    textAlign: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  scoreRank: {
    color: '#FFD426',
    fontSize: 12,
    fontWeight: '800',
    width: 28,
  },
  scoreNum: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  scoreMeta: {
    color: '#8EA2CC',
    fontSize: 11,
    fontWeight: '600',
  },
  hintsRow: {
    marginTop: 10,
  },
  hintText: {
    color: '#6E82AE',
    fontSize: 10,
    textAlign: 'center',
    fontWeight: '600',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 16,
  },
  gestureGuide: {
    width: '100%',
    marginTop: 6,
    backgroundColor: '#151E36',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  guideTitle: {
    color: '#7CF2FF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 4,
  },
  guideLine: {
    color: '#B8C8E8',
    fontSize: 12,
    fontWeight: '600',
  },
  gameOverTitle: {
    color: '#FF5C77',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 8,
  },
  newBestBadge: {
    backgroundColor: 'rgba(255, 212, 38, 0.18)',
    borderWidth: 1,
    borderColor: '#FFD426',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginBottom: 8,
  },
  newBestText: {
    color: '#FFD426',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  finalScore: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 1,
  },
  finalBest: {
    color: '#8EA2CC',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    width: '100%',
    marginBottom: 18,
  },
  statCell: {
    width: '48%',
    backgroundColor: '#161F38',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statLabel: {
    color: '#7B90BD',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  statVal: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  settingRowVertical: {
    paddingVertical: 12,
  },
  settingInfo: {
    flex: 1,
    paddingRight: 12,
  },
  settingLabel: {
    color: '#EEF4FF',
    fontSize: 14,
    fontWeight: '700',
  },
  settingDesc: {
    color: '#7E93BE',
    fontSize: 11,
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#18223C',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentBtnActive: {
    backgroundColor: 'rgba(0, 216, 245, 0.18)',
    borderColor: '#00D8F5',
  },
  segmentText: {
    color: '#9CB0D9',
    fontSize: 12,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#7CF2FF',
    fontWeight: '800',
  },
});
