/**
 * About page content — "A World That Grows" (five scenes), implemented from the About Brainroot Redesign Final DesignKit
 * (Phase 4: A World That Grows x Diorama). Copy source: kit `spec/copy-source.json`, `spec/map-anchors.json`.
 *
 * GOVERNANCE:
 * - The site is the project's official public website for everyone, NOT a competition report.
 *   Survey numbers, team list, roadmap and competition details live in docs/HACKATHON_DOSSIER.md only.
 * - The copy is editorial. It does NOT claim an official origin story, the meaning of the name, a team, partners,
 *   achievements, numbers or a validated teaching method. The "Take root" step is a metaphor, not a source claim.
 * - No CTA, form, contact button or "coming soon" line. No card questions, Dare actions, game rules or FULL deck data.
 * - Mascots are the owner's original Brainie and Rootie files (same bytes as the Green Play greeting poses); never redrawn.
 * - The four map links are plain navigation to the four modules; no module is ranked above another.
 */

export interface Bilingual {
  readonly vi: string;
  readonly en: string;
}

const V5 = '/assets/about-v5';
const V4 = '/assets/about-v4';

export const ABOUT_ASSETS = {
  heroValley: `${V5}/environment/hero-valley.webp`,
  endingValley: `${V5}/environment/ending-valley.webp`,
  worldMap: `${V5}/map/world-diorama.webp`,
  woodTable: `${V5}/workshop/wood-table.webp`,
  pencil: `${V5}/workshop/pencil.svg`,
  media1: `${V5}/transform/media-01-textured.webp`,
  media2: `${V5}/transform/media-02-textured.webp`,
  media3: `${V5}/transform/media-03-textured.webp`,
  media4: `${V5}/transform/media-04-textured.webp`,
  media5: `${V5}/transform/media-05-textured.webp`,
  media6: `${V5}/transform/media-06-textured.webp`,
  sprout: `${V5}/transform/sprout-painterly.webp`,
  roots: `${V5}/transform/roots.svg`,
  /** Reused from the previous About assets (byte-identical to the kit's draft/reuse files). */
  journal: `${V4}/open-journal.webp`,
  grain: `${V4}/ivory-grain-overlay.webp`,
  tapePeach: `${V4}/paper-tape-peach.svg`,
  tapeSage: `${V4}/paper-tape-sage.svg`,
  /** The Truth or Dare image the site already shows on Home, Green Play and the game page. */
  deck: '/assets/hero-v4/fact-act-deck.webp',
  /** Owner's original mascot files, shared with Green Play (byte-identical to the kit's greeting poses). */
  brainie: '/assets/green-play/br-t047/mascots/brainie-greeting.webp',
  rootie: '/assets/green-play/br-t047/mascots/rootie-greeting.webp',
} as const satisfies Record<string, `/${string}`>;

/** Scene eyebrows. */
export const ABOUT_SCENES = {
  opening: { vi: 'NƠI MỌI ĐIỀU BẮT ĐẦU', en: 'WHERE IT ALL BEGINS' } as Bilingual,
  transformation: { vi: '02 · TỪ BRAINROT ĐẾN BRAINROOT', en: '02 · THE TRANSFORMATION' } as Bilingual,
  world: { vi: '03 · THẾ GIỚI BRAINROOT', en: '03 · THE BRAINROOT WORLD' } as Bilingual,
  workshop: { vi: '04 · XƯỞNG SÁNG TẠO', en: '04 · INSIDE THE BRAINROOT WORKSHOP' } as Bilingual,
  ending: { vi: '05 · CÙNG NHAU LỚN LÊN', en: '05 · GROWING TOGETHER' } as Bilingual,
} as const;

export const ABOUT_HERO = {
  /** The slogan, verbatim, is also the page title. The first line ends after "Brainrot". */
  titleLines: ['From Brainrot', 'to Brainroot.'] as const,
  title: 'From Brainrot to Brainroot.',
  aboutLabel: { vi: 'Về Brainroot', en: 'About Brainroot' } as Bilingual,
  subtitle: { vi: 'Gieo điều hay, nuôi thói quen xanh.', en: 'Plant good ideas, grow greener habits.' } as Bilingual,
  description: {
    vi: 'Brainroot là dự án giáo dục tương tác hướng tới nâng cao nhận thức và kết nối giới trẻ về kỹ năng xanh thông qua trò chơi, kiến thức và những hành động gần gũi trong cuộc sống.',
    en: 'Brainroot is an interactive education project that aims to raise awareness and connect young people around green skills through games, knowledge and everyday actions.',
  } as Bilingual,
} as const;

export interface StoryStepCopy {
  readonly id: 'scroll' | 'keep' | 'root';
  readonly title: Bilingual;
  readonly text: Bilingual;
  /** Describes the scene state for screen readers (the stage itself is decorative). */
  readonly alt: Bilingual;
}

export const ABOUT_STORY = {
  heading: { vi: 'Có những điều đáng để giữ lại.', en: 'Some things are worth keeping.' } as Bilingual,
  groupLabel: { vi: 'Các bước chuyển đổi', en: 'Story steps' } as Bilingual,
  steps: [
    {
      id: 'scroll',
      title: { vi: 'Lướt qua', en: 'Scroll past' },
      text: {
        vi: 'Mỗi ngày, vô số nội dung xuất hiện rồi nhanh chóng biến mất khỏi sự chú ý của chúng ta.',
        en: 'Every day, countless pieces of content appear and quickly fade from our attention.',
      },
      alt: { vi: 'Những mẩu nội dung ngắn trôi qua.', en: 'Short pieces of content drift past.' },
    },
    {
      id: 'keep',
      title: { vi: 'Giữ lại', en: 'Keep' },
      text: {
        vi: 'Một câu hỏi thú vị hay một trải nghiệm gần gũi có thể khiến chúng ta muốn dừng lại và suy nghĩ.',
        en: 'An interesting question or a relatable experience can make us pause and think.',
      },
      alt: { vi: 'Một mẩu nội dung được chọn để giữ lại.', en: 'A piece of content selected to keep.' },
    },
    {
      id: 'root',
      title: { vi: 'Bén rễ', en: 'Take root' },
      text: {
        vi: 'Khi sự tò mò trở thành hiểu biết và hiểu biết được đưa vào hành động, những điều nhỏ bé có thể bén rễ thành thói quen.',
        en: 'When curiosity becomes understanding and understanding leads to action, small changes can take root as habits.',
      },
      alt: { vi: 'Mầm cây với rễ lan trên những trang nhật ký.', en: 'A seedling with roots spreading across journal pages.' },
    },
  ] as readonly StoryStepCopy[],
} as const;

export interface WorldModule {
  readonly id: 'play' | 'quest' | 'learn' | 'connect';
  readonly name: string;
  readonly route: '/games' | '/quest' | '/learn' | '/connect';
  /** Anchor on the map as a fraction of its native 1672x941 frame. */
  readonly x: number;
  readonly y: number;
  readonly label: Bilingual;
}

export const ABOUT_WORLD = {
  heading: { vi: 'Một thế giới, bốn cách khám phá', en: 'One world, four ways to explore' } as Bilingual,
  intro: {
    vi: 'Kiến thức không chỉ để ghi nhớ, mà còn để khám phá, thử nghiệm và vận dụng.',
    en: 'Knowledge is not only something to remember, but also to explore, try and apply.',
  } as Bilingual,
  mapAlt: {
    vi: 'Bản đồ minh họa bốn khu vực của Brainroot quanh một cây xanh.',
    en: 'Illustrated map of four Brainroot destinations around a central tree.',
  } as Bilingual,
  mapNavLabel: { vi: 'Bốn khu vực của Brainroot', en: 'The four Brainroot areas' } as Bilingual,
  modules: [
    { id: 'play', name: 'Green Play', route: '/games', x: 0.19, y: 0.37, label: { vi: 'Chơi để học', en: 'Learn through play' } },
    { id: 'quest', name: 'Green Quest', route: '/quest', x: 0.81, y: 0.34, label: { vi: 'Thực hành thói quen xanh', en: 'Practise green habits' } },
    { id: 'learn', name: 'Green Learn', route: '/learn', x: 0.19, y: 0.78, label: { vi: 'Hiểu sâu hơn', en: 'Explore green knowledge' } },
    { id: 'connect', name: 'Green Connect', route: '/connect', x: 0.8, y: 0.79, label: { vi: 'Kết nối cộng đồng', en: 'Connect with communities' } },
  ] as readonly WorldModule[],
  methodLabel: { vi: 'Ba bước học', en: 'Three steps of learning' } as Bilingual,
  method: [
    {
      id: 'explore',
      title: { vi: 'Khám phá', en: 'Explore' },
      text: { vi: 'Bắt đầu bằng sự tò mò và những câu hỏi gần gũi.', en: 'Begin with curiosity and relatable questions.' },
    },
    {
      id: 'experience',
      title: { vi: 'Trải nghiệm', en: 'Experience' },
      text: { vi: 'Học qua trò chơi, lựa chọn và trao đổi cùng người khác.', en: 'Learn through play, choices and conversations with others.' },
    },
    {
      id: 'act',
      title: { vi: 'Hành động', en: 'Act' },
      text: { vi: 'Thử áp dụng những điều đã học vào đời sống mỗi ngày.', en: 'Try applying what you learn to everyday life.' },
    },
  ] as readonly { readonly id: string; readonly title: Bilingual; readonly text: Bilingual }[],
} as const;

export interface WorkshopProduct {
  readonly id: 'truth-or-dare' | 'o-an-quan';
  readonly label: Bilingual;
  readonly title: Bilingual;
  readonly text: Bilingual;
  readonly imageAlt: Bilingual;
}

export const ABOUT_WORKSHOP = {
  heading: { vi: 'Từ ý tưởng đến sản phẩm giáo dục', en: 'Ideas brought to life' } as Bilingual,
  products: [
    {
      id: 'truth-or-dare',
      label: { vi: 'SẢN PHẨM 01', en: 'PROJECT 01' },
      title: { vi: 'Brainroot — Truth or Dare', en: 'Brainroot — Truth or Dare' },
      text: {
        vi: 'Những lá bài khơi gợi đối thoại về môi trường, giúp người chơi nhìn lại lựa chọn hằng ngày qua câu hỏi và thử thách.',
        en: 'Cards that spark conversations about the environment, inviting players to reflect on everyday choices through questions and challenges.',
      },
      imageAlt: { vi: 'Bộ thẻ Brainroot Truth or Dare xếp thành hình quạt.', en: 'The Brainroot Truth or Dare card deck fanned out.' },
    },
    {
      id: 'o-an-quan',
      label: { vi: 'SẢN PHẨM 02', en: 'PROJECT 02' },
      title: { vi: 'Brainroot — Ô ăn quan xanh', en: 'Brainroot — Green Ô ăn quan' },
      text: {
        vi: 'Kết hợp trò chơi dân gian Việt Nam với nội dung giáo dục môi trường, đưa kiến thức xanh vào một trải nghiệm quen thuộc.',
        en: 'A Vietnamese traditional game combined with environmental learning, bringing green knowledge into a familiar experience.',
      },
      imageAlt: { vi: 'Bàn chơi Ô ăn quan xanh với mười ô và hai ô quan.', en: 'The green Ô ăn quan board with ten squares and two mandarin squares.' },
    },
  ] as readonly WorkshopProduct[],
} as const;

export const ABOUT_ENDING = {
  heading: { vi: 'Mỗi người đều có thể bắt đầu từ một hạt mầm.', en: 'Everyone can begin with a seed.' } as Bilingual,
  text: {
    vi: 'Brainroot hướng tới một không gian học tập mở, nơi mọi người có thể khám phá kỹ năng xanh theo cách gần gũi và phù hợp với mình.',
    en: 'Brainroot aims to offer an open learning space where everyone can explore green skills in ways that feel relevant to them.',
  } as Bilingual,
  audienceLabel: { vi: 'Dành cho', en: 'For' } as Bilingual,
  audience: [
    { vi: 'Người trẻ', en: 'Young people' },
    { vi: 'Lớp học & câu lạc bộ', en: 'Classes & clubs' },
    { vi: 'Cộng đồng quan tâm môi trường', en: 'Environment-minded communities' },
  ] as readonly Bilingual[],
  rolesLabel: { vi: 'Hai người bạn trên hành trình xanh', en: 'Two companions on the green journey' } as Bilingual,
  mascots: [
    {
      name: 'Brainie',
      role: { vi: 'Người bạn của sự tò mò', en: 'A friend of curiosity' },
      text: { vi: 'Khuyến khích đặt câu hỏi, suy nghĩ và khám phá những góc nhìn mới.', en: 'Encourages questions, reflection and new perspectives.' },
    },
    {
      name: 'Rootie',
      role: { vi: 'Người bạn của hành động', en: 'A friend of action' },
      text: { vi: 'Khuyến khích nuôi dưỡng những thay đổi nhỏ và biến hiểu biết thành thói quen.', en: 'Encourages small changes and turning understanding into habits.' },
    },
  ] as readonly { readonly name: string; readonly role: Bilingual; readonly text: Bilingual }[],
  slogan: 'From Brainrot to Brainroot.',
  tagline: { vi: 'Học điều xanh, chơi điều hay, cùng nhau tạo thay đổi.', en: 'Learn green, play smart, create change together.' } as Bilingual,
} as const;
