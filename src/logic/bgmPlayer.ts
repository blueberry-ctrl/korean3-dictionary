import gameBgmUrl from '../assets/audio/game_bgm.mp3';
import introBgmUrl from '../assets/audio/intro_bgm.mp3';

export type BgmTrack = 'intro' | 'game' | 'none';
type PlayableTrack = Exclude<BgmTrack, 'none'>;

const TRACK_META: Record<PlayableTrack, { url: string; volume: number }> = {
  intro: { url: introBgmUrl, volume: 0.35 },
  game: { url: gameBgmUrl, volume: 0.28 },
};

const audioCache: Partial<Record<PlayableTrack, HTMLAudioElement>> = {};
let currentTrack: BgmTrack = 'none';
let desiredTrack: BgmTrack = 'none';
let desiredEnabled = true;
let unlockListenersBound = false;

function getOrCreateAudio(track: PlayableTrack): HTMLAudioElement {
  const cached = audioCache[track];
  if (cached) return cached;

  const { url, volume } = TRACK_META[track];
  const audio = new Audio(url);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = volume;
  audioCache[track] = audio;
  return audio;
}

function unbindUnlockListeners(): void {
  if (!unlockListenersBound || typeof window === 'undefined') return;
  if (typeof window.removeEventListener === 'function') {
    window.removeEventListener('pointerdown', handleFirstUserGesture);
    window.removeEventListener('keydown', handleFirstUserGesture);
  }
  unlockListenersBound = false;
}

function handleFirstUserGesture(): void {
  unbindUnlockListeners();
  syncBgm(desiredTrack, desiredEnabled);
}

function bindUnlockListeners(): void {
  if (unlockListenersBound || typeof window === 'undefined') return;
  if (typeof window.addEventListener !== 'function') return;
  unlockListenersBound = true;
  window.addEventListener('pointerdown', handleFirstUserGesture, { once: true });
  window.addEventListener('keydown', handleFirstUserGesture, { once: true });
}

/**
 * 화면 상태와 음소거 여부에 맞춰 인트로/게임 배경음악을 부드럽게 전환합니다.
 */
export function syncBgm(track: BgmTrack, enabled: boolean): void {
  desiredTrack = track;
  desiredEnabled = enabled;

  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return;
  }

  if (!enabled || track === 'none') {
    unbindUnlockListeners();
    for (const key of ['intro', 'game'] as const) {
      const audio = audioCache[key];
      if (!audio) continue;
      audio.pause();
      if (track === 'none') {
        audio.currentTime = 0;
      }
    }
    if (track === 'none') {
      currentTrack = 'none';
    }
    return;
  }

  const otherTrack: PlayableTrack = track === 'intro' ? 'game' : 'intro';
  const otherAudio = audioCache[otherTrack];
  if (otherAudio) {
    otherAudio.pause();
    otherAudio.currentTime = 0;
  }

  const targetAudio = getOrCreateAudio(track);
  targetAudio.loop = true;
  targetAudio.volume = TRACK_META[track].volume;

  const isSwitchingTrack = currentTrack !== track;
  if (isSwitchingTrack) {
    targetAudio.currentTime = 0;
    currentTrack = track;
  }

  if (!isSwitchingTrack && !targetAudio.paused) {
    return;
  }

  try {
    const playResult = targetAudio.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch(() => {
        bindUnlockListeners();
      });
    }
  } catch {
    bindUnlockListeners();
  }
}

export function stopAllBgm(): void {
  syncBgm('none', false);
}

export function __resetBgmForTest(): void {
  stopAllBgm();
  delete audioCache.intro;
  delete audioCache.game;
  currentTrack = 'none';
  desiredTrack = 'none';
  desiredEnabled = true;
  unbindUnlockListeners();
}
