import { describe, expect, it } from 'vitest';
import {
  CUSTOMER_LEAVE_SEC,
  DAY_DURATION_SEC,
  EASY_JUNGSEONG_ROUND_COUNT,
  MAX_DAYS,
  PRACTICE_ANGRY_SEC,
  PRACTICE_WORRIED_SEC,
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
  shouldOrderFries,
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

describe('pickCustomer & shouldOrderCola & shouldOrderFries', () => {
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

  it('콜라는 2일차부터, 감자튀김은 3일차부터 주문에 등장한다', () => {
    expect(shouldOrderCola(1, true, () => 0, 1)).toBe(false);
    expect(shouldOrderCola(1, false, () => 0.1, 2)).toBe(true);
    expect(shouldOrderCola(1, false, () => 0.9, 2)).toBe(false);
    expect(shouldOrderCola(3, true, () => 0.99, 2)).toBe(true);

    expect(shouldOrderFries(1, true, () => 0, 1)).toBe(false);
    expect(shouldOrderFries(1, true, () => 0, 2)).toBe(false);
    expect(shouldOrderFries(1, false, () => 0.1, 3)).toBe(true);
    expect(shouldOrderFries(1, false, () => 0.9, 3)).toBe(false);
    expect(shouldOrderFries(2, true, () => 0.99, 4)).toBe(true);
  });
});

describe('evaluateColaFill', () => {
  it('콜라 채우기 상태를 빈 컵/채우는 중/완료/넘침으로 정확히 판정한다', () => {
    expect(evaluateColaFill(0)).toBe('empty');
    expect(evaluateColaFill(40)).toBe('filling');
    expect(evaluateColaFill(80)).toBe('ready');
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

    expect(
      calculateBurgerCoins({ isFirstTry: true, combo: 3, isVip: true, hasColaSet: true }),
    ).toEqual({
      coins: 10800,
      isFever: true,
    });
  });

  it('누적 매출에 맞는 셰프 칭호를 반환한다', () => {
    expect(getChefRankTitle(3000).title).toBe('꼬마 수습 셰프');
    expect(getChefRankTitle(18000).title).toBe('인기 버거 사장님');
    expect(getChefRankTitle(45000).title).toBe('특급 버거 셰프');
    expect(getChefRankTitle(75000).title).toBe('전설의 버거 명장');
  });
});

describe('getCustomerMood', () => {
  it('기다린 시간(30초 재촉, 50초 화남, 60초 이탈)과 상태에 따라 손님 표정을 정확히 결정한다', () => {
    expect(PRACTICE_WORRIED_SEC).toBe(30);
    expect(PRACTICE_ANGRY_SEC).toBe(50);
    expect(CUSTOMER_LEAVE_SEC).toBe(60);

    const base = {
      isSolved: false,
      isWrongAttempt: false,
      isColaOverflow: false,
      isFriesBurnt: false,
      isRush: false,
      patiencePercent: 100,
      elapsedSeconds: 0,
    };

    expect(getCustomerMood(base)).toBe('normal');
    expect(getCustomerMood({ ...base, elapsedSeconds: 29 })).toBe('normal');
    expect(getCustomerMood({ ...base, elapsedSeconds: 30 })).toBe('worried');
    expect(getCustomerMood({ ...base, elapsedSeconds: 50 })).toBe('angry');
    expect(getCustomerMood({ ...base, isColaOverflow: true })).toBe('worried');
    expect(getCustomerMood({ ...base, isFriesBurnt: true })).toBe('worried');
    expect(getCustomerMood({ ...base, isWrongAttempt: true })).toBe('angry');
    expect(getCustomerMood({ ...base, isSolved: true, elapsedSeconds: 55 })).toBe('happy');
  });
});

describe('Day-by-Day shop schedule & sales settlement', () => {
  it('DAY 1~4는 하루 3분(180초)이며 1일차 버거만, 2일차 콜라, 3~4일차 감자튀김이 해금된다', () => {
    expect(MAX_DAYS).toBe(4);
    expect(DAY_DURATION_SEC).toBe(180);

    const d1 = getDayConfig(1);
    const d2 = getDayConfig(2);
    const d3 = getDayConfig(3);
    const d4 = getDayConfig(4);

    expect(d1.durationSec).toBe(180);
    expect(d1.hasColaMachine).toBe(false);
    expect(d1.hasFriesMachine).toBe(false);

    expect(d2.hasColaMachine).toBe(true);
    expect(d2.hasFriesMachine).toBe(false);

    expect(d3.hasColaMachine).toBe(true);
    expect(d3.hasFriesMachine).toBe(true);

    expect(d4.hasColaMachine).toBe(true);
    expect(d4.hasFriesMachine).toBe(true);

    const day1Orders = buildDayOrders(1, () => 0.1);
    expect(day1Orders[0].items).toHaveLength(1);
    expect(day1Orders.every((o) => !o.needsCola && !o.needsFries)).toBe(true);
  });

  it('DAY 1은 자음·둘째 글자만, DAY 2부터 받침 등장, DAY 3부터는 가끔 2개 모음 비교가 등장한다', () => {
    const day1Counts: Record<string, number> = {};
    for (let i = 0; i < 20; i++) {
      const order = buildSingleDayOrder(1, i, '', () => 0);
      const category = order.roundKey.split('-')[0];
      expect(category).not.toBe('jongseong');
      expect(category).not.toBe('jungseong');
      day1Counts[category] = (day1Counts[category] ?? 0) + 1;
    }
    expect(Object.keys(day1Counts).sort()).toEqual(['choseong', 'second_char']);
    expect(day1Counts.choseong).toBeGreaterThan(day1Counts.second_char);

    const day2Categories = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const order = buildSingleDayOrder(2, i, '', () => 0);
      const category = order.roundKey.split('-')[0];
      expect(category).not.toBe('jungseong');
      day2Categories.add(category);
    }
    expect(day2Categories).toEqual(new Set(['choseong', 'jongseong', 'second_char']));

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
    }
  });

  it('재료 개수별 보상과 콜라/감자튀김 세트, 기다림 할인(30초/50초), 마감 영수증 합계가 정확히 일치한다', () => {
    const p1 = calculateBurgerPayment({
      isFirstTry: true,
      combo: 1,
      isVip: false,
      hasColaSet: false,
      hasFriesSet: false,
      ingredientCount: 1,
      waitSeconds: 10,
    });
    expect(p1.totalPrice).toBe(1000);

    const p5Slow = calculateBurgerPayment({
      isFirstTry: true,
      combo: 1,
      isVip: false,
      hasColaSet: false,
      hasFriesSet: true,
      ingredientCount: 5,
      waitSeconds: 55,
    });
    expect(p5Slow.burgerPrice).toBe(7000);
    expect(p5Slow.friesPrice).toBe(1000);
    expect(p5Slow.waitPenalty).toBe(500);
    expect(p5Slow.totalPrice).toBe(7500);

    const p4Vip = calculateBurgerPayment({
      isFirstTry: true,
      combo: 2,
      isVip: true,
      hasColaSet: true,
      hasFriesSet: true,
      ingredientCount: 4,
      waitSeconds: 35,
    });
    // burger 5000 + cola 1000 + fries 1000 = 7000, combo 500 + vip 7000 = 7500, - waitPenalty 200 = 14300
    expect(p4Vip.waitPenalty).toBe(200);
    expect(p4Vip.totalPrice).toBe(14300);

    const summary = summarizeDaySales(3, [
      {
        orderNumber: 1,
        customerName: '아기 곰 보리',
        isVip: false,
        hasColaSet: false,
        hasFriesSet: false,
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
        hasFriesSet: true,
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
        hasFriesSet: true,
        wasFirstTry: true,
        ingredientCount: 5,
        ...p5Slow,
        words: ['강아지', '무지개', '수박', '오리', '포도'],
      },
    ]);

    expect(summary.burgerRevenue).toBe(13000);
    expect(summary.colaRevenue).toBe(1000);
    expect(summary.friesRevenue).toBe(2000);
    expect(summary.bonusRevenue).toBe(7500);
    expect(summary.waitPenaltyTotal).toBe(700);
    expect(summary.totalRevenue).toBe(22800);
  });
});
