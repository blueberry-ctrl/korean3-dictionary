import { describe, expect, it } from 'vitest';
import {
  calculateRoundAcorns,
  calculateStars,
  shuffleWordsNotSorted,
} from './gameHelpers';
import { isSortedKoreanOrder } from './koreanSort';

describe('shuffleWordsNotSorted', () => {
  it('모든 낱말을 유지하면서 처음부터 정렬되어 있지 않게 섞는다', () => {
    const words = ['가방', '나비', '다람쥐', '라면'];
    const shuffled = shuffleWordsNotSorted(words);

    expect(shuffled).toHaveLength(words.length);
    expect([...shuffled].sort()).toEqual([...words].sort());
    expect(isSortedKoreanOrder(shuffled)).toBe(false);
  });

  it('난수가 항상 0을 반환해도 정렬 상태가 아닌 배열을 반환한다', () => {
    const words = ['가', '각', '간', '감'];
    const shuffled = shuffleWordsNotSorted(words, () => 0);

    expect(shuffled).toHaveLength(words.length);
    expect(isSortedKoreanOrder(shuffled)).toBe(false);
  });
});

describe('calculateStars', () => {
  it('정답 비율에 따라 별 1~3개를 반환한다', () => {
    expect(calculateStars(5, 5)).toBe(3);
    expect(calculateStars(4, 5)).toBe(3);
    expect(calculateStars(3, 5)).toBe(2);
    expect(calculateStars(1, 5)).toBe(1);
    expect(calculateStars(0, 5)).toBe(1);
  });
});

describe('calculateRoundAcorns', () => {
  it('첫 시도 정답과 연속 콤보에 따라 도토리 점수를 계산한다', () => {
    expect(calculateRoundAcorns(true, 1)).toBe(10);
    expect(calculateRoundAcorns(true, 2)).toBe(13);
    expect(calculateRoundAcorns(true, 3)).toBe(16);
    expect(calculateRoundAcorns(false, 0)).toBe(5);
  });
});
