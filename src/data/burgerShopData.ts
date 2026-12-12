import burgerShopBgImg from '../assets/images/burger_shop_bg.jpg';
import chefBunnyImg from '../assets/images/chef_bunny.webp';
import customerBearImg from '../assets/images/customer_bear.webp';
import customerBearWorriedImg from '../assets/images/customer_bear_worried.webp';
import customerBearAngryImg from '../assets/images/customer_bear_angry.webp';
import customerCatImg from '../assets/images/customer_cat.webp';
import customerCatWorriedImg from '../assets/images/customer_cat_worried.webp';
import customerCatAngryImg from '../assets/images/customer_cat_angry.webp';
import customerOwlImg from '../assets/images/customer_owl.webp';
import customerOwlWorriedImg from '../assets/images/customer_owl_worried.webp';
import customerOwlAngryImg from '../assets/images/customer_owl_angry.webp';
import type { OrderingStageId } from './dictionaryWords';

export const SHOP_BG_IMAGE = burgerShopBgImg;

export type IngredientKind = 'patty' | 'cheese' | 'lettuce' | 'tomato' | 'egg';

export interface BurgerIngredientStyle {
  kind: IngredientKind;
  label: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
}

export interface CustomerCharacter {
  id: 'bear' | 'cat' | 'owl';
  name: string;
  roleTitle: string;
  imageSrc: string;
  images: {
    normal: string;
    worried: string;
    angry: string;
  };
  isVip: boolean;
  greeting: string;
  setGreeting: string;
  worriedLine: string;
  angryLine: string;
  colaOverflowLine: string;
  happyLine: string;
  oopsLine: string;
}

export const CHEF_MASCOT = {
  name: '토토 셰프',
  imageSrc: chefBunnyImg,
} as const;

export const BURGER_CUSTOMERS: readonly CustomerCharacter[] = [
  {
    id: 'bear',
    name: '아기 곰 보리',
    roleTitle: '단골 손님',
    imageSrc: customerBearImg,
    images: {
      normal: customerBearImg,
      worried: customerBearWorriedImg,
      angry: customerBearAngryImg,
    },
    isVip: false,
    greeting: '안녕, 토토 셰프! 배가 꼬르륵거려요~ 아래 1층부터 가나다순으로 맛있게 쌓아 주세요!',
    setGreeting: '오늘은 목도 말라요! 가나다순 버거랑 시원한 콜라 세트로 꼭 챙겨 주세요!',
    worriedLine: '으음... 아직 멀었을까요? 배가 점점 고파져서 눈물이 핑 돌아요... 💦',
    angryLine: '흥! 너무 오래 기다렸잖아요! 배고파서 발을 동동 구르게 돼요! 😤 빨리 주세요!',
    colaOverflowLine: '앗, 콜라가 컵 밖으로 넘쳐 버렸어요! 💦 빨간 목표선까지만 조심조심 따라 주세요!',
    happyLine: '우와~ 정말 맛있겠다! 국어사전처럼 딱 맞는 완벽한 버거예요! 고마워요!',
    oopsLine: '어라? 재료 순서가 살짝 바뀐 것 같아요! 다시 한 번 가나다순을 확인해 줄래요?',
  },
  {
    id: 'cat',
    name: '고양이 모모',
    roleTitle: '미식가 손님',
    imageSrc: customerCatImg,
    images: {
      normal: customerCatImg,
      worried: customerCatWorriedImg,
      angry: customerCatAngryImg,
    },
    isVip: false,
    greeting: '냐옹~ 내가 고른 낱말 재료를 1층부터 가나다순으로 착착 예쁘게 올려 줘!',
    setGreeting: '냐옹~ 버거만 먹으면 목마르니까 시원한 콜라까지 세트로 부탁해!',
    worriedLine: '야옹... 내 버거 아직 만들고 있는 거지? 기다리다 귀가 축 처졌어... 💦',
    angryLine: '야아옹!! 대체 언제 나오는 거야! 너무 오래 기다려서 단단히 삐졌어! 😤',
    colaOverflowLine: '어머나, 콜라가 넘쳤잖아! 💦 수염에 튀기 전에 다시 깔끔하게 따라 줘!',
    happyLine: '최고야! 아삭아삭 고소한 가나다 버거 고마워 냐옹~ 또 올게!',
    oopsLine: '야옹~ 이 두 재료 자리가 헷갈렸나 봐! 가나다순으로 살짝만 바꿔 볼까?',
  },
  {
    id: 'owl',
    name: '황금 부엉이 닥터',
    roleTitle: 'VIP 단골 박사님',
    imageSrc: customerOwlImg,
    images: {
      normal: customerOwlImg,
      worried: customerOwlWorriedImg,
      angry: customerOwlAngryImg,
    },
    isVip: true,
    greeting: '호호! 특별 VIP 주문일세! 국어사전 순서대로 완벽히 쌓으면 팁이 2배라네!',
    setGreeting: '호호! 오늘은 VIP 세트 메뉴로 하겠네! 가나다 버거에 시원한 콜라를 곁들여 주게!',
    worriedLine: '음... 시간이 꽤 흐른 것 같군... 다음 강의에 늦겠는데 조금 서둘러 줄 수 있겠나? 💦',
    angryLine: '에헴!! 아무리 정성 들여도 너무 늦지 않은가! 안경에 김이 서릴 지경일세! 😤',
    colaOverflowLine: '허허, 콜라가 넘쳤구먼! 💦 빨간 목표선 위에서 딱 멈추는 게 비결이라네!',
    happyLine: '허허, 과연 전설의 버거짱 셰프답군! 약속대로 두 배 팁을 받게나!',
    oopsLine: '호호, 급할수록 천천히! 국어사전 순서를 한 번 더 꼼꼼히 살펴보자꾸나.',
  },
];

export const INGREDIENT_STYLES: readonly BurgerIngredientStyle[] = [
  {
    kind: 'patty',
    label: '고기 패티',
    bgColor: '#8d4b32',
    borderColor: '#5c2d1c',
    textColor: '#ffffff',
  },
  {
    kind: 'cheese',
    label: '체다 치즈',
    bgColor: '#fbbf24',
    borderColor: '#d97706',
    textColor: '#451a03',
  },
  {
    kind: 'lettuce',
    label: '아삭 양상추',
    bgColor: '#4ade80',
    borderColor: '#16a34a',
    textColor: '#052e16',
  },
  {
    kind: 'tomato',
    label: '상큼 토마토',
    bgColor: '#f87171',
    borderColor: '#dc2626',
    textColor: '#450a0a',
  },
  {
    kind: 'egg',
    label: '계란 프라이',
    bgColor: '#fef9c3',
    borderColor: '#eab308',
    textColor: '#422006',
  },
];

export const STAGE_RUSH_POOLS: Record<OrderingStageId, string> = {
  choseong: '1단계 자음 버거',
  jungseong: '2단계 모음 버거',
  jongseong: '3단계 받침 버거',
  second_char: '4단계 둘째 글자 버거',
};
