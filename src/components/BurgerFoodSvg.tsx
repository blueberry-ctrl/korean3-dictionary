import type { IngredientKind } from '../data/burgerShopData';

export function TopBunSvg() {
  return (
    <svg viewBox="0 0 280 86" className="burger-svg burger-svg--topbun" aria-hidden="true">
      <defs>
        <linearGradient id="topBunGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* 윗빵 본체 */}
      <path
        d="M22 70 C22 24, 72 6, 140 6 C208 6, 258 24, 258 70 C258 78, 248 82, 236 82 L44 82 C32 82, 22 78, 22 70 Z"
        fill="url(#topBunGrad)"
        stroke="#92400e"
        strokeWidth="3.5"
      />
      {/* 윤기 하이라이트 */}
      <path
        d="M58 34 C82 18, 122 14, 154 16"
        fill="none"
        stroke="#fef3c7"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* 고소한 참깨들 */}
      <ellipse cx="90" cy="36" rx="7" ry="3.5" transform="rotate(-18 90 36)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="132" cy="27" rx="7.5" ry="3.6" transform="rotate(8 132 27)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="176" cy="33" rx="7" ry="3.5" transform="rotate(20 176 33)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="114" cy="52" rx="6.5" ry="3.2" transform="rotate(-10 114 52)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="158" cy="50" rx="7" ry="3.2" transform="rotate(14 158 50)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="204" cy="51" rx="6.5" ry="3.2" transform="rotate(26 204 51)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="72" cy="54" rx="6" ry="3" transform="rotate(-24 72 54)" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
    </svg>
  );
}

export function BottomBunPlateSvg() {
  return (
    <svg viewBox="0 0 320 68" className="burger-svg burger-svg--plate" aria-hidden="true">
      <defs>
        <linearGradient id="bottomBunGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="35%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      {/* 도자기 접시 그림자 */}
      <ellipse cx="160" cy="54" rx="146" ry="12" fill="#d6ccb8" opacity="0.65" />
      {/* 도자기 접시 */}
      <ellipse cx="160" cy="48" rx="142" ry="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="3" />
      <ellipse cx="160" cy="46" rx="112" ry="8" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5" />
      {/* 아래빵 */}
      <path
        d="M44 12 L276 12 C282 12, 286 16, 284 24 C280 39, 266 46, 246 46 L74 46 C54 46, 40 39, 36 24 C34 16, 38 12, 44 12 Z"
        fill="url(#bottomBunGrad)"
        stroke="#92400e"
        strokeWidth="3.5"
      />
      {/* 빵 안쪽 구운 선 */}
      <path d="M56 19 H264" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function BottomBunOnlySvg() {
  return (
    <svg viewBox="0 0 280 54" className="prep-food-svg" aria-hidden="true">
      <defs>
        <linearGradient id="bboGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="38%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <path
        d="M24 12 L256 12 C262 12, 266 17, 264 25 C260 40, 246 47, 226 47 L54 47 C34 47, 20 40, 16 25 C14 17, 18 12, 24 12 Z"
        fill="url(#bboGrad)"
        stroke="#92400e"
        strokeWidth="3.5"
      />
      <path d="M38 20 H242" stroke="#fef3c7" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
    </svg>
  );
}

interface IngredientArtProps {
  kind: IngredientKind;
  compact?: boolean;
}

export function IngredientArtSvg({ kind, compact = false }: IngredientArtProps) {
  const cls = compact ? 'prep-food-svg' : 'burger-layer-svg';

  switch (kind) {
    case 'patty':
      return (
        <svg viewBox="0 0 280 54" className={cls} aria-hidden="true">
          <defs>
            <linearGradient id="pattyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9a5337" />
              <stop offset="55%" stopColor="#7c3a21" />
              <stop offset="100%" stopColor="#582614" />
            </linearGradient>
          </defs>
          <rect
            x="16"
            y="8"
            width="248"
            height="38"
            rx="19"
            fill="url(#pattyGrad)"
            stroke="#451a03"
            strokeWidth="3.5"
          />
          {/* 그릴 자국 */}
          <path d="M46 15 L62 39" stroke="#3b160a" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <path d="M84 13 L100 41" stroke="#3b160a" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <path d="M180 13 L196 41" stroke="#3b160a" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <path d="M218 15 L234 39" stroke="#3b160a" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          {/* 육즙 하이라이트 */}
          <path d="M42 16 H104" stroke="#c27a58" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
          <path d="M190 16 H238" stroke="#c27a58" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
        </svg>
      );

    case 'cheese':
      return (
        <svg viewBox="0 0 280 56" className={cls} aria-hidden="true">
          <defs>
            <linearGradient id="cheeseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          {/* 녹아내린 삼각형 모서리가 있는 체다 치즈 */}
          <path
            d="M14 14 Q14 8 24 8 L256 8 Q266 8 266 14 L264 26 Q250 28 238 42 Q232 49 224 41 Q212 30 198 30 L88 30 Q74 30 60 44 Q52 52 44 42 Q32 28 16 26 Z"
            fill="url(#cheeseGrad)"
            stroke="#b45309"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M30 16 H250" stroke="#fef9c3" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
        </svg>
      );

    case 'lettuce':
      return (
        <svg viewBox="0 0 280 54" className={cls} aria-hidden="true">
          <defs>
            <linearGradient id="lettuceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="55%" stopColor="#4ade80" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>
          {/* 풍성하게 물결치는 아삭 양상추 잎 */}
          <path
            d="M12 24 C10 12, 26 6, 40 12 C52 4, 72 6, 84 14 C98 5, 122 5, 138 14 C156 5, 182 5, 198 14 C212 6, 232 5, 244 13 C260 8, 272 16, 268 28 C266 40, 248 45, 234 38 C218 47, 198 46, 184 38 C166 47, 142 48, 126 39 C110 47, 86 47, 72 38 C56 46, 36 45, 26 36 C16 38, 13 32, 12 24 Z"
            fill="url(#lettuceGrad)"
            stroke="#15803d"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 22 Q54 14 76 22 T124 22 T174 22 T224 22 T252 22"
            fill="none"
            stroke="#dcfce7"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
      );

    case 'tomato':
      return (
        <svg viewBox="0 0 280 50" className={cls} aria-hidden="true">
          <defs>
            <linearGradient id="tomatoGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="45%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
          {/* 도톰한 빨간 토마토 슬라이스 두 조각 겹침 */}
          <rect
            x="18"
            y="10"
            width="136"
            height="30"
            rx="14"
            fill="url(#tomatoGrad)"
            stroke="#991b1b"
            strokeWidth="3.5"
          />
          <rect
            x="126"
            y="10"
            width="136"
            height="30"
            rx="14"
            fill="url(#tomatoGrad)"
            stroke="#991b1b"
            strokeWidth="3.5"
          />
          {/* 씨앗 포인트 & 윤기 */}
          <ellipse cx="48" cy="24" rx="5" ry="2.6" fill="#fecaca" />
          <ellipse cx="76" cy="24" rx="5" ry="2.6" fill="#fecaca" />
          <ellipse cx="204" cy="24" rx="5" ry="2.6" fill="#fecaca" />
          <ellipse cx="232" cy="24" rx="5" ry="2.6" fill="#fecaca" />
          <path d="M36 16 H96" stroke="#ffe4e6" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          <path d="M186 16 H244" stroke="#ffe4e6" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </svg>
      );

    case 'egg':
      return (
        <svg viewBox="0 0 280 54" className={cls} aria-hidden="true">
          {/* 몽글몽글 흰자 */}
          <path
            d="M18 30 C16 18, 34 12, 54 14 C72 8, 108 10, 140 12 C176 8, 212 10, 232 15 C254 14, 266 22, 262 32 C258 42, 236 44, 212 41 C182 46, 102 46, 70 41 C44 44, 20 40, 18 30 Z"
            fill="#fffef7"
            stroke="#d97706"
            strokeWidth="3.5"
          />
          {/* 반숙 노른자 */}
          <ellipse cx="72" cy="25" rx="22" ry="11" fill="#fbbf24" stroke="#d97706" strokeWidth="2.5" />
          <ellipse cx="66" cy="22" rx="7" ry="3" fill="#fef3c7" opacity="0.85" />
          <ellipse cx="212" cy="26" rx="18" ry="9" fill="#fbbf24" stroke="#d97706" strokeWidth="2.5" />
          <ellipse cx="207" cy="23" rx="5.5" ry="2.5" fill="#fef3c7" opacity="0.85" />
        </svg>
      );
  }
}

interface FriesMachineSvgProps {
  state: 'idle' | 'cooking' | 'ready' | 'collected' | 'burnt';
  needsFries: boolean;
}

export function FriesMachineSvg({ state, needsFries }: FriesMachineSvgProps) {
  const isCooking = needsFries && state === 'cooking';
  const isReady = needsFries && state === 'ready';
  const isCollected = needsFries && state === 'collected';
  const isBurnt = needsFries && state === 'burnt';

  const ledColor = !needsFries
    ? '#cbd5e1'
    : isBurnt
      ? '#ef4444'
      : isReady || isCollected
        ? '#10b981'
        : isCooking
          ? '#f97316'
          : '#fbbf24';

  const basketOffsetY = isCooking ? 12 : isBurnt ? 6 : isReady ? -5 : 0;
  const fryFill = isBurnt ? '#451a03' : '#fde047';
  const fryStroke = isBurnt ? '#1c1917' : '#b45309';

  return (
    <svg
      viewBox="0 0 184 96"
      className={`fries-machine-svg fries-machine-svg--${needsFries ? state : 'inactive'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="fryerBodyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="55%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
        <linearGradient id="fryerOilGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isBurnt ? '#78716c' : '#fcd34d'} />
          <stop offset="100%" stopColor={isBurnt ? '#44403c' : '#f59e0b'} />
        </linearGradient>
        <linearGradient id="fryBoxGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff4d6d" />
          <stop offset="100%" stopColor="#d90429" />
        </linearGradient>
      </defs>

      {/* 왼쪽: 귀여운 파스텔 튀김기 본체 */}
      <g transform="translate(8, 8)">
        {/* 튀김기 뒷판 & 손잡이 거치대 */}
        <rect
          x="10"
          y="22"
          width="96"
          height="58"
          rx="12"
          fill="url(#fryerBodyGrad)"
          stroke="#383e6e"
          strokeWidth="3"
        />
        {/* 튀김기 상단 테두리 (오일 탱크) */}
        <rect
          x="16"
          y="26"
          width="84"
          height="24"
          rx="6"
          fill="#e2e8f0"
          stroke="#383e6e"
          strokeWidth="2.4"
        />
        {/* 노릇한 튀김 기름 */}
        <rect
          x="19"
          y="33"
          width="78"
          height="15"
          rx="4"
          fill="url(#fryerOilGrad)"
        />
        <path
          d="M24 37 Q38 34 52 37 T80 37 T93 37"
          fill="none"
          stroke={isBurnt ? '#a8a29e' : '#fef9c3'}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* 튀김 바구니 + 감자튀김 (상태별 위/아래 이동) */}
        <g transform={`translate(0, ${basketOffsetY})`} className="fries-basket-group">
          {/* 바구니 손잡이 */}
          <path
            d="M28 18 L12 12 C8 11, 7 15, 11 17 L27 24"
            fill="#fb7185"
            stroke="#383e6e"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* 바구니 안에 담긴 감자튀김들 (조리 중/완성/탐 상태) */}
          {(isCooking || isReady || isBurnt) && (
            <g>
              <rect x="33" y="13" width="7" height="22" rx="2.5" transform="rotate(-14 36 24)" fill={fryFill} stroke={fryStroke} strokeWidth="1.8" />
              <rect x="43" y="10" width="7" height="24" rx="2.5" transform="rotate(-5 46 22)" fill={fryFill} stroke={fryStroke} strokeWidth="1.8" />
              <rect x="53" y="9" width="7" height="25" rx="2.5" transform="rotate(4 56 21)" fill={fryFill} stroke={fryStroke} strokeWidth="1.8" />
              <rect x="63" y="11" width="7" height="24" rx="2.5" transform="rotate(10 66 22)" fill={fryFill} stroke={fryStroke} strokeWidth="1.8" />
              <rect x="72" y="14" width="7" height="21" rx="2.5" transform="rotate(16 75 24)" fill={fryFill} stroke={fryStroke} strokeWidth="1.8" />
              <rect x="48" y="15" width="7" height="20" rx="2.5" transform="rotate(-2 51 25)" fill={isBurnt ? '#292524' : '#facc15'} stroke={fryStroke} strokeWidth="1.8" />
              <rect x="59" y="15" width="7" height="20" rx="2.5" transform="rotate(7 62 25)" fill={isBurnt ? '#292524' : '#facc15'} stroke={fryStroke} strokeWidth="1.8" />
            </g>
          )}
          {/* 철망 바구니 프레임 */}
          <path
            d="M27 22 L89 22 L84 42 C83 45, 80 46, 77 46 L39 46 C36 46, 33 45, 32 42 Z"
            fill="rgba(248, 250, 252, 0.42)"
            stroke="#475569"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* 철망 격자선 */}
          <line x1="39" y1="22" x2="42" y2="46" stroke="#64748b" strokeWidth="1.5" />
          <line x1="51" y1="22" x2="52" y2="46" stroke="#64748b" strokeWidth="1.5" />
          <line x1="63" y1="22" x2="62" y2="46" stroke="#64748b" strokeWidth="1.5" />
          <line x1="75" y1="22" x2="73" y2="46" stroke="#64748b" strokeWidth="1.5" />
          <line x1="30" y1="31" x2="86" y2="31" stroke="#64748b" strokeWidth="1.5" />
          <line x1="32" y1="39" x2="84" y2="39" stroke="#64748b" strokeWidth="1.5" />
        </g>

        {/* 조리 중 보글보글 기름 방울 & 김 */}
        {isCooking && (
          <g className="fry-bubbles">
            <circle cx="34" cy="34" r="3.5" fill="#fef08a" stroke="#d97706" strokeWidth="1.2" className="fry-bubble fry-bubble--1" />
            <circle cx="58" cy="30" r="4" fill="#fef9c3" stroke="#d97706" strokeWidth="1.2" className="fry-bubble fry-bubble--2" />
            <circle cx="79" cy="35" r="3" fill="#fef08a" stroke="#d97706" strokeWidth="1.2" className="fry-bubble fry-bubble--3" />
          </g>
        )}

        {/* 완성 반짝이 별 */}
        {isReady && (
          <g className="fry-sparkles">
            <path d="M26 6 L28 11 L33 13 L28 15 L26 20 L24 15 L19 13 L24 11 Z" fill="#10b981" />
            <path d="M92 4 L93.5 8 L97.5 9.5 L93.5 11 L92 15 L90.5 11 L86.5 9.5 L90.5 8 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="0.8" />
          </g>
        )}

        {/* 탔을 때 연기 */}
        {isBurnt && (
          <g className="fry-smoke">
            <circle cx="42" cy="10" r="6" fill="#94a3b8" opacity="0.72" />
            <circle cx="55" cy="6" r="8" fill="#64748b" opacity="0.68" />
            <circle cx="70" cy="10" r="6.5" fill="#94a3b8" opacity="0.72" />
          </g>
        )}

        {/* 튀김기 전면 조작 패널 */}
        <rect
          x="18"
          y="55"
          width="80"
          height="19"
          rx="6"
          fill="#ffffff"
          stroke="#383e6e"
          strokeWidth="2.2"
        />
        {/* 상태 표시 LED */}
        <circle
          cx="30"
          cy="64.5"
          r="4.8"
          fill={ledColor}
          stroke="#383e6e"
          strokeWidth="1.8"
        />
        {/* 온도 눈금 장식 */}
        <rect x="40" y="61.5" width="28" height="6" rx="3" fill="#e2e8f0" />
        <rect
          x="40"
          y="61.5"
          width={isCooking ? 20 : isReady || isCollected ? 28 : isBurnt ? 28 : 8}
          height="6"
          rx="3"
          fill={ledColor}
        />
        {/* 귀여운 다이얼 노브 */}
        <circle cx="84" cy="64.5" r="5.5" fill="#fde68a" stroke="#383e6e" strokeWidth="1.8" />
        <line x1="84" y1="64.5" x2="87" y2="61.5" stroke="#383e6e" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* 오른쪽: 빨간 줄무늬 감자튀김 팩 */}
      <g transform="translate(122, 18)" opacity={isCollected ? 1 : 0.45}>
        {/* 완성되어 담긴 바삭한 감자튀김들 */}
        {isCollected && (
          <g>
            <rect x="8" y="6" width="6.5" height="28" rx="2.5" transform="rotate(-14 11 20)" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
            <rect x="16" y="2" width="6.5" height="32" rx="2.5" transform="rotate(-5 19 18)" fill="#facc15" stroke="#b45309" strokeWidth="1.8" />
            <rect x="24" y="1" width="6.5" height="33" rx="2.5" transform="rotate(3 27 17)" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
            <rect x="32" y="4" width="6.5" height="30" rx="2.5" transform="rotate(11 35 19)" fill="#facc15" stroke="#b45309" strokeWidth="1.8" />
            <rect x="39" y="8" width="6.5" height="26" rx="2.5" transform="rotate(18 42 21)" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
            <rect x="20" y="9" width="6.5" height="24" rx="2.5" transform="rotate(-2 23 21)" fill="#fef08a" stroke="#b45309" strokeWidth="1.6" />
            <rect x="29" y="9" width="6.5" height="24" rx="2.5" transform="rotate(6 32 21)" fill="#fef08a" stroke="#b45309" strokeWidth="1.6" />
          </g>
        )}
        {/* 빨간 감자튀김 팩 본체 */}
        <path
          d="M6 28 Q26 35 46 28 L41 66 C40.5 69, 38 71, 35 71 L17 71 C14 71, 11.5 69, 11 66 Z"
          fill="url(#fryBoxGrad)"
          stroke="#383e6e"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* 흰색 줄무늬 */}
        <path d="M16 32 L18 70" stroke="#ffffff" strokeWidth="3.5" opacity="0.9" />
        <path d="M36 32 L34 70" stroke="#ffffff" strokeWidth="3.5" opacity="0.9" />
        {/* 귀여운 노란 별 배지 */}
        <circle cx="26" cy="51" r="7.5" fill="#fffbeb" stroke="#383e6e" strokeWidth="1.8" />
        <path
          d="M26 45.8 L27.6 49.2 L31.2 49.6 L28.5 52 L29.2 55.6 L26 53.8 L22.8 55.6 L23.5 52 L20.8 49.6 L24.4 49.2 Z"
          fill="#f59e0b"
        />
        {isCollected && (
          <path d="M48 2 L49.5 6 L53.5 7.5 L49.5 9 L48 13 L46.5 9 L42.5 7.5 L46.5 6 Z" fill="#10b981" />
        )}
      </g>
    </svg>
  );
}
