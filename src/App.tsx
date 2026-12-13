import { useEffect, useState } from 'react';
import './App.css';
import { BurgerShopGame } from './components/BurgerShopGame';
import { BurgerShopHome } from './components/BurgerShopHome';
import { DictionaryCardModal } from './components/DictionaryCardModal';
import { HangulChartModal } from './components/HangulChartModal';
import type { DictionaryWord } from './data/dictionaryWords';
import { syncBgm } from './logic/bgmPlayer';
import type { ShopUpgradeId } from './logic/burgerGame';

interface AudioSettings {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
}

const AUDIO_SETTINGS_KEY = 'toto_burger_audio_settings_v1';
const HIGH_SCORE_KEY = 'toto_burger_records_v1';

export interface ShopHighScores {
  bestTotalCoins: number;
  bestDay: number;
  bestDayRevenue: number;
}

function loadHighScores(): ShopHighScores {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    if (!raw) return { bestTotalCoins: 0, bestDay: 0, bestDayRevenue: 0 };
    const parsed = JSON.parse(raw) as Partial<ShopHighScores>;
    return {
      bestTotalCoins: typeof parsed.bestTotalCoins === 'number' ? parsed.bestTotalCoins : 0,
      bestDay: typeof parsed.bestDay === 'number' ? parsed.bestDay : 0,
      bestDayRevenue: typeof parsed.bestDayRevenue === 'number' ? parsed.bestDayRevenue : 0,
    };
  } catch {
    return { bestTotalCoins: 0, bestDay: 0, bestDayRevenue: 0 };
  }
}

function persistHighScores(scores: ShopHighScores) {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(scores));
  } catch {
    // 저장소 제한 환경에서도 계속 진행
  }
}

function loadAudioSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { bgmEnabled: true, sfxEnabled: true };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
    };
  } catch {
    return { bgmEnabled: true, sfxEnabled: true };
  }
}

function persistAudioSettings(settings: AudioSettings) {
  try {
    window.localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // 저장소 제한 환경에서도 계속 진행
  }
}

type ActiveSession =
  | { kind: 'home' }
  | { kind: 'day'; dayNumber: number; runId: number };

export function App() {
  const [session, setSession] = useState<ActiveSession>({ kind: 'home' });
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(loadAudioSettings);
  const [totalCoins, setTotalCoins] = useState(0);
  const [totalBurgersSold, setTotalBurgersSold] = useState(0);
  const [purchasedUpgrades, setPurchasedUpgrades] = useState<ShopUpgradeId[]>([]);
  const [dayStars, setDayStars] = useState<Record<number, number>>({});
  const [isChartOpen, setIsChartOpen] = useState(false);
  const [activeDictWord, setActiveDictWord] = useState<DictionaryWord | null>(null);
  const [devMode, setDevMode] = useState(false);
  const [highScores, setHighScores] = useState<ShopHighScores>(loadHighScores);
  const [runCumulativeCoins, setRunCumulativeCoins] = useState(0);

  useEffect(() => {
    syncBgm(session.kind === 'home' ? 'intro' : 'game', audioSettings.bgmEnabled);
  }, [session.kind, audioSettings.bgmEnabled]);

  const handleToggleBgm = () => {
    setAudioSettings((prev) => {
      const next = { ...prev, bgmEnabled: !prev.bgmEnabled };
      persistAudioSettings(next);
      return next;
    });
  };

  const handleToggleSfx = () => {
    setAudioSettings((prev) => {
      const next = { ...prev, sfxEnabled: !prev.sfxEnabled };
      persistAudioSettings(next);
      return next;
    });
  };

  const handleEarnSale = (earnedCoins: number) => {
    setTotalCoins((prev) => prev + earnedCoins);
    setRunCumulativeCoins((prev) => {
      const nextTotal = prev + earnedCoins;
      setHighScores((hs) => {
        if (nextTotal > hs.bestTotalCoins) {
          const updated = { ...hs, bestTotalCoins: nextTotal };
          persistHighScores(updated);
          return updated;
        }
        return hs;
      });
      return nextTotal;
    });
    setTotalBurgersSold((prev) => prev + 1);
  };

  const handleRecordDayResult = (dayNum: number, dayRevenue: number) => {
    setHighScores((hs) => {
      const nextBestDay = Math.max(hs.bestDay, dayNum);
      const nextBestDayRev = Math.max(hs.bestDayRevenue, dayRevenue);
      if (nextBestDay !== hs.bestDay || nextBestDayRev !== hs.bestDayRevenue) {
        const updated = { ...hs, bestDay: nextBestDay, bestDayRevenue: nextBestDayRev };
        persistHighScores(updated);
        return updated;
      }
      return hs;
    });
  };

  const handleStartNewGame = () => {
    setTotalCoins(0);
    setRunCumulativeCoins(0);
    setTotalBurgersSold(0);
    setPurchasedUpgrades([]);
    setDayStars({});
    syncBgm('game', audioSettings.bgmEnabled);
    setSession({ kind: 'day', dayNumber: 1, runId: Date.now() });
  };

  const handleBuyUpgrade = (upgradeId: ShopUpgradeId, price: number) => {
    setPurchasedUpgrades((prev) => {
      if (prev.includes(upgradeId)) return prev;
      return [...prev, upgradeId];
    });
    setTotalCoins((prev) => Math.max(0, prev - price));
  };

  const handleRecordDayStars = (dayNum: number, stars: number) => {
    setDayStars((prev) => ({
      ...prev,
      [dayNum]: Math.max(prev[dayNum] ?? 0, stars),
    }));
  };

  const totalStars = Object.values(dayStars).reduce((sum, s) => sum + s, 0);

  const handleStartNextDay = (nextDay: number) => {
    const safeNext = Math.max(1, Math.floor(nextDay));
    syncBgm('game', audioSettings.bgmEnabled);
    setSession({ kind: 'day', dayNumber: safeNext, runId: Date.now() });
  };

  const handleSelectDevDay = (targetDay: number) => {
    const safeDay = Math.max(1, Math.floor(targetDay));
    setPurchasedUpgrades((prev) => {
      const next = new Set(prev);
      if (safeDay >= 2) next.add('cola_machine');
      if (safeDay >= 3) next.add('fries_machine');
      return Array.from(next);
    });
    syncBgm('game', audioSettings.bgmEnabled);
    setSession({ kind: 'day', dayNumber: safeDay, runId: Date.now() });
  };

  const handleDevAddCoins = (amount: number) => {
    setTotalCoins((prev) => prev + amount);
  };

  return (
    <>
      {session.kind === 'home' ? (
        <BurgerShopHome
          bgmEnabled={audioSettings.bgmEnabled}
          sfxEnabled={audioSettings.sfxEnabled}
          devMode={devMode}
          highScores={highScores}
          onToggleBgm={handleToggleBgm}
          onToggleSfx={handleToggleSfx}
          onStartGame={handleStartNewGame}
          onUnlockDevMode={() => setDevMode(true)}
          onDisableDevMode={() => setDevMode(false)}
          onSelectDevDay={handleSelectDevDay}
          onOpenChart={() => setIsChartOpen(true)}
        />
      ) : (
        <BurgerShopGame
          key={`day-${session.dayNumber}-${session.runId}`}
          dayNumber={session.dayNumber}
          totalShopCoins={totalCoins}
          totalBurgersSold={totalBurgersSold}
          totalStars={totalStars}
          purchasedUpgrades={purchasedUpgrades}
          onBuyUpgrade={handleBuyUpgrade}
          onRecordDayStars={handleRecordDayStars}
          highScores={highScores}
          runCumulativeCoins={runCumulativeCoins}
          onRecordDayResult={handleRecordDayResult}
          bgmEnabled={audioSettings.bgmEnabled}
          sfxEnabled={audioSettings.sfxEnabled}
          devMode={devMode}
          onToggleBgm={handleToggleBgm}
          onToggleSfx={handleToggleSfx}
          onBackHome={() => {
            syncBgm('intro', audioSettings.bgmEnabled);
            setSession({ kind: 'home' });
          }}
          onStartNextDay={handleStartNextDay}
          onSelectDevDay={handleSelectDevDay}
          onRestartAll={handleStartNewGame}
          onOpenChart={() => setIsChartOpen(true)}
          onEarnSale={handleEarnSale}
          onDevAddCoins={handleDevAddCoins}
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
