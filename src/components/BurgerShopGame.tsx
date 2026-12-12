import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Clock,
  Flame,
  ReceiptText,
  RotateCcw,
  SkipForward,
  Sparkles,
  Star,
  Store,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  SHOP_BG_IMAGE,
  type BurgerIngredientStyle,
} from '../data/burgerShopData';
import {
  DICTIONARY_WORDS,
  type DictionaryWord,
} from '../data/dictionaryWords';
import {
  COLA_OVERFLOW_PERCENT,
  COLA_TARGET_PERCENT,
  CUSTOMER_LEAVE_SEC,
  buildSingleDayOrder,
  calculateBurgerPayment,
  evaluateColaFill,
  formatTimer,
  getChefRankTitle,
  getCustomerMood,
  getDayConfig,
  summarizeDaySales,
  type BurgerOrderItem,
  type DayOrderPlan,
  type DaySettlementSummary,
  type SaleRecord,
} from '../logic/burgerGame';
import { evaluateOrderingAttempt, type OrderingEvaluation } from '../logic/koreanSort';
import { syncBgm } from '../logic/bgmPlayer';
import {
  playColaTickSound,
  playRemoveSound,
  playStageClearSound,
  playSuccessSound,
  playTapSound,
  playWrongSound,
} from '../logic/soundEffects';
import {
  BottomBunOnlySvg,
  BottomBunPlateSvg,
  IngredientArtSvg,
  TopBunSvg,
} from './BurgerFoodSvg';
import { ConfettiBurst } from './ConfettiBurst';

interface BurgerShopGameProps {
  dayNumber: number;
  totalShopCoins: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
  onStartNextDay: (nextDay: number) => void;
  onOpenChart: () => void;
  onEarnSale: (coins: number) => void;
  onDayComplete: (summary: DaySettlementSummary) => void;
  onOpenWordCard: (entry: DictionaryWord) => void;
}

interface PlacedLayer {
  word: string;
  ingredient: BurgerIngredientStyle;
}

export function BurgerShopGame({
  dayNumber,
  totalShopCoins,
  soundEnabled,
  onToggleSound,
  onBackHome,
  onStartNextDay,
  onOpenChart,
  onEarnSale,
  onDayComplete,
  onOpenWordCard,
}: BurgerShopGameProps) {
  const dayConfig = useMemo(() => getDayConfig(dayNumber), [dayNumber]);
  const [orderIndex, setOrderIndex] = useState(0);
  const [currentOrder, setCurrentOrder] = useState<DayOrderPlan>(() =>
    buildSingleDayOrder(dayNumber, 0),
  );
  const [dayTimeLeft, setDayTimeLeft] = useState<number>(dayConfig.durationSec);
  const dayClosedRef = useRef(false);

  const customer = currentOrder.customer;
  const orderItems = currentOrder.items;
  const needsCola = currentOrder.needsCola;

  // 비비빅 버거짱 스타일 버거 조립 상태: 아래빵 -> 가나다순 재료 -> 윗빵 + 콜라
  const [hasBottomBun, setHasBottomBun] = useState(false);
  const [toppings, setToppings] = useState<PlacedLayer[]>([]);
  const [hasTopBun, setHasTopBun] = useState(false);
  const [colaLevel, setColaLevel] = useState(0);
  const [isPouringCola, setIsPouringCola] = useState(false);
  const [colaOverflowMsg, setColaOverflowMsg] = useState(false);
  const [guideHint, setGuideHint] = useState<string | null>(null);
  const [cursorIndex, setCursorIndex] = useState(-1);

  const [evaluation, setEvaluation] = useState<OrderingEvaluation | null>(null);
  const [hadWrongInRound, setHadWrongInRound] = useState(false);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [salesLog, setSalesLog] = useState<SaleRecord[]>([]);
  const [lastEarnedCoins, setLastEarnedCoins] = useState(0);
  const [lastWaitPenalty, setLastWaitPenalty] = useState(0);
  const [customerLeft, setCustomerLeft] = useState(false);
  const [isDayClosed, setIsDayClosed] = useState(false);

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
  const colaState = evaluateColaFill(colaLevel, COLA_TARGET_PERCENT);
  const isColaSatisfied = !needsCola || colaState === 'ready';
  const isReadyToServe = hasBottomBun && allToppingsPlaced && hasTopBun && isColaSatisfied;
  const isRoundSolved = evaluation?.isCorrect === true;

  // 가로 재료 바 총 칸 수: [아래빵] + [재료 1..N] + [윗빵]
  const totalBarSlots = orderItems.length + 2;

  const resetTrayState = useCallback(() => {
    setHasBottomBun(false);
    setToppings([]);
    setHasTopBun(false);
    setColaLevel(0);
    setIsPouringCola(false);
    setColaOverflowMsg(false);
    setGuideHint(null);
    setCursorIndex(-1);
    setEvaluation(null);
    setHadWrongInRound(false);
    setLastEarnedCoins(0);
    setLastWaitPenalty(0);
    setCustomerLeft(false);
    setRoundWaitSec(0);
  }, []);

  // 영업 중에는 게임 배경음악, 정산 영수증 화면에서는 인트로 음악 재생
  useEffect(() => {
    syncBgm(isDayClosed ? 'intro' : 'game', soundEnabled);
  }, [isDayClosed, soundEnabled]);

  // 하루 영업 시간 타이머 (4분 카운트다운)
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

  // 하루 시간이 끝나면 자동으로 영업 마감·정산 영수증으로 이동
  useEffect(() => {
    if (dayTimeLeft === 0 && !dayClosedRef.current) {
      dayClosedRef.current = true;
      const summary = summarizeDaySales(dayNumber, salesLog);
      playStageClearSound(soundEnabled);
      onDayComplete(summary);
      setIsDayClosed(true);
    }
  }, [dayTimeLeft, dayNumber, salesLog, soundEnabled, onDayComplete]);

  // 손님 기다림 타이머 (60초 난감 -> 90초 화남 -> 120초 떠남)
  useEffect(() => {
    if (isRoundSolved || customerLeft || isDayClosed) return;
    const waitTimer = window.setInterval(() => {
      setRoundWaitSec((prev) => {
        const next = prev + 1;
        if (next >= CUSTOMER_LEAVE_SEC) {
          window.clearInterval(waitTimer);
          playWrongSound(soundEnabled);
          setCombo(0);
          setCustomerLeft(true);
          return CUSTOMER_LEAVE_SEC;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(waitTimer);
  }, [isRoundSolved, customerLeft, isDayClosed, soundEnabled]);

  // 꾹~ 눌러 콜라 따르기 애니메이션 루프
  useEffect(() => {
    if (!isPouringCola || !needsCola || isRoundSolved || isDayClosed) return;

    const pourTimer = window.setInterval(() => {
      setColaLevel((prev) => {
        const next = prev + 4;
        if (next > COLA_OVERFLOW_PERCENT) {
          setIsPouringCola(false);
          setColaOverflowMsg(true);
          playWrongSound(soundEnabled);
          window.setTimeout(() => {
            setColaLevel(0);
            setColaOverflowMsg(false);
          }, 850);
          return COLA_OVERFLOW_PERCENT + 4;
        }
        if (next % 12 === 0) {
          playColaTickSound(soundEnabled, next);
        }
        return next;
      });
    }, 55);

    return () => window.clearInterval(pourTimer);
  }, [isPouringCola, needsCola, isRoundSolved, isDayClosed, soundEnabled]);

  const handleSelectBottomBun = useCallback(() => {
    if (isRoundSolved) return;
    if (hasBottomBun) {
      setGuideHint('아래빵은 이미 쟁반에 올라가 있어요! 이제 가나다순 재료를 올려 주세요.');
      return;
    }
    playTapSound(soundEnabled);
    setHasBottomBun(true);
    setGuideHint(null);
    setCursorIndex(-1);
  }, [hasBottomBun, isRoundSolved, soundEnabled]);

  const handleSelectTopping = useCallback(
    (item: BurgerOrderItem) => {
      if (isRoundSolved) return;
      if (!hasBottomBun) {
        playWrongSound(soundEnabled);
        setGuideHint('먼저 왼쪽의 🍞 아래빵부터 쟁반에 올려 주세요!');
        return;
      }
      if (hasTopBun) {
        setGuideHint('윗빵을 빼면 재료를 다시 바꿀 수 있어요!');
        return;
      }
      if (placedSet.has(item.word)) return;

      playTapSound(soundEnabled);
      setToppings((prev) => [...prev, { word: item.word, ingredient: item.ingredient }]);
      setEvaluation(null);
      setGuideHint(null);
      setCursorIndex(-1);
    },
    [hasBottomBun, hasTopBun, isRoundSolved, placedSet, soundEnabled],
  );

  const handleSelectTopBun = useCallback(() => {
    if (isRoundSolved) return;
    if (!hasBottomBun) {
      playWrongSound(soundEnabled);
      setGuideHint('먼저 🍞 아래빵과 낱말 재료를 순서대로 올려 주세요!');
      return;
    }
    if (!allToppingsPlaced) {
      playWrongSound(soundEnabled);
      setGuideHint(`아직 안 올린 재료가 ${orderItems.length - toppings.length}개 남아 있어요!`);
      return;
    }
    if (hasTopBun) return;

    playTapSound(soundEnabled);
    setHasTopBun(true);
    setGuideHint(null);
  }, [
    allToppingsPlaced,
    hasBottomBun,
    hasTopBun,
    isRoundSolved,
    orderItems.length,
    soundEnabled,
    toppings.length,
  ]);

  const handleUndoOne = useCallback(() => {
    if (isRoundSolved) return;
    setEvaluation(null);
    setGuideHint(null);
    if (hasTopBun) {
      playRemoveSound(soundEnabled);
      setHasTopBun(false);
      return;
    }
    if (toppings.length > 0) {
      playRemoveSound(soundEnabled);
      setToppings((prev) => prev.slice(0, -1));
      return;
    }
    if (hasBottomBun) {
      playRemoveSound(soundEnabled);
      setHasBottomBun(false);
    }
  }, [hasBottomBun, hasTopBun, isRoundSolved, soundEnabled, toppings.length]);

  const handleRemoveToppingAt = useCallback(
    (idx: number) => {
      if (isRoundSolved) return;
      playRemoveSound(soundEnabled);
      setHasTopBun(false);
      setToppings((prev) => prev.filter((_, i) => i !== idx));
      setEvaluation(null);
      setGuideHint(null);
    },
    [isRoundSolved, soundEnabled],
  );

  const handleTrashBurger = useCallback(() => {
    if (isRoundSolved) return;
    playRemoveSound(soundEnabled);
    setHasBottomBun(false);
    setToppings([]);
    setHasTopBun(false);
    setEvaluation(null);
    setGuideHint(null);
  }, [isRoundSolved, soundEnabled]);

  const handleServeBurger = useCallback(() => {
    if (isRoundSolved) return;
    if (!hasBottomBun || !allToppingsPlaced || !hasTopBun) {
      playWrongSound(soundEnabled);
      setGuideHint('아래빵 → 가나다순 재료 → 윗빵까지 모두 올려야 서빙할 수 있어요!');
      return;
    }
    if (needsCola && colaState !== 'ready') {
      playWrongSound(soundEnabled);
      setGuideHint('세트 손님이에요! 오른쪽 콜라 버튼을 꾹~ 눌러 빨간 목표선까지 채워 주세요!');
      return;
    }

    const result = evaluateOrderingAttempt(toppings.map((t) => t.word));
    setEvaluation(result);
    setGuideHint(null);

    if (result.isCorrect) {
      playSuccessSound(soundEnabled);
      const isFirstTry = !hadWrongInRound;
      const nextCombo = isFirstTry ? combo + 1 : 0;
      const payment = calculateBurgerPayment({
        isFirstTry,
        combo: nextCombo,
        isVip: customer.isVip,
        hasColaSet: needsCola,
        ingredientCount: orderItems.length,
        waitSeconds: roundWaitSec,
      });

      const saleRecord: SaleRecord = {
        orderNumber: orderIndex + 1,
        customerName: customer.name,
        isVip: customer.isVip,
        hasColaSet: needsCola,
        wasFirstTry: isFirstTry,
        ingredientCount: orderItems.length,
        burgerPrice: payment.burgerPrice,
        colaPrice: payment.colaPrice,
        bonusTip: payment.bonusTip,
        waitPenalty: payment.waitPenalty,
        totalPrice: payment.totalPrice,
        words: result.correctOrder,
      };

      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      setLastEarnedCoins(payment.totalPrice);
      setLastWaitPenalty(payment.waitPenalty);
      setSalesLog((prev) => [...prev, saleRecord]);
      onEarnSale(payment.totalPrice);
    } else {
      playWrongSound(soundEnabled);
      setHadWrongInRound(true);
      setCombo(0);
      setHasTopBun(false); // 바로 재료를 고칠 수 있게 윗빵을 살짝 열어 둠
    }
  }, [
    allToppingsPlaced,
    colaState,
    combo,
    customer.isVip,
    customer.name,
    hadWrongInRound,
    hasBottomBun,
    hasTopBun,
    isRoundSolved,
    needsCola,
    onEarnSale,
    orderIndex,
    orderItems.length,
    roundWaitSec,
    soundEnabled,
    toppings,
  ]);

  const handleAdvanceCustomerOrClose = useCallback(() => {
    if (dayClosedRef.current) return;
    const nextIdx = orderIndex + 1;
    setOrderIndex(nextIdx);
    setCurrentOrder((prev) =>
      buildSingleDayOrder(dayNumber, nextIdx, prev.roundKey, Math.random, prev.customer.id),
    );
    resetTrayState();
  }, [dayNumber, orderIndex, resetTrayState]);

  const handleSkipOrder = useCallback(() => {
    if (isRoundSolved || customerLeft || isDayClosed) return;
    playRemoveSound(soundEnabled);
    setCombo(0);
    handleAdvanceCustomerOrClose();
  }, [customerLeft, handleAdvanceCustomerOrClose, isDayClosed, isRoundSolved, soundEnabled]);

  // 서빙 성공 또는 2분 초과 이탈 후 다음 손님으로 자동 전환
  useEffect(() => {
    if ((!isRoundSolved && !customerLeft) || isDayClosed) return;
    const autoTimer = window.setTimeout(() => {
      handleAdvanceCustomerOrClose();
    }, 1450);

    return () => window.clearTimeout(autoTimer);
  }, [isRoundSolved, customerLeft, isDayClosed, handleAdvanceCustomerOrClose]);

  // 비비빅 버거짱 오리지널 키보드 조작 지원 (← → 이동, Space 선택, Enter 서빙, C 콜라)
  useEffect(() => {
    if (isDayClosed) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCursorIndex((prev) => (prev < 0 ? totalBarSlots - 1 : (prev - 1 + totalBarSlots) % totalBarSlots));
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
      } else if ((e.key === 'c' || e.key === 'C') && needsCola && !isRoundSolved) {
        if (!e.repeat) setIsPouringCola(true);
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
    handleSelectBottomBun,
    handleSelectTopBun,
    handleSelectTopping,
    handleServeBurger,
    handleUndoOne,
    isDayClosed,
    isRoundSolved,
    needsCola,
    orderItems,
    totalBarSlots,
  ]);

  const handleReplayDay = () => {
    dayClosedRef.current = false;
    setDayTimeLeft(dayConfig.durationSec);
    setOrderIndex(0);
    setCurrentOrder(buildSingleDayOrder(dayNumber, 0));
    setCombo(0);
    setMaxCombo(0);
    setSalesLog([]);
    setIsDayClosed(false);
    resetTrayState();
  };

  // 손님 현재 기분/표정(normal | happy | worried | angry) 및 미연시 대사 결정
  const patiencePercent = Math.max(
    0,
    Math.round(((CUSTOMER_LEAVE_SEC - roundWaitSec) / CUSTOMER_LEAVE_SEC) * 100),
  );

  const expectedPayment = calculateBurgerPayment({
    isFirstTry: !hadWrongInRound,
    combo: hadWrongInRound ? 0 : combo + 1,
    isVip: customer.isVip,
    hasColaSet: needsCola,
    ingredientCount: orderItems.length,
    waitSeconds: roundWaitSec,
  });

  const customerMood = customerLeft
    ? 'angry'
    : getCustomerMood({
        isSolved: isRoundSolved,
        isWrongAttempt: Boolean(evaluation && !evaluation.isCorrect),
        isColaOverflow: colaOverflowMsg,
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

  let speechText = needsCola ? customer.setGreeting : customer.greeting;
  if (customerLeft) {
    speechText = '으앙, 2분이 넘어서 너무 배고파요... 다음엔 꼭 빨리 만들어 주세요! (떠남)';
  } else if (evaluation?.isCorrect) {
    speechText = customer.happyLine;
  } else if (evaluation && !evaluation.isCorrect) {
    speechText = customer.oopsLine;
  } else if (colaOverflowMsg) {
    speechText = customer.colaOverflowLine;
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

  // 미연시 스타일 타자기 대사 효과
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
          ? { badge: '😤 너무 오래 기다렸어요!', emoticon: '💢' }
          : customerMood === 'worried'
            ? { badge: '💦 배가 고파져요...', emoticon: '💦' }
            : { badge: '😊 맛있게 만들어 주세요', emoticon: null };

  // === 하루 마감 정산 영수증 화면 ===
  if (isDayClosed) {
    const summary = summarizeDaySales(dayNumber, salesLog);
    const rank = getChefRankTitle(totalShopCoins);
    const uniqueWords = Array.from(new Set(salesLog.flatMap((s) => s.words)));

    return (
      <main className="app-shell app-shell--relative">
        <ConfettiBurst active />
        <section className="receipt-card" aria-label={`DAY ${dayNumber} 하루 마감 정산 영수증`}>
          <div className="receipt-sawtooth" aria-hidden="true" />

          <div className="receipt-header">
            <div className="receipt-header-top">
              <span className="receipt-day-pill">
                <ReceiptText size={16} />
                <span>DAY {dayNumber} 영업 마감 정산서</span>
              </span>
              <span
                className={`receipt-stamp ${summary.reachedTarget ? 'receipt-stamp--pass' : 'receipt-stamp--cheer'}`}
              >
                {summary.reachedTarget ? '🎉 목표 매출 달성!' : '💪 내일은 더 대박!'}
              </span>
            </div>

            <div className="complete-stars" aria-label={`획득한 별 ${summary.stars}개`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={38}
                  fill={n <= summary.stars ? '#f59e0b' : '#e2e8f0'}
                  stroke={n <= summary.stars ? '#d97706' : '#cbd5e1'}
                />
              ))}
            </div>

            <h1 className="receipt-title">🧾 DAY {dayNumber} · {dayConfig.title}</h1>
            <p className="receipt-subtitle">
              오늘 하루 손님 <strong>{summary.servedCount}명</strong>에게 맛있는 가나다 버거를 대접했어요!
            </p>
          </div>

          {/* 영수증 정산 항목표 */}
          <div className="receipt-ledger">
            <div className="receipt-row">
              <span>🍔 가나다 버거 판매 ({summary.servedCount}개)</span>
              <strong>{summary.burgerRevenue.toLocaleString()}원</strong>
            </div>
            <div className="receipt-row">
              <span>🥤 콜라 세트 보너스 ({summary.setCount}개)</span>
              <strong>+{summary.colaRevenue.toLocaleString()}원</strong>
            </div>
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
                🏦 가게 누적 총 매출: <strong>{totalShopCoins.toLocaleString()}원</strong> ({rank.emoji} {rank.title})
              </span>
            </div>
          </div>

          {/* 손님별 결제 내역 */}
          <div className="receipt-orders-box">
            <h2 className="receipt-section-title">📋 손님별 판매 기록</h2>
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
                      {sale.hasColaSet ? '🍔+🥤 세트' : '🍔 단품'}
                    </span>
                    {sale.waitPenalty > 0 && (
                      <span className="receipt-order-menu" style={{ color: '#b91c1c', backgroundColor: '#fee2e2' }}>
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

          {/* 다음 날 영업 시작 버튼 */}
          <div className="complete-actions">
            <button
              type="button"
              id="next-day-btn"
              className="btn-primary btn-lg"
              onClick={() => onStartNextDay(dayNumber + 1)}
            >
              <span>☀️ DAY {dayNumber + 1} 영업 시작하기!</span>
              <ArrowRight size={20} />
            </button>
            <button
              type="button"
              id="replay-day-btn"
              className="btn-secondary btn-lg"
              onClick={handleReplayDay}
            >
              <RotateCcw size={18} />
              <span>DAY {dayNumber} 다시 영업</span>
            </button>
            <button
              type="button"
              id="receipt-home-btn"
              className="btn-ghost btn-lg"
              onClick={onBackHome}
            >
              <Store size={18} />
              <span>가게 입구로</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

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
          <span>가게 입구</span>
        </button>

        <div className="game-progress-group">
          <span
            className="game-stage-pill"
            style={{ backgroundColor: dayConfig.accentColor }}
          >
            ☀️ DAY {dayNumber}
          </span>

          <span
            className={`hud-clock-pill ${dayTimeLeft <= 20 ? 'hud-clock-pill--urgent' : ''}`}
            aria-label={`남은 영업 시간 ${formatTimer(dayTimeLeft)}`}
          >
            <Clock size={16} />
            <span>{formatTimer(dayTimeLeft)}</span>
          </span>

          <span className="hud-cash-counter" aria-label={`오늘 번 돈 ${todayRevenue}원`}>
            <span aria-hidden="true">💰</span>
            <span>오늘 {todayRevenue.toLocaleString()}원</span>
          </span>

          <span className="hud-total-counter" aria-label={`지금까지 모은 총 매출 ${totalShopCoins}원`}>
            <span aria-hidden="true">🏦</span>
            <span>누적 {totalShopCoins.toLocaleString()}원</span>
          </span>

          {combo >= 2 && (
            <span className={`combo-pill ${combo >= 3 ? 'combo-pill--fever' : ''}`}>
              <Flame size={15} />
              <span>{combo >= 3 ? `FEVER ${combo}연속!` : `${combo}연속!`}</span>
            </span>
          )}
        </div>

        <div className="header-btn-row">
          <button
            type="button"
            id="game-sound-toggle"
            className="icon-btn"
            onClick={onToggleSound}
            aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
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

      {/* === 비비빅 버거짱 + 미연시 스타일 통합 레스토랑 게임 스테이지 === */}
      <div
        className="jjang-stage"
        style={{ backgroundImage: `url(${SHOP_BG_IMAGE})` }}
      >
        {customer.isVip && !isRoundSolved && !customerLeft && roundWaitSec < 2 && (
          <div key={currentOrder.roundKey} className="vip-center-popup" role="status" aria-live="polite">
            <span>👑 VIP 등장!</span>
          </div>
        )}
        {isRoundSolved && lastEarnedCoins > 0 && (
          <div className="coin-center-popup" role="status" aria-live="polite">
            <span>+{lastEarnedCoins.toLocaleString()}원!</span>
            {lastWaitPenalty > 0 && (
              <span className="coin-center-sub">오래 기다림 -{lastWaitPenalty}원</span>
            )}
          </div>
        )}
        {customerLeft && (
          <div className="coin-center-popup" style={{ color: '#ef4444' }} role="status" aria-live="polite">
            <span>😢 손님이 떠났어요!</span>
          </div>
        )}
        {/* 1층 영역: 미연시 스타일 대형 스탠딩 캐릭터 + 이름표 대화창 */}
        <section
          className={`vn-customer-stage vn-customer-stage--${customerMood}`}
          aria-label="손님 주문 대화창"
        >
          {/* 왼쪽: 배경 없이 크게 서 있는 미연시 스탠딩 캐릭터 */}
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

          {/* 오른쪽: 미연시 이름표 + 말풍선 꼬리 대화창 */}
          <div
            className={`vn-dialogue-window vn-dialogue-window--${customerMood}`}
            onClick={() => {
              if (isTypingSpeech) {
                setTypedState({ text: speechText, count: speechText.length });
              }
            }}
          >
            <div className="vn-dialogue-tail" aria-hidden="true" />

            {/* 미연시 이름표 탭 */}
            <div className={`vn-nameplate vn-nameplate--${customerMood}`}>
              <span className="vn-nameplate-name">{customer.name}</span>
              <span className="vn-nameplate-role">{customer.roleTitle}</span>
            </div>

            {/* 상단 예상 금액 배지 */}
            <div className="vn-header-chips">
              <span
                className={`reward-preview-pill ${customer.isVip ? 'reward-preview-pill--vip' : ''}`}
                aria-label={`이 버거 완성 시 예상 보상 ${expectedPayment.totalPrice}원`}
              >
                {customer.isVip ? '👑' : '💵'} 완성 시 +{expectedPayment.totalPrice.toLocaleString()}원
              </span>
            </div>

            {/* 메인 대사 본문 */}
            <p className="vn-speech-text" aria-live="polite">
              <span className="vn-quote-mark" aria-hidden="true">“</span>
              {displayedSpeech}
              {!isTypingSpeech && <span className="vn-quote-mark" aria-hidden="true">”</span>}
              <span className="vn-cursor-triangle" aria-hidden="true">▼</span>
            </p>

            {/* 하단 보조 팁 + 손님 기다림 기분 게이지 */}
            <div className="vn-footer-bar">
              {subTipText ? (
                <p
                  className={`vn-subtip ${evaluation && !evaluation.isCorrect ? 'vn-subtip--warn' : ''}`}
                >
                  💡 {subTipText}
                </p>
              ) : (
                <span className="vn-subtip-spacer" />
              )}

              {!isRoundSolved && (
                <div className="vn-patience-wrap" aria-label="손님 기분 게이지">
                  <span className="vn-patience-label">
                    {customerMood === 'angry'
                      ? '💢 화남'
                      : customerMood === 'worried'
                        ? '💦 조급'
                        : '😊 여유'}
                  </span>
                  <div className="patience-bar-track">
                    <div
                      className={`patience-bar-fill patience-bar-fill--${customerMood}`}
                      style={{ width: `${Math.max(6, patiencePercent)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2층 영역: 나무 카운터 위 [빨간 쟁반 버거] + [콜라 기계 & 서빙 벨] */}
        <section className="jjang-counter-zone" aria-label="버거 조리 카운터">
          {/* 왼쪽: 빨간 패스트푸드 쟁반 위 실시간 버거 */}
          <div className={`red-tray-station ${isRoundSolved ? 'red-tray-station--served' : ''}`}>
            <div className="tray-top-controls">
              <span className="tray-step-badge">
                {!hasBottomBun
                  ? '1단계: 아래빵 올리기'
                  : !allToppingsPlaced
                    ? `2단계: 재료 가나다순 (${toppings.length}/${orderItems.length})`
                    : !hasTopBun
                      ? '3단계: 윗빵 덮기!'
                      : needsCola && colaState !== 'ready'
                        ? '4단계: 콜라 채우기!'
                        : '서빙 준비 완료! 🔔'}
              </span>

              {!isRoundSolved && (
                <div className="tray-mini-actions">
                  <button
                    type="button"
                    id="undo-layer-btn"
                    className="tray-mini-btn"
                    onClick={handleUndoOne}
                    disabled={!hasBottomBun}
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
                    disabled={!hasBottomBun}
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
              {/* 완성 시 김 & 반짝이 */}
              {hasTopBun && (
                <div className="burger-steam-wrap" aria-hidden="true">
                  <span className="steam-puff">✨</span>
                  <span className="steam-puff steam-puff--2">♨️</span>
                  <span className="steam-puff steam-puff--3">✨</span>
                </div>
              )}

              {/* 윗빵 */}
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

              {/* 가운데 쌓인 낱말 재료들 */}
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

              {/* 아래빵 또는 빈 접시 가이드 */}
              {hasBottomBun ? (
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

          {/* 오른쪽: 비비빅 버거짱 스타일 콜라 기계 + 서빙 벨 */}
          <div className="jjang-side-station">
            <div className={`cola-machine ${!needsCola ? 'cola-machine--inactive' : ''}`}>
              <div className="cola-machine-header">
                <span className="cola-title">🥤 콜라 기계</span>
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
                    ? '단품 주문'
                    : colaOverflowMsg
                      ? '앗! 넘쳤어요!'
                      : colaState === 'ready'
                        ? '✅ 완성!'
                        : `목표 ${COLA_TARGET_PERCENT}%`}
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
                  <div
                    className="cola-liquid"
                    style={{ height: `${Math.min(100, colaLevel)}%` }}
                  >
                    {colaLevel > 4 && <div className="cola-foam" />}
                  </div>
                  {needsCola && (
                    <div
                      className="cola-target-line"
                      style={{ bottom: `${COLA_TARGET_PERCENT}%` }}
                    >
                      <span className="cola-target-label">목표선</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                id="pour-cola-btn"
                className={`cola-pour-btn ${isPouringCola ? 'cola-pour-btn--pouring' : ''}`}
                disabled={!needsCola || isRoundSolved || colaState === 'ready'}
                onMouseDown={() => setIsPouringCola(true)}
                onMouseUp={() => setIsPouringCola(false)}
                onMouseLeave={() => setIsPouringCola(false)}
                onTouchStart={(e) => {
                  e.preventDefault();
                  setIsPouringCola(true);
                }}
                onTouchEnd={() => setIsPouringCola(false)}
                onTouchCancel={() => setIsPouringCola(false)}
              >
                {!needsCola
                  ? '이번엔 콜라 없음'
                  : colaState === 'ready'
                    ? '✅ 콜라 준비 완료!'
                    : isPouringCola
                      ? '🥤 따르는 중... (손 떼면 멈춤!)'
                      : '🥤 꾹~ 눌러 콜라 따르기 (C키)'}
              </button>
            </div>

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
                onClick={handleAdvanceCustomerOrClose}
              >
                <Sparkles size={20} />
                <span>{customerLeft ? '다음 손님을 맞이해요...' : '곧 다음 손님이 와요...'}</span>
              </button>
            )}
          </div>
        </section>

        {/* 3층 영역: 비비빅 버거짱 오리지널 가로 재료 바 ([아래빵] + [낱말 재료들] + [윗빵]) */}
        <section className="jjang-ingredient-bar" aria-label="버거 재료 선택 바">
          {/* 1. 아래빵 */}
          <button
            type="button"
            id="bar-bottom-bun"
            className={`bar-slot bar-slot--bun ${hasBottomBun ? 'bar-slot--used' : ''} ${
              cursorIndex === 0 ? 'bar-slot--cursor' : ''
            } ${!hasBottomBun && !isRoundSolved ? 'bar-slot--pulse' : ''}`}
            disabled={hasBottomBun || isRoundSolved}
            onClick={handleSelectBottomBun}
          >
            {!hasBottomBun && !isRoundSolved && <span className="bar-next-tag">먼저!</span>}
            <div className="bar-slot-art">
              <BottomBunOnlySvg />
            </div>
            <span className="bar-slot-label">아래빵</span>
          </button>

          {/* 2. 가나다순 낱말 재료들 */}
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
                disabled={isUsed || isRoundSolved}
                onClick={() => handleSelectTopping(item)}
              >
                <div className="bar-slot-art">
                  <IngredientArtSvg kind={item.ingredient.kind} />
                </div>
                <span className="bar-slot-label bar-slot-label--word">{item.word}</span>
              </button>
            );
          })}

          {/* 3. 윗빵 */}
          <button
            type="button"
            id="bar-top-bun"
            className={`bar-slot bar-slot--bun ${hasTopBun ? 'bar-slot--used' : ''} ${
              cursorIndex === totalBarSlots - 1 ? 'bar-slot--cursor' : ''
            } ${hasBottomBun && allToppingsPlaced && !hasTopBun && !isRoundSolved ? 'bar-slot--pulse' : ''}`}
            disabled={hasTopBun || isRoundSolved}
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
          <span>👆 태블릿: 아래 재료를 톡톡 눌러 조립 · ⌨️ PC: ←→ 이동, Space 올리기, C 콜라, Enter 서빙</span>
        </div>
      </div>
    </main>
  );
}
