let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  delaySec = 0,
  volume = 0.12,
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startAt = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startAt);

  const safeVolume = Math.max(0.002, volume);
  gain.gain.setValueAtTime(0.001, startAt);
  gain.gain.exponentialRampToValueAtTime(safeVolume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.02);
}

/**
 * 재료가 버거 위에 착! 올라가는 경쾌한 톡/퐁 효과음
 */
export function playTapSound(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, now);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.075);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.14, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

export function playRemoveSound(enabled: boolean) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.09);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.1, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.11);
}

/**
 * 카운터 호출 벨 띵동! + 성공 멜로디
 */
export function playSuccessSound(enabled: boolean) {
  if (!enabled) return;
  playTone(1318.5, 0.22, 'sine', 0, 0.11);
  playTone(1975.5, 0.25, 'sine', 0.02, 0.06);
  playTone(659.25, 0.12, 'triangle', 0.14, 0.11);
  playTone(783.99, 0.14, 'triangle', 0.23, 0.12);
  playTone(1046.5, 0.3, 'triangle', 0.33, 0.13);
}

export function playWrongSound(enabled: boolean) {
  if (!enabled) return;
  playTone(310, 0.14, 'sine', 0, 0.1);
  playTone(245, 0.22, 'sine', 0.11, 0.1);
}

export function playStageClearSound(enabled: boolean) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, idx === notes.length - 1 ? 0.35 : 0.12, 'triangle', idx * 0.1, 0.13);
  });
}

export function playColaTickSound(enabled: boolean, percent: number) {
  if (!enabled) return;
  const freq = 320 + Math.min(percent, 100) * 4.5;
  playTone(freq, 0.055, 'sine', 0, 0.05);
}

/**
 * 마감 30초 전 맑은 매장 종소리 (땡! 땡! 땡~)
 */
export function playClosingBellSound(enabled: boolean) {
  if (!enabled) return;
  const strikeTimes = [0, 0.24, 0.48];
  strikeTimes.forEach((delay, idx) => {
    const dur = idx === strikeTimes.length - 1 ? 0.55 : 0.22;
    playTone(1174.66, dur, 'sine', delay, 0.14); // D6
    playTone(1760.0, dur * 0.85, 'sine', delay + 0.01, 0.07); // A6 배음
    playTone(2349.32, dur * 0.6, 'triangle', delay + 0.015, 0.04); // D7 배음
  });
}

/**
 * 감자튀김 튀기기 시작 효과음
 */
export function playFryStartSound(enabled: boolean) {
  if (!enabled) return;
  playTone(440, 0.08, 'triangle', 0, 0.09);
  playTone(587.33, 0.12, 'triangle', 0.07, 0.1);
}

/**
 * 감자튀김 조리 완료 알림음 (띵동!)
 */
export function playFryReadySound(enabled: boolean) {
  if (!enabled) return;
  playTone(987.77, 0.16, 'sine', 0, 0.12); // B5
  playTone(1318.51, 0.28, 'sine', 0.13, 0.13); // E6
}

const COMBO_SCALE_HZ = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];

/** 연속 정답 시 콤보에 따라 음계가 한 음씩 올라가는 경쾌한 성공음 */
export function playComboSuccessSound(enabled: boolean, combo: number): void {
  if (!enabled) return;
  const idx = Math.max(0, Math.min(COMBO_SCALE_HZ.length - 1, combo - 1));
  const root = COMBO_SCALE_HZ[idx];
  playTone(root, 0.1, 'triangle', 0, 0.12);
  playTone(root * 1.25, 0.12, 'triangle', 0.07, 0.13);
  playTone(root * 1.5, 0.18, 'sine', 0.14, 0.14);
}

/** 후반 1분 피크타임 시작 팡파르 */
export function playPeakTimeSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.09, 'triangle', 0, 0.12);
  playTone(659.25, 0.09, 'triangle', 0.08, 0.12);
  playTone(783.99, 0.1, 'triangle', 0.16, 0.13);
  playTone(1046.5, 0.24, 'triangle', 0.24, 0.15);
}

/** 급한 손님 등장 알림 종소리 (땡땡땡~) */
export function playHurryBellSound(enabled: boolean): void {
  if (!enabled) return;
  const strikes = [0, 0.14, 0.28];
  strikes.forEach((delay, idx) => {
    const dur = idx === 2 ? 0.34 : 0.13;
    playTone(1318.51, dur, 'sine', delay, 0.14); // E6 맑은 종소리
    playTone(2637.02, dur * 0.75, 'triangle', delay, 0.06); // 배음
  });
}
