import { useEffect, useState } from 'react';
import './App.css';
import { BurgerShopGame } from './components/BurgerShopGame';
import { BurgerShopHome, type DayRecord } from './components/BurgerShopHome';
import { DictionaryCardModal } from './components/DictionaryCardModal';
import { HangulChartModal } from './components/HangulChartModal';
import type { DictionaryWord } from './data/dictionaryWords';
import { syncBgm } from './logic/bgmPlayer';
import type { DaySettlementSummary } from './logic/burgerGame';

interface ShopSaveData {
  currentDay: number;
  totalCoins: number;
  totalBurgersSold: number;
  dayRecords: Record<number, DayRecord>;
}

const SHOP_SAVE_KEY = 'korean3_burger_day_save_v1';

const DEFAULT_SAVE: ShopSaveData = {
  currentDay: 1,
  totalCoins: 0,
  totalBurgersSold: 0,
  dayRecords: {},
};

function loadShopSave(): ShopSaveData {
  try {
    const raw = window.localStorage.getItem(SHOP_SAVE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<ShopSaveData>;
    return {
      currentDay: typeof parsed.currentDay === 'number' && parsed.currentDay >= 1 ? parsed.currentDay : 1,
      totalCoins: typeof parsed.totalCoins === 'number' && parsed.totalCoins >= 0 ? parsed.totalCoins : 0,
      totalBurgersSold:
        typeof parsed.totalBurgersSold === 'number' && parsed.totalBurgersSold >= 0
          ? parsed.totalBurgersSold
          : 0,
      dayRecords: parsed.dayRecords && typeof parsed.dayRecords === 'object' ? parsed.dayRecords : {},
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

function persistShopSave(save: ShopSaveData) {
  try {
    window.localStorage.setItem(SHOP_SAVE_KEY, JSON.stringify(save));
  } catch {
    // 저장소 제한 환경에서도 게임은 계속 진행
  }
}

type ActiveSession =
  | { kind: 'home' }
  | { kind: 'day'; dayNumber: number; runId: number };

export function App() {
  const [session, setSession] = useState<ActiveSession>({ kind: 'home' });
  const [shopSave, setShopSave] = useState<ShopSaveData>(loadShopSave);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isChartOpen, setIsChartOpen] = useState(false);
  const [activeDictWord, setActiveDictWord] = useState<DictionaryWord | null>(null);

  useEffect(() => {
    syncBgm(session.kind === 'home' ? 'intro' : 'game', soundEnabled);
  }, [session.kind, soundEnabled]);

  const handleEarnSale = (earnedCoins: number) => {
    setShopSave((prev) => {
      const next: ShopSaveData = {
        ...prev,
        totalCoins: prev.totalCoins + earnedCoins,
        totalBurgersSold: prev.totalBurgersSold + 1,
      };
      persistShopSave(next);
      return next;
    });
  };

  const handleDayComplete = (summary: DaySettlementSummary) => {
    setShopSave((prev) => {
      const existing = prev.dayRecords[summary.dayNumber];
      const nextRecord: DayRecord = {
        dayNumber: summary.dayNumber,
        bestRevenue: Math.max(existing?.bestRevenue ?? 0, summary.totalRevenue),
        stars: Math.max(existing?.stars ?? 0, summary.stars),
        servedCount: summary.servedCount,
      };
      const next: ShopSaveData = {
        ...prev,
        currentDay: Math.max(prev.currentDay, summary.dayNumber + 1),
        dayRecords: {
          ...prev.dayRecords,
          [summary.dayNumber]: nextRecord,
        },
      };
      persistShopSave(next);
      return next;
    });
  };

  const handleStartDay = (dayNumber: number) => {
    syncBgm('game', soundEnabled);
    setSession({ kind: 'day', dayNumber, runId: Date.now() });
  };

  const handleResetShop = () => {
    persistShopSave(DEFAULT_SAVE);
    setShopSave(DEFAULT_SAVE);
  };

  return (
    <>
      {session.kind === 'home' ? (
        <BurgerShopHome
          currentDay={shopSave.currentDay}
          totalCoins={shopSave.totalCoins}
          totalBurgersSold={shopSave.totalBurgersSold}
          dayRecords={shopSave.dayRecords}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onStartDay={handleStartDay}
          onResetShop={handleResetShop}
          onOpenChart={() => setIsChartOpen(true)}
        />
      ) : (
        <BurgerShopGame
          key={`day-${session.dayNumber}-${session.runId}`}
          dayNumber={session.dayNumber}
          totalShopCoins={shopSave.totalCoins}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onBackHome={() => {
            syncBgm('intro', soundEnabled);
            setSession({ kind: 'home' });
          }}
          onStartNextDay={(nextDay) => handleStartDay(nextDay)}
          onOpenChart={() => setIsChartOpen(true)}
          onEarnSale={handleEarnSale}
          onDayComplete={handleDayComplete}
          onOpenWordCard={(entry) => setActiveDictWord(entry)}
        />
      )}

      <HangulChartModal isOpen={isChartOpen} onClose={() => setIsChartOpen(false)} />
      <DictionaryCardModal
        entry={activeDictWord}
        onClose={() => setActiveDictWord(null)}
      />
    </>
  );
}

export default App;
