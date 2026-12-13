import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Music,
  ReceiptText,
  RotateCcw,
  SkipForward,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  HELPER_STAFF_MASCOT,
  SHOP_BG_IMAGE,
  type BurgerIngredientStyle,
} from '../data/burgerShopData';
import {
  DICTIONARY_WORDS,
  type DictionaryWord,
} from '../data/dictionaryWords';
import {
  CLOSING_WARNING_SEC,
  DAILY_SOLDOUT_REVENUE,
  COLA_OVERFLOW_PERCENT,
  COLA_TARGET_PERCENT,
  COMFY_CHAIR_BONUS_SEC,
  CUSTOMER_LEAVE_SEC,
  FRIES_COOK_SEC,
  FRIES_GOLDEN_BONUS,
  FRIES_GRACE_SEC,
  FRIES_PERFECT_END,
  FRIES_PERFECT_START,
  FRIES_ZONE_END,
  FRIES_ZONE_START,
  HURRY_WAIT_REDUCTION_SEC,
  MAX_DAYS,
  PEAK_TIME_SEC,
  SHOP_UPGRADES,
  buildSingleDayOrder,
  calculateBurgerPayment,
  calculateDayStars,
  evaluateColaFill,
  formatTimer,
  getChefRankTitle,
  getCustomerMood,
  getDayConfig,
  getHelperDailyUses,
  getFinalEndingTitle,
  summarizeDaySales,
  type BurgerOrderItem,
  type DayOrderPlan,
  type FriesState,
  type SaleRecord,
  type ShopUpgradeId,
} from '../logic/burgerGame';
import { evaluateOrderingAttempt, type OrderingEvaluation } from '../logic/koreanSort';
import { syncBgm } from '../logic/bgmPlayer';
import {
  playClosingBellSound,
  playColaTickSound,
  playComboSuccessSound,
  playFryReadySound,
  playFryStartSound,
  playHurryBellSound,
  playPeakTimeSound,
  playRemoveSound,
  playStageClearSound,
  playSuccessSound,
  playTapSound,
  playWrongSound,
} from '../logic/soundEffects';
import {
  BottomBunOnlySvg,
  BottomBunPlateSvg,
  FriesMachineSvg,
  IngredientArtSvg,
  TopBunSvg,
} from './BurgerFoodSvg';
import { ConfettiBurst } from './ConfettiBurst';
import type { ShopHighScores } from '../App';

interface BurgerShopGameProps {
  dayNumber: number;
  totalShopCoins: number;
  totalBurgersSold: number;
  totalStars: number;
  purchasedUpgrades: ShopUpgradeId[];
  onBuyUpgrade: (upgradeId: ShopUpgradeId, price: number) => void;
  onRecordDayStars: (dayNumber: number, stars: number) => void;
  highScores: ShopHighScores;
  runCumulativeCoins: number;
  onRecordDayResult: (dayNumber: number, dayRevenue: number) => void;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  devMode: boolean;
  onToggleBgm: () => void;
  onToggleSfx: () => void;
  onBackHome: () => void;
  onStartNextDay: (nextDay: number) => void;
  onSelectDevDay: (dayNumber: number) => void;
  onDevAddCoins?: (amount: number) => void;
  onRestartAll: () => void;
  onOpenChart: () => void;
  onEarnSale: (coins: number) => void;
  onOpenWordCard: (entry: DictionaryWord) => void;
}

interface PlacedLayer {
  word: string;
  ingredient: BurgerIngredientStyle;
}

export function BurgerShopGame({
  dayNumber,
  totalShopCoins,
  totalBurgersSold,
  totalStars,
  purchasedUpgrades,
  onBuyUpgrade,
  onRecordDayStars,
  highScores,
  runCumulativeCoins,
  onRecordDayResult,
  bgmEnabled,
  sfxEnabled,
  devMode,
  onToggleBgm,
  onToggleSfx,
  onBackHome,
  onStartNextDay,
  onSelectDevDay,
  onDevAddCoins,
  onRestartAll,
  onOpenChart,
  onEarnSale,
  onOpenWordCard,
}: BurgerShopGameProps) {
  const dayConfig = useMemo(() => getDayConfig(dayNumber), [dayNumber]);
  const hasColaMachine = purchasedUpgrades.includes('cola_machine');
  const hasFriesMachine = purchasedUpgrades.includes('fries_machine');
  const hasComfyChair = purchasedUpgrades.includes('comfy_chair');
  const hasIceNozzle = purchasedUpgrades.includes('ice_nozzle');
  const hasGoldenBasket = purchasedUpgrades.includes('golden_basket');
  const hasFlyerPromo = purchasedUpgrades.includes('flyer_promo');
  const hasTipJar = purchasedUpgrades.includes('tip_jar');
  const hasHelperStaff = purchasedUpgrades.includes('helper_staff');

  const [orderIndex, setOrderIndex] = useState(0);
  const [currentOrder, setCurrentOrder] = useState<DayOrderPlan>(() =>
    buildSingleDayOrder(dayNumber, 0, '', Math.random, undefined, true, false, true, {
      hasColaMachine,
      hasFriesMachine,
      hasFlyerPromo,
    }),
  );
  const [dayTimeLeft, setDayTimeLeft] = useState<number>(dayConfig.durationSec);
  const dayClosedRef = useRef(false);
  const closingBellPlayedRef = useRef(false);
  const peakTimePlayedRef = useRef(false);
  const colaStreakRef = useRef(currentOrder.needsCola ? 1 : -1);
  const friesStreakRef = useRef(currentOrder.needsFries ? 1 : -1);
  const burgerSinceSideRef = useRef(1);
  const [showClosingPopup, setShowClosingPopup] = useState(false);
  const [showPeakPopup, setShowPeakPopup] = useState(false);
  const [lastPraiseStamps, setLastPraiseStamps] = useState<string[]>([]);

  // 도우미 직원 (기본 하루 3회 + 추가 고용 시 1회씩 증가, 최대 6회)
  const maxHelperUses = getHelperDailyUses(purchasedUpgrades);
  const [helperUsesLeft, setHelperUsesLeft] = useState<number>(maxHelperUses);
  const [isHelperBuilding, setIsHelperBuilding] = useState(false);
  const [helperSpeech, setHelperSpeech] = useState<string | null>(null);
  const helperTimersRef = useRef<number[]>([]);

  const effectiveColaTarget = hasIceNozzle ? 76 : COLA_TARGET_PERCENT;
  const specialTrait = currentOrder.specialTrait;
  const effectiveLeaveSec = Math.max(
    25,
    CUSTOMER_LEAVE_SEC +
      (hasComfyChair ? COMFY_CHAIR_BONUS_SEC : 0) -
      (specialTrait === 'hurry' ? HURRY_WAIT_REDUCTION_SEC : 0),
  );
  const [showDayBanner, setShowDayBanner] = useState(Boolean(dayConfig.newFeatureBanner));

  const customer = currentOrder.customer;
  const orderItems = currentOrder.items;
  const needsBurger = currentOrder.needsBurger !== false;
  const needsCola = hasColaMachine && currentOrder.needsCola;
  const needsFries = hasFriesMachine && currentOrder.needsFries;

  // 버거 조립 상태: 아래빵 -> 가나다순 재료 -> 윗빵 + 콜라 + 감자튀김
  const [hasBottomBun, setHasBottomBun] = useState(false);
  const [toppings, setToppings] = useState<PlacedLayer[]>([]);
  const [hasTopBun, setHasTopBun] = useState(false);

  // 콜라 기계 상태
  const [colaLevel, setColaLevel] = useState(0);
  const [isPouringCola, setIsPouringCola] = useState(false);
  const [colaOverflowMsg, setColaOverflowMsg] = useState(false);

  // 감자튀김 기계 상태 (황금 바삭존 타이밍 맞추기)
  const [friesState, setFriesState] = useState<FriesState>('idle');
  const [friesProgress, setFriesProgress] = useState(0); // 0 ~ 100 (60~92 황금존, 70~84 퍼펙트)
  const [friesGraceLeft, setFriesGraceLeft] = useState(FRIES_GRACE_SEC);
  const [isGoldenFries, setIsGoldenFries] = useState(false);
  const [friesEarlyMsg, setFriesEarlyMsg] = useState(false);

  const [guideHint, setGuideHint] = useState<string | null>(null);
  const [cursorIndex, setCursorIndex] = useState(-1);

  const [evaluation, setEvaluation] = useState<OrderingEvaluation | null>(null);
  const [hadWrongInRound, setHadWrongInRound] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [customerLeftReason, setCustomerLeftReason] = useState<'timeout' | 'wrong_twice' | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [salesLog, setSalesLog] = useState<SaleRecord[]>([]);
  const [lastEarnedCoins, setLastEarnedCoins] = useState(0);
  const [lastComboBonus, setLastComboBonus] = useState(0);
  const [lastWaitPenalty, setLastWaitPenalty] = useState(0);
  const [customerLeft, setCustomerLeft] = useState(false);
  const [isDayClosed, setIsDayClosed] = useState(false);
  const [isSoldOutClose, setIsSoldOutClose] = useState(false);
  const [showSalesLog, setShowSalesLog] = useState(false);
  const [boughtThisReceipt, setBoughtThisReceipt] = useState<ShopUpgradeId[]>([]);

  const [roundWaitSec, setRoundWaitSec] = useState(0);
  const [typedState, setTypedState] = useState<{ text: string; count: number }>({
    text: '',
    count: 999,
  });

  const placedSet = useMemo(() => {
    const set = new Set<string>();
    for (const layer of toppings) {
      set.add(layer.word);
    }
    return set;
  }, [toppings]);

  const todayRevenue = useMemo(
    () => salesLog.reduce((sum, s) => sum + s.totalPrice, 0),
    [salesLog],
  );

  const allToppingsPlaced = toppings.length === orderItems.length;
  const isPeakTime = !isDayClosed && dayTimeLeft > 0 && dayTimeLeft <= PEAK_TIME_SEC;
  const liveStars = calculateDayStars(todayRevenue, dayConfig.targetSales);
  const correctOrder = useMemo(() => {
    return evaluateOrderingAttempt(orderItems.map((i) => i.word)).correctOrder;
  }, [orderItems]);
  const colaState = evaluateColaFill(colaLevel, effectiveColaTarget);
  const isColaSatisfied = !needsCola || colaState === 'ready';
  const isFriesSatisfied = !needsFries || friesState === 'collected';
  const isBurgerSatisfied = !needsBurger || (hasBottomBun && allToppingsPlaced && hasTopBun);
  const isReadyToServe = isBurgerSatisfied && isColaSatisfied && isFriesSatisfied;
  const isRoundSolved = evaluation?.isCorrect === true;
  const clearHelperTimers = useCallback(() => {
    for (const tid of helperTimersRef.current) {
      window.clearTimeout(tid);
    }
    helperTimersRef.current = [];
    setIsHelperBuilding(false);
    setHelperSpeech(null);
  }, []);

  useEffect(() => () => clearHelperTimers(), [clearHelperTimers]);

  const handleCallHelperStaff = useCallback(() => {
    if (
      !hasHelperStaff ||
      helperUsesLeft <= 0 ||
      isHelperBuilding ||
      !needsBurger ||
      isRoundSolved ||
      customerLeft ||
      isDayClosed
    ) {
      return;
    }
    clearHelperTimers();
    setHelperUsesLeft((prev) => Math.max(0, prev - 1));
    setIsHelperBuilding(true);
    setHelperSpeech('제가 만들어 드릴게요! 🍔✨');
    setEvaluation(null);
    setGuideHint(null);
    setHasBottomBun(false);
    setToppings([]);
    setHasTopBun(false);
    playTapSound(sfxEnabled);

    const itemByWord = new Map<string, BurgerOrderItem>(
      orderItems.map((it) => [it.word, it]),
    );
    const orderedLayers: PlacedLayer[] = correctOrder
      .map((w) => itemByWord.get(w))
      .filter((it): it is BurgerOrderItem => Boolean(it))
      .map((it) => ({ word: it.word, ingredient: it.ingredient }));

    const stepMs = 260;
    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        setHasBottomBun(true);
        playTapSound(sfxEnabled);
      }, 220),
    );

    orderedLayers.forEach((_, idx) => {
      timers.push(
        window.setTimeout(() => {
          setToppings(orderedLayers.slice(0, idx + 1));
          playTapSound(sfxEnabled);
        }, 220 + (idx + 1) * stepMs),
      );
    });

    const topBunDelay = 220 + (orderedLayers.length + 1) * stepMs;
    timers.push(
      window.setTimeout(() => {
        setHasTopBun(true);
        playSuccessSound(sfxEnabled);
        setHelperSpeech('완성! 얼른 서빙해 주세요! ✨');
      }, topBunDelay),
    );

    timers.push(
      window.setTimeout(() => {
        setIsHelperBuilding(false);
        setHelperSpeech(null);
      }, topBunDelay + 1350),
    );

    helperTimersRef.current = timers;
  }, [
    clearHelperTimers,
    correctOrder,
    customerLeft,
    hasHelperStaff,
    helperUsesLeft,
    isDayClosed,
    isHelperBuilding,
    isRoundSolved,
    needsBurger,
    orderItems,
    sfxEnabled,
  ]);

  // 가로 재료 바 총 칸 수: [아래빵] + [재료 1..N] + [윗빵]
  const totalBarSlots = orderItems.length + 2;

  const resetTrayState = useCallback(() => {
    clearHelperTimers();
    setHasBottomBun(false);
    setToppings([]);
    setHasTopBun(false);
    setColaLevel(0);
    setIsPouringCola(false);
    setColaOverflowMsg(false);
    setFriesState('idle');
    setFriesProgress(0);
    setFriesGraceLeft(FRIES_GRACE_SEC);
    setIsGoldenFries(false);
    setFriesEarlyMsg(false);
    setGuideHint(null);
    setCursorIndex(-1);
    setEvaluation(null);
    setHadWrongInRound(false);
    setWrongAttempts(0);
    setLastEarnedCoins(0);
    setLastComboBonus(0);
    setLastPraiseStamps([]);
    setLastWaitPenalty(0);
    setCustomerLeft(false);
    setCustomerLeftReason(null);
    setRoundWaitSec(0);
  }, [clearHelperTimers]);

  // 영업 중에는 게임 배경음악, 정산 영수증 화면에서는 인트로 음악 재생 (BGM 설정만 따름)
  useEffect(() => {
    syncBgm(isDayClosed ? 'intro' : 'game', bgmEnabled);
  }, [isDayClosed, bgmEnabled]);

  // 새 기계 오픈 안내 배너 자동 닫힘 (4.5초)
  useEffect(() => {
    if (!showDayBanner) return;
    const timer = window.setTimeout(() => setShowDayBanner(false), 4500);
    return () => window.clearTimeout(timer);
  }, [showDayBanner]);

  // 급한 손님 등장 시 종소리(땡땡땡~) 알림
  useEffect(() => {
    if (isDayClosed) return;
    if (currentOrder.specialTrait === 'hurry') {
      playHurryBellSound(sfxEnabled);
    }
  }, [currentOrder.orderIndex, currentOrder.specialTrait, isDayClosed, sfxEnabled]);

  // 하루 영업 시간 타이머 (3분 카운트다운)
  useEffect(() => {
    if (isDayClosed) return;
    const dayTimer = window.setInterval(() => {
      setDayTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(dayTimer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(dayTimer);
  }, [isDayClosed]);

  // 후반 1분 피크타임(러시아워) 시작 알림 & 팡파르
  useEffect(() => {
    if (
      !isDayClosed &&
      dayTimeLeft > 0 &&
      dayTimeLeft <= PEAK_TIME_SEC &&
      !peakTimePlayedRef.current
    ) {
      peakTimePlayedRef.current = true;
      playPeakTimeSound(sfxEnabled);
      setShowPeakPopup(true);
    }
  }, [dayTimeLeft, isDayClosed, sfxEnabled]);

  useEffect(() => {
    if (!showPeakPopup) return;
    const timer = window.setTimeout(() => setShowPeakPopup(false), 2600);
    return () => window.clearTimeout(timer);
  }, [showPeakPopup]);

  // 마감 30초 전 종소리 & 알림 팝업
  useEffect(() => {
    if (
      !isDayClosed &&
      dayTimeLeft > 0 &&
      dayTimeLeft <= CLOSING_WARNING_SEC &&
      !closingBellPlayedRef.current
    ) {
      closingBellPlayedRef.current = true;
      playClosingBellSound(sfxEnabled);
      setShowClosingPopup(true);
    }
  }, [dayTimeLeft, isDayClosed, sfxEnabled]);

  useEffect(() => {
    if (!showClosingPopup) return;
    const timer = window.setTimeout(() => setShowClosingPopup(false), 4000);
    return () => window.clearTimeout(timer);
  }, [showClosingPopup]);

  // 하루 시간이 끝나면 자동으로 영업 마감·정산 영수증으로 이동
  useEffect(() => {
    if (dayTimeLeft === 0 && !dayClosedRef.current) {
      dayClosedRef.current = true;
      const earnedStars = calculateDayStars(todayRevenue, dayConfig.targetSales);
      onRecordDayStars(dayNumber, earnedStars);
      onRecordDayResult(dayNumber, todayRevenue);
      playStageClearSound(sfxEnabled);
      setIsDayClosed(true);
    }
  }, [dayTimeLeft, sfxEnabled, todayRevenue, dayConfig.targetSales, dayNumber, onRecordDayStars, onRecordDayResult]);

  // 하루 매출 20만원 달성 시 재료 소진으로 조기 마감하여 다음 날로 이동 가능
  useEffect(() => {
    if (todayRevenue >= DAILY_SOLDOUT_REVENUE && !dayClosedRef.current) {
      dayClosedRef.current = true;
      onRecordDayStars(dayNumber, 3);
      onRecordDayResult(dayNumber, todayRevenue);
      playStageClearSound(sfxEnabled);
      setIsSoldOutClose(true);
      setIsDayClosed(true);
    }
  }, [todayRevenue, dayNumber, onRecordDayStars, onRecordDayResult, sfxEnabled]);

  // 손님 기다림 타이머 (30초 재촉 -> 50초 급함/화남 -> 60초 떠남)
  useEffect(() => {
    if (isRoundSolved || customerLeft || isDayClosed) return;
    const waitTimer = window.setInterval(() => {
      setRoundWaitSec((prev) => {
        const next = prev + 1;
        if (next >= effectiveLeaveSec) {
          window.clearInterval(waitTimer);
          playWrongSound(sfxEnabled);
          setCombo(0);
          setCustomerLeft(true);
          setCustomerLeftReason('timeout');
          return effectiveLeaveSec;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(waitTimer);
  }, [isRoundSolved, customerLeft, isDayClosed, sfxEnabled, effectiveLeaveSec]);

  // 꾹~ 눌러 콜라 따르기 애니메이션 루프 + 전역 손 뗌(pointerup) 안전장치
  useEffect(() => {
    if (!isPouringCola) return;
    const stopPouring = () => setIsPouringCola(false);
    window.addEventListener('pointerup', stopPouring);
    window.addEventListener('pointercancel', stopPouring);
    window.addEventListener('mouseup', stopPouring);
    window.addEventListener('touchend', stopPouring);
    window.addEventListener('blur', stopPouring);
    return () => {
      window.removeEventListener('pointerup', stopPouring);
      window.removeEventListener('pointercancel', stopPouring);
      window.removeEventListener('mouseup', stopPouring);
      window.removeEventListener('touchend', stopPouring);
      window.removeEventListener('blur', stopPouring);
    };
  }, [isPouringCola]);

  useEffect(() => {
    if (!isPouringCola || !needsCola || isRoundSolved || isDayClosed || colaOverflowMsg) return;

    const pourStep = dayNumber >= 4 ? 4.8 : 4.2;
    const pourTimer = window.setInterval(() => {
      setColaLevel((prev) => {
        const next = prev + pourStep;
        if (next > COLA_OVERFLOW_PERCENT) {
          setIsPouringCola(false);
          setColaOverflowMsg(true);
          playWrongSound(sfxEnabled);
          window.setTimeout(() => {
            setColaLevel(0);
            setColaOverflowMsg(false);
          }, 850);
          return COLA_OVERFLOW_PERCENT + 4;
        }
        if (Math.floor(next) % 12 === 0) {
          playColaTickSound(sfxEnabled, Math.round(next));
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(pourTimer);
  }, [isPouringCola, needsCola, isRoundSolved, isDayClosed, colaOverflowMsg, sfxEnabled, dayNumber]);

  // 감자튀김 황금 바삭존 타이머 (0~60% 예열 3초 -> 60~92% 황금 바삭존 3초 -> 92% 초과 시 탐)
  useEffect(() => {
    if (!needsFries || isRoundSolved || customerLeft || isDayClosed) return;
    if (friesState !== 'cooking' && friesState !== 'ready') return;

    const stepMs = 40;
    const speedMultiplier = dayNumber >= 4 ? 1.28 : 1;
    const preheatStep = (stepMs / ((FRIES_COOK_SEC / speedMultiplier) * 1000)) * FRIES_ZONE_START;
    const zoneSpan = FRIES_ZONE_END - FRIES_ZONE_START;
    const effectiveGraceSec = (FRIES_GRACE_SEC + (hasGoldenBasket ? 0.4 : 0)) / speedMultiplier;
    const zoneStep = (stepMs / (effectiveGraceSec * 1000)) * zoneSpan;

    const fryTimer = window.setInterval(() => {
      if (friesState === 'cooking') {
        setFriesProgress((prev) => {
          const next = prev + preheatStep;
          if (next >= FRIES_ZONE_START) {
            setFriesState('ready');
            setFriesGraceLeft(FRIES_GRACE_SEC);
            setFriesEarlyMsg(false);
            playFryReadySound(sfxEnabled);
            return FRIES_ZONE_START;
          }
          return next;
        });
      } else if (friesState === 'ready') {
        setFriesProgress((prev) => {
          const next = prev + zoneStep;
          const remaining = Math.max(0, ((FRIES_ZONE_END - next) / zoneSpan) * effectiveGraceSec);
          setFriesGraceLeft(remaining);
          if (next >= FRIES_ZONE_END) {
            setFriesState('burnt');
            playWrongSound(sfxEnabled);
            return 100;
          }
          return next;
        });
      }
    }, stepMs);

    return () => window.clearInterval(fryTimer);
  }, [friesState, needsFries, isRoundSolved, customerLeft, isDayClosed, sfxEnabled, dayNumber, hasGoldenBasket]);

  const handleFriesButton = useCallback(() => {
    if (!needsFries || isRoundSolved || customerLeft || isDayClosed) return;
    if (friesState === 'idle' || friesState === 'burnt') {
      setFriesProgress(0);
      setFriesGraceLeft(FRIES_GRACE_SEC);
      setIsGoldenFries(false);
      setFriesEarlyMsg(false);
      setFriesState('cooking');
      playFryStartSound(sfxEnabled);
    } else if (friesState === 'cooking') {
      // 너무 빨리 꺼내면 덜 익어서 실패! 처음부터 다시 튀겨야 함
      setFriesState('idle');
      setFriesProgress(0);
      setFriesGraceLeft(FRIES_GRACE_SEC);
      setFriesEarlyMsg(true);
      playWrongSound(sfxEnabled);
      window.setTimeout(() => setFriesEarlyMsg(false), 1100);
    } else if (friesState === 'ready') {
      const hitPerfect =
        friesProgress >= FRIES_PERFECT_START && friesProgress <= FRIES_PERFECT_END;
      setIsGoldenFries(hitPerfect);
      setFriesState('collected');
      playSuccessSound(sfxEnabled);
    }
  }, [needsFries, isRoundSolved, customerLeft, isDayClosed, friesState, friesProgress, sfxEnabled]);

  const handleSelectBottomBun = useCallback(() => {
    if (isRoundSolved) return;
    if (hasBottomBun) {
      setGuideHint('아래빵은 이미 쟁반에 올라가 있어요! 이제 가나다순으로 재료를 올려 주세요.');
      return;
    }
    playTapSound(sfxEnabled);
    setHasBottomBun(true);
    setGuideHint(null);
    setCursorIndex(-1);
  }, [hasBottomBun, isRoundSolved, sfxEnabled]);

  const handleSelectTopping = useCallback(
    (item: BurgerOrderItem) => {
      if (isRoundSolved) return;
      if (!hasBottomBun) {
        playWrongSound(sfxEnabled);
        setGuideHint('먼저 왼쪽의 🍞 아래빵부터 쟁반에 올려 주세요!');
        return;
      }
      if (hasTopBun) {
        setGuideHint('윗빵을 빼면 재료를 다시 바꿀 수 있어요!');
        return;
      }
      if (placedSet.has(item.word)) return;

      playTapSound(sfxEnabled);
      setToppings((prev) => [...prev, { word: item.word, ingredient: item.ingredient }]);
      setEvaluation(null);
      setGuideHint(null);
      setCursorIndex(-1);
    },
    [hasBottomBun, hasTopBun, isRoundSolved, placedSet, sfxEnabled],
  );

  const handleSelectTopBun = useCallback(() => {
    if (isRoundSolved) return;
    if (!hasBottomBun) {
      playWrongSound(sfxEnabled);
      setGuideHint('먼저 🍞 아래빵과 낱말 재료를 순서대로 올려 주세요!');
      return;
    }
    if (!allToppingsPlaced) {
      playWrongSound(sfxEnabled);
      setGuideHint(`아직 안 올린 재료가 ${orderItems.length - toppings.length}개 남아 있어요!`);
      return;
    }
    if (hasTopBun) return;

    playTapSound(sfxEnabled);
    setHasTopBun(true);
    setGuideHint(null);
  }, [
    allToppingsPlaced,
    hasBottomBun,
    hasTopBun,
    isRoundSolved,
    orderItems.length,
    sfxEnabled,
    toppings.length,
  ]);

  const handleUndoOne = useCallback(() => {
    if (isRoundSolved) return;
    setEvaluation(null);
    setGuideHint(null);
    if (hasTopBun) {
      playRemoveSound(sfxEnabled);
      setHasTopBun(false);
      return;
    }
    if (toppings.length > 0) {
      playRemoveSound(sfxEnabled);
      setToppings((prev) => prev.slice(0, -1));
      return;
    }
    if (hasBottomBun) {
      playRemoveSound(sfxEnabled);
      setHasBottomBun(false);
    }
  }, [hasBottomBun, hasTopBun, isRoundSolved, sfxEnabled, toppings.length]);

  const handleRemoveToppingAt = useCallback(
    (idx: number) => {
      if (isRoundSolved) return;
      playRemoveSound(sfxEnabled);
      setHasTopBun(false);
      setToppings((prev) => prev.filter((_, i) => i !== idx));
      setEvaluation(null);
      setGuideHint(null);
    },
    [isRoundSolved, sfxEnabled],
  );

  const handleTrashBurger = useCallback(() => {
    if (isRoundSolved) return;
    playRemoveSound(sfxEnabled);
    setHasBottomBun(false);
    setToppings([]);
    setHasTopBun(false);
    setEvaluation(null);
    setGuideHint(null);
  }, [isRoundSolved, sfxEnabled]);

  const handleServeBurger = useCallback(() => {
    if (isRoundSolved || customerLeft) return;
    if (needsBurger && (!hasBottomBun || !allToppingsPlaced || !hasTopBun)) {
      playWrongSound(sfxEnabled);
      setGuideHint('아래빵 → 가나다순 재료 → 윗빵까지 모두 올려야 서빙할 수 있어요!');
      return;
    }
    if (needsCola && colaState !== 'ready') {
      playWrongSound(sfxEnabled);
      setGuideHint('콜라 주문이 있어요! 콜라 버튼을 꾹~ 눌러 초록 목표선까지 채워 주세요!');
      return;
    }
    if (needsFries && friesState !== 'collected') {
      playWrongSound(sfxEnabled);
      if (friesState === 'burnt') {
        setGuideHint('감자튀김이 탔어요! 튀김기 버튼을 다시 눌러 새로 튀겨 주세요!');
      } else if (friesState === 'ready') {
        setGuideHint('감자튀김이 다 익었어요! 타기 전에 튀김기 버튼을 눌러 꺼내 주세요!');
      } else if (friesState === 'cooking') {
        setGuideHint('감자튀김이 튀겨지고 있어요! 조리가 끝나면 눌러서 꺼내 주세요!');
      } else {
        setGuideHint('감자튀김 주문이 있어요! 튀김기 버튼을 눌러 감자튀김을 만들어 주세요!');
      }
      return;
    }

    const result: OrderingEvaluation = needsBurger
      ? evaluateOrderingAttempt(toppings.map((t) => t.word))
      : {
          isCorrect: true,
          correctOrder: [],
          submittedOrder: [],
          explanation: '',
        };
    setEvaluation(result);
    setGuideHint(null);

    if (result.isCorrect) {
      const isFirstTry = !hadWrongInRound;
      const nextCombo = isFirstTry ? combo + 1 : 0;
      playComboSuccessSound(sfxEnabled, Math.max(1, nextCombo));
      const payment = calculateBurgerPayment({
        isFirstTry,
        combo: nextCombo,
        isVip: customer.isVip,
        hasBurger: needsBurger,
        isVowelOrder: currentOrder.isVowelOrder,
        hasColaSet: needsCola,
        hasFriesSet: needsFries,
        isGoldenFries,
        isPeakTime,
        specialTrait,
        hasIceNozzle,
        hasGoldenBasket,
        hasTipJar,
        ingredientCount: orderItems.length,
        waitSeconds: roundWaitSec,
      });

      const stamps: string[] = [];
      if (roundWaitSec <= 12) stamps.push('⚡ 번개 스피드!');
      if (isGoldenFries) stamps.push('🌟 황금 바삭 최고!');
      if (specialTrait === 'critic') stamps.push('🧐 평론가 대만족!');
      if (specialTrait === 'hurry') stamps.push('🏃 급한 손님 1.5배!');
      if (isPeakTime) stamps.push('🔥 피크타임 1.5배!');
      if (nextCombo >= 3) stamps.push(`🎵 ${nextCombo}연속 콤보!`);
      if (stamps.length === 0) {
        stamps.push(needsBurger ? '⭐ 완벽한 가나다순!' : '🥤🍟 빠른 사이드 서빙!');
      }
      setLastPraiseStamps(stamps.slice(0, 2));

      const saleRecord: SaleRecord = {
        orderNumber: orderIndex + 1,
        customerName: customer.name,
        isVip: customer.isVip,
        hasColaSet: needsCola,
        hasFriesSet: needsFries,
        wasFirstTry: isFirstTry,
        ingredientCount: orderItems.length,
        burgerPrice: payment.burgerPrice,
        colaPrice: payment.colaPrice,
        friesPrice: payment.friesPrice,
        bonusTip: payment.bonusTip,
        waitPenalty: payment.waitPenalty,
        totalPrice: payment.totalPrice,
        words: result.correctOrder,
      };

      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      setLastEarnedCoins(payment.totalPrice);
      setLastComboBonus(payment.comboBonus);
      setLastWaitPenalty(payment.waitPenalty);
      setSalesLog((prev) => [...prev, saleRecord]);
      onEarnSale(payment.totalPrice);
    } else {
      playWrongSound(sfxEnabled);
      const nextWrongAttempts = wrongAttempts + 1;
      setWrongAttempts(nextWrongAttempts);
      setHadWrongInRound(true);
      setCombo(0);

      const maxAllowedMistakes = specialTrait === 'critic' ? 1 : 2;
      if (nextWrongAttempts >= maxAllowedMistakes) {
        // 두 번째 오답: 손님이 화를 내며 그냥 돌아감 (0원)
        setLastEarnedCoins(0);
        setLastWaitPenalty(0);
        setCustomerLeft(true);
        setCustomerLeftReason('wrong_twice');
      } else {
        // 첫 번째 오답: 윗빵만 벗겨서 한 번 더 생각해 볼 기회를 줌
        setHasTopBun(false);
      }
    }
  }, [
    allToppingsPlaced,
    colaState,
    combo,
    customerLeft,
    wrongAttempts,
    customer.isVip,
    customer.name,
    friesState,
    hadWrongInRound,
    hasBottomBun,
    hasTopBun,
    isRoundSolved,
    currentOrder.isVowelOrder,
    needsBurger,
    needsCola,
    needsFries,
    onEarnSale,
    orderIndex,
    orderItems.length,
    roundWaitSec,
    sfxEnabled,
    toppings,
  ]);

  const handleAdvanceCustomerOrClose = useCallback((allowSideOnly: boolean = true) => {
    if (dayClosedRef.current) return;
    const nextIdx = orderIndex + 1;
    setOrderIndex(nextIdx);
    setCurrentOrder((prev) => {
      const canSpawnSide = allowSideOnly && prev.needsBurger !== false;
      const shouldForceSide =
        canSpawnSide && (hasColaMachine || hasFriesMachine) && burgerSinceSideRef.current >= 3;
      const next = buildSingleDayOrder(
        dayNumber,
        nextIdx,
        prev.roundKey,
        Math.random,
        prev.customer.id,
        canSpawnSide,
        shouldForceSide,
        allowSideOnly,
        {
          hasColaMachine,
          hasFriesMachine,
          hasFlyerPromo,
        },
      );
      burgerSinceSideRef.current = next.needsBurger ? burgerSinceSideRef.current + 1 : 0;
      // 연속으로 같은 사이드(콜라/감자튀김) 주문이 몰리지 않도록 보정 (사이드 전용 주문은 그대로 유지)
      if (next.needsBurger && hasColaMachine) {
        if (prev.needsCola && next.needsCola && colaStreakRef.current >= 1) {
          next.needsCola = false;
        } else if (!prev.needsCola && !next.needsCola && colaStreakRef.current <= -2) {
          next.needsCola = true;
        }
        colaStreakRef.current = next.needsCola
          ? Math.max(1, colaStreakRef.current + 1)
          : Math.min(-1, colaStreakRef.current - 1);
      }
      if (next.needsBurger && hasFriesMachine) {
        if (prev.needsFries && next.needsFries && friesStreakRef.current >= 1) {
          next.needsFries = false;
        } else if (!prev.needsFries && !next.needsFries && friesStreakRef.current <= -2) {
          next.needsFries = true;
        }
        friesStreakRef.current = next.needsFries
          ? Math.max(1, friesStreakRef.current + 1)
          : Math.min(-1, friesStreakRef.current - 1);
      }
      return next;
    });
    resetTrayState();
  }, [dayNumber, hasColaMachine, hasFlyerPromo, hasFriesMachine, orderIndex, resetTrayState]);

  const handleSkipOrder = useCallback(() => {
    if (isRoundSolved || customerLeft || isDayClosed) return;
    playRemoveSound(sfxEnabled);
    setCombo(0);
    handleAdvanceCustomerOrClose(false);
  }, [customerLeft, handleAdvanceCustomerOrClose, isDayClosed, isRoundSolved, sfxEnabled]);

  // 서빙 성공 또는 이탈 후 다음 손님으로 자동 전환 (2회 오답 시 정답 확인 시간 2.2초)
  useEffect(() => {
    if ((!isRoundSolved && !customerLeft) || isDayClosed) return;
    const delayMs = customerLeft && customerLeftReason === 'wrong_twice' ? 2200 : 1450;
    const autoTimer = window.setTimeout(() => {
      handleAdvanceCustomerOrClose(isRoundSolved);
    }, delayMs);

    return () => window.clearTimeout(autoTimer);
  }, [isRoundSolved, customerLeft, customerLeftReason, isDayClosed, handleAdvanceCustomerOrClose]);

  // 키보드 조작 지원 (← → 이동, Space 선택, Enter 서빙, C 콜라, F 감자튀김)
  useEffect(() => {
    if (isDayClosed) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCursorIndex((prev) =>
          prev < 0 ? totalBarSlots - 1 : (prev - 1 + totalBarSlots) % totalBarSlots,
        );
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCursorIndex((prev) => (prev < 0 ? 0 : (prev + 1) % totalBarSlots));
      } else if (e.key === ' ') {
        e.preventDefault();
        if (cursorIndex < 0) return;
        if (cursorIndex === 0) {
          handleSelectBottomBun();
        } else if (cursorIndex === totalBarSlots - 1) {
          handleSelectTopBun();
        } else {
          const item = orderItems[cursorIndex - 1];
          if (item) handleSelectTopping(item);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (isRoundSolved) {
          handleAdvanceCustomerOrClose();
        } else {
          handleServeBurger();
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndoOne();
      } else if ((e.key === 'c' || e.key === 'C') && needsCola && !isRoundSolved && !colaOverflowMsg && colaState !== 'ready') {
        if (!e.repeat) setIsPouringCola(true);
      } else if ((e.key === 'f' || e.key === 'F') && needsFries && !isRoundSolved) {
        if (!e.repeat) handleFriesButton();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'c' || e.key === 'C') {
        setIsPouringCola(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    cursorIndex,
    handleAdvanceCustomerOrClose,
    handleFriesButton,
    handleSelectBottomBun,
    handleSelectTopBun,
    handleSelectTopping,
    handleServeBurger,
    handleUndoOne,
    isDayClosed,
    isRoundSolved,
    needsCola,
    needsFries,
    orderItems,
    totalBarSlots,
  ]);

  // 손님 현재 기분/표정(normal | happy | worried | angry) 및 대사 결정
  const remainingCustomerSec = Math.max(0, effectiveLeaveSec - roundWaitSec);
  const patiencePercent = Math.max(
    0,
    Math.round((remainingCustomerSec / effectiveLeaveSec) * 100),
  );

  const expectedPayment = calculateBurgerPayment({
    isFirstTry: !hadWrongInRound,
    combo: 0,
    isVip: customer.isVip,
    hasBurger: needsBurger,
    isVowelOrder: currentOrder.isVowelOrder,
    hasColaSet: needsCola,
    hasFriesSet: needsFries,
    isGoldenFries,
    isPeakTime,
    specialTrait,
    hasIceNozzle,
    hasGoldenBasket,
    hasTipJar,
    ingredientCount: orderItems.length,
    waitSeconds: roundWaitSec,
  });

  const customerMood = customerLeft
    ? 'angry'
    : getCustomerMood({
        isSolved: isRoundSolved,
        isWrongAttempt: Boolean(evaluation && !evaluation.isCorrect),
        isColaOverflow: colaOverflowMsg,
        isFriesBurnt: friesState === 'burnt',
        isRush: false,
        patiencePercent,
        elapsedSeconds: roundWaitSec,
      });

  const activeCustomerImg =
    customerMood === 'angry'
      ? customer.images.angry
      : customerMood === 'worried'
        ? customer.images.worried
        : customer.images.normal;

  const isCatTone = customer.id === 'cat';
  let speechText = customer.greeting;

  if (!needsBurger) {
    if (needsCola && needsFries) {
      speechText = isCatTone
        ? '버거는 됐고, 시원한 콜라랑 감자튀김만 줘 냐옹!'
        : '버거는 배불러서요! 시원한 콜라랑 감자튀김만 주세요!';
    } else if (needsFries) {
      speechText = isCatTone
        ? '버거는 괜찮아! 바삭한 감자튀김만 하나 줘!'
        : '버거는 괜찮아요! 바삭한 감자튀김만 하나 주세요!';
    } else {
      speechText = isCatTone
        ? '목말라 죽겠어 냐옹! 콜라 한 잔만 얼른 줘!'
        : '목이 너무 말라요! 시원한 콜라 한 잔만 빨리 주세요!';
    }
  } else if (needsCola && needsFries) {
    speechText = customer.fullSetGreeting;
  } else if (needsFries) {
    speechText = customer.friesGreeting;
  } else if (needsCola) {
    speechText = customer.setGreeting;
  }

  if (specialTrait === 'critic' && needsBurger) {
    speechText = isCatTone
      ? `흠, 오늘 실력 좀 볼까? 한 번에 제대로 만들어 줘! ${speechText}`
      : `흠, 실력 좀 볼게요! 한 번에 딱 맞춰서 만들어 주세요! ${speechText}`;
  }

  if (customerLeft) {
    if (customerLeftReason === 'wrong_twice') {
      speechText =
        specialTrait === 'critic'
          ? isCatTone
            ? '실망이야! 한 번이라도 틀리면 안 먹어. 그냥 갈래!'
            : '아쉽네요, 한 번 틀리시면 곤란해요! 오늘은 그냥 갈게요.'
          : isCatTone
            ? '에이, 또 틀렸잖아! 오늘은 그냥 갈래!'
            : '아이고, 또 틀렸네요... 오늘은 그냥 갈게요!';
    } else {
      speechText = isCatTone
        ? '너무 오래 기다렸어! 배고파서 그냥 갈래 냐옹...'
        : customer.id === 'owl'
          ? '시간이 다 되었구먼... 다음 약속 때문에 먼저 가겠네!'
          : '으앙, 너무 오래 기다려서 배고파요... 다음에 또 올게요!';
    }
  } else if (evaluation?.isCorrect) {
    if (!needsBurger) {
      if (needsCola && needsFries) {
        speechText = isCatTone
          ? '냐옹~ 콜라에 감자튀김 조합 딱 좋아! 고마워!'
          : '우와, 콜라랑 감자튀김 조합 최고예요! 잘 먹을게요!';
      } else if (needsFries) {
        speechText = isCatTone
          ? '오, 갓 튀겨서 바삭바삭하네! 맛있게 먹을게 냐옹!'
          : '와~ 바삭바삭해서 진짜 맛있어요! 고마워요!';
      } else {
        speechText = isCatTone
          ? '캬~ 시원해서 살 것 같아! 고마워 냐옹!'
          : '캬~ 정말 시원해요! 목마른 게 싹 가셨어요!';
      }
    } else {
      speechText = customer.happyLine;
    }
  } else if (evaluation && !evaluation.isCorrect) {
    speechText = customer.oopsLine;
  } else if (colaOverflowMsg) {
    speechText = customer.colaOverflowLine;
  } else if (friesState === 'burnt') {
    speechText = customer.friesBurntLine;
  } else if (guideHint) {
    speechText = guideHint;
  } else if (customerMood === 'angry') {
    speechText = customer.angryLine;
  } else if (customerMood === 'worried') {
    speechText = customer.worriedLine;
  }

  let subTipText: string | null = null;
  if (evaluation && !evaluation.isCorrect) {
    subTipText = evaluation.explanation;
  } else if (!isRoundSolved && !guideHint) {
    subTipText = currentOrder.ruleTip;
  }

  // 타자기 대사 효과
  useEffect(() => {
    if (isDayClosed) return;
    const interval = window.setInterval(() => {
      setTypedState((prev) => {
        if (prev.text !== speechText) {
          return { text: speechText, count: Math.min(3, speechText.length) };
        }
        if (prev.count >= speechText.length) {
          window.clearInterval(interval);
          return prev;
        }
        return { text: speechText, count: Math.min(speechText.length, prev.count + 2) };
      });
    }, 22);

    return () => window.clearInterval(interval);
  }, [speechText, isDayClosed]);

  const revealedCount =
    typedState.text === speechText ? typedState.count : Math.min(3, speechText.length);
  const displayedSpeech = speechText.slice(0, revealedCount);
  const isTypingSpeech = revealedCount < speechText.length;

  const isWrongOrder = Boolean(evaluation && !evaluation.isCorrect);
  const moodMeta =
    customerMood === 'happy'
      ? { badge: '💖 대만족!', emoticon: '✨' }
      : isWrongOrder
        ? { badge: '😣 순서가 헷갈렸어요!', emoticon: '💢' }
        : customerMood === 'angry'
          ? { badge: '😤 곧 떠날 것 같아요!', emoticon: '💢' }
          : customerMood === 'worried'
            ? { badge: '💦 빨리 주세요!', emoticon: '💦' }
            : { badge: '😊 맛있게 만들어 주세요', emoticon: null };

  // === 하루 마감 정산 영수증 화면 ===
  if (isDayClosed) {
    const summary = summarizeDaySales(dayNumber, salesLog);
    const receiptStars = calculateDayStars(summary.totalRevenue, summary.targetSales);
    const rank = getChefRankTitle(totalShopCoins);
    const uniqueWords = Array.from(new Set(salesLog.flatMap((s) => s.words)));
    const isFourDayMilestone = dayNumber === MAX_DAYS;

    return (
      <main className="app-shell app-shell--relative">
        <ConfettiBurst active />
        <section className="receipt-card" aria-label={`DAY ${dayNumber} 하루 마감 정산 영수증`}>
          <div className="receipt-sawtooth" aria-hidden="true" />

          <div className="receipt-header">
            <div className="receipt-header-top">
              <span className="receipt-day-pill">
                {isFourDayMilestone || isSoldOutClose ? <Trophy size={16} /> : <ReceiptText size={16} />}
                <span>
                  {isSoldOutClose
                    ? `🔥 DAY ${dayNumber} 재료 소진 조기 마감 정산서`
                    : isFourDayMilestone
                      ? '🏆 4일 영업 완주 기념 정산서'
                      : `DAY ${dayNumber} 영업 마감 정산서`}
                </span>
              </span>
              <span
                className={`receipt-stamp ${isSoldOutClose || summary.reachedTarget ? 'receipt-stamp--pass' : 'receipt-stamp--cheer'}`}
              >
                {isSoldOutClose
                  ? '🔥 20만원 재료 소진 대박!'
                  : summary.reachedTarget
                    ? '🎉 목표 매출 달성!'
                    : '💪 내일은 더 대박!'}
              </span>
            </div>

            <div className="complete-stars" aria-label={`획득한 별 ${receiptStars}개`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={38}
                  fill={n <= receiptStars ? '#f59e0b' : '#e2e8f0'}
                  stroke={n <= receiptStars ? '#d97706' : '#cbd5e1'}
                />
              ))}
            </div>

            <h1 className="receipt-title">
              {isSoldOutClose
                ? `🔥 DAY ${dayNumber} 재료 완전 소진! 조기 마감!`
                : isFourDayMilestone
                  ? '🎉 4일 영업 완주! 계속 영업할 수 있어요!'
                  : `🧾 DAY ${dayNumber} · ${dayConfig.title}`}
            </h1>
            <p className="receipt-subtitle">
              {isSoldOutClose ? (
                <>
                  하루 매출 <strong>{DAILY_SOLDOUT_REVENUE.toLocaleString()}원</strong>을 달성해 준비한 재료가 모두 소진되었어요! 손님 <strong>{summary.servedCount}명</strong>에게 맛있는 버거를 대접했습니다.
                </>
              ) : (
                <>
                  오늘 하루 손님 <strong>{summary.servedCount}명</strong>에게 맛있는 버거를 대접했어요!
                </>
              )}
              {isFourDayMilestone && (
                <>
                  {' '}
                  4일 동안 총 <strong>{totalBurgersSold}개</strong>의 버거를 판매했습니다.
                </>
              )}
            </p>
          </div>

          {/* 영수증 정산 항목표 */}
          <div className="receipt-ledger">
            <div className="receipt-row">
              <span>🍔 수제 버거 판매 ({summary.servedCount}개)</span>
              <strong>{summary.burgerRevenue.toLocaleString()}원</strong>
            </div>
            {hasColaMachine && (
              <div className="receipt-row">
                <span>🥤 콜라 세트 보너스 ({summary.setCount}개)</span>
                <strong>+{summary.colaRevenue.toLocaleString()}원</strong>
              </div>
            )}
            {hasFriesMachine && (
              <div className="receipt-row">
                <span>🍟 감자튀김 세트 보너스 ({summary.friesCount}개)</span>
                <strong>+{summary.friesRevenue.toLocaleString()}원</strong>
              </div>
            )}
            <div className="receipt-row">
              <span>
                🌟 VIP · 콤보 보너스 팁
                {maxCombo >= 2 ? ` (최고 ${maxCombo}연속!)` : ''}
              </span>
              <strong>+{summary.bonusRevenue.toLocaleString()}원</strong>
            </div>
            {summary.waitPenaltyTotal > 0 && (
              <div className="receipt-row">
                <span>⏰ 오래 기다림 할인</span>
                <strong style={{ color: '#dc2626' }}>
                  -{summary.waitPenaltyTotal.toLocaleString()}원
                </strong>
              </div>
            )}

            <div className="receipt-divider" />

            <div className="receipt-row receipt-row--total">
              <span>💰 오늘의 총 판매 요금</span>
              <strong id="receipt-total-revenue">{summary.totalRevenue.toLocaleString()}원</strong>
            </div>

            <div className="receipt-goal-note">
              <span>🎯 오늘 목표 매출: {summary.targetSales.toLocaleString()}원</span>
              <span>
                🏦 보유 매출: <strong>{totalShopCoins.toLocaleString()}원</strong> ({rank.emoji}{' '}
                {rank.title})
              </span>
            </div>

            <div className="receipt-highscore-bar" aria-label="최고 기록">
              <span>
                🏆 최고 누적 매출 <strong>{highScores.bestTotalCoins.toLocaleString()}원</strong>
                {runCumulativeCoins > 0 && runCumulativeCoins >= highScores.bestTotalCoins && (
                  <em className="new-record-badge">NEW!</em>
                )}
              </span>
              <span>
                📅 최장 영업 <strong>DAY {Math.max(highScores.bestDay, dayNumber)}</strong> · 최고 일 매출{' '}
                <strong>{Math.max(highScores.bestDayRevenue, summary.totalRevenue).toLocaleString()}원</strong>
              </span>
            </div>
          </div>

          {isFourDayMilestone &&
            (() => {
              const ending = getFinalEndingTitle(totalStars);
              return (
                <div className="final-ending-card" aria-label="4일 완주 기념 등급">
                  <div className="final-ending-emoji">{ending.emoji}</div>
                  <div className="final-ending-stars">
                    4일 누적 별: ⭐ {totalStars} / {MAX_DAYS * 3}개
                  </div>
                  <h2 className="final-ending-title">{ending.title}</h2>
                  <p className="final-ending-sub">{ending.subtitle} 이제 5일차, 6일차... 무한 영업에 도전해 보세요!</p>
                </div>
              );
            })()}

          <div className="upgrade-shop-box" aria-label="내일을 위한 가게 업그레이드 상점">
              <div className="upgrade-shop-header">
                <h2 className="receipt-section-title">🛍️ 가게 업그레이드 상점 (내일부터 바로 적용!)</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {devMode && onDevAddCoins && (
                    <button
                      type="button"
                      className="dev-hud-day-btn"
                      onClick={() => onDevAddCoins(200000)}
                      title="개발자 모드: 상점에서 20만원 즉시 추가"
                    >
                      +20만
                    </button>
                  )}
                  <span className="upgrade-wallet-pill">💰 보유 {totalShopCoins.toLocaleString()}원</span>
                </div>
              </div>
              {(() => {
                const visibleUpgrades = SHOP_UPGRADES.filter((upg) => {
                  const ownedBeforeReceipt =
                    purchasedUpgrades.includes(upg.id) && !boughtThisReceipt.includes(upg.id);
                  return (
                    !ownedBeforeReceipt &&
                    dayNumber >= upg.unlockAfterDay &&
                    (!upg.requiresUpgrade || purchasedUpgrades.includes(upg.requiresUpgrade))
                  );
                }).sort((a, b) => {
                  const aFeat = a.id === 'cola_machine' || a.id === 'fries_machine' ? 0 : 1;
                  const bFeat = b.id === 'cola_machine' || b.id === 'fries_machine' ? 0 : 1;
                  return aFeat - bFeat;
                });

                if (visibleUpgrades.length === 0) {
                  return (
                    <p
                      style={{
                        margin: '8px 0 2px',
                        padding: '12px 14px',
                        borderRadius: '12px',
                        background: '#f0fdf4',
                        border: '1.5px solid #86efac',
                        color: '#166534',
                        fontWeight: 800,
                        fontSize: '0.95rem',
                        textAlign: 'center',
                      }}
                    >
                      🎉 지금 살 수 있는 업그레이드를 모두 구매했어요! 내일 영업을 시작해 보세요!
                    </p>
                  );
                }

                return (
                  <div className="upgrade-grid">
                    {visibleUpgrades.map((upg) => {
                      const boughtJustNow = boughtThisReceipt.includes(upg.id);
                      const canAfford = totalShopCoins >= upg.price;
                      const isFeaturedMachine =
                        (upg.id === 'cola_machine' || upg.id === 'fries_machine') && !boughtJustNow;
                      return (
                        <div
                          key={upg.id}
                          className={`upgrade-card ${
                            boughtJustNow ? 'upgrade-card--owned' : ''
                          } ${isFeaturedMachine ? 'upgrade-card--featured' : ''}`}
                        >
                          {isFeaturedMachine && (
                            <span className="upgrade-featured-badge">⭐ 새 메뉴 추천 기계!</span>
                          )}
                          <div className="upgrade-card-top">
                            <span className="upgrade-emoji">{upg.emoji}</span>
                            <strong className="upgrade-name">{upg.name}</strong>
                          </div>
                          <p className="upgrade-desc">{upg.desc}</p>
                          <button
                            type="button"
                            className={`upgrade-buy-btn ${
                              boughtJustNow ? 'upgrade-buy-btn--owned' : ''
                            } ${isFeaturedMachine && canAfford ? 'upgrade-buy-btn--featured' : ''}`}
                            disabled={boughtJustNow || !canAfford}
                            onClick={() => {
                              playSuccessSound(sfxEnabled);
                              onBuyUpgrade(upg.id, upg.price);
                              setBoughtThisReceipt((prev) =>
                                prev.includes(upg.id) ? prev : [...prev, upg.id],
                              );
                            }}
                          >
                            {boughtJustNow
                              ? '✅ 구매 완료!'
                              : canAfford
                                ? isFeaturedMachine
                                  ? `✨ ${upg.price.toLocaleString()}원 바로 사기!`
                                  : `${upg.price.toLocaleString()}원 구매`
                                : `${upg.price.toLocaleString()}원 (부족)`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

          {/* 상점 바로 아래 다음 날 영업 시작하기 버튼 */}
          <div className="complete-actions complete-actions--below-shop">
            <button
              type="button"
              id="next-day-btn"
              className="btn-primary btn-lg"
              onClick={() => onStartNextDay(dayNumber + 1)}
            >
              <span>
                ☀️ DAY {dayNumber + 1} 영업 시작하기!
                {dayNumber === 4 ? ' (무한 영업 시작!)' : ''}
              </span>
              <ArrowRight size={20} />
            </button>
            {dayNumber >= MAX_DAYS && (
              <button
                type="button"
                id="restart-all-btn"
                className="btn-ghost btn-lg"
                onClick={onRestartAll}
              >
                <RotateCcw size={18} />
                <span>1일차부터 다시</span>
              </button>
            )}
          </div>

          {/* 오늘 만든 낱말 사전 복습 */}
          {uniqueWords.length > 0 && (
            <div className="receipt-words-box">
              <div className="dict-discover-header">
                <BookOpen size={15} />
                <span>오늘 만든 낱말을 눌러 국어사전 뜻을 확인해 보세요!</span>
              </div>
              <div className="dict-chip-list">
                {uniqueWords.map((word) => {
                  const entry = DICTIONARY_WORDS[word];
                  if (!entry) return null;
                  return (
                    <button
                      key={word}
                      type="button"
                      className="dict-word-chip"
                      onClick={() => onOpenWordCard(entry)}
                    >
                      <span>📖 {word}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 손님별 판매 기록 (접이식 토글 탭) */}
          {salesLog.length > 0 && (
            <div className="receipt-orders-box receipt-orders-box--collapsible">
              <button
                type="button"
                className="receipt-orders-toggle"
                onClick={() => setShowSalesLog((prev) => !prev)}
                aria-expanded={showSalesLog}
              >
                <span className="receipt-section-title" style={{ margin: 0 }}>
                  📋 손님별 판매 기록 ({salesLog.length}건)
                </span>
                <span className="receipt-orders-toggle-hint">
                  {showSalesLog ? '접기' : '펼쳐보기'}
                  {showSalesLog ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </span>
              </button>
              {showSalesLog && (
                <div className="receipt-orders-list">
                  {salesLog.map((sale) => (
                    <div key={sale.orderNumber} className="receipt-order-item">
                      <div className="receipt-order-left">
                        <span className="receipt-order-no">#{sale.orderNumber}</span>
                        <span className="receipt-order-customer">
                          {sale.isVip ? '👑 ' : ''}
                          {sale.customerName}
                        </span>
                        <span className="receipt-order-menu">
                          {sale.burgerPrice === 0
                            ? sale.hasColaSet && sale.hasFriesSet
                              ? '🥤+🍟 사이드 세트'
                              : sale.hasFriesSet
                                ? '🍟 감튀 단품'
                                : '🥤 콜라 단품'
                            : sale.hasColaSet && sale.hasFriesSet
                              ? '🍔+🥤+🍟 풀세트'
                              : sale.hasFriesSet
                                ? '🍔+🍟 감튀세트'
                                : sale.hasColaSet
                                  ? '🍔+🥤 콜라세트'
                                  : '🍔 단품'}
                        </span>
                        {sale.waitPenalty > 0 && (
                          <span
                            className="receipt-order-menu"
                            style={{ color: '#b91c1c', backgroundColor: '#fee2e2' }}
                          >
                            지연 -{sale.waitPenalty}원
                          </span>
                        )}
                      </div>
                      <strong className="receipt-order-price">
                        {sale.totalPrice.toLocaleString()}원
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    );
  }

  // 카운터 레이아웃 클래스 (1일차 버거만 / 2일차 콜라 / 3~4일차 콜라+감자튀김)
  const sideStationModeClass =
    hasColaMachine && hasFriesMachine
      ? 'jjang-side-station--both'
      : hasColaMachine || hasFriesMachine
        ? 'jjang-side-station--cola-only'
        : 'jjang-side-station--burger-only';

  return (
    <main className="app-shell app-shell--game app-shell--relative">
      <ConfettiBurst active={isRoundSolved} />

      {/* 상단 매장 HUD 바 */}
      <header className="game-header">
        <button
          type="button"
          id="game-back-home-btn"
          className="btn-ghost"
          onClick={onBackHome}
        >
          <ArrowLeft size={18} />
          <span>타이틀</span>
        </button>

        <div className="game-progress-group">
          <span
            className="game-stage-pill"
            style={{ backgroundColor: dayConfig.accentColor }}
          >
            ☀️ DAY {dayNumber}
          </span>

          {devMode && (
            <div className="dev-hud-bar" role="group" aria-label="개발자 모드 날짜 이동">
              <span className="dev-hud-label">DEV</span>
              {[1, 2, 3, 4].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`dev-hud-day-btn ${d === dayNumber ? 'dev-hud-day-btn--active' : ''}`}
                  onClick={() => onSelectDevDay(d)}
                >
                  D{d}
                </button>
              ))}
              <button
                type="button"
                className="dev-hud-day-btn"
                onClick={() => onSelectDevDay(dayNumber + 1)}
                title="다음 날로 이동 (5일차 이상 테스트)"
              >
                +1일
              </button>
              {onDevAddCoins && (
                <button
                  type="button"
                  className="dev-hud-day-btn"
                  onClick={() => {
                    onDevAddCoins(200000);
                    setDayTimeLeft(0);
                  }}
                  title="20만원 지급 후 바로 영업 마감하여 상점으로 이동"
                >
                  +20만
                </button>
              )}
              <button
                type="button"
                className="dev-hud-day-btn"
                onClick={() => setDayTimeLeft(0)}
                title="즉시 영업 마감하여 영수증·상점으로 이동"
              >
                마감
              </button>
            </div>
          )}

          <span
            className={`hud-clock-pill ${dayTimeLeft <= CLOSING_WARNING_SEC ? 'hud-clock-pill--urgent' : ''}`}
            aria-label={`남은 영업 시간 ${formatTimer(dayTimeLeft)}`}
          >
            <Clock size={16} />
            <span>{formatTimer(dayTimeLeft)}</span>
          </span>

          <span
            className="hud-cash-counter"
            aria-label={`오늘 번 돈 ${todayRevenue}원`}
            title={`하루 매출 ${DAILY_SOLDOUT_REVENUE.toLocaleString()}원 달성 시 재료 소진으로 조기 마감!`}
          >
            <span aria-hidden="true">💰</span>
            <span>오늘 {todayRevenue.toLocaleString()}원</span>
          </span>

          <span
            className={`hud-goal-pill ${liveStars >= 2 ? 'hud-goal-pill--done' : ''}`}
            title={`목표 매출 ${dayConfig.targetSales.toLocaleString()}원`}
          >
            <span>🎯 {dayConfig.targetSales.toLocaleString()}원</span>
            <span className="hud-stars-mini" aria-label={`현재 별 ${liveStars}개`}>
              {'★'.repeat(liveStars)}
              {'☆'.repeat(3 - liveStars)}
            </span>
          </span>

          {isPeakTime && (
            <span className="hud-peak-pill" role="status">
              🔥 피크타임 1.5x
            </span>
          )}

          <span className="hud-total-counter" aria-label={`지금까지 모은 총 매출 ${totalShopCoins}원`}>
            <span aria-hidden="true">🏦</span>
            <span>누적 {totalShopCoins.toLocaleString()}원</span>
          </span>

          {combo >= 2 && (
            <span className="combo-pill combo-pill--fever">
              <Flame size={15} />
              <span>{combo}연속 콤보!</span>
            </span>
          )}
        </div>

        <div className="header-btn-row">
          <button
            type="button"
            id="game-bgm-toggle"
            className={`btn-audio-pill ${bgmEnabled ? '' : 'btn-audio-pill--off'}`}
            onClick={onToggleBgm}
            aria-label={bgmEnabled ? '배경음악 끄기' : '배경음악 켜기'}
            title={bgmEnabled ? '배경음악 끄기' : '배경음악 켜기'}
          >
            <Music size={15} />
            <span>{bgmEnabled ? '음악 ON' : '음악 OFF'}</span>
          </button>
          <button
            type="button"
            id="game-sfx-toggle"
            className={`icon-btn ${sfxEnabled ? '' : 'icon-btn--muted'}`}
            onClick={onToggleSfx}
            aria-label={sfxEnabled ? '효과음 끄기' : '효과음 켜기'}
            title={sfxEnabled ? '효과음 끄기' : '효과음 켜기'}
          >
            {sfxEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            type="button"
            id="game-open-chart-btn"
            className="btn-secondary"
            onClick={onOpenChart}
          >
            <BookMarked size={18} />
            <span>순서표</span>
          </button>
        </div>
      </header>

      {/* === 통합 레스토랑 게임 스테이지 === */}
      <div
        className="jjang-stage"
        style={{ backgroundImage: `url(${SHOP_BG_IMAGE})` }}
      >
        {/* 후반 1분 피크타임 알림 팝업 */}
        {showPeakPopup && !showClosingPopup && (
          <div className="peak-time-popup" role="alert" aria-live="assertive">
            <strong className="peak-time-title">🔥 피크타임 시작! 🔥</strong>
            <span className="peak-time-sub">지금부터 모든 팁 1.5배 대박!</span>
          </div>
        )}

        {/* 마감 30초 전 알림 팝업 */}
        {showClosingPopup && (
          <button
            type="button"
            className="closing-soon-popup"
            role="alert"
            aria-live="assertive"
            onClick={() => setShowClosingPopup(false)}
          >
            <BellRing size={26} className="closing-bell-icon" />
            <div className="closing-soon-copy">
              <strong>🔔 마감 30초 전!</strong>
              <span>마지막 손님 주문을 서둘러 완성해 주세요!</span>
            </div>
          </button>
        )}

        {/* 새 기계 해금 안내 토스트 (DAY 2, 3, 4 시작 시) */}
        {showDayBanner && dayConfig.newFeatureBanner && !showClosingPopup && (
          <button
            type="button"
            className="day-unlock-banner"
            role="status"
            onClick={() => setShowDayBanner(false)}
          >
            <span>{dayConfig.newFeatureBanner}</span>
          </button>
        )}

        {customer.isVip && !isRoundSolved && !customerLeft && roundWaitSec < 2 && (
          <div key={currentOrder.roundKey} className="vip-center-popup" role="status" aria-live="polite">
            <span>👑 VIP 등장!</span>
          </div>
        )}
        {isRoundSolved && lastEarnedCoins > 0 && (
          <div className="coin-center-popup" role="status" aria-live="polite">
            <span>+{lastEarnedCoins.toLocaleString()}원!</span>
            {lastComboBonus > 0 && (
              <span className="coin-center-combo-bonus coin-center-combo-bonus--fever">
                🔥 {combo}연속 콤보 보너스 +{lastComboBonus.toLocaleString()}원!
              </span>
            )}
            {lastPraiseStamps.length > 0 && (
              <div className="praise-stamp-row">
                {lastPraiseStamps.map((stamp) => (
                  <span key={stamp} className="praise-stamp-chip">
                    {stamp}
                  </span>
                ))}
              </div>
            )}
            {lastWaitPenalty > 0 && (
              <span className="coin-center-sub">오래 기다림 -{lastWaitPenalty}원</span>
            )}
          </div>
        )}
        {customerLeft && (
          <div className="coin-center-popup" style={{ color: '#ef4444' }} role="status" aria-live="polite">
            <span>
              {customerLeftReason === 'wrong_twice'
                ? '💢 손님이 화나서 돌아갔어요!'
                : '😢 손님이 떠났어요!'}
            </span>
            {customerLeftReason === 'wrong_twice' && (
              <>
                <span className="coin-center-sub">매출 0원</span>
                {evaluation && evaluation.correctOrder.length > 0 && (
                  <span className="wrong-answer-reveal">
                    📖 정답 순서: {evaluation.correctOrder.join(' → ')}
                  </span>
                )}
              </>
            )}
          </div>
        )}

        {/* 1층 영역: 대형 스탠딩 캐릭터 + 이름표 대화창 */}
        <section
          className={`vn-customer-stage vn-customer-stage--${customerMood}`}
          aria-label="손님 주문 대화창"
        >
          <div className={`vn-sprite-stage vn-sprite-stage--${customerMood}`}>
            {customer.isVip && <span className="vn-vip-badge">👑 VIP 2배</span>}
            {moodMeta.emoticon && (
              <span
                className={`vn-emoticon vn-emoticon--${customerMood}`}
                aria-hidden="true"
              >
                {moodMeta.emoticon}
              </span>
            )}
            <img
              key={`${customer.id}-${customerMood}`}
              src={activeCustomerImg}
              alt={`${customer.name} (${customerMood === 'angry' ? '화난 표정' : customerMood === 'worried' ? '난감한 표정' : '밝은 표정'})`}
              className={`vn-sprite-img vn-sprite-img--${customerMood}`}
            />
          </div>

          <div
            className={`vn-dialogue-window vn-dialogue-window--${customerMood}`}
            onClick={() => {
              if (isTypingSpeech) {
                setTypedState({ text: speechText, count: speechText.length });
              }
            }}
          >
            <div className="vn-dialogue-tail" aria-hidden="true" />

            <div className={`vn-nameplate vn-nameplate--${customerMood}`}>
              <span className="vn-nameplate-name">{customer.name}</span>
              <span className="vn-nameplate-role">{customer.roleTitle}</span>
            </div>

            <div className="vn-header-chips">
              {!isRoundSolved && (
                <div
                  className={`vn-patience-wrap vn-patience-wrap--dialogue vn-patience-wrap--top vn-patience-wrap--${customerMood}`}
                  aria-label={`손님 남은 기다림 시간 ${remainingCustomerSec}초`}
                >
                  <span className={`vn-patience-label vn-patience-label--${customerMood}`}>
                    {customerMood === 'angry'
                      ? '💢 곧 떠나요!'
                      : customerMood === 'worried'
                        ? '💦 서둘러요!'
                        : '😊 여유'}
                    <strong className="vn-patience-sec">{remainingCustomerSec}초</strong>
                  </span>
                  <div className="patience-bar-track patience-bar-track--large">
                    <div
                      className={`patience-bar-fill patience-bar-fill--${customerMood}`}
                      style={{ width: `${Math.max(4, patiencePercent)}%` }}
                    />
                  </div>
                </div>
              )}
              <span
                className={`reward-preview-pill ${customer.isVip ? 'reward-preview-pill--vip' : ''}`}
                aria-label={`이 주문 완성 시 예상 보상 ${expectedPayment.totalPrice}원`}
              >
                {customer.isVip ? '👑' : '💵'} 완성 시 +{expectedPayment.totalPrice.toLocaleString()}원
              </span>
            </div>

            <p className="vn-speech-text" aria-live="polite">
              {specialTrait === 'hurry' && !isRoundSolved && !customerLeft && (
                <>
                  <span className="vn-special-inline vn-special-inline--hurry">🏃 급한 손님 1.5배!</span>
                  <span className="vn-hurry-callout">급해요~! </span>
                </>
              )}
              {specialTrait === 'critic' && !isRoundSolved && !customerLeft && (
                <span className="vn-special-inline vn-special-inline--critic">🧐 평론가 · 1회 기회 +1,500원</span>
              )}
              {currentOrder.isVowelOrder && !isRoundSolved && !customerLeft && (
                <span className="vn-special-inline vn-special-inline--vowel">💎 모음 보너스 버거 8,000원!</span>
              )}
              <span className="vn-quote-mark" aria-hidden="true">“</span>
              {displayedSpeech}
              {!isTypingSpeech && <span className="vn-quote-mark" aria-hidden="true">”</span>}
              <span className="vn-cursor-triangle" aria-hidden="true">▼</span>
            </p>

            {subTipText && (
              <div className="vn-footer-bar">
                <p
                  className={`vn-subtip ${evaluation && !evaluation.isCorrect ? 'vn-subtip--warn' : ''}`}
                >
                  💡 {subTipText}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 2층 영역: 카운터 [빨간 쟁반 버거] + [기계들 & 서빙 벨] */}
        <section className="jjang-counter-zone" aria-label="버거 조리 카운터">
          {/* 왼쪽: 빨간 패스트푸드 쟁반 위 실시간 버거 */}
          <div className={`red-tray-station ${isRoundSolved ? 'red-tray-station--served' : ''}`}>
            <div className="tray-top-controls">
              <span className="tray-step-badge">
                {!needsBurger
                  ? isReadyToServe
                    ? '사이드 준비 완료! 서빙해 주세요 🔔'
                    : needsCola && colaState !== 'ready'
                      ? '🥤 콜라 채우기!'
                      : '🍟 감자튀김 준비하기!'
                  : !hasBottomBun
                    ? '1단계: 아래빵 올리기'
                    : !allToppingsPlaced
                      ? `2단계: 재료 가나다순 (${toppings.length}/${orderItems.length})`
                      : !hasTopBun
                        ? '3단계: 윗빵 덮기!'
                        : needsCola && colaState !== 'ready'
                          ? '콜라 채우기!'
                          : needsFries && friesState !== 'collected'
                            ? '감자튀김 준비하기!'
                            : '서빙 준비 완료! 🔔'}
              </span>

              {!isRoundSolved && (
                <div className="tray-mini-actions">
                  {hasHelperStaff && needsBurger && (
                    <button
                      type="button"
                      id="helper-staff-btn"
                      className="tray-mini-btn tray-mini-btn--helper"
                      onClick={handleCallHelperStaff}
                      disabled={helperUsesLeft <= 0 || isHelperBuilding || customerLeft}
                      title={`도우미 초코가 버거를 자동으로 완성해 줍니다 (하루 ${maxHelperUses}회)`}
                    >
                      <span>
                        🧑‍🍳 도우미 부르기 ({helperUsesLeft}/{maxHelperUses})
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    id="undo-layer-btn"
                    className="tray-mini-btn"
                    onClick={handleUndoOne}
                    disabled={!hasBottomBun || isHelperBuilding}
                    title="방금 올린 것 빼기 (Backspace)"
                  >
                    <Undo2 size={14} />
                    <span>빼기</span>
                  </button>
                  <button
                    type="button"
                    id="clear-slots-btn"
                    className="tray-mini-btn tray-mini-btn--danger"
                    onClick={handleTrashBurger}
                    disabled={!hasBottomBun || isHelperBuilding}
                    title="쟁반 비우기"
                  >
                    <Trash2 size={14} />
                    <span>버리기</span>
                  </button>
                </div>
              )}
            </div>

            <div
              className={`jjang-burger-canvas ${
                evaluation && !evaluation.isCorrect ? 'burger-tower--wobble' : ''
              }`}
              data-layers={toppings.length}
            >
              {isHelperBuilding && (
                <div className="helper-staff-overlay" role="status" aria-live="polite">
                  <div className="helper-staff-bubble">
                    <strong>{HELPER_STAFF_MASCOT.name}</strong>
                    <span>{helperSpeech ?? '제가 만들어 드릴게요! 🍔✨'}</span>
                  </div>
                  <img
                    src={HELPER_STAFF_MASCOT.imageSrc}
                    alt={HELPER_STAFF_MASCOT.name}
                    className="helper-staff-avatar"
                  />
                </div>
              )}

              {hasTopBun && (
                <div className="burger-steam-wrap" aria-hidden="true">
                  <span className="steam-puff">✨</span>
                  <span className="steam-puff steam-puff--2">♨️</span>
                  <span className="steam-puff steam-puff--3">✨</span>
                </div>
              )}

              {hasTopBun && (
                <button
                  type="button"
                  className="burger-top-bun-drop burger-top-bun-btn"
                  onClick={handleUndoOne}
                  disabled={isRoundSolved}
                  aria-label="윗빵 빼기"
                >
                  <TopBunSvg />
                </button>
              )}

              {toppings.length > 0 && (
                <div className="real-burger-stack">
                  {toppings.map((layer, idx) => {
                    const isWrongSpot =
                      evaluation &&
                      !evaluation.isCorrect &&
                      evaluation.firstMismatchIndex !== null &&
                      idx >= evaluation.firstMismatchIndex;

                    return (
                      <div
                        key={`${layer.word}-${idx}`}
                        className={`real-layer-row ${isWrongSpot ? 'real-layer-row--wrong' : ''}`}
                      >
                        <span className="real-floor-tag">{idx + 1}층</span>
                        <button
                          type="button"
                          id={`slot-${idx}`}
                          className="real-ingredient-btn"
                          onClick={() => handleRemoveToppingAt(idx)}
                          disabled={isRoundSolved}
                          aria-label={`${idx + 1}층 ${layer.word} 빼기`}
                        >
                          <IngredientArtSvg kind={layer.ingredient.kind} />
                          <span className="real-ingredient-word">{layer.word}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {!needsBurger ? (
                <div className="empty-tray-guide empty-tray-guide--side-only">
                  <div className="side-only-emoji">
                    {needsCola && needsFries ? '🥤🍟' : needsFries ? '🍟' : '🥤'}
                  </div>
                  <span className="empty-tray-hint">
                    <strong>버거 없이 사이드만 주문!</strong>
                    <br />
                    👉 오른쪽 기계에서 {needsCola && needsFries ? '콜라와 감자튀김' : needsFries ? '감자튀김' : '콜라'}만 준비해 바로 서빙해 주세요!
                  </span>
                </div>
              ) : hasBottomBun ? (
                <div className="burger-bottom-plate burger-bottom-plate--placed">
                  <BottomBunPlateSvg />
                </div>
              ) : (
                <div className="empty-tray-guide">
                  <div className="empty-plate-oval" aria-hidden="true" />
                  <span className="empty-tray-hint">
                    👇 아래 바에서 <strong>🍞 아래빵</strong>을 먼저 눌러 주세요!
                  </span>
                </div>
              )}
            </div>

            <div className="red-tray-lip" aria-hidden="true" />
          </div>

          {/* 오른쪽: 기계들(DAY 2 콜라 / DAY 3~4 콜라+감자튀김) + 서빙 벨 */}
          <div className={`jjang-side-station ${sideStationModeClass}`}>
            {/* 기계 영역 (2일차부터 표시) */}
            {(hasColaMachine || hasFriesMachine) && (
              <div className="machines-column">
                {/* 콜라 기계 (상점 해금) */}
                {hasColaMachine && (
                  <div className={`cola-machine ${!needsCola ? 'cola-machine--inactive' : ''}`}>
                    <div className="cola-machine-header">
                      <span className="cola-title">🥤 콜라</span>
                      <span
                        className={`cola-status-tag ${
                          colaState === 'ready'
                            ? 'cola-status-tag--ready'
                            : colaOverflowMsg
                              ? 'cola-status-tag--overflow'
                              : ''
                        }`}
                      >
                        {!needsCola
                          ? '주문 없음'
                          : colaOverflowMsg
                            ? '넘쳤어요!'
                            : colaState === 'ready'
                              ? '✅ 완성'
                              : `목표 ${effectiveColaTarget}%`}
                      </span>
                    </div>

                    <div className="cola-dispenser-bay">
                      <div className="cola-nozzle" aria-hidden="true" />
                      {isPouringCola && <div className="cola-stream" aria-hidden="true" />}

                      <div
                        className={`cola-cup ${colaOverflowMsg ? 'cola-cup--overflow' : ''} ${
                          colaState === 'ready' ? 'cola-cup--ready' : ''
                        }`}
                      >
                        {needsCola && (
                          <div
                            className="cola-safe-zone"
                            style={{ bottom: `${effectiveColaTarget}%`, height: `${100 - effectiveColaTarget}%` }}
                            aria-hidden="true"
                          />
                        )}
                        <div
                          className="cola-liquid"
                          style={{ height: `${Math.min(100, Math.round(colaLevel))}%` }}
                        >
                          {colaLevel > 4 && <div className="cola-foam" />}
                        </div>
                        {needsCola && (
                          <div
                            className="cola-target-line"
                            style={{ bottom: `${effectiveColaTarget}%` }}
                          >
                            <span className="cola-target-label">목표</span>
                          </div>
                        )}
                        {needsCola && colaLevel > 0 && (
                          <span className="cola-percent-badge">{Math.min(100, Math.round(colaLevel))}%</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      id="pour-cola-btn"
                      className={`cola-pour-btn ${isPouringCola ? 'cola-pour-btn--pouring' : ''} ${
                        isPouringCola && colaState === 'ready' ? 'cola-pour-btn--release' : ''
                      }`}
                      disabled={
                        !needsCola ||
                        isRoundSolved ||
                        colaOverflowMsg ||
                        (colaState === 'ready' && !isPouringCola)
                      }
                      onPointerDown={(e) => {
                        if (
                          !needsCola ||
                          isRoundSolved ||
                          colaOverflowMsg ||
                          colaState === 'ready'
                        ) {
                          return;
                        }
                        e.preventDefault();
                        setIsPouringCola(true);
                      }}
                      onPointerUp={() => setIsPouringCola(false)}
                      onPointerCancel={() => setIsPouringCola(false)}
                      onLostPointerCapture={() => setIsPouringCola(false)}
                    >
                      {!needsCola
                        ? '이번엔 콜라 없음'
                        : colaOverflowMsg
                          ? '💦 넘쳤어요! 다시 따르세요'
                          : isPouringCola && colaState === 'ready'
                            ? '✋ 지금 손을 떼세요!'
                            : colaState === 'ready'
                              ? '✅ 콜라 준비 완료!'
                              : isPouringCola
                                ? `🥤 따르는 중... (${Math.min(100, Math.round(colaLevel))}%)`
                                : '🥤 꾹~ 눌러 따르기 (C)'}
                    </button>
                  </div>
                )}

                {/* 감자튀김 기계 (상점 해금) */}
                {hasFriesMachine && (
                  <div
                    className={`fries-machine ${!needsFries ? 'fries-machine--inactive' : ''} fries-machine--${friesState}`}
                  >
                    <div className="fries-machine-header">
                      <span className="fries-title">🍟 감자튀김</span>
                      <span className={`fries-status-tag fries-status-tag--${friesState}`}>
                        {!needsFries
                          ? '주문 없음'
                          : friesEarlyMsg
                            ? '아직 덜 익었어요!'
                            : friesState === 'idle'
                              ? '대기 중'
                              : friesState === 'cooking'
                                ? '황금존 기다리기...'
                                : friesState === 'ready'
                                  ? friesProgress >= FRIES_PERFECT_START &&
                                    friesProgress <= FRIES_PERFECT_END
                                    ? `🌟 퍼펙트! (${friesGraceLeft.toFixed(1)}초)`
                                    : `✨ 바삭존! (${friesGraceLeft.toFixed(1)}초)`
                                  : friesState === 'collected'
                                    ? isGoldenFries
                                      ? `🌟 황금 바삭 +${FRIES_GOLDEN_BONUS}원`
                                      : '✅ 바삭 완성'
                                    : '🔥 탔어요!'}
                      </span>
                    </div>

                    <div className="fries-fryer-bay">
                      <FriesMachineSvg state={friesState} needsFries={needsFries} />
                      <div className="fries-timing-gauge" aria-label="황금 바삭존 타이밍 게이지">
                        <div className="fries-gauge-track">
                          <div
                            className="fries-gauge-zone fries-gauge-zone--crispy"
                            style={{
                              left: `${FRIES_ZONE_START}%`,
                              width: `${FRIES_ZONE_END - FRIES_ZONE_START}%`,
                            }}
                          />
                          <div
                            className="fries-gauge-zone fries-gauge-zone--perfect"
                            style={{
                              left: `${FRIES_PERFECT_START}%`,
                              width: `${FRIES_PERFECT_END - FRIES_PERFECT_START}%`,
                            }}
                          />
                          <div
                            className="fries-gauge-zone fries-gauge-zone--burn"
                            style={{
                              left: `${FRIES_ZONE_END}%`,
                              width: `${100 - FRIES_ZONE_END}%`,
                            }}
                          />
                          <div
                            className={`fries-gauge-fill fries-gauge-fill--${friesState}`}
                            style={{
                              width: `${
                                friesState === 'idle'
                                  ? 0
                                  : Math.min(100, friesProgress)
                              }%`,
                            }}
                          />
                          {(friesState === 'cooking' || friesState === 'ready') && (
                            <div
                              className={`fries-gauge-needle ${
                                friesState === 'ready' ? 'fries-gauge-needle--hot' : ''
                              }`}
                              style={{ left: `${Math.min(98, Math.max(2, friesProgress))}%` }}
                            />
                          )}
                        </div>
                        <div className="fries-gauge-labels" aria-hidden="true">
                          <span>덜 익음</span>
                          <span className="fries-gauge-label--gold">★ 황금 바삭존</span>
                          <span className="fries-gauge-label--burn">탐</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      id="fries-action-btn"
                      className={`fries-action-btn fries-action-btn--${friesState} ${
                        friesEarlyMsg ? 'fries-action-btn--early' : ''
                      } ${
                        friesState === 'ready' &&
                        friesProgress >= FRIES_PERFECT_START &&
                        friesProgress <= FRIES_PERFECT_END
                          ? 'fries-action-btn--perfect'
                          : ''
                      }`}
                      disabled={!needsFries || isRoundSolved || friesState === 'collected'}
                      onClick={handleFriesButton}
                    >
                      {!needsFries
                        ? '이번엔 감자튀김 없음'
                        : friesEarlyMsg
                          ? '🥶 덜 익었어요! 다시 튀기기 (F)'
                          : friesState === 'idle'
                            ? '🍟 튀김 시작! (F)'
                            : friesState === 'cooking'
                              ? '♨️ 황금존에 오면 누르세요! (F)'
                              : friesState === 'ready'
                                ? friesProgress >= FRIES_PERFECT_START &&
                                  friesProgress <= FRIES_PERFECT_END
                                  ? `🌟 지금 꺼내기! 퍼펙트! (F)`
                                  : `✨ 바삭존! 지금 꺼내기! (F)`
                                : friesState === 'collected'
                                  ? isGoldenFries
                                    ? `🌟 황금 바삭 완성! (+${FRIES_GOLDEN_BONUS}원)`
                                    : '✅ 감자튀김 준비 완료!'
                                  : '🔥 탔어요! 다시 튀기기 (F)'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 서빙 벨 + 어려운 주문 넘기기(패스) 버튼 */}
            {!isRoundSolved && !customerLeft ? (
              <div className="jjang-action-stack">
                <button
                  type="button"
                  id="check-answer-btn"
                  className={`jjang-serve-btn ${isReadyToServe ? 'jjang-serve-btn--ready' : ''}`}
                  onClick={handleServeBurger}
                >
                  <span className="serve-bell-icon" aria-hidden="true">🔔</span>
                  <span>손님께 서빙!</span>
                </button>
                <button
                  type="button"
                  id="skip-order-btn"
                  className="jjang-skip-btn"
                  onClick={handleSkipOrder}
                >
                  <SkipForward size={17} />
                  <span>어려워요 · 주문 넘기기 (패스)</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                id="next-round-btn"
                className="jjang-serve-btn jjang-serve-btn--next"
                onClick={() => handleAdvanceCustomerOrClose(isRoundSolved)}
              >
                <Sparkles size={20} />
                <span>{customerLeft ? '다음 손님을 맞이해요...' : '곧 다음 손님이 와요...'}</span>
              </button>
            )}
          </div>
        </section>

        {/* 3층 영역: 가로 재료 바 ([아래빵] + [낱말 재료들] + [윗빵]) */}
        <section
          className={`jjang-ingredient-bar ${!needsBurger ? 'jjang-ingredient-bar--disabled' : ''}`}
          aria-label="버거 재료 선택 바"
        >
          <button
            type="button"
            id="bar-bottom-bun"
            className={`bar-slot bar-slot--bun ${hasBottomBun ? 'bar-slot--used' : ''} ${
              cursorIndex === 0 ? 'bar-slot--cursor' : ''
            } ${needsBurger && !hasBottomBun && !isRoundSolved ? 'bar-slot--pulse' : ''}`}
            disabled={!needsBurger || hasBottomBun || isRoundSolved}
            onClick={handleSelectBottomBun}
          >
            {needsBurger && !hasBottomBun && !isRoundSolved && <span className="bar-next-tag">먼저!</span>}
            <div className="bar-slot-art">
              <BottomBunOnlySvg />
            </div>
            <span className="bar-slot-label">아래빵</span>
          </button>

          {orderItems.map((item, idx) => {
            const isUsed = placedSet.has(item.word);
            const slotIdx = idx + 1;
            return (
              <button
                key={item.word}
                type="button"
                id={`word-card-${item.word}`}
                className={`bar-slot ${isUsed ? 'bar-slot--used' : ''} ${
                  cursorIndex === slotIdx ? 'bar-slot--cursor' : ''
                }`}
                disabled={isUsed || isRoundSolved || isHelperBuilding}
                onClick={() => handleSelectTopping(item)}
              >
                <div className="bar-slot-art">
                  <IngredientArtSvg kind={item.ingredient.kind} />
                </div>
                <span className="bar-slot-label bar-slot-label--word">{item.word}</span>
              </button>
            );
          })}

          <button
            type="button"
            id="bar-top-bun"
            className={`bar-slot bar-slot--bun ${hasTopBun ? 'bar-slot--used' : ''} ${
              cursorIndex === totalBarSlots - 1 ? 'bar-slot--cursor' : ''
            } ${hasBottomBun && allToppingsPlaced && !hasTopBun && !isRoundSolved ? 'bar-slot--pulse' : ''}`}
            disabled={hasTopBun || isRoundSolved || isHelperBuilding}
            onClick={handleSelectTopBun}
          >
            {hasBottomBun && allToppingsPlaced && !hasTopBun && !isRoundSolved && (
              <span className="bar-next-tag">마무리!</span>
            )}
            <div className="bar-slot-art bar-slot-art--topbun">
              <TopBunSvg />
            </div>
            <span className="bar-slot-label">윗빵</span>
          </button>
        </section>

        {/* 미니 조작 안내 */}
        <div className="jjang-controls-hint">
          <span>
            👆 태블릿: 아래 재료를 톡톡 눌러 조립 · ⌨️ PC: ←→ 이동, Space 올리기
            {hasColaMachine ? ', C 콜라' : ''}
            {hasFriesMachine ? ', F 감자튀김' : ''}, Enter 서빙
          </span>
        </div>
      </div>
    </main>
  );
}
