/**
 * Green Quest — presentation layer (artwork + short copy), keyed by challenge ID.
 *
 * GOVERNANCE: canonical titles, durations, themes, links and completion rules stay in `quests.ts`.
 * This file only adds how a challenge is shown: its illustration, a short card title and 1–2 suggested
 * steps (presentation copy, NOT new completion criteria). Illustrations are AI-made storybook art that
 * only illustrates an activity; they are not evidence of real results. Q-07 is the real game artwork.
 */
import { publicUrl } from '../utils/publicUrl';

const ROOT = '/assets/green-quest' as const;

export interface QuestPresentation {
  readonly art: string;
  readonly shortTitle: { readonly vi: string; readonly en: string };
  readonly steps: { readonly vi: readonly string[]; readonly en: readonly string[] };
}

export const QUEST_PRESENTATION: Readonly<Record<string, QuestPresentation>> = {
  'Q-01': {
    art: publicUrl(`${ROOT}/illustrations/q-01-no-single-use-day.webp`),
    shortTitle: { vi: 'Tạm biệt nhựa dùng một lần', en: 'Skip single-use plastic' },
    steps: {
      vi: [
        'Dùng muỗng hoặc ống hút tái sử dụng sẵn có, hoặc không dùng ống hút.',
        'Duy trì trong 24 giờ.',
      ],
      en: [
        'Use reusable utensils you already have, or skip the straw.',
        'Keep it up for 24 hours.',
      ],
    },
  },
  'Q-02': {
    art: publicUrl(`${ROOT}/illustrations/q-02-bring-your-own-bottle.webp`),
    shortTitle: { vi: 'Bình nước đồng hành', en: 'Bring your own bottle' },
    steps: {
      vi: [
        'Chuẩn bị bình nước hoặc cốc cá nhân sạch sẵn có.',
        'Mang theo khi đi học trong 3 ngày liên tiếp.',
      ],
      en: [
        'Prepare a clean bottle or cup you already own.',
        'Bring it to school three days in a row.',
      ],
    },
  },
  'Q-03': {
    art: publicUrl(`${ROOT}/illustrations/q-03-just-enough-dinner.webp`),
    shortTitle: { vi: 'Bữa ăn vừa đủ', en: 'Just-enough dinner' },
    steps: {
      vi: [
        'Lên kế hoạch lượng thức ăn cho một bữa tối.',
        'Chia khẩu phần vừa đủ; bảo quản phần chưa dùng an toàn.',
      ],
      en: [
        'Plan the amount of food for one dinner.',
        'Serve suitable portions; store unused food safely.',
      ],
    },
  },
  'Q-04': {
    art: publicUrl(`${ROOT}/illustrations/q-04-repair-instead-of-throw-away.webp`),
    shortTitle: { vi: 'Cho đồ vật cơ hội thứ hai', en: 'Give things a second life' },
    steps: {
      vi: [
        'Chọn một món đồ có thể sửa.',
        'Tự sửa nếu an toàn, hoặc nhờ người có kỹ năng.',
      ],
      en: [
        'Choose one repairable item.',
        'Repair it if safe, or ask someone skilled.',
      ],
    },
  },
  'Q-05': {
    art: publicUrl(`${ROOT}/illustrations/q-05-green-learn-quiz.webp`),
    shortTitle: { vi: 'Thử tài kiến thức xanh', en: 'Test your green knowledge' },
    steps: {
      vi: [
        'Mở Quiz tại Green Learn.',
        'Trả lời và đạt ít nhất 4/5 câu.',
      ],
      en: [
        'Open the Quiz in Green Learn.',
        'Answer at least four of five correctly.',
      ],
    },
  },
  'Q-06': {
    art: publicUrl(`${ROOT}/illustrations/q-06-unplug-unused-devices.webp`),
    shortTitle: { vi: 'Tắt nguồn khi không dùng', en: 'Unplug unused devices' },
    steps: {
      vi: [
        'Xác định sạc hoặc thiết bị không sử dụng.',
        'Chỉ rút phích an toàn, tay khô, cầm thân phích; nhờ người lớn nếu cần. Đếm số đã rút.',
      ],
      en: [
        'Identify unused chargers or devices.',
        'Unplug only when safe, with dry hands and by the plug body; ask an adult if needed. Count them.',
      ],
    },
  },
  'Q-07': {
    art: publicUrl(`${ROOT}/illustrations/q-07-truth-or-dare-round.webp`),
    shortTitle: { vi: 'Chơi cùng bạn bè', en: 'Play with friends' },
    steps: {
      vi: [
        'Rủ hai người bạn chơi một ván Truth or Dare.',
        'Thực hiện một Green Penalty phù hợp và an toàn.',
      ],
      en: [
        'Invite two friends to play one round of Truth or Dare.',
        'Complete one appropriate, safe Green Penalty.',
      ],
    },
  },
  'Q-08': {
    art: publicUrl(`${ROOT}/illustrations/q-08-sort-waste-two-groups.webp`),
    shortTitle: { vi: 'Phân loại rác', en: 'Sort your waste' },
    steps: {
      vi: [
        'Chuẩn bị hai nhóm: tái chế và còn lại, theo hướng dẫn địa phương.',
        'Duy trì phân loại trong ba ngày; tránh tiếp xúc rác nguy hiểm.',
      ],
      en: [
        'Prepare two groups: recyclable and other, following local guidance.',
        'Sort for three days; avoid hazardous waste.',
      ],
    },
  },
  'Q-09': {
    art: publicUrl(`${ROOT}/illustrations/q-09-swap-session.webp`),
    shortTitle: { vi: 'Trao đổi đồ cũ', en: 'Swap pre-loved items' },
    steps: {
      vi: [
        'Rủ lớp hoặc CLB tổ chức một buổi trao đổi đồ cũ.',
        'Ghi lại số món được trao tay.',
      ],
      en: [
        'Invite your class or club to a used-item swap.',
        'Note how many items changed hands.',
      ],
    },
  },
  'Q-10': {
    art: publicUrl(`${ROOT}/illustrations/q-10-green-transport-trip.webp`),
    shortTitle: { vi: 'Di chuyển xanh', en: 'Travel greener' },
    steps: {
      vi: [
        'Chọn một quãng đường thường đi xe máy.',
        'Đi bộ, xe đạp hoặc xe buýt nếu tuyến đường an toàn và phù hợp.',
      ],
      en: [
        'Choose a trip you usually make by motorbike.',
        'Walk, cycle or take the bus if the route is safe and suitable.',
      ],
    },
  },
  'Q-11': {
    art: publicUrl(`${ROOT}/illustrations/q-11-explain-a-fact.webp`),
    shortTitle: { vi: 'Lan tỏa kiến thức xanh', en: 'Share green knowledge' },
    steps: {
      vi: [
        'Chọn một fact trong Green Learn.',
        'Giải thích lại bằng lời của bạn cho một người khác.',
      ],
      en: [
        'Choose one fact in Green Learn.',
        'Explain it in your own words to someone else.',
      ],
    },
  },
  'Q-12': {
    art: publicUrl(`${ROOT}/illustrations/q-12-share-note-or-photo.webp`),
    shortTitle: { vi: 'Chia sẻ hành động xanh', en: 'Share a green action' },
    steps: {
      vi: [
        'Nếu muốn, viết ghi chú hoặc chọn ảnh về hành động của bạn.',
        'Chia sẻ với #songxanhcungBrainroot là tùy chọn; không cần đăng ảnh để hoàn thành.',
      ],
      en: [
        'If you wish, write a note or choose a photo of your action.',
        'Sharing with #songxanhcungBrainroot is optional; no photo upload is required.',
      ],
    },
  },
};

export const QUEST_ASSETS = {
  hero: publicUrl(`${ROOT}/background/green-journey-hero.webp`),
  leafLarge: publicUrl(`${ROOT}/elements/leaf-large.webp`),
  leafSmall: publicUrl(`${ROOT}/elements/leaf-small.webp`),
  badges: {
    seed: publicUrl(`${ROOT}/badges/seed.webp`),
    root: publicUrl(`${ROOT}/badges/root.webp`),
    tree: publicUrl(`${ROOT}/badges/tree.webp`),
  },
  mascots: {
    brainieGreeting: publicUrl(`${ROOT}/mascots/brainie-greeting.webp`),
    rootiePointing: publicUrl(`${ROOT}/mascots/rootie-pointing.webp`),
    brainieExcited: publicUrl(`${ROOT}/mascots/brainie-excited.webp`),
    rootieExcited: publicUrl(`${ROOT}/mascots/rootie-excited.webp`),
  },
} as const;
