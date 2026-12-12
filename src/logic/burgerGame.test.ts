import { describe, expect, it } from 'vitest';
import {
  EASY_JUNGSEONG_ROUND_COUNT,
  VOWEL_INGREDIENT_COUNT,
  buildBurgerOrderItems,
  buildDayOrders,
  buildSingleDayOrder,
  calculateBurgerCoins,
  calculateBurgerPayment,
  evaluateColaFill,
  getChefRankTitle,
  getCustomerMood,
  getDayConfig,
  pickCustomer,
  pickRushRoundWords,
  shouldOrderCola,
  summarizeDaySales,
} from './burgerGame';
import { isSortedKoreanOrder } from './koreanSort';

describe('buildBurgerOrderItems', () => {
  it('낱말마다 버거 재료를 연결하고 처음부터 정렬되어 있지 않게 섞는다', () => {
    const words = ['가방', '나비', '다람쥐', '라면'];
    const items = buildBurgerOrderItems(words);

    expect(items).toHaveLength(4);
    expect(isSortedKoreanOrder(items.map((item) => item.word))).toBe(false);
    expect(new Set(items.map((item) => item.ingredient.kind)).size).toBe(4);
  });
});

describe('pickCustomer & shouldOrderCola', () => {
  it('처음 1~2번째 손님은 VIP가 나오지 않고 3번째 이후 가끔(12% 확률 또는 7명마다) 등장한다', () => {
    expect(pickCustomer(1, () => 0).isVip).toBe(false);
    expect(pickCustomer(2, () => 0).isVip).toBe(false);
    expect(pickCustomer(4, () => 0.5).isVip).toBe(false);
    expect(pickCustomer(3, () => 0).isVip).toBe(true);
    expect(pickCustomer(7, () => 0.99, 'bear').isVip).toBe(true);
    expect(pickCustomer(14, () => 0.99, 'cat').isVip).toBe(true);
  });

  it('같은 캐릭터(곰/고양이/VIP 부엉이)가 연속으로 중복 등장하지 않는다', () => {
    expect(pickCustomer(7, () => 0, 'owl').id).not.toBe('owl');
    expect(pickCustomer(2, () => 0, 'bear').id).toBe('cat');
    expect(pickCustomer(2, () => 0.99, 'cat').id).toBe('bear');

    const randomSeq = [0.05, 0.25, 0.75, 0.01, 0.95, 0.4, 0.85];
    let step = 0;
    const detRandom = () => randomSeq[step++ % randomSeq.length];

    let prevKey = '';
    let prevCustomerId: 'bear' | 'cat' | 'owl' | undefined;
    for (let i = 0; i < 30; i++) {
      const order = buildSingleDayOrder(1, i, prevKey, detRandom, prevCustomerId);
      if (prevCustomerId) {
        expect(order.customer.id).not.toBe(prevCustomerId);
      }
      prevKey = order.roundKey;
      prevCustomerId = order.customer.id;
    }

    for (const day of [1, 3]) {
      const orders = buildDayOrders(day, detRandom);
      for (let i = 1; i < orders.length; i++) {
        expect(orders[i].customer.id).not.toBe(orders[i - 1].customer.id);
      }
    }
  });

  it('첫 손님은 단품으로 익히고 VIP나 짝수 손님은 콜라 세트를 주문한다', () => {
    expect(shouldOrderCola(1, false)).toBe(false);
    expect(shouldOrderCola(2, false)).toBe(true);
    expect(shouldOrderCola(3, true)).toBe(true);
  });
});

describe('evaluateColaFill', () => {
  it('콜라 채우기 상태를 빈 컵/채우는 중/완료/넘침으로 정확히 판정한다', () => {
    expect(evaluateColaFill(0)).toBe('empty');
    expect(evaluateColaFill(40)).toBe('filling');
    expect(evaluateColaFill(72)).toBe('ready');
    expect(evaluateColaFill(95)).toBe('ready');
    expect(evaluateColaFill(101)).toBe('overflow');
  });
});

describe('pickRushRoundWords', () => {
  it('이전 라운드와 겹치지 않는 4단어 라운드를 뽑는다', () => {
    const picked = pickRushRoundWords('choseong-0', () => 0);
    expect(picked.key).not.toBe('choseong-0');
    expect(picked.words.length).toBeLessThanOrEqual(4);
  });
});

describe('calculateBurgerCoins & getChefRankTitle', () => {
  it('세트 보너스, VIP 및 3연속 피버 보너스가 정확히 적용된다', () => {
    expect(calculateBurgerCoins({ isFirstTry: true, combo: 1, isVip: false })).toEqual({
      coins: 2000,
      isFever: false,
    });

    // (2000 + 800 + 800) * 2 * 1.5 = 10800
    expect(
      calculateBurgerCoins({ isFirstTry: true, combo: 3, isVip: true, hasColaSet: true }),
    ).toEqual({
      coins: 10800,
      isFever: true,
    });
  });

  it('누적 매출에 맞는 버거짱 칭호를 반환한다', () => {
    expect(getChefRankTitle(3000).title).toBe('꼬마 수습 셰프');
    expect(getChefRankTitle(12000).title).toBe('인기 버거 사장님');
    expect(getChefRankTitle(28000).title).toBe('특급 국어 셰프');
    expect(getChefRankTitle(55000).title).toBe('전설의 버거짱');
  });
});

describe('getCustomerMood', () => {
  it('기다린 시간(60초 난감, 90초 화남)과 인내심, 정답/오답/콜라 넘침에 따라 손님 표정 상태를 정확히 결정한다', () => {
    const base = {
      isSolved: false,
      isWrongAttempt: false,
      isColaOverflow: false,
      isRush: false,
      patiencePercent: 100,
      elapsedSeconds: 0,
    };

    expect(getCustomerMood(base)).toBe('normal');
    expect(getCustomerMood({ ...base, elapsedSeconds: 59 })).toBe('normal');
    expect(getCustomerMood({ ...base, elapsedSeconds: 60 })).toBe('worried');
    expect(getCustomerMood({ ...base, elapsedSeconds: 90 })).toBe('angry');
    expect(getCustomerMood({ ...base, isColaOverflow: true })).toBe('worried');
    expect(getCustomerMood({ ...base, isWrongAttempt: true })).toBe('angry');
    expect(getCustomerMood({ ...base, isSolved: true, elapsedSeconds: 95 })).toBe('happy');
  });
});

describe('Day-by-Day shop schedule & sales settlement', () => {
  it('DAY 1은 2분 30초 영업에 재료 1개 워밍업 후 바로 3~4층 버거가 등장한다', () => {
    expect(getDayConfig(1).durationSec).toBe(150);
    expect(getDayConfig(2).durationSec).toBe(150);

    const day1Orders = buildDayOrders(1, () => 0.1);
    expect(day1Orders[0].items).toHaveLength(1);
    expect(day1Orders[1].items).toHaveLength(3);
    expect(day1Orders[3].items).toHaveLength(4);
  });

  it('DAY 1은 자음·둘째 글자만, DAY 2부터 받침 등장, DAY 3부터는 가끔 2개 모음 비교가 등장한다', () => {
    // 1. DAY 1: jongseong, jungseong 제외, choseong 비중이 더 높음
    const day1Counts: Record<string, number> = {};
    for (let i = 0; i < 20; i++) {
      const order = buildSingleDayOrder(1, i, '', () => 0);
      const category = order.roundKey.split('-')[0];
      expect(category, `DAY 1 주문 #${i}에 받침 문제가 포함됨`).not.toBe('jongseong');
      expect(category, `DAY 1 주문 #${i}에 모음 문제가 포함됨`).not.toBe('jungseong');
      day1Counts[category] = (day1Counts[category] ?? 0) + 1;
    }
    expect(Object.keys(day1Counts).sort()).toEqual(['choseong', 'second_char']);
    expect(day1Counts.choseong).toBeGreaterThan(day1Counts.second_char);

    // 2. DAY 2: jungseong 제외, choseong·jongseong·second_char 모두 등장
    const day2Categories = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const order = buildSingleDayOrder(2, i, '', () => 0);
      const category = order.roundKey.split('-')[0];
      expect(category, `DAY 2 주문 #${i}에 모음 문제가 포함됨`).not.toBe('jungseong');
      day2Categories.add(category);
    }
    expect(day2Categories).toEqual(new Set(['choseong', 'jongseong', 'second_char']));

    // 3. DAY 3: 14건 중 모음 2건(7번 중 1번), 모두 2개 재료 & 쉬운 모음
    const day3Orders = Array.from({ length: 14 }, (_, i) =>
      buildSingleDayOrder(3, i, '', () => 0.99),
    );
    const day3VowelOrders = day3Orders.filter((o) => o.roundKey.startsWith('jungseong-'));
    expect(day3VowelOrders).toHaveLength(2);
    for (const order of day3VowelOrders) {
      const idx = Number(order.roundKey.split('-')[1]);
      expect(idx).toBeLessThan(EASY_JUNGSEONG_ROUND_COUNT);
      expect(order.stageTag).toBe('쉬운 모음 비교');
      expect(order.items).toHaveLength(VOWEL_INGREDIENT_COUNT);
      const words = order.items.map((item) => item.word);
      expect(new Set(words).size).toBe(VOWEL_INGREDIENT_COUNT);
      expect(isSortedKoreanOrder(words)).toBe(false);
    }

    // 4. DAY 4: 14건 중 모음 2건(7번 중 1번), 모두 2개 재료 & 복합 모음 포함 + 다른 난수 시 다른 조합
    const day4Orders = Array.from({ length: 14 }, (_, i) =>
      buildSingleDayOrder(4, i, '', () => 0.99),
    );
    const day4VowelOrders = day4Orders.filter((o) => o.roundKey.startsWith('jungseong-'));
    expect(day4VowelOrders).toHaveLength(2);
    for (const order of day4VowelOrders) {
      expect(order.items).toHaveLength(VOWEL_INGREDIENT_COUNT);
    }
    expect(Number(day4VowelOrders[0].roundKey.split('-')[1])).toBeGreaterThanOrEqual(
      EASY_JUNGSEONG_ROUND_COUNT,
    );

    const sampleA = buildSingleDayOrder(4, 3, '', () => 0);
    const sampleB = buildSingleDayOrder(4, 3, '', () => 0.99);
    const wordsA = sampleA.items.map((item) => item.word).sort();
    const wordsB = sampleB.items.map((item) => item.word).sort();
    expect(wordsA).not.toEqual(wordsB);
  });

  it('재료 개수별 보상과 기다림 할인(60초/90초), 마감 영수증 합계가 정확히 일치한다', () => {
    const p1 = calculateBurgerPayment({
      isFirstTry: true,
      combo: 1,
      isVip: false,
      hasColaSet: false,
      ingredientCount: 1,
      waitSeconds: 10,
    });
    expect(p1.totalPrice).toBe(1000);

    const p5Slow = calculateBurgerPayment({
      isFirstTry: true,
      combo: 1,
      isVip: false,
      hasColaSet: false,
      ingredientCount: 5,
      waitSeconds: 95,
    });
    expect(p5Slow.burgerPrice).toBe(7000);
    expect(p5Slow.waitPenalty).toBe(500);
    expect(p5Slow.totalPrice).toBe(6500);

    const p4Vip = calculateBurgerPayment({
      isFirstTry: true,
      combo: 2,
      isVip: true,
      hasColaSet: true,
      ingredientCount: 4,
      waitSeconds: 65,
    });
    // burger 5000 + cola 1000 + (combo 500 + vip 6000 = 6500) - waitPenalty 200 = 12300
    expect(p4Vip.waitPenalty).toBe(200);
    expect(p4Vip.totalPrice).toBe(12300);

    const summary = summarizeDaySales(1, [
      {
        orderNumber: 1,
        customerName: '아기 곰 보리',
        isVip: false,
        hasColaSet: false,
        wasFirstTry: true,
        ingredientCount: 1,
        ...p1,
        words: ['가방'],
      },
      {
        orderNumber: 2,
        customerName: '황금 부엉이 닥터',
        isVip: true,
        hasColaSet: true,
        wasFirstTry: true,
        ingredientCount: 4,
        ...p4Vip,
        words: ['마음', '바다', '사자', '아기'],
      },
      {
        orderNumber: 3,
        customerName: '고양이 모모',
        isVip: false,
        hasColaSet: false,
        wasFirstTry: true,
        ingredientCount: 5,
        ...p5Slow,
        words: ['강아지', '무지개', '수박', '오리', '포도'],
      },
    ]);

    expect(summary.burgerRevenue).toBe(13000);
    expect(summary.colaRevenue).toBe(1000);
    expect(summary.bonusRevenue).toBe(6500);
    expect(summary.waitPenaltyTotal).toBe(700);
    expect(summary.totalRevenue).toBe(19800);
  });
});
