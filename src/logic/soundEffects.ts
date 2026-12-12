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

  gain.gain.setValueAtTime(0.001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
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
  // 맑은 카운터 벨(띵~) + 기분 좋은 팡파르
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
