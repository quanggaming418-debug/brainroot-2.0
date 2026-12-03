/** Homepage "The Gateway to Brainroot": copy and asset paths for the Four Gateways (#worlds) and Growth Journey (#about) sections. */
export interface Bilingual {
  readonly vi: string;
  readonly en: string;
}

export interface HomeGateway {
  readonly id: 'games' | 'quest' | 'learn' | 'connect';
  readonly name: string;
  readonly route: string;
  readonly image: `/${string}`;
  /** Native pixel size of the runtime file (never upscaled). */
  readonly width: number;
  readonly height: number;
  readonly description: Bilingual;
}

export const HOME_GATEWAYS_SECTION = {
  id: 'worlds',
  overline: { vi: 'BỐN CÁNH CỬA CỦA THẾ GIỚI BRAINROOT', en: 'FOUR GATEWAYS TO THE BRAINROOT WORLD' },
  heading: { vi: 'Bốn cánh cửa, một thế giới xanh.', en: 'Four gateways, one greener world.' },
  summary: {
    vi: 'Mỗi trải nghiệm là một cách để bắt đầu hành trình của riêng bạn.',
    en: 'Every experience is a different way to begin your own journey.',
  },
} as const;

export const HOME_GATEWAYS: readonly HomeGateway[] = [
  {
    id: 'games',
    name: 'Green Play',
    route: '/games',
    image: '/assets/home/four-gateways/play-gateway.webp',
    width: 1439,
    height: 640,
    description: { vi: 'Chơi vui, học điều xanh.', en: 'Play, explore and learn green.' },
  },
  {
    id: 'quest',
    name: 'Green Quest',
    route: '/quest',
    image: '/assets/home/four-gateways/quest-gateway.webp',
    width: 1440,
    height: 640,
    description: { vi: 'Thay đổi từ những hành động nhỏ.', en: 'Make change through small actions.' },
  },
  {
    id: 'learn',
    name: 'Green Learn',
    route: '/learn',
    image: '/assets/home/four-gateways/learn-gateway.webp',
    width: 770,
    height: 342,
    description: { vi: 'Hiểu điều xanh, sống xanh hơn.', en: 'Learn green, live greener.' },
  },
  {
    id: 'connect',
    name: 'Green Connect',
    route: '/connect',
    image: '/assets/home/four-gateways/connect-gateway.webp',
    width: 1440,
    height: 640,
    description: { vi: 'Gặp nhau từ những điều xanh.', en: 'Connect through shared green ideas.' },
  },
];

export const HOME_GROWTH_SECTION = {
  id: 'about',
  route: '/about',
  image: '/assets/home/growth/growth-journey.webp',
  width: 1774,
  height: 887,
  eyebrow: { vi: 'FROM BRAINROT TO BRAINROOT', en: 'FROM BRAINROT TO BRAINROOT' },
  heading: { vi: 'Những thay đổi lớn bắt đầu từ những điều nhỏ.', en: 'Big changes begin with small things.' },
  mission: {
    vi: 'Brainroot đưa kỹ năng xanh đến gần giới trẻ qua những trải nghiệm giáo dục tương tác, gần gũi và giàu tính kết nối.',
    en: 'Brainroot brings green skills closer to young people through interactive, relatable and connected learning experiences.',
  },
  alt: {
    vi: 'Năm hình thái phát triển của cây trong một thung lũng xanh: hạt giống, mầm cây, cây non, cây đang lớn và cây trưởng thành.',
    en: 'Five stages of growth in a green valley: a seed, a sprout, a sapling, a young tree and a mature tree.',
  },
  link: { vi: 'Tìm hiểu câu chuyện Brainroot', en: 'Discover the Brainroot story' },
} as const;
