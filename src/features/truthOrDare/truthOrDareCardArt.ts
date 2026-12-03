/**
 * Vùng chữ (theo % chiều cao thẻ) của 20 mặt trước nguyên bản. Nguồn: TruthOrDare-FinalDesignKit/spec/card-art-metadata.json.
 * Chỉ là toạ độ bố cục; nội dung chữ luôn lấy từ dữ liệu thẻ hiện hành.
 */
export interface CardArtSlots {
  readonly truth: readonly [number, number];
  readonly dare: readonly [number, number];
}

export const CARD_ART_SLOTS: Readonly<Record<string, CardArtSlots>> = {
  'TD-01': { truth: [3.44, 23.57], dare: [75.32, 96.8] },
  'TD-02': { truth: [4, 25.23], dare: [67.91, 96.8] },
  'TD-03': { truth: [4, 25.88], dare: [75.79, 96.8] },
  'TD-04': { truth: [4, 22.64], dare: [75.41, 96.8] },
  'TD-05': { truth: [4, 19.77], dare: [80.32, 96.8] },
  'TD-06': { truth: [4, 17.55], dare: [77.08, 96.8] },
  'TD-07': { truth: [4, 24.4], dare: [80.32, 96.8] },
  'TD-08': { truth: [4, 25.14], dare: [79.77, 96.8] },
  'TD-09': { truth: [4, 20.51], dare: [72.54, 96.8] },
  'TD-10': { truth: [4, 21.62], dare: [77.64, 96.8] },
  'TD-11': { truth: [4, 20.05], dare: [76.06, 96.8] },
  'TD-12': { truth: [4, 22.09], dare: [81.43, 96.8] },
  'TD-13': { truth: [4, 18.57], dare: [76.06, 96.8] },
  'TD-14': { truth: [4, 20.97], dare: [82.91, 96.8] },
  'TD-15': { truth: [4, 15.79], dare: [82.82, 96.8] },
  'TD-16': { truth: [4, 20.97], dare: [80.14, 96.8] },
  'TD-17': { truth: [4, 22.18], dare: [71.43, 96.8] },
  'TD-18': { truth: [4, 29.77], dare: [56.8, 96.8] },
  'TD-19': { truth: [4, 23.75], dare: [76.06, 96.8] },
  'TD-20': { truth: [4, 19.49], dare: [73.93, 96.8] },
};
