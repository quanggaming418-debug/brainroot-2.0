import type { Locale } from '../../i18n/I18nContext';

/**
 * Green Learn "The Living Library" — UI copy only (VI/EN).
 * Topic content, sourced facts and quiz questions stay in data/learn.ts, learnFacts.ts and quiz.ts.
 * Nothing here adds a figure or a source.
 */
interface LearnCopy {
  readonly hero: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly intro: string;
    readonly ctaTopics: string;
    readonly ctaQuiz: string;
  };
  readonly journey: {
    readonly eyebrow: string;
    readonly aria: string;
    readonly unit: string;
    readonly progressAria: (read: number, total: number) => string;
    readonly stampsAria: string;
    readonly stampRead: string;
    readonly stampUnread: string;
    readonly hint: string;
    readonly saveFailed: string;
    readonly stampOpen: string;
    readonly done: string;
    readonly doneCta: string;
  };
  readonly topics: {
    readonly heading: string;
    readonly sub: string;
    readonly tabsAria: string;
    readonly cardRead: string;
    readonly cardOpen: string;
  };
  readonly panel: {
    readonly factsHeading: string;
    readonly source: string;
    readonly opens: string;
    readonly scope: string;
    readonly markRead: string;
    readonly unmarkRead: string;
    readonly readCount: (read: number, total: number) => string;
    readonly announceRead: (title: string, read: number, total: number) => string;
    readonly announceUnread: (title: string, read: number, total: number) => string;
    readonly illustrationAlt: Readonly<Record<string, string>>;
  };
  readonly quiz: {
    readonly eyebrow: string;
    readonly introHeading: string;
    readonly introBody: string;
    readonly introMeta: string;
    readonly introGoal: string;
    readonly start: string;
    readonly keyHint: string;
    readonly progress: (cur: number, total: number) => string;
    readonly groupAria: string;
    readonly correct: string;
    readonly wrong: string;
    readonly correctAnswerIs: string;
    readonly yourChoice: string;
    readonly source: string;
    readonly next: string;
    readonly finish: string;
    readonly resultPass: string;
    readonly resultFail: string;
    readonly score: (s: number, t: number) => string;
    readonly passNote: string;
    readonly failNote: string;
    readonly claim: string;
    readonly claimed: string;
    readonly alreadyDone: string;
    readonly claimFailed: string;
    readonly selfReport: string;
    readonly allDone: string;
    readonly viewQuest: string;
    readonly review: string;
    readonly hideReview: string;
    readonly reviewHeading: string;
    readonly reviewRight: string;
    readonly reviewWrong: string;
    readonly again: string;
    readonly revisit: string;
    readonly readAgain: string;
    readonly questionCount: (n: number) => string;
    readonly backToQuiz: string;
  };
}

const VI: LearnCopy = {
  hero: {
    eyebrow: 'THƯ VIỆN TRI THỨC XANH',
    title: 'Green Learn',
    subtitle: 'Hiểu điều xanh, sống xanh hơn.',
    intro:
      'Khám phá kiến thức môi trường và biến những lựa chọn hằng ngày thành hành động tích cực.',
    ctaTopics: 'Khám phá kiến thức',
    ctaQuiz: 'Thử tài Quiz',
  },
  journey: {
    eyebrow: 'HÀNH TRÌNH TRI THỨC',
    aria: 'Tiến độ đọc',
    unit: 'chủ đề đã đọc',
    progressAria: (read, total) => `Đã đọc ${read} trên ${total} chủ đề`,
    stampsAria: 'Trạng thái từng chủ đề',
    stampRead: 'Đã đọc',
    stampUnread: 'Chưa đọc',
    hint: 'Chỉ tính chủ đề bạn tự đánh dấu đã đọc.',
    saveFailed: 'Trình duyệt không cho lưu: tiến độ chỉ giữ trong lần xem này.',
    stampOpen: 'mở chủ đề',
    done: 'Chúc mừng! Bạn đã đọc đủ 5 chủ đề.',
    doneCta: 'Thử tài Quiz',
  },
  topics: {
    heading: 'Khám phá 5 chủ đề',
    sub: 'Chọn một chủ đề để bắt đầu',
    tabsAria: '5 chủ đề kiến thức',
    cardRead: 'Đã đọc',
    cardOpen: 'Khám phá',
  },
  panel: {
    factsHeading: 'Số liệu có nguồn',
    source: 'Nguồn',
    opens: 'mở trong tab mới',
    scope: 'Phạm vi:',
    markRead: 'Đánh dấu đã đọc',
    unmarkRead: 'Đã đọc · Bỏ đánh dấu',
    readCount: (read, total) => `Đã đọc ${read}/${total} chủ đề`,
    announceRead: (title, read, total) => `Đã đánh dấu đã đọc: ${title}. ${read}/${total} chủ đề.`,
    announceUnread: (title, read, total) => `Đã bỏ đánh dấu: ${title}. ${read}/${total} chủ đề.`,
    illustrationAlt: {
      'learn-consumption': 'Minh họa: túi vải, bình cá nhân và đồ dùng sửa chữa.',
      'learn-water': 'Minh họa: khóa vòi nước trong khuôn viên trường.',
      'learn-energy': 'Minh họa: công tắc điện trong phòng học có ánh sáng tự nhiên.',
      'learn-waste': 'Minh họa: phân loại rác tại nguồn (chỉ mang tính minh họa).',
      'learn-green-spaces': 'Minh họa: học sinh nghỉ dưới tán cây trong công viên.',
    },
  },
  quiz: {
    eyebrow: 'GREEN QUIZ',
    introHeading: 'Bạn hiểu xanh đến đâu?',
    introBody:
      '5 câu ngẫu nhiên từ ngân hàng 12 câu, dựa trên các số liệu có nguồn trong Green Learn. Mỗi câu có lời giải và nguồn tham khảo.',
    introMeta: 'Khoảng 5 phút · Không giới hạn thời gian',
    introGoal: 'Mục tiêu của Green Quest Q-05: đúng ít nhất 4/5 câu.',
    start: 'Bắt đầu Quiz',
    keyHint: 'Dùng phím 1–4 để chọn đáp án.',
    progress: (cur, total) => `Câu ${cur} / ${total}`,
    groupAria: 'Các đáp án',
    correct: 'Chính xác!',
    wrong: 'Chưa đúng.',
    correctAnswerIs: 'Đáp án đúng:',
    yourChoice: 'Bạn chọn:',
    source: 'Nguồn',
    next: 'Câu tiếp theo',
    finish: 'Xem kết quả',
    resultPass: 'Tuyệt vời! Bạn đã đạt mục tiêu.',
    resultFail: 'Bạn vừa học thêm điều mới!',
    score: (s, t) => `${s} / ${t} câu đúng`,
    passNote: 'Bạn đủ điều kiện ghi nhận thử thách Q-05 trong Green Quest.',
    failNote: 'Cần ít nhất 4/5 để ghi nhận Q-05. Xem lại lời giải rồi thử lại nhé.',
    claim: 'Ghi nhận hoàn thành Q-05',
    claimed: 'Đã ghi nhận Q-05 trong Green Quest.',
    alreadyDone: 'Q-05 đã được ghi nhận hoàn thành trong Green Quest.',
    claimFailed:
      'Không lưu được vào Green Quest (trình duyệt không cho ghi bộ nhớ). Q-05 chưa được ghi nhận.',
    selfReport: 'Do bạn tự xác nhận, lưu trên thiết bị này.',
    allDone: 'Bạn đã hoàn thành 12/12 thử thách — mở Green Quest để nhận chứng nhận Green Explorer.',
    viewQuest: 'Xem trong Green Quest',
    review: 'Xem lại đáp án',
    hideReview: 'Ẩn phần xem lại',
    reviewHeading: 'Xem lại 5 câu của lượt này',
    reviewRight: 'Đúng',
    reviewWrong: 'Chưa đúng',
    again: 'Chơi lại với câu khác',
    revisit: 'Nên ôn lại',
    readAgain: 'Đọc lại chủ đề',
    questionCount: (n) => `${n} câu`,
    backToQuiz: 'Quay lại kết quả Quiz',
  },
};

const EN: LearnCopy = {
  hero: {
    eyebrow: 'THE LIVING LIBRARY',
    title: 'Green Learn',
    subtitle: 'Learn green, live greener.',
    intro:
      'Explore environmental knowledge and turn everyday choices into positive action.',
    ctaTopics: 'Explore topics',
    ctaQuiz: 'Take the quiz',
  },
  journey: {
    eyebrow: 'LEARNING JOURNEY',
    aria: 'Reading progress',
    unit: 'topics read',
    progressAria: (read, total) => `${read} of ${total} topics read`,
    stampsAria: 'Status of each topic',
    stampRead: 'Read',
    stampUnread: 'Not read',
    hint: 'Counts only the topics you mark as read yourself.',
    saveFailed: 'Your browser would not save this: progress only lasts for this visit.',
    stampOpen: 'open topic',
    done: 'Congratulations! You have read all 5 topics.',
    doneCta: 'Take the quiz',
  },
  topics: {
    heading: 'Explore five topics',
    sub: 'Choose a topic to begin',
    tabsAria: 'Five knowledge topics',
    cardRead: 'Read',
    cardOpen: 'Explore',
  },
  panel: {
    factsHeading: 'Sourced facts',
    source: 'Source',
    opens: 'opens in a new tab',
    scope: 'Scope:',
    markRead: 'Mark as read',
    unmarkRead: 'Read · Undo',
    readCount: (read, total) => `${read} of ${total} topics read`,
    announceRead: (title, read, total) => `Marked as read: ${title}. ${read} of ${total} topics.`,
    announceUnread: (title, read, total) => `Unmarked: ${title}. ${read} of ${total} topics.`,
    illustrationAlt: {
      'learn-consumption': 'Illustration: a cloth bag, a personal bottle and repair tools.',
      'learn-water': 'Illustration: turning off a tap on campus.',
      'learn-energy': 'Illustration: a light switch in a classroom with natural light.',
      'learn-waste': 'Illustration: sorting waste at the source (for illustration only).',
      'learn-green-spaces': 'Illustration: students resting under trees in a park.',
    },
  },
  quiz: {
    eyebrow: 'GREEN QUIZ',
    introHeading: 'How green is your knowledge?',
    introBody:
      '5 random questions from a 12-question bank, based on the sourced facts in Green Learn. Every question comes with an explanation and a source.',
    introMeta: 'About 5 minutes · No time limit',
    introGoal: 'Green Quest Q-05 goal: at least 4 out of 5 correct.',
    start: 'Start the quiz',
    keyHint: 'Press keys 1–4 to choose an answer.',
    progress: (cur, total) => `Question ${cur} of ${total}`,
    groupAria: 'Answer options',
    correct: 'Correct!',
    wrong: 'Not quite.',
    correctAnswerIs: 'Correct answer:',
    yourChoice: 'Your choice:',
    source: 'Source',
    next: 'Next question',
    finish: 'See results',
    resultPass: 'Great work! You reached the goal.',
    resultFail: 'You just learned something new!',
    score: (s, t) => `${s} of ${t} correct`,
    passNote: 'You can now record the Green Quest challenge Q-05.',
    failNote: 'You need at least 4 out of 5 to record Q-05. Review the explanations and try again.',
    claim: 'Record Q-05 as complete',
    claimed: 'Q-05 recorded in Green Quest.',
    alreadyDone: 'Q-05 is already recorded as complete in Green Quest.',
    claimFailed:
      'Could not save to Green Quest (the browser blocked storage). Q-05 was not recorded.',
    selfReport: 'Self-reported by you and stored on this device.',
    allDone: 'You have completed all 12 challenges — open Green Quest to claim the Green Explorer certificate.',
    viewQuest: 'View in Green Quest',
    review: 'Review answers',
    hideReview: 'Hide review',
    reviewHeading: 'Review of this round’s 5 questions',
    reviewRight: 'Correct',
    reviewWrong: 'Not quite',
    again: 'Play again with new questions',
    revisit: 'Worth revisiting',
    readAgain: 'Re-read topic',
    questionCount: (n) => (n === 1 ? '1 question' : `${n} questions`),
    backToQuiz: 'Back to quiz result',
  },
};

export const LEARN_COPY: Readonly<Record<Locale, LearnCopy>> = { vi: VI, en: EN };
