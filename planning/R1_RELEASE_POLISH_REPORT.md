# R1 — Release Polish (BR-T052) · Báo cáo ngắn

**Ngày:** 02/12/2026 · **Agent:** Claude Code · **Nhánh:** `polish/r1-release-polish` (từ `22efc8c`, HEAD P-3) · **Trạng thái:** `ACCEPTED_LOCAL` — PO nghiệm thu 03/12/2026, đã commit cục bộ. NO PUSH / PR / MERGE / DEPLOY / FULL.

## 1. Đã sửa gì
| # | Vấn đề | Tác động | Cách sửa |
|---|---|---|---|
| 1 | Build/dev mặc định bị khóa Desktop-only (viewport 1280, PostCSS xóa mọi `@media` < 1280) nên mobile/tablet không bao giờ được hiển thị đúng | Chặn phát hành mobile/tablet | `vite.config.ts`: mặc định **Responsive**; `VITE_LAYOUT_MODE=desktop` mới bật lại Desktop-only. Build Responsive không còn khối `<style>` nội tuyến nên CSP `style-src 'self'` không cần băm |
| 2 | **Truth or Dare vỡ bố cục trên mobile**: bàn 3 cột, lá bài/chồng bài tràn phải che khung giới thiệu | Game không chơi được | `truth-or-dare-final.css` (khối cuối, `max-width: 900px`): bàn 1 cột (giới thiệu → bài → phiên), lá bài tính theo cả chiều cao lẫn rộng, nút ≥44 px, HUD/Luật không đè nội dung |
| 3 | **Green Connect tràn ngang 48 px** (438 vs 390) và lưới 3 cột không có responsive | Cuộn ngang, chữ nhỏ | `green-connect.css`: ≤1023 (2 cột) và ≤767 (1 cột, hero cao tự động, modal `100vw-24px`, nút đóng 44 px) |
| 4 | Hero Learn/Quest/About bị header đè hoặc quá cao; About phần cuối chữ chồng linh vật | Đọc khó | `responsive-r1.css` (mới, nạp cuối `styles.css`): chỉ áp ≤767 px, desktop không đổi |
| 5 | Mục chạm nhỏ (breadcrumb, chuyển VI/EN, nguồn Learn, liên kết Connect) <32 px | Khó bấm trên cảm ứng | Mở rộng vùng bấm bằng `::after` vô hình (không đổi hình dạng thấy được) |

Không tạo artwork/background mới. Không đổi logic game, nội dung, dữ liệu. Không chạm CI, hosting, dependency.

## 2. Ảnh chụp (git-ignored: `evidence-baseline/r1-responsive/`)
`overview-390x844.png`, `overview-768x1024.png` (8 route), `fold-360/`, `fold-430/`, `about390.png`, `learn390.png`, `quest390.png`, `connect390-b.png`, `built-connect-390.png` (bản build, ảnh minh họa trung tính), `m390-menu.png` (menu hamburger), `todf390-*` (Truth or Dare: chọn, bốc bài, Rulebook, vòng quay Green Penalty), `cert390-*` (Chứng nhận), `oq390-*` (Ô ăn quan xanh).

## 3. Kết quả kiểm thử
| Kiểm thử | Kết quả |
|---|---|
| `npm run lint` (`--max-warnings=0`) | PASS |
| `npm run typecheck:all` | PASS |
| `npm test` (unit) | PASS 147/147 |
| E2E mục tiêu (desktop 1280–2560, không Full): Truth or Dare 21, Green Connect 25, Green Learn 24, About 28, Home 36 | PASS 134/134 |
| 8 route × 390×844, 768×1024, 360×740, 430×932 (dev): tràn ngang | **0 tràn ngang ở 32/32** |
| Bản **build DEMO** + máy chủ mô phỏng CSP: 8 route × 390, 768 | 0 tràn ngang, 0 lỗi console/CSP (16/16) |
| Truth or Dare mobile 390: vào chơi → chọn Truth/Dare → bốc bài → Xong/Bỏ qua → Rulebook → vòng quay Green Penalty (+ kết quả) | PASS (thủ công bằng Playwright, không lỗi trang) |
| Chứng nhận Green Quest 390 (dev và build CSP): mở hộp thoại, nhập tên, tải **PNG và PDF** | PASS |
| Header/menu hamburger 390; Footer | PASS (menu mở/đóng, điều hướng) |
| Ô ăn quan xanh 390 (DEMO/dev): màn thiết lập, bàn cờ, điều khiển hiển thị đủ, không tràn | PASS; **chưa chơi trọn một ván trên mobile (NOT RUN)** |
| Build OFF và DEMO (scratch) + `check-oqv2-isolation` (OFF; DEMO `--leak-only`) + `check-p2-build` (`--expect-origin https://brainroot-55i.pages.dev`) + `audit-dist-contents` | PASS (0 thẻ nội bộ, 0 email) |
| Thiết bị thật iOS Safari/Android, Lighthouse mobile, đo hiệu năng mobile | **NOT RUN** (chỉ giả lập Chromium; ngoài phạm vi R1) |
| Full E2E, FULL build | NOT RUN (đúng chỉ đạo; Full E2E chạy ở R2 trên release candidate) |

## 4. Release blockers còn lại (không phải lỗi mã)
1. **OQ-22 / TD-16 (Cao):** quyền công bố artwork redesign (nền cảnh, mascot, Home/About/Learn/Quest/Connect, mặt thẻ ToD ghép từ PDF; ảnh Hero là AI-generated) chưa xác nhận.
2. **TD-17:** 10 ảnh người dùng Green Connect chỉ chạy ở dev; bản build dùng minh họa trung tính (đã kiểm ở `built-connect-390.png`). Chưa có credit/nguồn.
3. **Cloudflare Preview chưa kiểm** (CSP/`_headers`, font tự host) — chỉ kiểm bằng máy chủ mô phỏng cục bộ.

## 5. Checklist quyết định PO cho R2 (một danh sách duy nhất)
Trả lời từng dòng: **A** = theo mặc định đề xuất, **B** = khác (ghi rõ).
- [ ] **OQ-22** Artwork/ảnh redesign + Hero AI-generated: (A) xác nhận được dùng để phát hành / (B) thay bằng ảnh có quyền rõ ràng trước khi phát hành. *Quyết định này quyết định có phát hành được hay không.*
- [ ] **OQ-22/TD-17** Ảnh Green Connect: (A) phát hành bằng minh họa trung tính như bản build hiện tại / (B) cung cấp ảnh + credit.
- [ ] **OQ-02** Mascot/logo official: (A) xác nhận file/quyền đang dùng là hợp lệ / (B) chỉ ghi "bản thảo" trên site.
- [ ] **OQ-03** Bộ thẻ vật lý đưa lên web free: (A) giữ bộ thẻ Truth or Dare 20 mặt + nội dung đã duyệt hiện có / (B) giảm/thay bộ trial.
- [ ] **OQ-23** ToD: lớp chữ ẩn "SOPHIA", cách gọi hai mặt, luật "không chọn Truth hai lượt liên tiếp": (A) giữ nguyên, ghi nhận đã duyệt / (B) đội nội dung sửa.
- [ ] **OQ-24** `docs/HACKATHON_BASELINE.md`: (A) giữ bản HEAD, bỏ thay đổi local / (B) giữ bản local.
- [ ] **OQ-25** Origin chuẩn: (A) giữ `https://brainroot-55i.pages.dev` + `og:image` Hero (phụ thuộc OQ-22) / (B) tên miền riêng hoặc bỏ `og:image`. 404 thật/redirect HTTP: (A) không làm trước phát hành.
- [ ] **OQ-27** (a) thông báo quyền riêng tư (chỉ `localStorage`, không cookie/analytics): (A) thêm một dòng ngắn do đội soạn / (B) không; (c) ghim Node 24 trên Cloudflare; (d) HSTS: (A) làm ở bước deploy, sau khi Preview kiểm CSP.
- [ ] **OQ-28(a)** `immutable` cho JS/CSS băm nội dung (đã duyệt, **chưa triển khai**): làm ở R2 khi kiểm Preview, hay bỏ qua?
- [ ] **OQ-26** `/screenshots` (noindex): (A) giữ nguyên.
- [ ] **R1** Nghiệm thu responsive: (A) chấp nhận, cho commit local R1 / (B) yêu cầu sửa thêm (ghi route/viewport).

## 6. Post-launch Backlog (không làm trong R1)
Dọn mã mồ côi và hợp nhất CSS (TD-06/07/08); nén ảnh About/Quest (TD-11) và nguồn ảnh thẻ ToD độ phân giải cao (TD-12); đo INP/hiệu năng mobile (TD-14); kiểm thử thiết bị thật iOS/Android (TD-05); E2E responsive tự động ở 390/768 và E2E trong CI (TD-04); ngân sách hiệu năng làm cổng CI (OQ-28b); Brotli/prerender, 404 thật (OQ-25); gộp `is-single`/breakpoint cũ (TD-09); bảng quay font hệ thống (TD-13).

## 7. Tệp thay đổi và Git
Mã: `vite.config.ts` (mặc định Responsive), `src/styles.css` (+1 `@import`), `src/styles/responsive-r1.css` (mới), `src/styles/truth-or-dare-final.css`, `src/styles/green-connect.css`. Tài liệu: `AGENTS.md`, `docs/QUALITY_AND_TESTING.md`, `planning/{TASKS,PROJECT_STATE,TECHNICAL_DEBT_REGISTER,OPEN_QUESTIONS}.md`, `logs/{HANDOFF,WORK_LOG,CLAUDE_CODE_LOG}.md`, báo cáo này.
Git: nhánh `polish/r1-release-polish`, HEAD `22efc8c` (P-3, đã commit cục bộ). R1 đã commit cục bộ sau nghiệm thu. Còn nguyên và không đụng: `docs/HACKATHON_BASELINE.md`, `planning/SAFE_CHECKPOINT_REPORT.md` (Phụ lục A), `tools/` (untracked), `dist-full/`, `internal-data/`, `brainroot-assets*/`. Chưa push/PR/merge/deploy; chưa FULL build. Máy chủ dev (5199) và máy chủ mô phỏng (4180) đã dừng.
