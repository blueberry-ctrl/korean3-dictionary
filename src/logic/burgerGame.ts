import {
  BURGER_CUSTOMERS,
  INGREDIENT_STYLES,
  type BurgerIngredientStyle,
  type CustomerCharacter,
} from '../data/burgerShopData';
import { ORDERING_STAGES } from '../data/dictionaryWords';
import { shuffleWordsNotSorted } from './gameHelpers';

export interface BurgerOrderItem {
  word: string;
  ingredient: BurgerIngredientStyle;
}

export interface BurgerOrder {
  customer: CustomerCharacter;
  items: BurgerOrderItem[];
  needsCola: boolean;
  colaTargetPercent: number;
}

export const COLA_TARGET_PERCENT = 72;
export const COLA_OVERFLOW_PERCENT = 100;

/**
 * 낱말 목록에 버거 재료 스타일을 입혀 섞인 주문 재료 목록을 만듭니다.
 */
export function buildBurgerOrderItems(
  words: readonly string[],
  randomFn: () => number = Math.random,
): BurgerOrderItem[] {
  const shuffledWords = shuffleWordsNotSorted(words, randomFn);
  return shuffledWords.map((word, idx) => ({
    word,
    ingredient: INGREDIENT_STYLES[idx % INGREDIENT_STYLES.length],
  }));
}

export const VIP_RANDOM_CHANCE = 0.12;
export const VIP_GUARANTEED_INTERVAL = 7;

/**
 * 일반 손님(곰/고양이)과 가끔 등장하는 VIP 손님(황금 부엉이)을 선택합니다.
 * 같은 캐릭터가 연속으로 중복 등장하지 않도록 이전 손님을 제외합니다.
 */
export function pickCustomer(
  roundNumber: number,
  randomFn: () => number = Math.random,
  previousCustomerId?: CustomerCharacter['id'],
): CustomerCharacter {
  const vipCustomer = BURGER_CUSTOMERS[2]; // owl VIP
  const regularCustomers = BURGER_CUSTOMERS.filter((c) => !c.isVip);
  const canSpawnVip = roundNumber >= 3 && previousCustomerId !== vipCustomer.id;

  if (
    canSpawnVip &&
    (roundNumber % VIP_GUARANTEED_INTERVAL === 0 || randomFn() < VIP_RANDOM_CHANCE)
  ) {
    return vipCustomer;
  }

  const nonRepeatRegulars = regularCustomers.filter((c) => c.id !== previousCustomerId);
  const pool = nonRepeatRegulars.length > 0 ? nonRepeatRegulars : regularCustomers;
  return pool[Math.floor(randomFn() * pool.length)];
}

/**
 * 버거짱 세트 주문(콜라 포함 여부)을 결정합니다.
 * 첫 번째 손님은 버거 기본 조작을 익히고, 2번째 손님부터 세트 주문이 섞여 나옵니다.
 */
export function shouldOrderCola(
  roundNumber: number,
  isVip: boolean,
  randomFn: () => number = Math.random,
): boolean {
  if (roundNumber <= 1) return false;
  if (isVip) return true;
  return roundNumber % 2 === 0 || randomFn() < 0.45;
}

/**
 * 콜라 컵이 목표선 이상 채워졌는지 판정합니다.
 */
export function evaluateColaFill(
  colaPercent: number,
  targetPercent: number = COLA_TARGET_PERCENT,
): 'empty' | 'filling' | 'ready' | 'overflow' {
  if (colaPercent > COLA_OVERFLOW_PERCENT) return 'overflow';
  if (colaPercent >= targetPercent) return 'ready';
  if (colaPercent > 0) return 'filling';
  return 'empty';
}

/**
 * 피크타임 모드용 랜덤 4단어 라운드를 모든 스테이지 풀에서 고릅니다.
 */
export function pickRushRoundWords(
  previousRoundKey: string,
  randomFn: () => number = Math.random,
): { stageLabel: string; words: readonly string[]; key: string } {
  const allEntries: { stageLabel: string; words: readonly string[]; key: string }[] = [];
  for (const stage of ORDERING_STAGES) {
    stage.rounds.forEach((words, idx) => {
      if (words.length <= 4) {
        allEntries.push({
          stageLabel: stage.title,
          words,
          key: `${stage.id}-${idx}`,
        });
      }
    });
  }

  const candidates = allEntries.filter((entry) => entry.key !== previousRoundKey);
  const pool = candidates.length > 0 ? candidates : allEntries;
  return pool[Math.floor(randomFn() * pool.length)];
}

/**
 * 서빙 성공 시 받는 매출(원)과 피버 콤보 배수를 계산합니다.
 */
export function calculateBurgerCoins(options: {
  isFirstTry: boolean;
  combo: number;
  isVip: boolean;
  hasColaSet?: boolean;
  speedBonus?: number;
}): { coins: number; isFever: boolean } {
  const base = options.isFirstTry ? 2000 : 1000;
  const colaBonus = options.hasColaSet ? 800 : 0;
  const comboBonus = options.combo >= 2 ? Math.min((options.combo - 1) * 400, 1600) : 0;
  const isFever = options.combo >= 3;
  const speed = options.speedBonus ?? 0;
  const subtotal = base + colaBonus + comboBonus + speed;
  const vipMultiplier = options.isVip ? 2 : 1;
  const feverMultiplier = isFever ? 1.5 : 1;

  return {
    coins: Math.round((subtotal * vipMultiplier * feverMultiplier) / 100) * 100,
    isFever,
  };
}

/**
 * 오늘의 영업 매출에 따른 버거짱 셰프 칭호를 돌려줍니다.
 */
export function getChefRankTitle(coins: number): { title: string; emoji: string } {
  if (coins >= 50000) return { title: '전설의 버거짱', emoji: '👑' };
  if (coins >= 25000) return { title: '특급 국어 셰프', emoji: '🌟' };
  if (coins >= 10000) return { title: '인기 버거 사장님', emoji: '🍔' };
  return { title: '꼬마 수습 셰프', emoji: '🐣' };
}

export type CustomerMood = 'normal' | 'happy' | 'worried' | 'angry';

export const DAY_DURATION_SEC = 150; // 하루 2분 30초 영업
export const PRACTICE_WORRIED_SEC = 60; // 1분부터 난감한 표정
export const PRACTICE_ANGRY_SEC = 90; // 1분 30초부터 화난 표정
export const CUSTOMER_LEAVE_SEC = 120; // 2분 넘으면 손님 떠남
export const WAIT_PENALTY_WORRIED = 200;
export const WAIT_PENALTY_ANGRY = 500;

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

/**
 * 손님의 현재 표정과 기분(기대 / 대만족 / 난감 / 화남)을 결정합니다.
 */
export function getCustomerMood(input: {
  isSolved: boolean;
  isWrongAttempt: boolean;
  isColaOverflow: boolean;
  isRush: boolean;
  patiencePercent: number;
  elapsedSeconds: number;
}): CustomerMood {
  if (input.isSolved) return 'happy';
  if (input.isWrongAttempt) return 'angry';
  if (input.isColaOverflow) return 'worried';

  if (input.isRush) {
    if (input.patiencePercent <= 30) return 'angry';
    if (input.patiencePercent <= 62) return 'worried';
    return 'normal';
  }

  if (input.elapsedSeconds >= PRACTICE_ANGRY_SEC) return 'angry';
  if (input.elapsedSeconds >= PRACTICE_WORRIED_SEC) return 'worried';
  return 'normal';
}

export interface DayConfig {
  dayNumber: number;
  title: string;
  subtitle: string;
  durationSec: number;
  customerCount: number;
  targetSales: number;
  accentColor: string;
}

export interface DayOrderPlan {
  orderIndex: number;
  roundKey: string;
  customer: CustomerCharacter;
  items: BurgerOrderItem[];
  needsCola: boolean;
  ruleTip: string;
  stageTag: string;
}

export interface SaleRecord {
  orderNumber: number;
  customerName: string;
  isVip: boolean;
  hasColaSet: boolean;
  wasFirstTry: boolean;
  ingredientCount: number;
  burgerPrice: number;
  colaPrice: number;
  bonusTip: number;
  waitPenalty: number;
  totalPrice: number;
  words: string[];
}

export interface DaySettlementSummary {
  dayNumber: number;
  servedCount: number;
  setCount: number;
  vipCount: number;
  perfectCount: number;
  burgerRevenue: number;
  colaRevenue: number;
  bonusRevenue: number;
  waitPenaltyTotal: number;
  totalRevenue: number;
  targetSales: number;
  reachedTarget: boolean;
  stars: number;
}

/**
 * 데이(DAY 1, DAY 2...)별 테마, 영업 시간(2분 30초), 목표 매출 설정을 반환합니다.
 */
export function getDayConfig(dayNumber: number): DayConfig {
  const safeDay = Math.max(1, Math.floor(dayNumber));

  if (safeDay === 1) {
    return {
      dayNumber: 1,
      title: '두근두근 가게 개업!',
      subtitle: '개업 첫날! 2분 30초 동안 첫 자음(ㄱㄴㄷ)과 둘째 글자 비교 버거를 천천히 서빙해 봐요!',
      durationSec: DAY_DURATION_SEC,
      customerCount: 4,
      targetSales: 12000,
      accentColor: '#ff73a5',
    };
  }
  if (safeDay === 2) {
    return {
      dayNumber: 2,
      title: '동네에 입소문이 났어요!',
      subtitle: '오늘부터 받침 비교 버거가 새로 등장해요! 자음·받침·둘째 글자 버거와 콜라 세트를 만들어 봐요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 5,
      targetSales: 16000,
      accentColor: '#3eb896',
    };
  }
  if (safeDay === 3) {
    return {
      dayNumber: 3,
      title: '단골 손님이 가득한 날!',
      subtitle: '오늘부터 가끔 2층 쉬운 모음(ㅏ,ㅓ,ㅗ,ㅜ,ㅣ) 버거가 등장해요! 어려운 주문은 넘기기도 가능해요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 5,
      targetSales: 20000,
      accentColor: '#f5975b',
    };
  }
  if (safeDay === 4) {
    return {
      dayNumber: 4,
      title: '줄 서는 인기 버거 맛집!',
      subtitle: '가끔 나오는 2층 모음 버거에 복합 모음(ㅐ,ㅘ)도 섞여 나와요! 모든 규칙을 꼼꼼히 비교해 봐요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 6,
      targetSales: 24000,
      accentColor: '#9778eb',
    };
  }

  return {
    dayNumber: safeDay,
    title: safeDay === 5 ? '전설의 버거짱 도전!' : '북적북적 대박 영업의 날!',
    subtitle: '2분 30초 동안 푸짐한 다층 버거와 VIP 세트 주문이 쏟아지는 인기 만점 버거 가게예요!',
    durationSec: DAY_DURATION_SEC,
    customerCount: 6,
    targetSales: 28000 + Math.min((safeDay - 5) * 2000, 10000),
    accentColor: '#ef6488',
  };
}

export const EASY_JUNGSEONG_ROUND_COUNT = 4;
export const VOWEL_INGREDIENT_COUNT = 2;

function getStageIndicesForDay(dayNumber: number): number[] {
  if (dayNumber === 1) return [0, 0, 0, 3]; // 1일차: 첫 자음(ㄱㄴㄷ) 위주 + 둘째 글자 (받침·모음 제외)
  if (dayNumber === 2) return [0, 2, 3]; // 2일차: 받침 문제 첫 등장 (모음 제외)
  if (dayNumber === 3) return [0, 2, 3, 0, 1, 2, 3]; // 3일차: 쉬운 모음 2개 비교가 가끔(7번 중 1번) 등장
  return [0, 2, 3, 1, 0, 2, 3]; // 4일차 이후: 복합 모음 포함 2개 비교가 가끔(7번 중 1번) 등장
}

function pickDistinctWords(
  words: readonly string[],
  count: number,
  randomFn: () => number,
): string[] {
  const pool = [...words];
  const picked: string[] = [];
  const limit = Math.min(count, pool.length);
  for (let i = 0; i < limit; i += 1) {
    const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(randomFn() * pool.length)));
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

/**
 * 데이와 손님 순서에 따라 재료 개수(1~5개)를 배정합니다.
 */
export function getIngredientCountForOrder(dayNumber: number, orderIndex: number): number {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  if (safeDay === 1) {
    const seq = [1, 3, 3, 4, 4, 5];
    return seq[orderIndex < seq.length ? orderIndex : 2 + ((orderIndex - 2) % 4)];
  }
  if (safeDay === 2) {
    const seq = [2, 3, 4, 4, 5, 3];
    return seq[orderIndex % seq.length];
  }
  if (safeDay === 3) {
    const seq = [3, 4, 4, 5, 3, 5];
    return seq[orderIndex % seq.length];
  }
  const seq = [3, 4, 5, 4, 5];
  return seq[orderIndex % seq.length];
}

/**
 * 재료 개수에 따른 기본 버거 판매 가격을 돌려줍니다. (재료가 많을수록 보상 대폭 상승!)
 */
export function getBaseBurgerPrice(ingredientCount: number): number {
  if (ingredientCount <= 1) return 1000;
  if (ingredientCount === 2) return 2000;
  if (ingredientCount === 3) return 3500;
  if (ingredientCount === 4) return 5000;
  return 7000;
}

/**
 * 시간제 하루 영업 중 다음 손님 주문 1건을 연속으로 생성합니다. (재료 1~5개 지원)
 */
export function buildSingleDayOrder(
  dayNumber: number,
  orderIndex: number,
  previousRoundKey: string = '',
  randomFn: () => number = Math.random,
  previousCustomerId?: CustomerCharacter['id'],
): DayOrderPlan {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  const allowedStages = getStageIndicesForDay(safeDay);
  const stageIdx = allowedStages[orderIndex % allowedStages.length];
  const stage = ORDERING_STAGES[stageIdx % ORDERING_STAGES.length];
  const isVowelStage = stage.id === 'jungseong';
  const targetCount = isVowelStage
    ? VOWEL_INGREDIENT_COUNT
    : getIngredientCountForOrder(safeDay, orderIndex);
  const isDay3EasyVowel = isVowelStage && safeDay === 3;

  // 3일차 모음 문제는 기본 모음(인덱스 0~3)으로만 출제하고, 재료 수에 맞는 라운드 선택
  const allowedRoundIndices = stage.rounds
    .map((_, i) => i)
    .filter((i) => !isDay3EasyVowel || i < EASY_JUNGSEONG_ROUND_COUNT);
  const matchingLengthIndices = allowedRoundIndices.filter(
    (i) => stage.rounds[i].length >= targetCount,
  );
  const baseIndices =
    matchingLengthIndices.length > 0 ? matchingLengthIndices : allowedRoundIndices;
  const nonRepeat = baseIndices.filter((i) => `${stage.id}-${i}` !== previousRoundKey);
  const pool = nonRepeat.length > 0 ? nonRepeat : baseIndices;
  const pickedRoundIdx = pool[Math.floor(randomFn() * pool.length)];
  const roundKey = `${stage.id}-${pickedRoundIdx}`;

  // 라운드에서 targetCount만큼 낱말 선택 (모음 문제는 2개 랜덤 선택)
  const sourceWords = [...stage.rounds[pickedRoundIdx]];
  const selectedWords = isVowelStage
    ? pickDistinctWords(sourceWords, targetCount, randomFn)
    : sourceWords.slice(0, Math.min(targetCount, sourceWords.length));

  const roundNumber = orderIndex + 1;
  const customer = pickCustomer(roundNumber, randomFn, previousCustomerId);
  const needsCola =
    safeDay === 1 && orderIndex === 0
      ? false
      : customer.isVip || roundNumber % 2 === 0 || (safeDay >= 3 && randomFn() < 0.45);

  const stageTag =
    selectedWords.length === 1
      ? '1층 쉬운 버거'
      : isDay3EasyVowel
        ? '쉬운 모음 비교'
        : stage.title.replace(/^\d+단계 · /, '');
  const ruleTip =
    selectedWords.length === 1
      ? '재료가 1개예요! 아래빵 → 재료 → 윗빵 순서대로 가볍게 올려 보세요!'
      : isDay3EasyVowel
        ? '기본 모음 순서예요: ㅏ → ㅓ → ㅗ → ㅜ → ㅡ → ㅣ'
        : stage.ruleTip;

  return {
    orderIndex,
    roundKey,
    customer,
    items: buildBurgerOrderItems(selectedWords, randomFn),
    needsCola,
    ruleTip,
    stageTag,
  };
}

/**
 * 데이 번호에 맞춰 초기 손님 주문 목록을 생성합니다.
 */
export function buildDayOrders(
  dayNumber: number,
  randomFn: () => number = Math.random,
): DayOrderPlan[] {
  const config = getDayConfig(dayNumber);
  const list: DayOrderPlan[] = [];
  let prevKey = '';
  let prevCustomerId: CustomerCharacter['id'] | undefined;
  for (let i = 0; i < config.customerCount; i++) {
    const plan = buildSingleDayOrder(dayNumber, i, prevKey, randomFn, prevCustomerId);
    prevKey = plan.roundKey;
    prevCustomerId = plan.customer.id;
    list.push(plan);
  }
  return list;
}

/**
 * 기다린 시간에 따른 지연 할인(원)을 계산합니다.
 */
export function calculateWaitPenalty(waitSeconds: number): number {
  if (waitSeconds >= PRACTICE_ANGRY_SEC) return WAIT_PENALTY_ANGRY;
  if (waitSeconds >= PRACTICE_WORRIED_SEC) return WAIT_PENALTY_WORRIED;
  return 0;
}

/**
 * 버거 1건 서빙 시 영수증 항목별 판매 요금(재료 수별 버거값 + 콜라 + VIP/콤보 팁 - 기다림 할인)을 계산합니다.
 */
export function calculateBurgerPayment(options: {
  isFirstTry: boolean;
  combo: number;
  isVip: boolean;
  hasColaSet: boolean;
  ingredientCount?: number;
  waitSeconds?: number;
}): {
  burgerPrice: number;
  colaPrice: number;
  bonusTip: number;
  waitPenalty: number;
  totalPrice: number;
  isFever: boolean;
} {
  const baseByCount = getBaseBurgerPrice(options.ingredientCount ?? 4);
  const burgerPrice = options.isFirstTry ? baseByCount : Math.max(500, baseByCount - 500);
  const colaPrice = options.hasColaSet ? 1000 : 0;
  const comboBonus = options.combo >= 2 ? Math.min((options.combo - 1) * 500, 2000) : 0;
  const isFever = options.combo >= 3;
  const baseSubtotal = burgerPrice + colaPrice;
  const vipBonus = options.isVip ? baseSubtotal : 0;
  const feverBonus = isFever ? Math.round(((baseSubtotal + comboBonus) * 0.25) / 100) * 100 : 0;
  const bonusTip = comboBonus + vipBonus + feverBonus;
  const waitPenalty = calculateWaitPenalty(options.waitSeconds ?? 0);
  const totalPrice = Math.max(500, burgerPrice + colaPrice + bonusTip - waitPenalty);

  return {
    burgerPrice,
    colaPrice,
    bonusTip,
    waitPenalty,
    totalPrice,
    isFever,
  };
}

/**
 * 하루 영업이 끝났을 때 전체 판매 기록을 영수증 정산 요약으로 집계합니다.
 */
export function summarizeDaySales(
  dayNumber: number,
  sales: readonly SaleRecord[],
): DaySettlementSummary {
  const config = getDayConfig(dayNumber);
  const burgerRevenue = sales.reduce((sum, s) => sum + s.burgerPrice, 0);
  const colaRevenue = sales.reduce((sum, s) => sum + s.colaPrice, 0);
  const bonusRevenue = sales.reduce((sum, s) => sum + s.bonusTip, 0);
  const waitPenaltyTotal = sales.reduce((sum, s) => sum + s.waitPenalty, 0);
  const totalRevenue = sales.reduce((sum, s) => sum + s.totalPrice, 0);
  const setCount = sales.filter((s) => s.hasColaSet).length;
  const vipCount = sales.filter((s) => s.isVip).length;
  const perfectCount = sales.filter((s) => s.wasFirstTry).length;
  const reachedTarget = totalRevenue >= config.targetSales;

  let stars = 1;
  if (reachedTarget && sales.length > 0 && perfectCount >= Math.max(1, sales.length - 1)) {
    stars = 3;
  } else if (reachedTarget || (sales.length > 0 && perfectCount >= Math.ceil(sales.length * 0.6))) {
    stars = 2;
  }

  return {
    dayNumber: config.dayNumber,
    servedCount: sales.length,
    setCount,
    vipCount,
    perfectCount,
    burgerRevenue,
    colaRevenue,
    bonusRevenue,
    waitPenaltyTotal,
    totalRevenue,
    targetSales: config.targetSales,
    reachedTarget,
    stars,
  };
}


