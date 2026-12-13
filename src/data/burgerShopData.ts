import burgerShopBgImg from '../assets/images/burger_shop_bg.jpg';
import chefBunnyImg from '../assets/images/chef_bunny.webp';
import helperPuppyImg from '../assets/images/helper_puppy.webp';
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
  friesGreeting: string;
  fullSetGreeting: string;
  worriedLine: string;
  angryLine: string;
  colaOverflowLine: string;
  friesBurntLine: string;
  happyLine: string;
  oopsLine: string;
}

export const CHEF_MASCOT = {
  name: '토토 셰프',
  imageSrc: chefBunnyImg,
} as const;

export const HELPER_STAFF_MASCOT = {
  name: '도우미 초코',
  imageSrc: helperPuppyImg,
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
    greeting: '토토 셰프님! 배가 꼬르륵거려요~ 맛있는 버거 하나만 만들어 주세요!',
    setGreeting: '오늘은 목도 말라요! 버거랑 시원한 콜라 같이 주세요!',
    friesGreeting: '와, 고소한 냄새! 버거랑 감자튀김 같이 먹을래요!',
    fullSetGreeting: '오늘은 배고파서 다 먹을래요! 버거에 콜라, 감자튀김까지 전부 주세요!',
    worriedLine: '음... 아직 안 나왔나요? 배가 너무 고파요, 조금만 빨리요! 💦',
    angryLine: '으앙, 너무 오래 기다렸어요! 조금만 더 늦으면 그냥 갈래요! 😤',
    colaOverflowLine: '앗, 콜라가 넘쳤어요! 💦 초록 선까지만 다시 따라 주세요!',
    friesBurntLine: '앗, 감자튀김이 까맣게 탔어요! 💦 새로 튀겨 주세요!',
    happyLine: '우와~ 진짜 맛있겠다! 따뜻할 때 얼른 먹을게요, 고마워요!',
    oopsLine: '어라? 맛이 좀 다른 것 같아요! 재료 순서 한 번만 다시 봐 주세요!',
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
    greeting: '냐옹~ 오늘도 맛있게 만들어 줘! 기대하고 있을게.',
    setGreeting: '냐옹~ 버거만 먹으면 목마르니까 콜라도 한 잔 같이 줘!',
    friesGreeting: '냐옹~ 바삭한 감자튀김이 당기네! 버거랑 같이 부탁해!',
    fullSetGreeting: '냐옹~ 오늘은 제대로 먹을 거야! 버거, 콜라, 감자튀김 다 줘!',
    worriedLine: '야옹... 아직 멀었어? 기다리다 지치겠네, 얼른 줘! 💦',
    angryLine: '야아옹! 도대체 언제 나와? 이러다 그냥 가 버린다! 😤',
    colaOverflowLine: '어머, 콜라가 다 넘쳤잖아! 💦 수염 젖기 전에 다시 따라 줘!',
    friesBurntLine: '어머, 감자튀김이 탔잖아! 💦 바삭하게 새로 튀겨 줘!',
    happyLine: '음~ 딱 내가 원하던 맛이야! 고마워 냐옹, 또 올게!',
    oopsLine: '야옹? 재료 순서가 좀 이상한데? 다시 한번 확인해 봐!',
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
    greeting: '호호, 토토 셰프! 오늘도 맛있는 버거 한 개 부탁하네!',
    setGreeting: '호호, 버거에 시원한 콜라 한 잔 곁들여 주게나!',
    friesGreeting: '호호, 갓 튀긴 감자튀김 냄새가 좋구먼! 버거와 같이 주게!',
    fullSetGreeting: '호호, 오늘은 푸짐하게 먹어야겠군! 버거, 콜라, 감자튀김 전부 부탁하네!',
    worriedLine: '음... 좀 오래 걸리는구먼. 다음 약속이 있어서 서둘러 주겠나? 💦',
    angryLine: '에헴! 너무 기다리게 하는군! 곧 일어나야겠네! 😤',
    colaOverflowLine: '허허, 콜라가 넘쳤구먼! 💦 초록 선에 맞춰 다시 따라 주게!',
    friesBurntLine: '허허, 감자튀김이 탔구먼! 💦 노릇하게 다시 튀겨 주게나!',
    happyLine: '허허, 역시 이 집이 최고야! 맛있게 잘 먹겠네, 팁도 넉넉히 두지!',
    oopsLine: '호호, 괜찮네. 재료 순서를 천천히 한 번 더 살펴보게나!',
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
  choseong: '1단계 첫 자음 순서',
  jungseong: '2단계 모음 순서',
  jongseong: '3단계 받침 순서',
  second_char: '4단계 둘째 글자 순서',
  double_consonant: '5단계 쌍자음 순서',
};
