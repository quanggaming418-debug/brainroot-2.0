# FINAL RELEASE REPORT — Brainroot 2.0 (R3, 03/12/2026)

## 1. Phiên bản phát hành
Brainroot 2.0.0 — bản **FULL** (Ô ăn quan xanh 100 thẻ), Responsive mặc định, SPA, Truth or Dare 20/63 lá, minh họa trung tính cho Green Connect.

## 2. Production URL
https://brainroot-55i.pages.dev (Cloudflare Pages, project `brainroot`). Chuyển hướng từ GitHub Pages (`/brainroot-2.0/…`) → Cloudflare: PASS.

## 3. Commit SHA và release tag
- Commit phát hành (merge PR vào `main`): `0441323` (`04413230b78192daa7653e4a58b4d8903f6f3036`). Cây mã bằng đúng nhánh `release/final-candidate` @ `f6eb52a`.
- Tag: `v2.0.0` (annotated, trỏ `0441323`).

## 4. Cloudflare deployment
- Production: `555438d4-3474-49e2-95b5-161694119464` — https://555438d4.brainroot-55i.pages.dev (deploy thủ công bằng wrangler từ build FULL mới, Node 24.16, `CF_PAGES=1`, không có `404.html`).
- Preview đã kiểm: `4887d6d1` (alias `release-final-candidate.brainroot-55i.pages.dev`).
- Rollback: `702ff636-905f-4248-8259-92764ebf186a` (xác minh còn tồn tại 03/12).
- Lưu ý: merge vào `main` đã kích hoạt một deployment production từ Git (`7bc0b79c`, build không có dữ liệu FULL); bản FULL thủ công được deploy sau đó và là bản đang phục vụ (xác minh bằng bundle `index-CK89Ale5.js`, nạp đủ luồng Ô ăn quan).

## 5. Phạm vi tính năng
Home; Green Play (Truth or Dare 20 lá + Green Penalty wheel; Ô ăn quan xanh 100 thẻ); Green Quest + Green Explorer Certificate (PNG/PDF); Green Learn; Green Connect; About; VI/EN; Responsive mobile/tablet/desktop.

## 6. Kết quả Preview và production smoke
- Unit 147/147, Full E2E 138/138 (R2), lint/typecheck PASS; CI GitHub (typecheck, lint, test, build) PASS trên PR.
- Preview và production: header/CSP đúng; JS/CSS băm `immutable`, phông 7 ngày, HTML revalidate; robots, sitemap (8 URL), canonical; 12 route và deep-link 200; 16 lượt route desktop 1440/1280 không tràn ngang, không lỗi console/request; 7 route VI/EN × 390/768 không tràn ngang, không lỗi; Ô ăn quan chơi trọn ván (390; Preview thêm 1440); Truth or Dare + vòng quay; chứng nhận PNG/PDF; không PDF/internal-data/tên tệp nguồn trong build (`check-oqv2-isolation --full`, `check-p2-build` PASS).
- Sự cố tự gây và đã sửa: lần deploy Preview đầu còn `404.html` làm mất SPA fallback; đã xóa và deploy lại trước khi lên production.
- NOT RUN: thiết bị iOS/Android thật; hiệu năng mobile; luồng bấm đầy đủ VI/EN mọi route trên Preview (đã có ở R2/dev và kiểm nạp trang trên Preview/production).

## 7. Quyết định công bố tài nguyên
PO xác nhận (03/12/2026): quyền artwork/mascot/logo/ảnh redesign cho phát hành chính thức (OQ-22, D1/D4) và công bố FULL 100 thẻ với mã `BR-RC1-PUBLICATION-20261124` (OQ-19, D2). Giữ minh họa trung tính Green Connect (D3), 20/63 lá ToD (D5), bản HEAD của `HACKATHON_BASELINE.md` (bản local sao lưu ngoài Git). Không đưa lên remote: PDF, 43 lá ToD chưa công khai, `internal-data`, DesignKit, evidence, `tools/`.

## 8. Known Limitations / Post-launch backlog
- Đường dẫn không tồn tại có đuôi tệp (vd `/x.png`) trả 200 (HTML SPA) do hành vi Cloudflare không có `404.html`.
- Dữ liệu FULL nằm trong bundle JS nên người dùng truy xuất được (đã được PO chấp nhận khi duyệt công bố).
- Chưa test thiết bị thật/hiệu năng mobile; chưa ghim Node 24 trên dashboard, chưa bật HSTS, chưa thêm thông báo quyền riêng tư (OQ-27); nợ kỹ thuật không chặn phát hành xem `planning/TECHNICAL_DEBT_REGISTER.md`.
- Push/merge vào `main` kích hoạt build production Git (không có FULL) — xem mục 9.

## 9. Rollback và quy tắc vận hành
- Rollback: Cloudflare Pages → Deployments → `702ff636-905f-4248-8259-92764ebf186a` → Rollback (hoặc `wrangler pages deployment` tương đương).
- **Cẩn thận:** mọi commit mới lên `main` tự build production từ Git (OFF/không FULL). Commit tài liệu dùng `[CF-Pages-Skip]`; thay đổi mã thì phải deploy lại FULL bằng `npm run build:full` rồi `wrangler pages deploy <thư mục mới> --project-name brainroot --branch main`. Luôn xóa `404.html` khi deploy tay.

## 10. Vị trí mã nguồn, tài liệu, backup
Repo https://github.com/quanggaming418-debug/brainroot-2.0 (`main`, tag `v2.0.0`); tài liệu `docs/`, `planning/`, `logs/`; checkpoint P-0 (tag `desktop-ui-baseline-20261202`, nhánh `checkpoint/desktop-ui-baseline`, backup/bundle) giữ nguyên; dữ liệu nội bộ chỉ ở máy cục bộ (`internal-data/`, `dist-full/`, `brainroot-assets*`, `tools/`).

## 11. Trạng thái
**PROJECT CLOSED — BRAINROOT RELEASED** (03/12/2026). Chuyển hướng GitHub Pages, production smoke PASS; không phát hiện lỗi chặn.

## Phụ lục — v2.0.1 Green Connect Image Hotfix (03/12/2026)
- Sự cố: production v2.0.0 hiển thị 7 ảnh cộng đồng Green Connect bằng minh họa trung tính (cờ quyền `allowRuntime=false`, ảnh chỉ có ở dev từ kit git-ignored).
- PO xác nhận quyền dùng 7 ảnh và cho dùng trang nguồn làm tham chiếu (TD-17/OQ-22 phần ảnh Connect: RESOLVED). Đã bật 7 ảnh thẻ làm asset local `public/assets/green-connect/photos/`; 3 ảnh câu chuyện vẫn là minh họa trung tính (chưa được xác nhận). Fallback khi lỗi tải giữ nguyên.
- PR #29 merge `83a2482`; tag `v2.0.1`; production FULL deployment `b2df2d16-c252-42f0-b1a2-213734e6778f` (deploy thủ công sau build Git `266942a4` không-FULL, không phục vụ). Rollback: `555438d4-3474-49e2-95b5-161694119464` (v2.0.0).
- Kiểm thử: 7/7 ảnh trên thẻ và modal, 1440/390, VI/EN, không lỗi console/request, không tràn ngang; build FULL qua CSP; check-p2-build, check-oqv2-isolation --full PASS; E2E chỉ Green Connect 25/25; unit 147/147. Không chạy lại Full E2E.

## Phụ lục — v2.0.2 Green Stories photos (03/12/2026)
- PO xác nhận quyền dùng 3 ảnh câu chuyện (Phúc Tân/KVC, LCOY 2024/YNet, Green Campus 2023/USTH) và nguồn tham chiếu là bài viết của từng câu chuyện. Bật làm asset local; giờ cả 10 ảnh Green Connect hiển thị thật. Fallback khi lỗi tải giữ nguyên.
- PR #30 merge `1f09262`; tag `v2.0.2`; production FULL deployment `34697043` (deploy thủ công sau build Git `7ad32ac2` không-FULL, không phục vụ). Rollback: `b2df2d16-c252-42f0-b1a2-213734e6778f` (v2.0.1).
- Kiểm thử: 10/10 ảnh, 1440/390, VI/EN, không lỗi; build FULL, check-p2-build, isolation FULL PASS; E2E chỉ Green Connect 25/25; production smoke route/headers/Ô ăn quan/chứng nhận PASS. Hai lần chạy Ô ăn quan đầu bị crash trình duyệt do tiến trình Chromium rò rỉ của công cụ kiểm thử; dọn tiến trình rồi chạy lại PASS.

## Phụ lục — Đóng gói cuối (03/12/2026)

- Hồ sơ đóng dự án được đưa vào `main` bằng PR `docs/closure-records` (cherry-pick 3 commit hồ sơ `[CF-Pages-Skip]`; không đổi mã). Sau merge, bản FULL được deploy lại thủ công từ đúng cây mã `v2.0.2` + hồ sơ để thay bản Git không-FULL.
- Các nhánh đã merge được dọn theo Repository Hygiene: `hotfix/v2.0.1-green-connect-photos`, `hotfix/v2.0.2-green-stories-photos`, `release/final-candidate`, `docs/closure-records`. Tag `v2.0.0`, `v2.0.1`, `v2.0.2` được giữ.
- Việc còn lại của Product Owner trên Cloudflare dashboard: tắt automatic production deployments cho `main` và ghim Node 24.
