import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from './constants';
import { GameSettings, HighScoreEntry } from './types';

const SETTINGS_KEY = '@tetris_phone/settings_v1';
const SCORES_KEY = '@tetris_phone/high_scores_v1';
const MAX_SCORES = 5;

export async function loadSettings(): Promise<GameSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: GameSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors gracefully
  }
}

export async function loadHighScores(): Promise<HighScoreEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_SCORES);
  } catch {
    return [];
  }
}

export async function recordHighScore(
  score: number,
  level: number,
  lines: number
): Promise<{ scores: HighScoreEntry[]; isNewBest: boolean }> {
  const existing = await loadHighScores();
  if (score <= 0) {
    return { scores: existing, isNewBest: false };
  }
  const previousBest = existing[0]?.score ?? 0;
  const entry: HighScoreEntry = {
    score,
    level,
    lines,
    date: new Date().toISOString().slice(0, 10),
  };
  const updated = [...existing, entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SCORES);
  try {
    await AsyncStorage.setItem(SCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return {
    scores: updated,
    isNewBest: score > previousBest,
  };
}
