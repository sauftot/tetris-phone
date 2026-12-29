import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { ControlPad } from './src/components/ControlPad';
import { MiniPiece } from './src/components/MiniPiece';
import {
  GameOverOverlay,
  PauseOverlay,
  SettingsModal,
  StartOverlay,
} from './src/components/Overlays';
import { TetrisBoard } from './src/components/TetrisBoard';
import {
  BOARD_COLS,
  DEFAULT_SETTINGS,
  VISIBLE_ROWS,
} from './src/game/constants';
import {
  createInitialState,
  hardDrop,
  holdCurrentPiece,
  movePiece,
  rotatePiece,
  startGame,
  tickGame,
  togglePause,
} from './src/game/engine';
import {
  loadHighScores,
  loadSettings,
  recordHighScore,
  saveSettings,
} from './src/game/storage';
import {
  EngineResult,
  GameSettings,
  GameState,
  HighScoreEntry,
} from './src/game/types';
import { feedback } from './src/services/feedback';

function TetrisScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [isNewBest, setIsNewBest] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState(DEFAULT_SETTINGS.startLevel)
  );

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const recordedGameOverRef = useRef(false);

  // Initialize persisted settings, scores, and audio engine
  useEffect(() => {
    void feedback.init();
    void (async () => {
      const [loadedSettings, loadedScores] = await Promise.all([
        loadSettings(),
        loadHighScores(),
      ]);
      setSettings(loadedSettings);
      setHighScores(loadedScores);
      setGameState((prev) =>
        prev.status === 'idle'
          ? createInitialState(loadedSettings.startLevel)
          : prev
      );
    })();
    return () => {
      feedback.dispose();
    };
  }, []);

  // Auto-pause if app moves to background (crucial for iPhone calls/app switching)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active' && stateRef.current.status === 'playing') {
        setGameState((prev) => togglePause(prev));
      }
    });
    return () => sub.remove();
  }, []);

  // Record high score when entering Game Over
  useEffect(() => {
    if (gameState.status === 'gameover' && !recordedGameOverRef.current) {
      recordedGameOverRef.current = true;
      void recordHighScore(
        gameState.score,
        gameState.level,
        gameState.lines
      ).then(({ scores, isNewBest: newBest }) => {
        setHighScores(scores);
        setIsNewBest(newBest);
      });
    } else if (gameState.status === 'playing') {
      recordedGameOverRef.current = false;
      setIsNewBest(false);
    }
  }, [gameState.status, gameState.score, gameState.level, gameState.lines]);

  const applyEngineResult = useCallback((result: EngineResult) => {
    if (result.state !== stateRef.current) {
      stateRef.current = result.state;
      setGameState(result.state);
    }
    if (result.events.length > 0) {
      feedback.handleEvents(result.events, settingsRef.current);
    }
  }, []);

  // Main 60fps/120fps requestAnimationFrame game loop
  useEffect(() => {
    if (gameState.status !== 'playing') return;
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      const res = tickGame(stateRef.current, dt);
      applyEngineResult(res);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [gameState.status, applyEngineResult]);

  // Actions
  const handleStart = useCallback(() => {
    setIsNewBest(false);
    const res = startGame(settingsRef.current.startLevel);
    applyEngineResult(res);
  }, [applyEngineResult]);

  const handleHome = useCallback(() => {
    setGameState(createInitialState(settingsRef.current.startLevel));
  }, []);

  const handlePauseToggle = useCallback(() => {
    setGameState((prev) => togglePause(prev));
  }, []);

  const handleMoveLeft = useCallback(() => {
    applyEngineResult(movePiece(stateRef.current, -1, 0));
  }, [applyEngineResult]);

  const handleMoveRight = useCallback(() => {
    applyEngineResult(movePiece(stateRef.current, 1, 0));
  }, [applyEngineResult]);

  const handleSoftDrop = useCallback(() => {
    applyEngineResult(movePiece(stateRef.current, 0, 1, true));
  }, [applyEngineResult]);

  const handleHardDrop = useCallback(() => {
    applyEngineResult(hardDrop(stateRef.current));
  }, [applyEngineResult]);

  const handleRotateCW = useCallback(() => {
    applyEngineResult(rotatePiece(stateRef.current, 1));
  }, [applyEngineResult]);

  const handleRotateCCW = useCallback(() => {
    applyEngineResult(rotatePiece(stateRef.current, -1));
  }, [applyEngineResult]);

  const handleHold = useCallback(() => {
    applyEngineResult(holdCurrentPiece(stateRef.current));
  }, [applyEngineResult]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  // Keyboard support (great for Web preview & Android Emulator testing)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.status !== 'playing') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          if (stateRef.current.status === 'paused') handlePauseToggle();
        }
        return;
      }
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
          e.preventDefault();
          handleMoveLeft();
          break;
        case 'ArrowRight':
        case 'd':
          e.preventDefault();
          handleMoveRight();
          break;
        case 'ArrowDown':
        case 's':
          e.preventDefault();
          handleSoftDrop();
          break;
        case 'ArrowUp':
        case 'x':
          e.preventDefault();
          handleRotateCW();
          break;
        case 'z':
          e.preventDefault();
          handleRotateCCW();
          break;
        case ' ':
          e.preventDefault();
          handleHardDrop();
          break;
        case 'c':
        case 'Shift':
          e.preventDefault();
          handleHold();
          break;
        case 'p':
        case 'P':
        case 'Escape':
          e.preventDefault();
          handlePauseToggle();
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleMoveLeft,
    handleMoveRight,
    handleSoftDrop,
    handleRotateCW,
    handleRotateCCW,
    handleHardDrop,
    handleHold,
    handlePauseToggle,
  ]);

  // Responsive layout math tuned for iPhone SE -> iPhone 16 Pro Max & Android phones
  const safeHeight = height - insets.top - insets.bottom;
  const topBarHeight = 52;
  const controlPadHeight = settings.showControls ? 114 : 18;
  const verticalBudget = Math.max(320, safeHeight - topBarHeight - controlPadHeight - 16);

  // Side rails for Hold (left) and Next 3 (right)
  const sideRailWidth = width >= 390 ? 74 : 62;
  const horizontalBudget = Math.max(180, width - sideRailWidth * 2 - 24);

  const cellSize = Math.max(
    14,
    Math.min(
      34,
      Math.floor(
        Math.min(horizontalBudget / BOARD_COLS, verticalBudget / VISIBLE_ROWS)
      )
    )
  );

  const bestScore = highScores[0]?.score ?? 0;
  const miniCell = cellSize >= 24 ? 12 : 10;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="light" />

      {/* Top HUD Bar */}
      <View style={styles.topBar}>
        <View style={styles.scoreBlock}>
          <Text style={styles.hudLabel}>SCORE</Text>
          <Text style={styles.hudScore} numberOfLines={1}>
            {gameState.score.toLocaleString()}
          </Text>
        </View>

        <View style={styles.metaPills}>
          <View style={styles.metaPill}>
            <Text style={styles.hudLabel}>LVL</Text>
            <Text style={styles.hudValCyan}>{gameState.level}</Text>
          </View>
          <View style={styles.metaPill}>
            <Text style={styles.hudLabel}>LINES</Text>
            <Text style={styles.hudVal}>{gameState.lines}</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => updateSettings({ sound: !settings.sound })}
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            accessibilityLabel="Toggle sound"
          >
            <Text style={styles.iconBtnText}>{settings.sound ? '🔊' : '🔇'}</Text>
          </Pressable>
          <Pressable
            onPress={
              gameState.status === 'playing' || gameState.status === 'paused'
                ? handlePauseToggle
                : () => setSettingsOpen(true)
            }
            style={({ pressed }) => [
              styles.iconBtn,
              pressed && styles.iconBtnPressed,
            ]}
            accessibilityLabel="Pause or Settings"
          >
            <Text style={styles.iconBtnText}>
              {gameState.status === 'playing' ? '❚❚' : '⚙'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Main Playfield + Side Rails */}
      <View style={styles.arena}>
        {/* Left Rail: HOLD + Best / Combo */}
        <View style={[styles.sideRail, { width: sideRailWidth }]}>
          <Pressable
            onPress={handleHold}
            style={({ pressed }) => [
              styles.panelBox,
              !gameState.canHold && styles.panelDimmed,
              pressed && styles.panelPressed,
            ]}
          >
            <Text style={styles.panelTitle}>HOLD</Text>
            <View style={styles.previewSlot}>
              <MiniPiece
                type={gameState.holdPiece}
                cellSize={miniCell}
                dimmed={!gameState.canHold}
              />
            </View>
          </Pressable>

          <View style={styles.sideStatBox}>
            <Text style={styles.panelTitle}>BEST</Text>
            <Text style={styles.sideStatNum} numberOfLines={1} adjustsFontSizeToFit>
              {Math.max(bestScore, gameState.score).toLocaleString()}
            </Text>
          </View>

          {gameState.backToBack && (
            <View style={styles.b2bBadge}>
              <Text style={styles.b2bText}>B2B</Text>
            </View>
          )}
          {gameState.combo >= 1 && (
            <View style={styles.comboBadge}>
              <Text style={styles.comboText}>×{gameState.combo + 1}</Text>
            </View>
          )}
        </View>

        {/* Center 10x20 Playfield */}
        <TetrisBoard
          state={gameState}
          cellSize={cellSize}
          settings={settings}
          onMoveLeft={handleMoveLeft}
          onMoveRight={handleMoveRight}
          onSoftDrop={handleSoftDrop}
          onHardDrop={handleHardDrop}
          onRotateCW={handleRotateCW}
          onRotateCCW={handleRotateCCW}
          onHold={handleHold}
        />

        {/* Right Rail: NEXT 3 Queue */}
        <View style={[styles.sideRail, { width: sideRailWidth }]}>
          <View style={[styles.panelBox, styles.nextPanel]}>
            <Text style={styles.panelTitle}>NEXT</Text>
            <View style={styles.nextQueue}>
              {gameState.queue.slice(0, 3).map((pieceType, idx) => (
                <View
                  key={`${idx}-${pieceType}`}
                  style={[
                    styles.nextSlot,
                    idx === 0 && styles.nextSlotFirst,
                  ]}
                >
                  <MiniPiece
                    type={pieceType}
                    cellSize={idx === 0 ? miniCell : Math.max(8, miniCell - 2)}
                  />
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Bottom Ergonomic Control Pad */}
      {settings.showControls && (
        <ControlPad
          leftHanded={settings.leftHanded}
          canHold={gameState.canHold}
          onMoveLeft={handleMoveLeft}
          onMoveRight={handleMoveRight}
          onSoftDrop={handleSoftDrop}
          onHardDrop={handleHardDrop}
          onRotateCW={handleRotateCW}
          onRotateCCW={handleRotateCCW}
          onHold={handleHold}
        />
      )}

      {/* Overlays */}
      {gameState.status === 'idle' && (
        <StartOverlay
          bestScore={bestScore}
          highScores={highScores}
          startLevel={settings.startLevel}
          onChangeStartLevel={(lvl) => updateSettings({ startLevel: lvl })}
          onStart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {gameState.status === 'paused' && (
        <PauseOverlay
          onResume={handlePauseToggle}
          onRestart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {gameState.status === 'gameover' && (
        <GameOverOverlay
          state={gameState}
          bestScore={bestScore}
          isNewBest={isNewBest}
          onPlayAgain={handleStart}
          onHome={handleHome}
        />
      )}

      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <TetrisScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#070A12',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 6,
  },
  scoreBlock: {
    minWidth: 108,
  },
  hudLabel: {
    color: '#6F84B0',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  hudScore: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  metaPills: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#101628',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(130, 170, 255, 0.16)',
  },
  metaPill: {
    alignItems: 'center',
  },
  hudVal: {
    color: '#EAF1FF',
    fontSize: 15,
    fontWeight: '900',
  },
  hudValCyan: {
    color: '#00D8F5',
    fontSize: 15,
    fontWeight: '900',
  },
  topActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#12192E',
    borderWidth: 1,
    borderColor: 'rgba(148, 184, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    backgroundColor: '#222F52',
    transform: [{ scale: 0.94 }],
  },
  iconBtnText: {
    color: '#E5EEFF',
    fontSize: 14,
    fontWeight: '800',
  },
  arena: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  sideRail: {
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    paddingTop: 4,
  },
  panelBox: {
    width: '100%',
    backgroundColor: '#101628',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(130, 170, 255, 0.2)',
  },
  panelDimmed: {
    borderColor: 'rgba(130, 170, 255, 0.08)',
  },
  panelPressed: {
    backgroundColor: '#1A2442',
  },
  panelTitle: {
    color: '#7389B8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 6,
  },
  previewSlot: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextPanel: {
    paddingBottom: 10,
  },
  nextQueue: {
    alignItems: 'center',
    gap: 10,
  },
  nextSlot: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextSlotFirst: {
    height: 44,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
    width: '85%',
  },
  sideStatBox: {
    width: '100%',
    backgroundColor: '#101628',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(130, 170, 255, 0.14)',
  },
  sideStatNum: {
    color: '#FFD426',
    fontSize: 12,
    fontWeight: '900',
  },
  b2bBadge: {
    width: '100%',
    backgroundColor: 'rgba(181, 75, 255, 0.2)',
    borderColor: '#B54BFF',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  b2bText: {
    color: '#E5B3FF',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  comboBadge: {
    width: '100%',
    backgroundColor: 'rgba(255, 138, 31, 0.2)',
    borderColor: '#FF8A1F',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  comboText: {
    color: '#FFC485',
    fontSize: 11,
    fontWeight: '900',
  },
});
