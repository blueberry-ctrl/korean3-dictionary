import { isSortedKoreanOrder, sortKoreanWords } from './koreanSort';

/**
 * 낱말 목록을 무작위로 섞되, 처음부터 이미 가나다순으로 정렬되어 나오지 않도록 보장합니다.
 */
export function shuffleWordsNotSorted(
  words: readonly string[],
  randomFn: () => number = Math.random,
): string[] {
  if (words.length <= 1) return [...words];

  const copy = [...words];
  for (let attempt = 0; attempt < 20; attempt += 1) {
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(randomFn() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (!isSortedKoreanOrder(copy)) {
      return copy;
    }
  }

  // 극단적인 경우(난수 고정 등)에도 정렬 상태가 되지 않도록 첫 두 낱말의 순서를 뒤집어 반환
  const sorted = sortKoreanWords(words);
  [sorted[0], sorted[1]] = [sorted[1], sorted[0]];
  return sorted;
}

/**
 * 스테이지별 별점(1~3개)을 계산합니다.
 */
export function calculateStars(perfectRounds: number, totalRounds: number): number {
  if (totalRounds <= 0) return 1;
  const ratio = perfectRounds / totalRounds;
  if (ratio >= 0.8) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

/**
 * 연속 정답 콤보와 첫 시도 여부에 따라 도토리 점수를 계산합니다.
 */
export function calculateRoundAcorns(isFirstTry: boolean, nextCombo: number): number {
  const base = isFirstTry ? 10 : 5;
  const comboBonus = nextCombo >= 2 ? Math.min((nextCombo - 1) * 3, 12) : 0;
  return base + comboBonus;
}
