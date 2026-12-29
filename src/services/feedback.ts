import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { GameEventType, GameSettings } from '../game/types';

type SfxName =
  | 'move'
  | 'rotate'
  | 'softDrop'
  | 'hardDrop'
  | 'hold'
  | 'lock'
  | 'lineClear'
  | 'tetris'
  | 'levelUp'
  | 'gameOver';

const SFX_SOURCES: Record<SfxName, number> = {
  move: require('../../assets/sfx/move.wav'),
  rotate: require('../../assets/sfx/rotate.wav'),
  softDrop: require('../../assets/sfx/soft_drop.wav'),
  hardDrop: require('../../assets/sfx/hard_drop.wav'),
  hold: require('../../assets/sfx/hold.wav'),
  lock: require('../../assets/sfx/lock.wav'),
  lineClear: require('../../assets/sfx/line_clear.wav'),
  tetris: require('../../assets/sfx/tetris.wav'),
  levelUp: require('../../assets/sfx/level_up.wav'),
  gameOver: require('../../assets/sfx/game_over.wav'),
};

class FeedbackService {
  private players: Partial<Record<SfxName, AudioPlayer>> = {};
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    try {
      await setAudioModeAsync({
        playsInSilentMode: false,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      });
    } catch {
      // Ignore on unsupported platforms
    }

    const keys = Object.keys(SFX_SOURCES) as SfxName[];
    for (const key of keys) {
      try {
        const player = createAudioPlayer(SFX_SOURCES[key]);
        player.volume = key === 'move' || key === 'softDrop' ? 0.55 : 0.85;
        this.players[key] = player;
      } catch {
        // Gracefully ignore audio initialization failures
      }
    }
  }

  dispose(): void {
    const keys = Object.keys(this.players) as SfxName[];
    for (const key of keys) {
      try {
        this.players[key]?.remove();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.players = {};
    this.initialized = false;
  }

  private playSfx(name: SfxName): void {
    const player = this.players[name];
    if (!player) return;
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // Ignore playback race errors
    }
  }

  private triggerHaptic(event: GameEventType): void {
    if (Platform.OS === 'web') return;
    try {
      switch (event) {
        case 'move':
        case 'softDrop':
          void Haptics.selectionAsync();
          break;
        case 'rotate':
        case 'hold':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'lock':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'hardDrop':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'lineClear':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'tetris':
        case 'tspin':
        case 'perfectClear':
        case 'levelUp':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'gameOver':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
      }
    } catch {
      // Ignore haptic errors on devices without haptic engines
    }
  }

  handleEvents(events: GameEventType[], settings: GameSettings): void {
    if (events.length === 0) return;

    // Pick highest-priority event for sound + haptic so simultaneous events don't clash
    const priority: GameEventType[] = [
      'gameOver',
      'perfectClear',
      'tetris',
      'tspin',
      'levelUp',
      'lineClear',
      'hardDrop',
      'hold',
      'rotate',
      'lock',
      'softDrop',
      'move',
    ];

    const primary = priority.find((e) => events.includes(e));
    if (!primary) return;

    if (settings.haptics) {
      this.triggerHaptic(primary);
    }

    if (settings.sound) {
      if (primary === 'perfectClear' || primary === 'tspin') {
        this.playSfx('tetris');
      } else {
        this.playSfx(primary);
      }
    }
  }
}

export const feedback = new FeedbackService();
