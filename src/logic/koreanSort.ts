export const CHOSEONG_LIST = [
  'ㄱ',
  'ㄲ',
  'ㄴ',
  'ㄷ',
  'ㄸ',
  'ㄹ',
  'ㅁ',
  'ㅂ',
  'ㅃ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅉ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
] as const;

export const JUNGSEONG_LIST = [
  'ㅏ',
  'ㅐ',
  'ㅑ',
  'ㅒ',
  'ㅓ',
  'ㅔ',
  'ㅕ',
  'ㅖ',
  'ㅗ',
  'ㅘ',
  'ㅙ',
  'ㅚ',
  'ㅛ',
  'ㅜ',
  'ㅝ',
  'ㅞ',
  'ㅟ',
  'ㅠ',
  'ㅡ',
  'ㅢ',
  'ㅣ',
] as const;

export const JONGSEONG_LIST = [
  '',
  'ㄱ',
  'ㄲ',
  'ㄳ',
  'ㄴ',
  'ㄵ',
  'ㄶ',
  'ㄷ',
  'ㄹ',
  'ㄺ',
  'ㄻ',
  'ㄼ',
  'ㄽ',
  'ㄾ',
  'ㄿ',
  'ㅀ',
  'ㅁ',
  'ㅂ',
  'ㅄ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
] as const;

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const JUNGSEONG_COUNT = 21;
const JONGSEONG_COUNT = 28;

export interface DecomposedSyllable {
  char: string;
  choIndex: number;
  jungIndex: number;
  jongIndex: number;
  cho: string;
  jung: string;
  jong: string;
}

export type ComparisonRule =
  | 'choseong'
  | 'jungseong'
  | 'jongseong_none_first'
  | 'jongseong'
  | 'length'
  | 'equal'
  | 'other';

export interface ComparisonExplanation {
  orderedCorrectly: boolean;
  rule: ComparisonRule;
  syllableIndex: number;
  message: string;
}

export interface OrderingEvaluation {
  isCorrect: boolean;
  correctOrder: string[];
  correctPositions: boolean[];
  firstMismatchIndex: number | null;
  explanation: string;
}

export function decomposeSyllable(char: string): DecomposedSyllable | null {
  if (!char) return null;
  const code = char.charCodeAt(0);
  if (code < HANGUL_START || code > HANGUL_END) {
    return null;
  }

  const offset = code - HANGUL_START;
  const choIndex = Math.floor(offset / (JUNGSEONG_COUNT * JONGSEONG_COUNT));
  const jungIndex = Math.floor((offset % (JUNGSEONG_COUNT * JONGSEONG_COUNT)) / JONGSEONG_COUNT);
  const jongIndex = offset % JONGSEONG_COUNT;

  return {
    char,
    choIndex,
    jungIndex,
    jongIndex,
    cho: CHOSEONG_LIST[choIndex],
    jung: JUNGSEONG_LIST[jungIndex],
    jong: JONGSEONG_LIST[jongIndex],
  };
}

/**
 * 표준 국어사전의 가나다순 배열 원칙에 따라 두 한국어 낱말을 비교합니다.
 * 반환값: 음수(a가 먼저), 0(같음), 양수(b가 먼저)
 */
export function compareKoreanWords(a: string, b: string): number {
  const normalizedA = a.trim();
  const normalizedB = b.trim();
  const minLength = Math.min(normalizedA.length, normalizedB.length);

  for (let i = 0; i < minLength; i += 1) {
    const charA = normalizedA[i];
    const charB = normalizedB[i];

    if (charA === charB) continue;

    const decA = decomposeSyllable(charA);
    const decB = decomposeSyllable(charB);

    if (decA && decB) {
      if (decA.choIndex !== decB.choIndex) {
        return decA.choIndex - decB.choIndex;
      }
      if (decA.jungIndex !== decB.jungIndex) {
        return decA.jungIndex - decB.jungIndex;
      }
      if (decA.jongIndex !== decB.jongIndex) {
        return decA.jongIndex - decB.jongIndex;
      }
    }

    return charA.charCodeAt(0) - charB.charCodeAt(0);
  }

  return normalizedA.length - normalizedB.length;
}

export function sortKoreanWords(words: readonly string[]): string[] {
  return [...words].sort(compareKoreanWords);
}

export function isSortedKoreanOrder(words: readonly string[]): boolean {
  for (let i = 0; i < words.length - 1; i += 1) {
    if (compareKoreanWords(words[i], words[i + 1]) > 0) {
      return false;
    }
  }
  return true;
}

function getOrdinalKorean(index: number): string {
  const ordinals = ['첫', '두', '세', '네', '다섯'];
  if (index >= 0 && index < ordinals.length) {
    return `${ordinals[index]}째`;
  }
  return `${index + 1}번째`;
}

/**
 * 두 낱말이 국어사전에서 왜 그 순서로 놓이는지 초등 3학년 눈높이로 설명합니다.
 */
export function explainKoreanComparison(wordA: string, wordB: string): ComparisonExplanation {
  const cmp = compareKoreanWords(wordA, wordB);
  const first = cmp <= 0 ? wordA.trim() : wordB.trim();
  const second = cmp <= 0 ? wordB.trim() : wordA.trim();
  const orderedCorrectly = cmp <= 0;

  if (cmp === 0) {
    return {
      orderedCorrectly: true,
      rule: 'equal',
      syllableIndex: 0,
      message: `'${first}'와 '${second}'는 같은 낱말이에요.`,
    };
  }

  const minLength = Math.min(first.length, second.length);

  for (let i = 0; i < minLength; i += 1) {
    const charA = first[i];
    const charB = second[i];
    if (charA === charB) continue;

    const decA = decomposeSyllable(charA);
    const decB = decomposeSyllable(charB);
    const posLabel = getOrdinalKorean(i);

    if (decA && decB) {
      if (decA.choIndex !== decB.choIndex) {
        return {
          orderedCorrectly,
          rule: 'choseong',
          syllableIndex: i,
          message: `${posLabel} 글자 '${charA}'와 '${charB}'의 첫소리(자음) '${decA.cho}'이(가) '${decB.cho}'보다 먼저 와요.`,
        };
      }

      if (decA.jungIndex !== decB.jungIndex) {
        return {
          orderedCorrectly,
          rule: 'jungseong',
          syllableIndex: i,
          message: `${posLabel} 글자의 첫소리 '${decA.cho}'는 같지만, 모음 '${decA.jung}'이(가) '${decB.jung}'보다 먼저 와요.`,
        };
      }

      if (decA.jongIndex !== decB.jongIndex) {
        if (decA.jongIndex === 0) {
          return {
            orderedCorrectly,
            rule: 'jongseong_none_first',
            syllableIndex: i,
            message: `${posLabel} 글자에서 받침이 없는 '${charA}'가 받침 '${decB.jong}'이 있는 '${charB}'보다 먼저 와요.`,
          };
        }

        return {
          orderedCorrectly,
          rule: 'jongseong',
          syllableIndex: i,
          message: `${posLabel} 글자의 받침 '${decA.jong}'이(가) 받침 '${decB.jong}'보다 먼저 와요.`,
        };
      }
    }

    return {
      orderedCorrectly,
      rule: 'other',
      syllableIndex: i,
      message: `${posLabel} 글자 '${charA}'가 '${charB}'보다 먼저 와요.`,
    };
  }

  return {
    orderedCorrectly,
    rule: 'length',
    syllableIndex: minLength,
    message: `앞부분 글자가 같을 때는 글자 수가 짧은 '${first}'가 '${second}'보다 먼저 와요.`,
  };
}

/**
 * 학생이 배열한 낱말 순서를 채점하고 격려와 핵심 이유를 돌려줍니다.
 */
export function evaluateOrderingAttempt(userOrder: readonly string[]): OrderingEvaluation {
  const correctOrder = sortKoreanWords(userOrder);
  const correctPositions = userOrder.map((word, idx) => word === correctOrder[idx]);
  const isCorrect = correctPositions.every(Boolean);

  if (isCorrect) {
    if (correctOrder.length >= 2) {
      const sampleReason = explainKoreanComparison(correctOrder[0], correctOrder[1]).message;
      return {
        isCorrect: true,
        correctOrder,
        correctPositions,
        firstMismatchIndex: null,
        explanation: `정말 잘했어요! 모두 가나다순으로 정확히 세웠어요. (${sampleReason})`,
      };
    }
    return {
      isCorrect: true,
      correctOrder,
      correctPositions,
      firstMismatchIndex: null,
      explanation: '정말 잘했어요! 가나다순으로 정확히 맞혔어요.',
    };
  }

  // 인접한 낱말 중 순서가 바뀐 첫 쌍을 찾아 힌트 제공
  for (let i = 0; i < userOrder.length - 1; i += 1) {
    if (compareKoreanWords(userOrder[i], userOrder[i + 1]) > 0) {
      const pairExplanation = explainKoreanComparison(userOrder[i], userOrder[i + 1]);
      return {
        isCorrect: false,
        correctOrder,
        correctPositions,
        firstMismatchIndex: i,
        explanation: `아쉬워요, 조금만 더 살펴볼까요? '${userOrder[i]}'와 '${userOrder[i + 1]}'의 자리를 다시 생각해 보세요. ${pairExplanation.message}`,
      };
    }
  }

  const firstMismatchIndex = correctPositions.findIndex((ok) => !ok);
  return {
    isCorrect: false,
    correctOrder,
    correctPositions,
    firstMismatchIndex: firstMismatchIndex === -1 ? 0 : firstMismatchIndex,
    explanation: '조금만 더 살펴볼까요? 첫 글자부터 자음, 모음, 받침 순서를 차례대로 비교해 보세요.',
  };
}
