# HACKATHON_BASELINE — Bằng chứng trạng thái trước 24h (bản nháp, 30/11/2026)

> Bản nháp để Product Owner duyệt. Tham chiếu checklist trong [HACKATHON_COMPLIANCE.md](HACKATHON_COMPLIANCE.md). Không chứa dữ liệu cá nhân, đáp án 100 thẻ hay số liệu chưa có nguồn. Mục `[PO ĐIỀN]` là thông tin tôi không thể xác minh từ repo.

## 1. Mã nguồn và production
| Mục | Giá trị |
|---|---|
| Repository | `quanggaming418-debug/brainroot-2.0` (công khai) |
| Commit `main` tại thời điểm lập bản nháp | `d1cb48f` (sẽ lập lại khi đóng băng) |
| Production | Cloudflare Pages FULL `3c115ef7-01ba-4aeb-b4dd-b69a6da9746a`, build từ `main` `8fe4c5b`, URL [brainroot-55i.pages.dev](https://brainroot-55i.pages.dev/) |
| Rollback | `10feaa4b-e3a9-46e6-bf9c-452958c9430e` |
| GitHub Pages | Redirect Gateway sang Cloudflare (BR-T046) |
| Tag baseline | **Chưa tạo.** Đề xuất `baseline-pre-24h-20261219`, tạo trên commit `main` mới nhất trước 14:00 19/12/2026 khi PO ra lệnh. |

## 2. Chức năng đã có (đối chiếu production 30/11/2026)
| Khu vực | Route | Trạng thái |
|---|---|---|
| Trang chủ | `/` | Hero, 4 khu vực, CTA vào game |
| Green Play | `/games` | Thư viện 2 trò chơi (BR-T047) |
| Ô ăn quan xanh V2 | `/games/o-an-quan-xanh/play` | Chơi trọn ván 2 người, luật `PLAYTEST_V1`, **100 thẻ**, VI/EN, âm thanh Web Audio có nút tắt |
| Truth or Dare | `/games/fact-act/play` | **20/63 thẻ** |
| Green Quest | `/quest` | 12 thử thách, huy hiệu, lưu trong trình duyệt |
| Green Learn | `/learn` | 5 chủ đề, 9 fact có nguồn công khai ghi kèm (nhãn "bản thảo" đã gỡ theo quyết định PO 30/11/2026) |
| Green Connect | `/connect` | Gợi ý tham gia theo vai trò; chưa niêm yết kênh liên hệ |
| About | `/about` | Câu chuyện Brainroot |
| Prototype 3D (rollback) | `/?preview=oanquan3d` | Giữ nguyên |

Giới hạn: phát triển Desktop-only (≥1280 px); không có tài khoản, thanh toán, backend; thiết bị thật và âm thanh chưa được người kiểm tra.

## 3. Nội dung, media và công cụ AI đã dùng (cần khai báo)
- **Bộ thẻ:** 100 thẻ giáo dục gốc của Ô ăn quan xanh (nhóm cung cấp; PO cho phép công bố cho Hackathon, `BR-RC1-PUBLICATION-20261124`); 20 thẻ Truth or Dare (`TD-01…TD-20`); 12 thử thách Quest; 9 fact Learn có nguồn công khai ghi kèm.
- **Hình ảnh:** Brainie/Rootie là hình gốc của PO. Bảng biểu cảm/pose, nền vườn, bàn tay hoạt họa, SVG/icon/hiệu ứng ArtPack V3 được tạo bằng **ChatGPT (nội dung do AI tạo)**. Không tuyên bố quyền thương mại. Âm thanh tổng hợp bằng Web Audio trong mã.
- **Phát triển phần mềm có hỗ trợ AI:** Claude Code (Anthropic), Codex (OpenAI), Google Antigravity, Google AI Studio. Lịch sử từng phiên nằm ở `logs/*_LOG.md`.
- **Mã nguồn mở:** React 19, Vite 7, TypeScript, React Router, Three.js (prototype 3D), Playwright và axe-core (kiểm thử). Danh sách đầy đủ ở `package.json`.
- Nội dung Learn do AI soạn từ nguồn công khai; PO quyết định gỡ nhãn "bản thảo" trên trang 30/11/2026, nên việc khai báo AI nằm ở hồ sơ này.

## 4. Kiểm thử đã thực hiện (bằng chứng trong log)
- `npm ci`, typecheck, lint, 106 unit test (106 pass), build OFF/DEMO/FULL và kiểm tra cô lập: PASS (30/11/2026).
- Playwright desktop trên 4 build, 362/362 PASS (BR-T047); production QA 30/11: route 200, ván V2 chơi trọn vẹn, VI/EN, focus, reduced-motion, 0 lỗi console.
- axe: 0 vi phạm trên các trang đã đo (BR-T042).
- **Thử nghiệm với người dùng thật: chưa có.** Sản phẩm vẫn đang trong giai đoạn xây dựng và chưa đưa vào sử dụng, nên hồ sơ không có số người thử, kết quả hay phản hồi. Mọi bằng chứng ở trên là kiểm thử tự động và QA trên production. Không đưa số liệu người dùng nào vào hồ sơ cho tới khi có buổi thử thật.
- **Chưa thực hiện:** thiết bị iOS/Android thật, nghe âm thanh.
- **Ảnh minh chứng:** ảnh chụp 1440×900 trên Chrome desktop (tự động, không phải thiết bị thật) lưu ngoài Git ở `evidence-baseline/` trên máy PO.

## 5. Phần dự kiến xây mới trong 24h (DỰ THẢO — PO chọn, không phải cam kết)
Chỉ phần phát sinh sau 14:00 19/12/2026 được tính là thành quả 24h. Gợi ý các hạng mục nằm ngoài baseline hiện tại, mỗi hạng mục có acceptance criteria rõ để chứng minh trước/sau:
1. Mở rộng Truth or Dare từ 20 lên nhiều thẻ hơn sau khi có nguồn duyệt (BR-T005).
2. Chế độ chơi/phòng đơn giản (Green Arena Lite, BR-T016) nếu BTC cho phép.
3. Bản dịch tiếng Anh cho bộ thẻ (OQ-21), dán nhãn "chưa duyệt".
4. Biểu mẫu/thống kê phản hồi người dùng có consent (cần OQ-05/06).

`[PO CHỌN]` hạng mục và acceptance criteria trước khi đóng băng. Mỗi hạng mục dùng Task ID và nhánh riêng, commit theo mốc có timestamp.

## 6. Việc còn lại để hoàn tất baseline
- [ ] PO duyệt bản nháp này và chọn hạng mục 24h (`[PO CHỌN]`). Không còn mục `[PO ĐIỀN]` về người dùng: chưa có thử nghiệm thật.
- [x] Ảnh chụp các trang chính trên production (Chrome desktop, 30/11/2026). [ ] Video ván V2 trọn vẹn và quay trên máy thật: chưa làm.
- [x] Hồ sơ sơ tuyển (BR-T009): PO xác nhận đã nộp (30/11/2026).
- [ ] Yêu cầu nộp của BTC cho giai đoạn 28/11–10/12: PO xác nhận.
- [ ] Đóng băng: cập nhật SHA, tạo tag baseline, ghi deployment ID production tại thời điểm đó.
