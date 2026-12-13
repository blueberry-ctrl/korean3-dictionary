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
  needsFries: boolean;
  colaTargetPercent: number;
}

export const MAX_DAYS = 4;
export const COLA_TARGET_PERCENT = 84;
export const COLA_OVERFLOW_PERCENT = 100;

export const FRIES_COOK_SEC = 1.5; // 황금 바삭존 진입까지 조리 시간 (빠른 예열 1.5초)
export const FRIES_GRACE_SEC = 0.9; // 황금 바삭존 유지 시간 (0.9초 초과 시 탐)
export const FRIES_ZONE_START = 74; // 황금 바삭존 시작 (%)
export const FRIES_PERFECT_START = 78; // 퍼펙트 황금존 시작 (%)
export const FRIES_PERFECT_END = 83; // 퍼펙트 황금존 끝 (%)
export const FRIES_ZONE_END = 88; // 황금 바삭존 끝 (초과 시 탐)
export const FRIES_GOLDEN_BONUS = 500; // 퍼펙트 황금 바삭 보너스(원)
export type FriesState = 'idle' | 'cooking' | 'ready' | 'collected' | 'burnt';

export const PEAK_TIME_SEC = 60; // 마감 1분 전 피크타임 시작
export const DAILY_SOLDOUT_REVENUE = 200000; // 하루 20만원 달성 시 재료 소진 조기 마감
export const HURRY_WAIT_REDUCTION_SEC = 15; // 급한 손님 대기시간 단축(초)
export const COMFY_CHAIR_BONUS_SEC = 10; // 푹신한 의자 대기시간 연장(초)

export type SpecialCustomerTrait = 'normal' | 'hurry' | 'critic';
export type ShopUpgradeId =
  | 'cola_machine'
  | 'fries_machine'
  | 'comfy_chair'
  | 'ice_nozzle'
  | 'golden_basket'
  | 'flyer_promo'
  | 'tip_jar'
  | 'helper_staff'
  | 'helper_staff_extra_1'
  | 'helper_staff_extra_2'
  | 'helper_staff_extra_3';

export const HELPER_DAILY_USES = 3;

export function getHelperDailyUses(purchasedUpgrades: readonly ShopUpgradeId[]): number {
  if (!purchasedUpgrades.includes('helper_staff')) return 0;
  let total = HELPER_DAILY_USES;
  if (purchasedUpgrades.includes('helper_staff_extra_1')) total += 1;
  if (purchasedUpgrades.includes('helper_staff_extra_2')) total += 1;
  if (purchasedUpgrades.includes('helper_staff_extra_3')) total += 1;
  return total;
}

export interface ShopUpgradeItem {
  id: ShopUpgradeId;
  emoji: string;
  name: string;
  price: number;
  unlockAfterDay: number;
  requiresUpgrade?: ShopUpgradeId;
  desc: string;
}

export const SHOP_UPGRADES: readonly ShopUpgradeItem[] = [
  {
    id: 'cola_machine',
    emoji: '🥤',
    name: '콜라 기계',
    price: 10000,
    unlockAfterDay: 1,
    desc: '콜라 주문 손님이 찾아와요',
  },
  {
    id: 'comfy_chair',
    emoji: '🪑',
    name: '푹신한 의자',
    price: 25000,
    unlockAfterDay: 1,
    desc: '손님이 더 오래 기다려 줘요',
  },
  {
    id: 'fries_machine',
    emoji: '🍟',
    name: '감자튀김 기계',
    price: 20000,
    unlockAfterDay: 2,
    desc: '감자튀김 주문 손님이 찾아와요',
  },
  {
    id: 'ice_nozzle',
    emoji: '🧊',
    name: '고급 콜라 머신',
    price: 35000,
    unlockAfterDay: 2,
    requiresUpgrade: 'cola_machine',
    desc: '콜라를 더 쉽게 만들 수 있어요',
  },
  {
    id: 'flyer_promo',
    emoji: '📢',
    name: '동네 전단지 홍보',
    price: 30000,
    unlockAfterDay: 2,
    desc: 'VIP와 급한 손님이 더 자주 와요',
  },
  {
    id: 'golden_basket',
    emoji: '✨',
    name: '황금 튀김망',
    price: 45000,
    unlockAfterDay: 3,
    requiresUpgrade: 'fries_machine',
    desc: '감자튀김을 더 쉽게 만들 수 있어요',
  },
  {
    id: 'tip_jar',
    emoji: '💰',
    name: '반짝이는 팁 저금통',
    price: 40000,
    unlockAfterDay: 3,
    desc: '모든 손님이 팁을 500원 더 줘요',
  },
  {
    id: 'helper_staff',
    emoji: '🧑‍🍳',
    name: '도우미 직원 고용',
    price: 200000,
    unlockAfterDay: 1,
    desc: '하루 3번 직원이 버거를 대신 만들어 줘요',
  },
  {
    id: 'helper_staff_extra_1',
    emoji: '🐶',
    name: '추가 직원 고용 1',
    price: 100000,
    unlockAfterDay: 1,
    requiresUpgrade: 'helper_staff',
    desc: '도우미 직원이 하루에 4번 버거를 만들어 줘요',
  },
  {
    id: 'helper_staff_extra_2',
    emoji: '🐶',
    name: '추가 직원 고용 2',
    price: 150000,
    unlockAfterDay: 1,
    requiresUpgrade: 'helper_staff_extra_1',
    desc: '도우미 직원이 하루에 5번 버거를 만들어 줘요',
  },
  {
    id: 'helper_staff_extra_3',
    emoji: '👑',
    name: '추가 직원 고용 3',
    price: 200000,
    unlockAfterDay: 1,
    requiresUpgrade: 'helper_staff_extra_2',
    desc: '도우미 직원이 하루에 6번 버거를 만들어 줘요',
  },
];

export function calculateDayStars(revenue: number, targetRevenue: number): 0 | 1 | 2 | 3 {
  if (revenue >= Math.round(targetRevenue * 1.45)) return 3;
  if (revenue >= targetRevenue) return 2;
  if (revenue >= Math.round(targetRevenue * 0.5)) return 1;
  return 0;
}

export function getFinalEndingTitle(totalStars: number): {
  title: string;
  subtitle: string;
  emoji: string;
} {
  if (totalStars >= 10) {
    return {
      emoji: '🏆',
      title: '전설의 국어사전 버거 마스터',
      subtitle: '완벽한 가나다순 실력과 눈부신 순발력으로 마을 최고의 맛집이 되었어요!',
    };
  }
  if (totalStars >= 7) {
    return {
      emoji: '🌟',
      title: '우리 동네 인기 1등 버거 셰프',
      subtitle: '손님들이 매일 줄 서는 멋진 버거 가게로 키웠어요!',
    };
  }
  if (totalStars >= 4) {
    return {
      emoji: '🍔',
      title: '차곡차곡 성실한 버거 사장님',
      subtitle: '4일 동안 열심히 영업하며 국어사전 실력이 쑥쑥 자랐어요!',
    };
  }
  return {
    emoji: '🌱',
    title: '씩씩한 새내기 버거 요리사',
    subtitle: '끝까지 포기하지 않고 4일 영업을 완주했어요! 다시 도전하면 별이 더 쌓일 거예요!',
  };
}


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

export const VIP_RANDOM_CHANCE = 0.1;
export const VIP_GUARANTEED_INTERVAL = 9;

/**
 * 일반 손님(곰/고양이)과 가끔 등장하는 VIP 손님(황금 부엉이)을 선택합니다.
 * 같은 캐릭터가 연속으로 중복 등장하지 않도록 이전 손님을 제외하며, 스킵·실패 직후에는 VIP가 나오지 않습니다.
 */
export function pickCustomer(
  roundNumber: number,
  randomFn: () => number = Math.random,
  previousCustomerId?: CustomerCharacter['id'],
  allowVip: boolean = true,
  boostVip: boolean = false,
): CustomerCharacter {
  const vipCustomer = BURGER_CUSTOMERS[2]; // owl VIP
  const regularCustomers = BURGER_CUSTOMERS.filter((c) => !c.isVip);
  const canSpawnVip = allowVip && roundNumber >= 3 && previousCustomerId !== vipCustomer.id;
  const vipChance = boostVip ? 0.22 : VIP_RANDOM_CHANCE;
  const vipInterval = boostVip ? 6 : VIP_GUARANTEED_INTERVAL;

  if (
    canSpawnVip &&
    (roundNumber % vipInterval === 0 || randomFn() < vipChance)
  ) {
    return vipCustomer;
  }

  const nonRepeatRegulars = regularCustomers.filter((c) => c.id !== previousCustomerId);
  const pool = nonRepeatRegulars.length > 0 ? nonRepeatRegulars : regularCustomers;
  return pool[Math.floor(randomFn() * pool.length)];
}

/**
 * 세트 주문(콜라 포함 여부)을 결정합니다.
 * 2일차부터 콜라 기계가 들어오며, 1일차에는 항상 false, 2일차 이후에는 랜덤(약 50%, 단골 손님은 65%)입니다.
 */
export function shouldOrderCola(
  _roundNumber: number,
  isVip: boolean,
  randomFn: () => number = Math.random,
  dayNumber: number = 2,
): boolean {
  if (dayNumber < 2) return false;
  return randomFn() < (isVip ? 0.5 : 0.4);
}

/**
 * 감자튀김 주문 여부를 결정합니다.
 * 3일차부터 감자튀김 기계가 들어오며, 1~2일차에는 항상 false, 3일차 이후에는 랜덤(약 40%, 단골 손님은 50%)입니다.
 */
export function shouldOrderFries(
  _roundNumber: number,
  isVip: boolean,
  randomFn: () => number = Math.random,
  dayNumber: number = 3,
): boolean {
  if (dayNumber < 3) return false;
  return randomFn() < (isVip ? 0.5 : 0.4);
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
  hasFriesSet?: boolean;
  speedBonus?: number;
}): { coins: number; isFever: boolean } {
  const base = options.isFirstTry ? 2000 : 1000;
  const colaBonus = options.hasColaSet ? 800 : 0;
  const friesBonus = options.hasFriesSet ? 800 : 0;
  const comboBonus = options.combo >= 2 ? Math.min((options.combo - 1) * 400, 1600) : 0;
  const isFever = options.combo >= 3;
  const speed = options.speedBonus ?? 0;
  const subtotal = base + colaBonus + friesBonus + comboBonus + speed;
  const vipMultiplier = options.isVip ? 2 : 1;
  const feverMultiplier = isFever ? 1.5 : 1;

  return {
    coins: Math.round((subtotal * vipMultiplier * feverMultiplier) / 100) * 100,
    isFever,
  };
}

/**
 * 누적 영업 매출에 따른 셰프 칭호를 돌려줍니다.
 */
export function getChefRankTitle(coins: number): { title: string; emoji: string } {
  if (coins >= 70000) return { title: '전설의 버거 명장', emoji: '👑' };
  if (coins >= 40000) return { title: '특급 버거 셰프', emoji: '🌟' };
  if (coins >= 15000) return { title: '인기 버거 사장님', emoji: '🍔' };
  return { title: '꼬마 수습 셰프', emoji: '🐣' };
}

export type CustomerMood = 'normal' | 'happy' | 'worried' | 'angry';

export const DAY_DURATION_SEC = 180; // 하루 3분 영업
export const CLOSING_WARNING_SEC = 30; // 마감 30초 전 종소리 & 팝업
export const PRACTICE_WORRIED_SEC = 30; // 30초 넘으면 재촉 (난감한 표정)
export const PRACTICE_ANGRY_SEC = 50; // 50초부터 매우 급함 (화난 표정)
export const CUSTOMER_LEAVE_SEC = 60; // 1분(60초) 넘으면 손님 떠남
export const WAIT_PENALTY_WORRIED = 200;
export const WAIT_PENALTY_ANGRY = 500;

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

/**
 * 손님의 현재 표정과 기분(여유 / 대만족 / 재촉 / 화남)을 결정합니다.
 */
export function getCustomerMood(input: {
  isSolved: boolean;
  isWrongAttempt: boolean;
  isColaOverflow: boolean;
  isFriesBurnt?: boolean;
  isRush: boolean;
  patiencePercent: number;
  elapsedSeconds: number;
}): CustomerMood {
  if (input.isSolved) return 'happy';
  if (input.isWrongAttempt) return 'angry';
  if (input.isColaOverflow || input.isFriesBurnt) return 'worried';

  if (input.isRush) {
    if (input.patiencePercent <= 20) return 'angry';
    if (input.patiencePercent <= 50) return 'worried';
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
  hasColaMachine: boolean;
  hasFriesMachine: boolean;
  newFeatureBanner?: string;
}

export interface DayOrderPlan {
  orderIndex: number;
  roundKey: string;
  customer: CustomerCharacter;
  items: BurgerOrderItem[];
  needsBurger: boolean;
  isVowelOrder: boolean;
  needsCola: boolean;
  needsFries: boolean;
  specialTrait: SpecialCustomerTrait;
  ruleTip: string;
  stageTag: string;
}

export interface SaleRecord {
  orderNumber: number;
  customerName: string;
  isVip: boolean;
  hasColaSet: boolean;
  hasFriesSet: boolean;
  wasFirstTry: boolean;
  ingredientCount: number;
  burgerPrice: number;
  colaPrice: number;
  friesPrice: number;
  bonusTip: number;
  waitPenalty: number;
  totalPrice: number;
  words: string[];
}

export interface DaySettlementSummary {
  dayNumber: number;
  servedCount: number;
  setCount: number;
  friesCount: number;
  vipCount: number;
  perfectCount: number;
  burgerRevenue: number;
  colaRevenue: number;
  friesRevenue: number;
  bonusRevenue: number;
  waitPenaltyTotal: number;
  totalRevenue: number;
  targetSales: number;
  reachedTarget: boolean;
  stars: number;
}

/**
 * 데이(DAY 1 ~ DAY 4)별 테마, 영업 시간(3분), 기계 해금 및 목표 매출 설정을 반환합니다.
 */
export function getDayConfig(dayNumber: number): DayConfig {
  const safeDay = Math.max(1, Math.floor(dayNumber));

  if (safeDay === 1) {
    return {
      dayNumber: 1,
      title: '두근두근 가게 개업!',
      subtitle: '개업 첫날! 3분 동안 재료를 가나다순으로 쌓아 맛있는 버거를 서빙해 봐요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 4,
      targetSales: 12000,
      accentColor: '#ff73a5',
      hasColaMachine: false,
      hasFriesMachine: false,
    };
  }
  if (safeDay === 2) {
    return {
      dayNumber: 2,
      title: '시원한 콜라 기계 도착!',
      subtitle: '오늘부터 콜라 기계가 들어왔어요! 받침 순서 비교와 시원한 콜라 세트에 도전해 봐요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 5,
      targetSales: 18000,
      accentColor: '#3eb896',
      hasColaMachine: true,
      hasFriesMachine: false,
      newFeatureBanner: '🌟 2일차 영업 시작! 상점에서 콜라 기계를 사면 콜라 손님이 찾아와요!',
    };
  }
  if (safeDay === 3) {
    return {
      dayNumber: 3,
      title: '바삭바삭 감자튀김 기계 오픈!',
      subtitle: '오늘부터 감자튀김 기계가 들어왔어요! 조리가 끝나면 타기 전에 눌러서 꺼내 주세요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 5,
      targetSales: 24000,
      accentColor: '#f5975b',
      hasColaMachine: true,
      hasFriesMachine: true,
      newFeatureBanner: '🍟 3일차 오픈! 감자튀김 기계가 들어왔어요. 조리 완료 후 시간 안에 꺼내야 타지 않아요!',
    };
  }

  if (safeDay === 4) {
    return {
      dayNumber: 4,
      title: '줄 서는 인기 버거 맛집!',
      subtitle: '4일차! 5층 버거와 콜라, 감자튀김이 총출동하는 대박 영업에 도전해 봐요.',
      durationSec: DAY_DURATION_SEC,
      customerCount: 6,
      targetSales: 30000,
      accentColor: '#9778eb',
      hasColaMachine: true,
      hasFriesMachine: true,
      newFeatureBanner: '🌟 4일차 오픈! 5층 버거에 도전해 봐요! (20만원 달성 시 재료 소진 조기 마감)',
    };
  }
  return {
    dayNumber: safeDay,
    title: `${safeDay}일차 · 무한 단골 영업`,
    subtitle: '끝없는 도전! 하루 20만원 재료 소진 완판에 도전해 봐요.',
    durationSec: DAY_DURATION_SEC,
    customerCount: 6,
    targetSales: 30000 + (safeDay - 4) * 10000,
    accentColor: '#7c3aed',
    hasColaMachine: true,
    hasFriesMachine: true,
    newFeatureBanner: `🔥 ${safeDay}일차 영업 시작! 20만원 완판으로 조기 마감에 도전해 봐요!`,
  };
}

export const EASY_JUNGSEONG_ROUND_COUNT = 4;
export const VOWEL_INGREDIENT_COUNT = 2;

function getStageIndicesForDay(dayNumber: number): number[] {
  if (dayNumber === 1) return [0, 0, 0, 3]; // 1일차: 첫 자음(ㄱㄴㄷ) 위주 + 둘째 글자 (받침·모음·쌍자음 제외)
  if (dayNumber === 2) return [0, 2, 3]; // 2일차: 받침 문제 첫 등장 (모음·쌍자음 제외)
  if (dayNumber === 3) return [0, 2, 3, 0, 1, 2, 3]; // 3일차: 쉬운 모음 2개 비교가 가끔(7번 중 1번) 등장
  if (dayNumber === 4) return [0, 2, 3, 1, 0, 2, 3]; // 4일차: 복합 모음 포함 2개 비교가 가끔(7번 중 1번) 등장
  return [0, 2, 3, 1, 0, 4, 2, 3]; // 5일차+: 모음·쌍자음(1개 포함) 문제가 가끔(8번 중 1번) 등장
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
    const seq = [1, 2, 3, 2, 3, 3];
    return seq[orderIndex < seq.length ? orderIndex : 2 + ((orderIndex - 2) % 4)];
  }
  if (safeDay === 2 || safeDay === 3) {
    return 4;
  }
  return 5;
}

/**
 * 재료 개수에 따른 기본 버거 판매 가격을 돌려줍니다.
 */
export function getBaseBurgerPrice(
  ingredientCount: number,
  isVowelOrder: boolean = false,
): number {
  if (isVowelOrder) return 8000;
  return Math.max(1, ingredientCount) * 1000;
}

/**
 * 시간제 하루 영업 중 다음 손님 주문 1건을 연속으로 생성합니다. (재료 1~5개 지원)
 */
export interface OrderShopOptions {
  hasColaMachine?: boolean;
  hasFriesMachine?: boolean;
  hasFlyerPromo?: boolean;
}

export function buildSingleDayOrder(
  dayNumber: number,
  orderIndex: number,
  previousRoundKey: string = '',
  randomFn: () => number = Math.random,
  previousCustomerId?: CustomerCharacter['id'],
  allowSideOnly: boolean = true,
  forceSideOnly: boolean = false,
  allowVip: boolean = true,
  shopOptions?: OrderShopOptions,
): DayOrderPlan {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  const config = getDayConfig(safeDay);
  const allowedStages = getStageIndicesForDay(safeDay);
  const stageIdx = allowedStages[orderIndex % allowedStages.length];
  const stage = ORDERING_STAGES[stageIdx % ORDERING_STAGES.length];
  const isVowelStage = stage.id === 'jungseong';
  const targetCount = isVowelStage
    ? VOWEL_INGREDIENT_COUNT
    : getIngredientCountForOrder(safeDay, orderIndex);
  const isDay3EasyVowel = isVowelStage && safeDay === 3;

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

  const sourceWords = [...stage.rounds[pickedRoundIdx]];
  const selectedWords = isVowelStage
    ? pickDistinctWords(sourceWords, targetCount, randomFn)
    : sourceWords.slice(0, Math.min(targetCount, sourceWords.length));

  const hasColaEnabled = shopOptions?.hasColaMachine ?? config.hasColaMachine;
  const hasFriesEnabled = shopOptions?.hasFriesMachine ?? config.hasFriesMachine;
  const hasAnySideMachine = hasColaEnabled || hasFriesEnabled;
  const hasFlyerPromo = Boolean(shopOptions?.hasFlyerPromo);

  const roundNumber = orderIndex + 1;
  const customer = pickCustomer(roundNumber, randomFn, previousCustomerId, allowVip, hasFlyerPromo);

  // 사이드 기계가 해금되어 있으면 약 30% 확률(또는 버거 3연속 후 확정)로 사이드 전용 손님 등장
  const isSideOnly =
    allowSideOnly &&
    hasAnySideMachine &&
    orderIndex > 0 &&
    !customer.isVip &&
    (forceSideOnly || randomFn() < 0.3);

  let needsBurger = !isSideOnly;
  let needsCola = hasColaEnabled
    ? shouldOrderCola(roundNumber, customer.isVip, randomFn, Math.max(2, safeDay))
    : false;
  let needsFries = hasFriesEnabled
    ? shouldOrderFries(roundNumber, customer.isVip, randomFn, Math.max(3, safeDay))
    : false;

  if (isSideOnly) {
    if (hasColaEnabled && !hasFriesEnabled) {
      needsCola = true;
      needsFries = false;
    } else if (!hasColaEnabled && hasFriesEnabled) {
      needsCola = false;
      needsFries = true;
    } else {
      const sideRoll = randomFn();
      if (sideRoll < 0.35) {
        needsCola = true;
        needsFries = false;
      } else if (sideRoll < 0.7) {
        needsCola = false;
        needsFries = true;
      } else {
        needsCola = true;
        needsFries = true;
      }
    }
  }

  const stageTag = isSideOnly
    ? needsCola && needsFries
      ? '사이드 세트 주문'
      : needsCola
        ? '콜라 단품 주문'
        : '감자튀김 단품 주문'
    : selectedWords.length === 1
      ? '1층 쉬운 버거'
      : isDay3EasyVowel
        ? '쉬운 모음 비교'
        : stage.title.replace(/^\d+단계 · /, '');
  const ruleTip = isSideOnly
    ? '버거 없이 사이드 메뉴만 주문했어요! 오른쪽 기계에서 준비해 서빙해 주세요!'
    : selectedWords.length === 1
      ? '재료가 1개예요! 아래빵 → 재료 → 윗빵 순서대로 가볍게 올려 보세요!'
      : isDay3EasyVowel
        ? '기본 모음 순서예요: ㅏ → ㅓ → ㅗ → ㅜ → ㅡ → ㅣ'
        : stage.ruleTip;

  let specialTrait: SpecialCustomerTrait = 'normal';
  if (!customer.isVip && safeDay >= 2 && orderIndex > 0) {
    const traitRoll = randomFn();
    const hurryThreshold = hasFlyerPromo ? 0.5 : 0.34;
    if (!isSideOnly && safeDay >= 3 && traitRoll < 0.16) {
      specialTrait = 'critic';
    } else if (traitRoll < hurryThreshold) {
      specialTrait = 'hurry';
    }
  }

  return {
    orderIndex,
    roundKey: isSideOnly ? `side-${orderIndex}-${needsCola ? 'c' : ''}${needsFries ? 'f' : ''}` : roundKey,
    customer,
    items: needsBurger ? buildBurgerOrderItems(selectedWords, randomFn) : [],
    needsBurger,
    isVowelOrder: needsBurger && isVowelStage,
    needsCola,
    needsFries,
    specialTrait,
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
 * 버거 1건 서빙 시 영수증 항목별 판매 요금을 계산합니다.
 */
export function calculateBurgerPayment(options: {
  isFirstTry: boolean;
  combo: number;
  isVip: boolean;
  hasBurger?: boolean;
  isVowelOrder?: boolean;
  hasColaSet: boolean;
  hasFriesSet?: boolean;
  isGoldenFries?: boolean;
  isPeakTime?: boolean;
  specialTrait?: SpecialCustomerTrait;
  hasIceNozzle?: boolean;
  hasGoldenBasket?: boolean;
  hasTipJar?: boolean;
  ingredientCount?: number;
  waitSeconds?: number;
}): {
  burgerPrice: number;
  colaPrice: number;
  friesPrice: number;
  comboBonus: number;
  feverBonus: number;
  bonusTip: number;
  waitPenalty: number;
  totalPrice: number;
  isFever: boolean;
} {
  const hasBurger = options.hasBurger !== false;
  const isVowelOrder = Boolean(options.isVowelOrder);
  const baseByCount = getBaseBurgerPrice(options.ingredientCount ?? 4, isVowelOrder);
  const burgerPrice = hasBurger
    ? isVowelOrder
      ? 8000
      : options.isFirstTry
        ? baseByCount
        : Math.max(500, baseByCount - 500)
    : 0;
  const colaPrice = options.hasColaSet ? 2000 + (options.hasIceNozzle ? 300 : 0) : 0;
  const goldenBonus = options.isGoldenFries
    ? FRIES_GOLDEN_BONUS + (options.hasGoldenBasket ? 200 : 0)
    : 0;
  const friesPrice = options.hasFriesSet ? 2000 + goldenBonus : 0;
  const comboBonus = options.combo >= 2 ? Math.min((options.combo - 1) * 1000, 10000) : 0;
  const isFever = false;
  const baseSubtotal = burgerPrice + colaPrice + friesPrice;
  const vipBonus = options.isVip ? baseSubtotal : 0;
  const criticBonus = options.specialTrait === 'critic' ? 1500 : 0;
  const tipJarBonus = options.hasTipJar ? 500 : 0;
  const feverBonus = 0;
  const prePeakTip = comboBonus + vipBonus + criticBonus + tipJarBonus;
  const peakBonus = options.isPeakTime
    ? Math.max(500, Math.round((prePeakTip * 0.5) / 100) * 100)
    : 0;
  const waitPenalty = calculateWaitPenalty(options.waitSeconds ?? 0);
  const preHurryTotal = Math.max(
    500,
    burgerPrice + colaPrice + friesPrice + prePeakTip + peakBonus - waitPenalty,
  );
  // 급한 손님은 총 금액의 1.5배 지급!
  const hurryBonus =
    options.specialTrait === 'hurry' ? Math.round((preHurryTotal * 0.5) / 100) * 100 : 0;
  const bonusTip = prePeakTip + peakBonus + hurryBonus;
  const totalPrice = preHurryTotal + hurryBonus;

  return {
    burgerPrice,
    colaPrice,
    friesPrice,
    comboBonus,
    feverBonus,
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
  const friesRevenue = sales.reduce((sum, s) => sum + s.friesPrice, 0);
  const bonusRevenue = sales.reduce((sum, s) => sum + s.bonusTip, 0);
  const waitPenaltyTotal = sales.reduce((sum, s) => sum + s.waitPenalty, 0);
  const totalRevenue = sales.reduce((sum, s) => sum + s.totalPrice, 0);
  const setCount = sales.filter((s) => s.hasColaSet).length;
  const friesCount = sales.filter((s) => s.hasFriesSet).length;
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
    friesCount,
    vipCount,
    perfectCount,
    burgerRevenue,
    colaRevenue,
    friesRevenue,
    bonusRevenue,
    waitPenaltyTotal,
    totalRevenue,
    targetSales: config.targetSales,
    reachedTarget,
    stars,
  };
}
