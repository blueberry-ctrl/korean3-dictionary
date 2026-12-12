import { useState } from 'react';
import {
  BookMarked,
  CalendarDays,
  Lock,
  Play,
  RotateCcw,
  Star,
  Store,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHEF_MASCOT } from '../data/burgerShopData';
import { getChefRankTitle, getDayConfig } from '../logic/burgerGame';

export interface DayRecord {
  dayNumber: number;
  bestRevenue: number;
  stars: number;
  servedCount: number;
}

interface BurgerShopHomeProps {
  currentDay: number;
  totalCoins: number;
  totalBurgersSold: number;
  dayRecords: Record<number, DayRecord>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onStartDay: (dayNumber: number) => void;
  onResetShop: () => void;
  onOpenChart: () => void;
}

export function BurgerShopHome({
  currentDay,
  totalCoins,
  totalBurgersSold,
  dayRecords,
  soundEnabled,
  onToggleSound,
  onStartDay,
  onResetShop,
  onOpenChart,
}: BurgerShopHomeProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const todayConfig = getDayConfig(currentDay);
  const chefRank = getChefRankTitle(totalCoins);
  const displayDayCount = Math.max(4, currentDay + 1);
  const dayNumbers = Array.from({ length: displayDayCount }, (_, idx) => idx + 1);
  const hasProgress = currentDay > 1 || totalCoins > 0;

  return (
    <main className="app-shell">
      <header className="shop-hero">
        <div className="shop-awning" aria-hidden="true" />

        <div className="hero-top-bar">
          <div className="score-pills-row">
            <div className="coin-pill" aria-label={`누적 총 매출 ${totalCoins}원`}>
              <span aria-hidden="true">🏦</span>
              <span>누적 {totalCoins.toLocaleString()}원</span>
            </div>
            <div className="total-stars-pill" aria-label={`총 판매 버거 ${totalBurgersSold}개`}>
              <span aria-hidden="true">🍔</span>
              <span>판매 {totalBurgersSold}개</span>
            </div>
            <div className="record-pill" aria-label={`셰프 등급 ${chefRank.title}`}>
              <span aria-hidden="true">{chefRank.emoji}</span>
              <span>{chefRank.title}</span>
            </div>
          </div>

          <div className="header-btn-row">
            <button
              type="button"
              id="home-sound-toggle"
              className="btn-secondary"
              onClick={onToggleSound}
              aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              <span>{soundEnabled ? '소리 켜짐' : '무음'}</span>
            </button>
            <button
              type="button"
              id="home-open-chart-btn"
              className="btn-secondary"
              onClick={onOpenChart}
            >
              <BookMarked size={18} />
              <span>가나다 순서표</span>
            </button>
          </div>
        </div>

        <div className="shop-hero-body">
          <div className="chef-portrait-frame">
            <img
              src={CHEF_MASCOT.imageSrc}
              alt="토토 셰프 아기 토끼 요리사"
              className="character-img"
            />
          </div>

          <div className="shop-hero-copy">
            <span className="shop-sign-tag">🍔 3학년 국어사전 버거 가게 타이쿤</span>
            <h1 className="hero-title">버거짱! 가나다 햄버거 가게</h1>
            <p className="hero-subtitle">
              매일 찾아오는 동물 손님들에게 <strong>아래빵 → 가나다순 재료 → 윗빵</strong>과{' '}
              <strong>시원한 콜라</strong>를 서빙하고, 하루가 끝나면 영수증으로 판매 요금을 정산해요!
            </p>
          </div>
        </div>
      </header>

      {/* 오늘 영업 시작 메인 카드 (DAY N) */}
      <section aria-label="오늘의 영업 시작">
        <button
          type="button"
          id="start-day-btn"
          className="day-open-card"
          onClick={() => onStartDay(currentDay)}
        >
          <div className="day-open-left">
            <div className="day-open-tags">
              <span className="day-tag-pill day-tag-pill--day">
                <Store size={15} />
                <span>DAY {todayConfig.dayNumber}</span>
              </span>
              <span className="day-tag-pill day-tag-pill--guests">
                <Users size={15} />
                <span>⏱️ 하루 2분 30초 영업</span>
              </span>
              <span className="day-tag-pill day-tag-pill--goal">
                <span>🎯 목표 {todayConfig.targetSales.toLocaleString()}원</span>
              </span>
            </div>

            <h2 className="day-open-title">
              ☀️ DAY {todayConfig.dayNumber} · {todayConfig.title}
            </h2>
            <p className="day-open-desc">{todayConfig.subtitle}</p>
          </div>

          <span className="day-open-cta">
            <Play size={20} fill="currentColor" />
            <span>DAY {todayConfig.dayNumber} 가게 문 열기!</span>
          </span>
        </button>
      </section>

      {/* 데이별 영업 일지 */}
      <section className="practice-section" aria-label="가게 영업 일지">
        <div className="section-label-row">
          <h2 className="section-label">
            <CalendarDays size={19} />
            <span>📅 가게 영업 일지 (DAY 1 ~ DAY {displayDayCount})</span>
          </h2>

          {hasProgress && (
            <div className="reset-shop-wrap">
              {confirmReset ? (
                <>
                  <span className="reset-confirm-text">DAY 1부터 새로 열까요?</span>
                  <button
                    type="button"
                    id="confirm-reset-shop-btn"
                    className="tray-mini-btn tray-mini-btn--danger"
                    onClick={() => {
                      onResetShop();
                      setConfirmReset(false);
                    }}
                  >
                    네, 초기화
                  </button>
                  <button
                    type="button"
                    className="tray-mini-btn"
                    onClick={() => setConfirmReset(false)}
                  >
                    취소
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  id="reset-shop-btn"
                  className="tray-mini-btn"
                  onClick={() => setConfirmReset(true)}
                >
                  <RotateCcw size={13} />
                  <span>DAY 1부터 다시</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="day-ledger-grid">
          {dayNumbers.map((dayNum) => {
            const cfg = getDayConfig(dayNum);
            const record = dayRecords[dayNum];
            const isUnlocked = dayNum <= currentDay;
            const isCurrent = dayNum === currentDay;

            return (
              <button
                key={dayNum}
                type="button"
                id={`day-card-${dayNum}`}
                className={`day-card ${isCurrent ? 'day-card--current' : ''} ${
                  !isUnlocked ? 'day-card--locked' : ''
                } ${record ? 'day-card--cleared' : ''}`}
                style={{ '--stage-accent': cfg.accentColor } as React.CSSProperties}
                disabled={!isUnlocked}
                onClick={() => onStartDay(dayNum)}
              >
                <div className="day-card-top">
                  <span className="day-card-badge">DAY {dayNum}</span>
                  {record ? (
                    <div className="stage-stars" aria-label={`${record.stars}개의 별 획득`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          size={17}
                          fill={n <= record.stars ? '#f59e0b' : '#e5e7eb'}
                          stroke={n <= record.stars ? '#d97706' : '#cbd5e1'}
                        />
                      ))}
                    </div>
                  ) : isCurrent ? (
                    <span className="day-today-tag">오늘 영업!</span>
                  ) : (
                    <Lock size={16} className="day-lock-icon" />
                  )}
                </div>

                <h3 className="day-card-title">{cfg.title}</h3>
                <p className="day-card-meta">
                  2분 30초 영업 · 목표 {cfg.targetSales.toLocaleString()}원
                </p>

                <div className="day-card-footer">
                  {record ? (
                    <>
                      <span className="day-revenue-tag">
                        💰 최고 {record.bestRevenue.toLocaleString()}원
                      </span>
                      <span className="day-replay-pill">다시 영업</span>
                    </>
                  ) : isCurrent ? (
                    <span className="day-start-inline">
                      <Play size={14} fill="currentColor" />
                      <span>영업 시작</span>
                    </span>
                  ) : (
                    <span className="day-locked-text">이전 DAY 마감 후 오픈</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
