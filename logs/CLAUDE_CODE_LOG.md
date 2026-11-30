# Claude Code — Session log

Append mỗi phiên theo [WORK_LOG_TEMPLATE.md](../templates/WORK_LOG_TEMPLATE.md) và quy tắc [AGENTS.md](../AGENTS.md).

Các phiên Claude Code trước BR-T044 vẫn nằm trong [CODEX_LOG.md](CODEX_LOG.md).

## Session — 2026-11-30 13:47+07:00 — Claude Code — BR-T047

- **Agent và model** — Claude Code, Claude Opus 5.5 (phiên cloud claude.ai, có cầu nối tới máy Product Owner).
- **Task, mục tiêu và trạng thái** — BR-T047 Green Play "The Play Garden": `TODO` → `IN_REVIEW` (chờ CI, merge, deploy FULL). PO duyệt phạm vi, cho phép G0–G5 có điều kiện.
- **Git baseline** — Workspace cloud `brainroot-2.0`, `origin/main` = `cfcb89c` (BR-T046) sau `git fetch`, không có thay đổi chưa commit; nhánh `claude/br-t047-green-play` tách từ `cfcb89c`. Máy PO (`C:\Users\Windows\OneDrive\Documents\brainroot-2.0`) cũng ở `main` `cfcb89c`, chỉ có các thư mục local được giữ (`brainroot-assets/`, `brainroot-assets-v1/`, `tools/`, `internal-data/`, `dist-full/`); không đụng tới. Task ID BR-T047 chưa dùng trong repo.
- **Context đã đọc** — AGENTS.md, CLAUDE.md, PROJECT_STATE, TASKS, OPEN_QUESTIONS, HANDOFF (BR-T046/BR-T045), RELEASE_PLAYBOOK, QUALITY_AND_TESTING; DesignKit ngoài repo (README, DESIGN_BRIEF, DESIGN_TOKENS, COMPONENT_SPEC, ASSET_MANIFEST, I18N_CONTENT, ACCEPTANCE_CRITERIA, RELEASE_CHECKLIST, PACKAGE_QA, preview HTML/PNG, concept board).
- **Phạm vi và dependency** — Chỉ `main` của `/games`; không sửa header/footer chung, route, engine, luật, dữ liệu thẻ, i18n toàn cục, prototype 3D.
- **Thay đổi và lý do** —
  - `src/pages/GameLibraryPage.tsx`: viết lại thành breadcrumb + intro (H1 duy nhất) + 2 card dữ liệu hóa.
  - Mới: `src/data/greenPlayLibrary.ts` (copy VI/EN từ I18N_CONTENT, nhãn edition/CTA theo chế độ OQ V2), `src/components/games/{GameLibraryCard,GreenPlayEnvironment}.tsx`, `src/components/games/greenPlayLibraryArt.ts`, `src/styles/green-play-library.css` (scoped `.gpl-*`, dùng token repo).
  - Asset: 11 tệp runtime vào `public/assets/green-play/br-t047/` theo target manifest; ảnh bàn V2 vào `src/assets/green-play-library/o-an-quan-board.webp` (đổi tên/vị trí so với manifest để gate được trong OFF). Không đưa pose dự phòng, ảnh nguồn crop, concept board, screenshot gameplay hay tài liệu kit vào repo.
  - `vite.config.ts` (`oqv2Gate`): khi OFF, import ảnh bàn V2 trả về chuỗi rỗng nên tệp không được phát vào `dist/`. `scripts/check-oqv2-isolation.mjs`: chế độ OFF thêm điều kiện bắt `o-an-quan-board` trong tên tệp (siết, không nới).
  - Xóa (đã kiểm toán tham chiếu): `src/components/games/GreenPlayPavilionBanner.tsx`, `src/components/games/GameProductShowcase.tsx`, `src/styles/green-play-pavilion.css` (chỉ thư viện cũ dùng). Giữ `vis-006-*`/`vis-008-*` vì `oanquan3d-prototype.css`, trang chi tiết OQ và landing còn dùng; giữ `getGreenPlayLibraryCopy`/dữ liệu cũ trong `siteCopy.ts`/`games.ts` để không đụng i18n toàn cục và test cũ.
  - Test mới `tests/br-t047-green-play-library.test.ts` (7 test: 2 card, route theo chế độ, chỉ FULL ghi 100 thẻ, VI/EN + accessible name, SHA-256 asset, không section thừa).
- **Quyết định kỹ thuật và trade-off** — Nền là 4 lớp SVG cùng canvas 1600×900, `object-fit: cover` neo đáy; ở 2560 px (stage rất ngang) bầu trời bị cắt, đồi/vườn chiếm nền (không tái hiện pixel concept). Ảnh Truth or Dare `cover`, ảnh bàn V2 `contain` để không cắt 12 ô. Card dùng token repo (`--color-forest` cho CTA thay `#315B42` của kit, chênh rất nhỏ). Mascot peeking → winking bằng crossfade cùng khung, không nhảy vị trí. OFF: không nhãn edition, CTA "Khám phá trò chơi", artwork trung tính CSS (10 + 2 ô trừu tượng).
- **Lỗi, nguyên nhân và bản sửa** — Lần build OFF đầu vẫn phát tệp ảnh bàn V2 vào `dist/` dù không tham chiếu (Vite phát asset khi load module) → chặn trong `oqv2Gate`; đối chứng âm: chèn lại ảnh vào bản OFF thì `check-oqv2-isolation` FAIL đúng. Hộp mascot chạm hộp đoạn intro → tăng khoảng cách lưới 96→104 px.
- **Hành vi người dùng hoặc giao diện** — 1440×900: cả hai CTA trong màn đầu (đáy CTA 813 px VI/EN). Ảnh trước/sau, ảnh 6 kích thước × chế độ lưu ngoài repo (thư mục QA của phiên cloud).
- **Kiểm thử thực tế** —
  - `npm ci` PASS; `npm run typecheck` PASS; `npm run lint` PASS (0 lỗi); `npm test` 106 test: 105 pass, 0 fail, 1 skip (kiểm tra bộ thẻ nội bộ tự bỏ qua vì môi trường cloud không có `internal-data/`); baseline trước khi sửa 99: 98 pass, 1 skip.
  - `npm run build` + `check-oqv2-isolation dist` PASS; OFF base `/brainroot-2.0/` PASS; DEMO `--leak-only` PASS; `npm run build:full` (bộ thẻ local của PO, SHA-256 `76733A21E80C2F1C`, tham chiếu `BR-RC1-PUBLICATION-20261124`) + `--full` PASS (100/100 thẻ).
  - Playwright Chromium 153 (script QA ngoài repo): OFF `/` 90/90, OFF `/brainroot-2.0/` 90/90, DEMO 91/91, FULL 91/91 PASS — 1280×720, 1280×900, 1366×768, 1440×900, 1920×1080, 2560×1440: không tràn ngang, 1 H1, header/footer chung, 2 card bằng nhau, CTA cùng baseline ≥48 px, mascot không đè chữ/CTA, không ảnh vỡ; VI/EN; axe `main` VI+EN 0 vi phạm; Tab tới 2 CTA có focus-visible, Enter điều hướng; reduced-motion; hover crossfade; CTA thật, back/forward, direct load 9 route cũ + `/play?x=1#h`, OFF `/play` vẫn 404 ứng dụng, prototype `/?preview=oanquan3d`; smoke Truth or Dare (rút thẻ → Xong → lượt mới) và OQ V2 (chọn ô D3 → rải → bàn đổi); màn hình nhỏ 390×844 smoke. 0 lỗi console/request ngoài 2 nhóm do môi trường: Google Fonts bị proxy chặn và `favicon.ico` 404 của máy chủ tĩnh dùng để thử (repo không có favicon; có từ trước).
- **Acceptance criteria** — G0–G3 PASS như trên. Thiết bị thật, nghe âm thanh: NOT RUN. G4/G5: xem mục bàn giao/closeout.
- **Rủi ro và giới hạn** — Font Be Vietnam Pro không tải được trong môi trường kiểm thử (fallback), cần xác nhận trên production. Ảnh bàn V2 mang nhãn tiếng Việt vốn có của màn chơi (alt EN ghi rõ).
- **Trạng thái Git** — Commit trên `claude/br-t047-green-play`; push, PR, CI, merge ghi trong closeout.
- **Triển khai** — Chưa deploy trong commit này. Production hiện hành: FULL `10feaa4b-e3a9-46e6-bf9c-452958c9430e`.
- **Còn lại và bàn giao** — CI, merge, build FULL trên máy có bộ thẻ, deploy Cloudflare thủ công qua Wrangler theo playbook §6.1, xác minh live, dọn nhánh.

## Session — 2026-11-30 14:35+07:00 — Claude Code — BR-T047 (G4/G5 closeout)

- **Agent và model** — Claude Code, Claude Opus 5.5 (phiên cloud claude.ai).
- **Task, mục tiêu và trạng thái** — BR-T047: `IN_REVIEW` → `MERGED`; G5 deploy FULL `BLOCKED`.
- **Git baseline** — `main` `cfcb89c` → merge PR #21 `3a884e4` (merge commit, không squash); commit task `f8166dc` là ancestor của `origin/main` (`git merge-base --is-ancestor` PASS). Nhánh hồ sơ `claude/br-t047-release-record` từ `3a884e4`.
- **Context đã đọc** — Như phiên trước; `docs/RELEASE_PLAYBOOK.md` §6.1, DesignKit `RELEASE_CHECKLIST.md`.
- **Phạm vi và dependency** — Chỉ hồ sơ (`planning/TASKS.md`, `planning/PROJECT_STATE.md`, `logs/*`).
- **Thay đổi và lý do** — Cập nhật trạng thái MERGED, bằng chứng CI và blocker G5.
- **Quyết định kỹ thuật và trade-off** — Không deploy OFF/DEMO thay cho FULL, không tự đổi cấu hình Cloudflare, không chép artifact FULL đè `dist-full/` trên máy PO.
- **Lỗi, nguyên nhân và bản sửa** — `gh pr create` (GraphQL) bị chặn trong phiên → tạo PR và merge qua REST API.
- **Hành vi người dùng hoặc giao diện** — Không đổi so với phiên trước.
- **Kiểm thử thực tế** — PR #21 checks: `build` success, `Cloudflare Pages` success (preview `0e5a124f`), `deploy` skipped (đúng: chỉ chạy trên `main`). `main` `3a884e4`: `build` + `deploy` success, Run #46 `46371489100`. Preview thật `claude-br-t047-green-play.brainroot-55i.pages.dev/games` qua trình duyệt tích hợp trên máy PO, 1440×900: 1 H1, 2 card, CTA OFF đúng (`/games/fact-act/play`, `/games/o-an-quan-xanh` "Khám phá trò chơi"), đáy CTA 812 px, không ảnh bàn V2 trong DOM, Be Vietnam Pro tải được, 0 ảnh vỡ, 0 lỗi console: PASS. Build FULL từ `3a884e4` trong môi trường cloud (bộ thẻ SHA-256 `76733A21E80C2F1C`): 107 tệp, isolation `--full` 100/100 PASS (chỉ để kiểm tra; artifact không được deploy).
- **Acceptance criteria** — G0–G4 PASS. G5: deploy FULL, xác minh production, hash/deployment ID `BLOCKED`/`NOT RUN`.
- **Rủi ro và giới hạn** — Production chưa có thư viện mới; nhãn "100 thẻ" chỉ xác minh trên bản FULL cục bộ của phiên.
- **Trạng thái Git** — `main` `3a884e4`; nhánh hồ sơ đẩy lên và merge qua PR riêng; nhánh hồ sơ merge qua PR #22 (`d99d472`). Đã xóa local `claude/br-t047-green-play` và `claude/br-t047-release-record` (`git branch -d`, đều là ancestor của `origin/main`), `git fetch --prune`, `git worktree prune`, `main` đồng bộ `origin/main`. Xóa 2 nhánh remote tương ứng: BLOCKED (proxy phiên từ chối thao tác xóa ref; GitHub trong trình duyệt tích hợp chưa đăng nhập). 2 nhánh lịch sử `codex/*` giữ nguyên.
- **Triển khai** — `NOT RUN` (BLOCKED). Production: FULL `10feaa4b-e3a9-46e6-bf9c-452958c9430e`; GitHub Pages redirect và auto-production OFF giữ nguyên.
- **Còn lại và bàn giao** — PO chạy lệnh trong `logs/HANDOFF.md` (BR-T047), xác minh live, rồi đổi BR-T047 sang `RELEASED` với deployment ID.

## Session — 2026-11-30 — Claude Code — BR-T047 (G5 release)

- **Agent và model** — Claude Code (desktop, Windows local), Claude Sonnet 5.5.
- **Task, mục tiêu và trạng thái** — BR-T047 G5: build FULL, deploy production, QA, closeout → `RELEASED`.
- **Git baseline** — `main` = `origin/main` = `8fe4c5b692cc91a1e76e5394ffdceec923d67bb3`; DesignKit đã thêm vào `.git/info/exclude`.
- **Thay đổi và lý do** — Chỉ hồ sơ (TASKS, PROJECT_STATE, HANDOFF, RELEASE_PLAYBOOK §6.0, logs). Không đổi mã.
- **Kiểm thử thực tế** — `npm ci` PASS; typecheck PASS; lint PASS; `npm test` 106/106 PASS; `npm run build:full` (approval `BR-RC1-PUBLICATION-20261124`) PASS; `check-oqv2-isolation dist-full --full` PASS (107 tệp, 100 thẻ); `wrangler pages deploy dist-full --project-name brainroot --branch main` PASS → `3c115ef7-01ba-4aeb-b4dd-b69a6da9746a`. Production QA: route 200 ×11, `/games` Green Play, asset mascot 200, EN, focus, reduced-motion, 0 lỗi, autoplay trọn ván V2 PASS. Keyboard script: tới ô chọn PASS; bước "Rải" của script cũ không khớp UI mới (NOT VERIFIED riêng bước này, ván chơi bằng chuột PASS). Thiết bị thật, nghe âm thanh: NOT RUN.
- **Rủi ro và giới hạn** — Hai deployment Production nguồn Git trước đó còn trong danh sách; cần PO xác nhận auto production deploy đang tắt.
- **Triển khai** — Cloudflare production `3c115ef7-01ba-4aeb-b4dd-b69a6da9746a`; rollback `10feaa4b-e3a9-46e6-bf9c-452958c9430e`.

## Session — 2026-11-30 — Claude Code — Đồng bộ trạng thái TASKS (docs)

- **Task, mục tiêu và trạng thái** — Roadmap mục 1 sau Product Completion Audit: đồng bộ trạng thái đã merge. Không có Task ID mới; chỉ hồ sơ.
- **Thay đổi và lý do** — 13 dòng trạng thái trong `planning/TASKS.md` (T022, T024, T025, T032–T041 → `MERGED`) đối chiếu `git log origin/main`; sửa 2 dòng production cũ trong `PROJECT_STATE.md`; thêm mục HANDOFF.
- **Kiểm thử thực tế** — NOT RUN (chỉ docs). Đối chiếu Git: PR #3, #6, #9, #16 là merge trong `origin/main`.
- **Rủi ro và giới hạn** — T004/T006/T007/T011/T008/T009 chưa đổi vì thiếu bằng chứng; cần PO xác nhận.
- **Trạng thái Git** — nhánh `claude/docs-task-sync`; không deploy.

## Session — 2026-11-30 — Claude Code — Bản nháp baseline Hackathon (docs)

- **Thay đổi và lý do** — Thêm `docs/HACKATHON_BASELINE.md` theo roadmap mục 2; số liệu lấy từ PROJECT_STATE, log BR-T047 và production QA. Mục không xác minh được để `[PO ĐIỀN]`.
- **Kiểm thử thực tế** — NOT RUN (chỉ docs).
- **Trạng thái Git** — nhánh `claude/hackathon-baseline-draft`, chưa merge, không deploy.

## Session — 2026-11-30 — Claude Code — Gỡ nhãn bản thảo Green Learn

- **Thay đổi và lý do** — Quyết định PO: gỡ nhãn bản thảo. Sửa `GreenLearnPage.tsx`, `landing.ts`; cập nhật `HACKATHON_BASELINE.md`, `TASKS.md` (BR-T009 DONE theo xác nhận PO).
- **Kiểm thử thực tế** — typecheck, lint, 106/106 unit: PASS.

## Session — 2026-11-30 — Claude Code — Deploy FULL sau gỡ nhãn Learn

- **Kiểm thử thực tế** — `npm ci`, typecheck, lint, unit 106/106, `build:full` + isolation PASS; `wrangler pages deploy` → `702ff636-905f-4248-8259-92764ebf186a`; QA production PASS (xem HANDOFF).
- **Triển khai** — production `702ff636-905f-4248-8259-92764ebf186a` từ `main` `64d750e`; rollback `3c115ef7-01ba-4aeb-b4dd-b69a6da9746a`. Git: nhánh `claude/release-record-learn`.

## Session — 2026-11-30 — Claude Code — Baseline: ghi rõ chưa có thử nghiệm người dùng

- **Thay đổi** — `docs/HACKATHON_BASELINE.md`: bỏ mục điền số người thử (PO xác nhận sản phẩm chưa đưa vào sử dụng), ghi ảnh minh chứng. Chỉ docs, tests NOT RUN.
