import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __resetBgmForTest, stopAllBgm, syncBgm } from './bgmPlayer';

interface MockAudioInstance {
  src: string;
  loop: boolean;
  preload: string;
  volume: number;
  currentTime: number;
  paused: boolean;
  playCount: number;
  pauseCount: number;
  play: () => Promise<void>;
  pause: () => void;
}

describe('bgmPlayer', () => {
  let instances: MockAudioInstance[];
  let shouldRejectPlay: boolean;
  let listeners: Record<string, Set<EventListener>>;

  beforeEach(() => {
    instances = [];
    shouldRejectPlay = false;
    listeners = {};

    class FakeAudio implements MockAudioInstance {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      currentTime = 0;
      paused = true;
      playCount = 0;
      pauseCount = 0;

      constructor(src: string) {
        this.src = src;
        instances.push(this);
      }

      play(): Promise<void> {
        this.playCount += 1;
        if (shouldRejectPlay) {
          return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
        }
        this.paused = false;
        return Promise.resolve();
      }

      pause(): void {
        this.pauseCount += 1;
        this.paused = true;
      }
    }

    const fakeWindow = {
      addEventListener: (type: string, cb: EventListener) => {
        if (!listeners[type]) listeners[type] = new Set();
        listeners[type].add(cb);
      },
      removeEventListener: (type: string, cb: EventListener) => {
        listeners[type]?.delete(cb);
      },
      dispatchEvent: (event: { type: string }) => {
        for (const cb of [...(listeners[event.type] ?? [])]) {
          listeners[event.type]?.delete(cb);
          cb(event as Event);
        }
        return true;
      },
    };

    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('window', fakeWindow);
  });

  afterEach(() => {
    __resetBgmForTest();
    vi.unstubAllGlobals();
  });

  it('syncBgm("intro", true)로 인트로 음악을 루프·적정 볼륨으로 재생한다', () => {
    syncBgm('intro', true);

    expect(instances).toHaveLength(1);
    const intro = instances[0];
    expect(intro.loop).toBe(true);
    expect(intro.volume).toBe(0.35);
    expect(intro.playCount).toBe(1);
    expect(intro.paused).toBe(false);
  });

  it('intro에서 game으로 전환하면 intro를 정지·초기화하고 game을 재생한다', () => {
    syncBgm('intro', true);
    const intro = instances[0];
    intro.currentTime = 24.5;

    syncBgm('game', true);

    expect(instances).toHaveLength(2);
    const game = instances[1];
    expect(intro.paused).toBe(true);
    expect(intro.currentTime).toBe(0);
    expect(game.loop).toBe(true);
    expect(game.volume).toBe(0.28);
    expect(game.playCount).toBe(1);
    expect(game.paused).toBe(false);
  });

  it('음소거 시 현재 곡 위치를 유지한 채 일시정지하고, 다시 켜면 이어서 재생한다', () => {
    syncBgm('game', true);
    const game = instances[0];
    game.currentTime = 41.2;

    syncBgm('game', false);
    expect(game.paused).toBe(true);
    expect(game.currentTime).toBe(41.2);

    syncBgm('game', true);
    expect(game.paused).toBe(false);
    expect(game.currentTime).toBe(41.2);
    expect(game.playCount).toBe(2);

    stopAllBgm();
    expect(game.paused).toBe(true);
    expect(game.currentTime).toBe(0);
  });

  it('브라우저 자동재생이 차단되어도 오류 없이 첫 pointerdown 시 자동으로 다시 재생한다', async () => {
    shouldRejectPlay = true;
    expect(() => syncBgm('intro', true)).not.toThrow();

    await Promise.resolve();
    const intro = instances[0];
    expect(intro.paused).toBe(true);
    expect(listeners.pointerdown?.size).toBe(1);

    shouldRejectPlay = false;
    (window as unknown as { dispatchEvent: (e: { type: string }) => boolean }).dispatchEvent({
      type: 'pointerdown',
    });

    expect(intro.playCount).toBe(2);
    expect(intro.paused).toBe(false);
    expect(listeners.pointerdown?.size).toBe(0);
  });
});
