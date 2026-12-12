import { describe, expect, it } from 'vitest';
import {
  compareKoreanWords,
  decomposeSyllable,
  evaluateOrderingAttempt,
  explainKoreanComparison,
  isSortedKoreanOrder,
  sortKoreanWords,
} from './koreanSort';

describe('decomposeSyllable', () => {
  it('한글 음절을 초성, 중성, 종성으로 정확히 분해한다', () => {
    expect(decomposeSyllable('가')).toEqual({
      char: '가',
      choIndex: 0,
      jungIndex: 0,
      jongIndex: 0,
      cho: 'ㄱ',
      jung: 'ㅏ',
      jong: '',
    });

    expect(decomposeSyllable('값')).toEqual({
      char: '값',
      choIndex: 0,
      jungIndex: 0,
      jongIndex: 18,
      cho: 'ㄱ',
      jung: 'ㅏ',
      jong: 'ㅄ',
    });

    expect(decomposeSyllable('힣')).toEqual({
      char: '힣',
      choIndex: 18,
      jungIndex: 20,
      jongIndex: 27,
      cho: 'ㅎ',
      jung: 'ㅣ',
      jong: 'ㅎ',
    });
  });

  it('한글 완성형 음절이 아니면 null을 반환한다', () => {
    expect(decomposeSyllable('A')).toBeNull();
    expect(decomposeSyllable('ㄱ')).toBeNull();
    expect(decomposeSyllable('')).toBeNull();
  });
});

describe('compareKoreanWords & sortKoreanWords', () => {
  it('첫소리(자음) 순서대로 정렬한다 (쌍자음 포함)', () => {
    const words = ['하늘', '까마귀', '가방', '다람쥐', '나비', '따뜻하다'];
    expect(sortKoreanWords(words)).toEqual([
      '가방',
      '까마귀',
      '나비',
      '다람쥐',
      '따뜻하다',
      '하늘',
    ]);
  });

  it('첫소리가 같을 때 모음(중성) 순서대로 정렬한다 (이중모음 포함)', () => {
    const words = ['고래', '개미', '가방', '구름', '거미', '과자'];
    expect(sortKoreanWords(words)).toEqual([
      '가방',
      '개미',
      '거미',
      '고래',
      '과자',
      '구름',
    ]);
  });

  it('첫소리와 모음이 같을 때 받침 없는 글자가 먼저 오고, 받침 순서대로 정렬한다', () => {
    const words = ['감', '가', '강', '각', '간', '값'];
    expect(sortKoreanWords(words)).toEqual(['가', '각', '간', '감', '값', '강']);
  });

  it('첫 글자가 같으면 둘째 글자 순서로 비교한다', () => {
    const words = ['사자', '사과', '사전', '사랑', '사슴'];
    expect(sortKoreanWords(words)).toEqual(['사과', '사랑', '사슴', '사자', '사전']);
  });

  it('앞 글자가 같고 길이가 다르면 짧은 낱말이 먼저 온다', () => {
    expect(compareKoreanWords('사', '사과')).toBeLessThan(0);
    expect(sortKoreanWords(['가방', '가', '가을'])).toEqual(['가', '가방', '가을']);
  });

  it('isSortedKoreanOrder는 정렬 여부를 정확히 판별한다', () => {
    expect(isSortedKoreanOrder(['가방', '나비', '다람쥐'])).toBe(true);
    expect(isSortedKoreanOrder(['나비', '가방', '다람쥐'])).toBe(false);
  });
});

describe('explainKoreanComparison', () => {
  it('자음, 모음, 받침, 글자 수 차이에 맞는 3학년 눈높이 설명을 만든다', () => {
    expect(explainKoreanComparison('가방', '나비').rule).toBe('choseong');
    expect(explainKoreanComparison('가방', '거미').rule).toBe('jungseong');
    expect(explainKoreanComparison('가', '각').rule).toBe('jongseong_none_first');
    expect(explainKoreanComparison('감', '강').rule).toBe('jongseong');
    expect(explainKoreanComparison('가', '가방').rule).toBe('length');
    expect(explainKoreanComparison('사과', '사자')).toMatchObject({
      orderedCorrectly: true,
      rule: 'choseong',
      syllableIndex: 1,
    });
  });

  it('순서가 거꾸로 들어와도 올바른 앞뒤 순서 기준으로 원인을 설명한다', () => {
    const result = explainKoreanComparison('나비', '가방');
    expect(result.orderedCorrectly).toBe(false);
    expect(result.rule).toBe('choseong');
    expect(result.message).toContain("'가'");
    expect(result.message).toContain("'나'");
  });
});

describe('evaluateOrderingAttempt', () => {
  it('정답 배열이면 isCorrect=true와 칭찬 메시지를 반환한다', () => {
    const res = evaluateOrderingAttempt(['가방', '나비', '다람쥐', '라면']);
    expect(res.isCorrect).toBe(true);
    expect(res.firstMismatchIndex).toBeNull();
    expect(res.correctPositions).toEqual([true, true, true, true]);
  });

  it('오답 배열이면 isCorrect=false와 격려 및 힌트를 반환한다', () => {
    const res = evaluateOrderingAttempt(['가방', '다람쥐', '나비', '라면']);
    expect(res.isCorrect).toBe(false);
    expect(res.firstMismatchIndex).toBe(1);
    expect(res.correctOrder).toEqual(['가방', '나비', '다람쥐', '라면']);
    expect(res.explanation).toContain('다람쥐');
    expect(res.explanation).toContain('나비');
  });
});
