import { useState, type FormEvent } from 'react';
import {
  BookMarked,
  Lock,
  Music,
  Play,
  Settings,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { CHEF_MASCOT, SHOP_BG_IMAGE } from '../data/burgerShopData';
import type { ShopHighScores } from '../App';

const DEV_MODE_PIN = '0319';

const DEV_DAY_ITEMS = [
  { day: 1, title: 'DAY 1', desc: '버거만 조리' },
  { day: 2, title: 'DAY 2', desc: '+ 콜라 기계' },
  { day: 3, title: 'DAY 3', desc: '+ 감자튀김 기계' },
  { day: 4, title: 'DAY 4', desc: '최종일 (풀세트)' },
] as const;

interface BurgerShopHomeProps {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  devMode: boolean;
  highScores: ShopHighScores;
  onToggleBgm: () => void;
  onToggleSfx: () => void;
  onStartGame: () => void;
  onUnlockDevMode: () => void;
  onDisableDevMode: () => void;
  onSelectDevDay: (dayNumber: number) => void;
  onOpenChart: () => void;
}

export function BurgerShopHome({
  bgmEnabled,
  sfxEnabled,
  devMode,
  highScores,
  onToggleBgm,
  onToggleSfx,
  onStartGame,
  onUnlockDevMode,
  onDisableDevMode,
  onSelectDevDay,
  onOpenChart,
}: BurgerShopHomeProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const handleOpenDevModal = () => {
    setPinInput('');
    setPinError(false);
    setIsDevModalOpen(true);
  };

  const handleSubmitPin = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === DEV_MODE_PIN) {
      setPinError(false);
      setPinInput('');
      onUnlockDevMode();
    } else {
      setPinError(true);
      setPinInput('');
    }
  };

  return (
    <main
      className="title-screen"
      style={{ backgroundImage: `url(${SHOP_BG_IMAGE})` }}
    >
      <div className="title-screen-backdrop" aria-hidden="true" />

      <section className="title-card" aria-label="토토의 차곡차곡 버거가게 타이틀 화면">
        <div className="title-awning" aria-hidden="true" />

        <div className="title-mascot-wrap">
          <img
            src={CHEF_MASCOT.imageSrc}
            alt="토토 셰프 아기 토끼 요리사"
            className="title-mascot-img"
          />
        </div>

        <span className="title-badge">🍔 3학년 국어사전 요리 게임</span>
        <h1 className="title-logo">토토의 차곡차곡 버거가게</h1>
        <p className="title-tagline">
          재료를 가나다순으로 쌓아 멋진 버거 가게를 운영해 봐요!
        </p>

        {(highScores.bestTotalCoins > 0 || highScores.bestDay > 0) && (
          <div className="title-highscore-pill" aria-label="내 최고 기록">
            <span>🏆 최고 누적 매출 <strong>{highScores.bestTotalCoins.toLocaleString()}원</strong></span>
            {highScores.bestDay > 0 && (
              <>
                <span className="title-highscore-sep">·</span>
                <span>최장 <strong>DAY {highScores.bestDay}</strong></span>
              </>
            )}
          </div>
        )}

        <div className="title-actions">
          <button
            type="button"
            id="start-game-btn"
            className="title-btn-start"
            onClick={onStartGame}
          >
            <Play size={22} fill="currentColor" />
            <span>게임 시작하기</span>
          </button>

          <button
            type="button"
            id="open-settings-btn"
            className="title-btn-settings"
            onClick={() => setIsSettingsOpen(true)}
          >
            <Settings size={20} />
            <span>설정</span>
          </button>
        </div>

        <div className="title-dev-row">
          <button
            type="button"
            id="open-dev-mode-btn"
            className={`title-dev-trigger ${devMode ? 'title-dev-trigger--active' : ''}`}
            onClick={handleOpenDevModal}
          >
            <Wrench size={13} />
            <span>{devMode ? '개발자 모드 ON (DAY 이동)' : '개발자 모드'}</span>
          </button>
        </div>
      </section>

      {isSettingsOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
            <div className="settings-modal-header">
              <h2 id="settings-modal-title" className="settings-modal-title">
                <Settings size={20} />
                <span>게임 설정</span>
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsSettingsOpen(false)}
                aria-label="설정 닫기"
              >
                <X size={18} />
              </button>
            </div>

            <div className="settings-list">
              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">
                    <Music size={18} />
                    <span>배경음악 (BGM)</span>
                  </span>
                  <span className="settings-row-desc">
                    가게 배경음악만 따로 켜거나 끌 수 있어요.
                  </span>
                </div>
                <button
                  type="button"
                  id="settings-bgm-toggle"
                  className={`settings-switch ${bgmEnabled ? 'settings-switch--on' : ''}`}
                  onClick={onToggleBgm}
                  aria-pressed={bgmEnabled}
                >
                  {bgmEnabled ? '켜짐' : '꺼짐'}
                </button>
              </div>

              <div className="settings-row">
                <div className="settings-row-info">
                  <span className="settings-row-label">
                    {sfxEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                    <span>효과음 (SFX)</span>
                  </span>
                  <span className="settings-row-desc">
                    재료 소리, 서빙 벨, 마감 종소리를 켜거나 꺼요.
                  </span>
                </div>
                <button
                  type="button"
                  id="settings-sfx-toggle"
                  className={`settings-switch ${sfxEnabled ? 'settings-switch--on' : ''}`}
                  onClick={onToggleSfx}
                  aria-pressed={sfxEnabled}
                >
                  {sfxEnabled ? '켜짐' : '꺼짐'}
                </button>
              </div>
            </div>

            <div className="settings-footer">
              <button
                type="button"
                id="settings-open-chart-btn"
                className="btn-secondary"
                onClick={() => {
                  setIsSettingsOpen(false);
                  onOpenChart();
                }}
              >
                <BookMarked size={18} />
                <span>가나다 순서표 보기</span>
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setIsSettingsOpen(false)}
              >
                <span>확인</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {isDevModalOpen && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dev-modal-title"
          onClick={() => setIsDevModalOpen(false)}
        >
          <div className="settings-modal dev-modal" onClick={(e) => e.stopPropagation()}>
            <div className="settings-modal-header">
              <h2 id="dev-modal-title" className="settings-modal-title">
                <Wrench size={20} />
                <span>개발자 모드</span>
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setIsDevModalOpen(false)}
                aria-label="개발자 모드 닫기"
              >
                <X size={18} />
              </button>
            </div>

            {!devMode ? (
              <form className="dev-pin-form" onSubmit={handleSubmitPin}>
                <p className="dev-pin-desc">
                  <Lock size={15} />
                  <span>선생님·개발자용 비밀번호(4자리)를 입력해 주세요.</span>
                </p>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value.replace(/[^0-9]/g, ''));
                    if (pinError) setPinError(false);
                  }}
                  placeholder="비밀번호 4자리"
                  className="dev-pin-input"
                  aria-label="개발자 모드 비밀번호"
                />
                {pinError && (
                  <p className="dev-pin-error" role="alert">
                    비밀번호가 맞지 않아요. 다시 입력해 주세요.
                  </p>
                )}
                <div className="settings-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setIsDevModalOpen(false)}
                  >
                    취소
                  </button>
                  <button type="submit" className="btn-primary">
                    잠금 해제
                  </button>
                </div>
              </form>
            ) : (
              <div className="dev-unlocked-body">
                <p className="dev-unlocked-desc">
                  원하는 날짜를 눌러 바로 이동할 수 있어요. 게임 중 상단 바에서도 DAY 1~4를 자유롭게 오갈 수 있어요!
                </p>
                <div className="dev-day-grid">
                  {DEV_DAY_ITEMS.map((item) => (
                    <button
                      key={item.day}
                      type="button"
                      className="dev-day-btn"
                      onClick={() => {
                        setIsDevModalOpen(false);
                        onSelectDevDay(item.day);
                      }}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.desc}</span>
                    </button>
                  ))}
                </div>
                <div className="settings-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      onDisableDevMode();
                      setIsDevModalOpen(false);
                    }}
                  >
                    개발자 모드 끄기
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => setIsDevModalOpen(false)}
                  >
                    닫기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
