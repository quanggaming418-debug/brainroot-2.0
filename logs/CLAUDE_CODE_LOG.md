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

## Session — 2026-12-01 — Claude Code — Green Connect "The Green Village" (/connect)

- **Thay đổi và lý do** — Triển khai GreenConnect-FinalDesignKit trên `/connect` (4 section: hero không CTA, Directory 7 hồ sơ 3-3-1 + tìm kiếm/lọc/modal, Green Stories 1+2, Community Toolkit → `/games` `/learn` `/quest`). Mới: `src/features/connect/*` (dữ liệu typed + validate, logic tìm kiếm, modal `<dialog>`), `src/styles/green-connect.css`, `public/assets/green-connect/*` (SHA-256 khớp manifest). Sửa: `GreenConnectPage.tsx`, `App.tsx` (header overlay cho `/connect`), `vite.config.ts` (plugin dev-only phục vụ ảnh duyệt nội bộ từ thư mục kit bị exclude), gỡ CSS `.connect-*` mồ côi khỏi `unified-world.css`.
- **Quyền ảnh** — 10 ảnh người dùng cung cấp chỉ hiện ở dev server qua `/__connect-review/`; `allowRuntime=false` cho cả 10; bản build không chứa ảnh và dùng minh họa trung tính có nhãn "Minh họa". Chưa có credit/nguồn ảnh chính xác; asset AI (nền, mascot, noticeboard, divider) chờ team duyệt trước phát hành.
- **Kiểm thử thực tế** — tsc, eslint: PASS; `npm test` 137/137 (11 test Connect mới); `npm run test:e2e` 50/50 (24 Learn + 26 Connect: 5 viewport × VI/EN, tìm kiếm không dấu, empty state, modal Enter/Esc/focus/scroll lock, fallback ảnh, reduced-motion, axe VI/EN trang + dialog, trừ vùng ảnh hero); build OFF + DEMO vào thư mục scratch + isolation: PASS, dist không chứa ảnh review. FULL: NOT RUN. `dist-full` không đụng.
- **Trạng thái Git** — NOT COMMITTED, chưa push/PR/merge/deploy; nhánh `claude/baseline-no-user-testing`. Chưa cập nhật TASKS/PROJECT_STATE/HANDOFF và không chạm `logs/WORK_LOG.md` (PO đang giữ thay đổi của phiên khác).

## Session — 2026-12-01 — Claude Code — About Brainroot "The Roots of Brainroot" (/about)

- **Thay đổi và lý do** — Triển khai AboutBrainroot-FinalDesignKit: 6 chương (hero nhật ký, 3 tab Lướt qua/Giữ lại/Bén rễ, học qua trải nghiệm + 5 lá bài + sơ đồ 4 module, hai trang sản phẩm, Brainie & Rootie, chương kết). Header overlay + breadcrumb trong hero, bỏ story 300vh. Mới: `AboutProducts/AboutMascots/AboutEnding.tsx`, `take-root.webp` và `growing-tree-small.webp` (SHA-256 khớp manifest). Sửa: `AboutHero/AboutStory/AboutLearning.tsx`, `src/data/about.ts`, `about-v43.css`, `AboutPage.tsx`, `App.tsx`. Xóa mã chết: `AboutAudience.tsx`, `storyTimeline.ts`, `getAboutPageCopy`. Ảnh sản phẩm lấy từ Green Play (`TRUTH_OR_DARE_ART`, `OAN_QUAN_BOARD_ART`, còn gate OFF).
- **Kiểm thử thực tế** — tsc, eslint: PASS; `npm test` 133/133; `npm run test:e2e` 71/71 (About 22 mới); build OFF + DEMO vào scratch + isolation: PASS; FULL: NOT RUN. Test cũ Story/timeline được thay có chủ đích, không xóa để pass; `truth-or-dare-v1.test.ts` đổi nguồn dữ liệu About; `green-connect.e2e` sửa assert header (About nay là overlay).
- **Trạng thái Git** — NOT COMMITTED, chưa push/PR/merge/deploy. `dist-full` không đụng; không chạm `logs/WORK_LOG.md` và `docs/HACKATHON_BASELINE.md`.

## Session — 2026-12-01 — Claude Code — About Brainroot Redesign "A World That Grows" (/about, 5 cảnh)

- **Thay đổi và lý do** — Thay thiết kế 6 chương bằng AboutBrainroot-Redesign-FinalDesignKit (Phase 4): 01 Opening (panorama bình minh, mascot gốc), 02 Transformation (một stage cố định, 6 tile + sách + rễ vẽ dần + mầm; 3 state bằng nút, không scroll-lock/autoplay), 03 World (map diorama đúng tỉ lệ 1672:941, 4 link router đúng anchor, 3 bước học), 04 Workshop (bàn gỗ, hai tờ giấy, ảnh sản phẩm Green Play/Home hiện hành), 05 Ending (panorama hoàng hôn, mascot trái, lời kết phải). Mới: `AboutOpening/AboutTransformation/AboutWorld/AboutWorkshop/AboutEnding.tsx`, `about-world.css`, `public/assets/about-v5/` (13 tệp, SHA-256 khớp manifest). Xóa: `AboutStory/AboutLearning/AboutHero/AboutMascots/AboutProducts.tsx`, `about-v43.css`, `take-root.webp`, `growing-tree-small.webp`. Ảnh Ô ăn quan dùng `OAN_QUAN_BOARD_ART` (bản local khác snapshot của kit, còn gate OFF); ảnh Truth or Dare dùng `hero-v4/fact-act-deck.webp` (khớp byte với kit, vẫn dùng trên Home/Games/detail). Label nhóm story đổi thành "Các bước chuyển đổi/Story steps" vì "giai đoạn" bị test governance BR-T030 cấm.
- **Kiểm thử thực tế** — tsc, eslint: PASS; `npm test` 134/134; `npm run test:e2e` 77/77 (About 29: 4 viewport × VI/EN, 3 state stage + layer, keyboard, map route/Back/reload, reduced-motion, axe VI/EN × 3 state, tương phản chữ trên panorama ở 4 viewport); smoke 9 route không lỗi console; build OFF + DEMO vào scratch + isolation: PASS; FULL: NOT RUN. `dist-full` không đụng.
- **Trạng thái Git** — NOT COMMITTED, chưa push/PR/merge/deploy. Chưa cập nhật TASKS/PROJECT_STATE/HANDOFF; không chạm `logs/WORK_LOG.md`, `docs/HACKATHON_BASELINE.md`. Thư mục kit được thêm vào `.git/info/exclude`.

## Session — Homepage Final Redesign "The Gateway to Brainroot" (2026-12-02, Claude Code, branch claude/baseline-no-user-testing)
- **Phạm vi** — Thay hai section dưới Hero của `/` theo Homepage-FinalDesignKit: Four Gateways (`#worlds`, 4 cảnh 2×2 ngang nhau, mỗi cảnh là một `Link` /games /quest /learn /connect, không CTA lồng) và Growth Journey (`#about`, panorama 2:1 nguyên khung, một Link /about). Giữ Header, Hero, mascot, CTA, scroll hint, GardenTransitionBand, Footer; không phục hồi FeaturedGreenPlaySection.
- **Thay đổi** — Mới: `src/data/homeSections.ts` (copy VI/EN, đường dẫn asset), `src/styles/home-sections.css` (scope `.home-gateways`/`.home-growth`, import trong `src/styles.css`), `public/assets/home/four-gateways/` (4 webp) và `public/assets/home/growth/growth-journey.webp` (SHA-256 khớp ASSET_MANIFEST; hai lá trang trí dùng lại file `hero-v4` trùng hash), `tests/e2e/home.e2e.test.ts` (28 test). Viết lại: `EcosystemSection.tsx`, `AboutSection.tsx`. Không xóa `GardenPrimitives`/dữ liệu cũ (`siteCopy`, `landing.ts`) vì nơi khác còn tham chiếu. Thư mục kit thêm vào `.git/info/exclude`.
- **Kiểm thử thực tế** — tsc, eslint (src/tests/scripts): PASS; `npm test` 134/134; E2E Home 28/28 (2 lần liên tiếp); smoke 9 route không lỗi console; build OFF + DEMO vào scratch + isolation: PASS; FULL: NOT RUN; `dist-full` không đụng. E2E toàn bộ: xem phần báo cáo cuối phiên.
- **Trạng thái Git** — NOT COMMITTED, chưa push/PR/merge/deploy. Chưa cập nhật TASKS/PROJECT_STATE/HANDOFF (chờ PO nghiệm thu); không chạm `logs/WORK_LOG.md`, `docs/HACKATHON_BASELINE.md`. Quyền sử dụng artwork cần PO xác nhận.

## Session — Truth or Dare Final Redesign "The Green Game Table × Original Card System" (2026-12-02, Claude Code, branch claude/baseline-no-user-testing)
- **Phạm vi** — Triển khai TruthOrDare-FinalDesignKit trên `/games/fact-act/play`: mặt sau thẻ nguyên bản (PDF trang 1) ở mọi chồng/xáo/rút/lật; 20 mặt trước nguyên bản (Hybrid Original Card: chỉ chữ của mặt đã chọn render HTML trong vùng chữ theo `card-art-metadata`); bàn chơi vườn (`garden_table.webp`); bố cục 3 cột Session HUD | Card Stage | Action HUD; nhãn Skip → "Bỏ qua · Green Penalty" kèm giải thích; ID/chủ đề chuyển ra Action HUD (chỉ hiện sau khi lật). Engine, data, luật, timer, Rulebook, FAQ, wheel giữ nguyên.
- **Thay đổi** — Mới: `TruthOrDareFrontFace.tsx`, `truthOrDareCardArt.ts` (toạ độ vùng chữ, không chứa chữ), `styles/truth-or-dare-final.css`, `tests/e2e/harness/todFrontHarness.tsx` (chỉ test), asset `public/assets/truth-or-dare/v1/experience/{cards/card_back_original.webp, cards/front/TD-01..20.webp, layers/garden_table.webp}` (SHA-256 khớp ASSET_MANIFEST kit). Sửa: `TruthOrDareCardStage.tsx`, `TruthOrDareExperience.tsx`, `truthOrDareData.ts` (copy mới + `gardenTable`, `cardBackOriginal`), `tests/e2e/truth-or-dare.e2e.test.ts` (viết lại, 21 test), `tests/truth-or-dare-v1.test.ts` (đếm TOD_ASSETS 24), `tests/e2e/home.e2e.test.ts` (sửa race scroll mượt, xem dưới).
- **Nhận diện thẻ giả (kem)** — Đã thay mô hình thẻ kem bằng mặt sau nguyên bản (ghép từ artwork thật, không AI) trong 2 ảnh raster: `green-play/br-t048/games/truth-or-dare.webp` (trang Green Play) và `green-quest/illustrations/q-07-truth-or-dare-round.webp` (Quest Q-07); hash test BR-T047 cập nhật. Giữ nguyên `hero-v4/fact-act-deck.webp` (ảnh bộ bài thật: Home, About, Detail, Trial). Bản gốc hai ảnh lưu ngoài repo (scratchpad).
- **Kiểm thử thực tế** — tsc, eslint src/tests/scripts: PASS; `npm test` 134/134; harness 320 tổ hợp (20 thẻ × 2 mặt × VI/EN × 4 viewport): tỉ lệ 7:12, chỉ 1 tổ hợp (TD-02 Truth EN ở 1280×720) dùng reader fallback, còn lại vừa vùng chữ ≥14px; contrast pixel vùng chữ in sẵn worst 8.33:1; E2E TOD 21/21. Home E2E: 2 lỗi contrast ngắt quãng được chứng minh do race giữa `scrollTo(0,0)` mượt và `scrollIntoView` (clip ngoài viewport) → sửa test (scroll tức thời + chờ ổn định + assert trong viewport), 36/36 hai lần liên tiếp. Toàn bộ E2E: xem HANDOFF/báo cáo cuối phiên. Build OFF + DEMO vào scratch + isolation PASS; không có PDF/43 thẻ/kit/spec trong bundle (40 tệp `TD-*` = 20 ID × 2 thư mục build). FULL: NOT RUN.
- **Trạng thái Git** — NOT COMMITTED, chưa push/PR/merge/deploy. Chưa cập nhật TASKS/PROJECT_STATE/HANDOFF (chờ PO nghiệm thu); không chạm `logs/WORK_LOG.md`, `docs/HACKATHON_BASELINE.md`, `dist-full`.
- **Cần PO xác nhận trước phát hành** — quyền sử dụng artwork/mascot; lớp chữ ẩn "SOPHIA" trong PDF; cách gọi hai mặt trong luật khác bố trí vật lý (không tự sửa); luật không chọn Truth hai lượt vẫn pending team approval; độ nét minh họa gốc thấp (630×1080 render).

## Session — 2026-12-02 18:07+07:00 — Claude Code — BR-T048 Desktop UI/UX Closeout
- **Agent/model** — Claude Code, Sonnet 5.5. Task `BR-T048` (trước: chưa có hàng trong TASKS → `IN_REVIEW`, LOCAL).
- **Git baseline** — branch `claude/baseline-no-user-testing`, HEAD `793fce3` (đã push, hơn `origin/main` `6abbb61` một commit chỉ-docs). Working tree: nhiều thay đổi chưa commit (xem HANDOFF). Staging hiện hành giữ nguyên 2 mục: `D public/assets/green-play/br-t047/game-thumbnails/truth-or-dare.webp`, `D src/components/landing/FeaturedGreenPlaySection.tsx` (hai thao tác `git rm --cached` tạm cho hai trang đã xóa đã được hoàn tác bằng `git reset -q HEAD`).
- **Quyết định PO 02/12** — nghiệm thu và chốt UI/UX desktop (Homepage, Green Play, Truth or Dare, Ô ăn quan xanh, Green Quest, Green Explorer Certificate, Green Learn, Green Connect, About, Navigation); không redesign/artwork thêm; gỡ hai trang giới thiệu game, URL cũ redirect.
- **Thay đổi trong lượt này (ngoài các redesign đã log ở trên)** — Truth or Dare: bảng quay Green Penalty mới (SVG tự vẽ `wheel/mystery_wheel_15_questionmarks.svg`, 15 múi 24°, không đổi engine), nút thoát chỉ "Dừng"; Sách luật: UI mới (CSS), chuyển trang mượt (`todPageContentIn`, `data-turn`, key theo trang), bỏ dòng "20/63 thẻ" (không render thông báo/chân trang, bỏ câu đếm thẻ ở trang 1); chatbot Brainie: UI mới (bỏ khung viền họa tiết, header xanh, bong bóng, chip dọc, motion mở); header overlay + breadcrumb pill cho `/games/fact-act/play` và `/games/o-an-quan-xanh/play` (`App.tsx`, `truth-or-dare-final.css`, `oanquan-v2.css`, `TruthOrDareExperience.tsx`). Gỡ `src/pages/FactActDetailPage.tsx`, `src/pages/OAnQuanXanhDetailPage.tsx`; thêm redirect trong `App.tsx` (`<Navigate replace>`): `/games/fact-act` → `/games/fact-act/play`; `/games/o-an-quan-xanh` → `/games/o-an-quan-xanh/play` khi `OQV2_ENABLED`, ngược lại `/games`. Đã chuyển link: `SiteFooter.tsx`, `data/games.ts`, `data/landing.ts`, `i18n/siteCopy.ts`, `data/greenPlayLibrary.ts` (`OAN_QUAN_DETAIL_ROUTE` → `OAN_QUAN_FALLBACK_ROUTE`), `FactActTrialPage.tsx`, `OAnQuan3DPrototype.tsx`, `utils/routeNavigation.ts` (bỏ tiêu đề hai route), `ScreenshotsGalleryPage.tsx`, `scripts/capture.ts`. Tests: sửa `tests/br-t004.test.ts`, `tests/br-t047-green-play-library.test.ts`, `tests/e2e/green-connect.e2e.test.ts` (trang phẳng = 404), thêm `tests/e2e/routing-redirect.e2e.test.ts` (4 test). Docs: ghi chú thay thế ở `docs/INFORMATION_ARCHITECTURE.md`, `docs/UX_UI_MASTER_BLUEPRINT.md`; thêm `planning/TECHNICAL_DEBT_REGISTER.md`; `OQ-22`, `OQ-23`.
- **Kiểm thử thực tế** — (1) Full E2E `npm run test:e2e` trước khi thêm redirect: **134/134 PASS**. (2) Sau redirect: `npx tsc --noEmit` PASS; `npx eslint src tests scripts vite.config.ts` PASS; `npm run lint` **FAIL** (51 lỗi `no-undef`, 100% từ thư mục `*-FinalDesignKit/` cục bộ, xem TD-01); `npm test` **134/134 PASS**; E2E bị ảnh hưởng (routing-redirect 4, green-connect, truth-or-dare 21, home 28): **86/86 PASS**. (3) Smoke 11 route (gồm hai URL cũ và 404) ở 1440×900: dev (mirror FULL), build OFF, build DEMO — 0 route lỗi, 0 lỗi console/HTTP ngoài 404 chủ ý, không tràn ngang; redirect đúng: dev/DEMO `/games/o-an-quan-xanh` → `…/play`, OFF → `/games`, `/games/fact-act` → `…/play`. (4) Build OFF và DEMO vào thư mục scratch (`--outDir` ngoài repo): PASS; `check-oqv2-isolation.mjs` OFF: **OK** (166 tệp, không dấu vết V2/thẻ nội bộ); DEMO `--leak-only`: **OK** (186 tệp). FULL: **NOT RUN**; `dist-full/` không đụng. Hai lần chạy ToD E2E trước đó có timeout 20 giây ở nhóm 320 tổ hợp khi máy tải nặng (chạy lại PASS, nguyên nhân chưa xác minh — TD-03). Chưa kiểm tra bằng mắt hiệu ứng chuyển trang Sách luật (TD-14).
- **Acceptance** — redirect đúng 3 trường hợp: PASS; hai component trang giới thiệu không khôi phục: PASS; link nội bộ/footer/breadcrumb không còn trỏ tới trang đã gỡ (kiểm bằng E2E `no internal link points…` trên `/`, `/games`, `/games/fact-act/play`): PASS; isolation OFF/DEMO bảo toàn: PASS.
- **Rủi ro** — URL `/games/o-an-quan-xanh/play` ở OFF vẫn là trang 404 (hành vi cũ). Các thay đổi chưa phát hành; production vẫn có hai trang cũ.
- **Trạng thái Git** — `NOT COMMITTED`, chưa push/PR/merge/deploy. Không chạm `docs/HACKATHON_BASELINE.md` (thay đổi cục bộ của phiên khác giữ nguyên). `logs/WORK_LOG.md` chỉ append một dòng. Đã thêm `/TruthOrDare-FinalDesignKit/` vào `.git/info/exclude` (cục bộ).
- **Triển khai** — không. Production FULL `702ff636-905f-4248-8259-92764ebf186a` (build từ `main` `64d750e`), rollback `3c115ef7-01ba-4aeb-b4dd-b69a6da9746a`.
- **Bàn giao** — PO commit theo từng nhóm khi sẵn sàng; trước phát hành: OQ-22, OQ-23, build FULL theo `docs/RELEASE_PLAYBOOK.md` §6.1, QA production.

## Session — 2026-12-02 — Claude Code — Checkpoint P-0 (Safe Checkpoint, BR-T048)
- **Phạm vi** — PO duyệt P-0 theo TECHNICAL_AUDIT_REPORT: sao lưu filesystem, nhánh/commit/tag local, Git bundle, kiểm tra khôi phục. Không sửa UI/mã/ESLint/dependency, không push/PR/merge/deploy/FULL.
- **Git trước/sau** — trước: `claude/baseline-no-user-testing` @ `793fce3`, 2 mục staged có sẵn, 63 M + 18 D + 246 `??`. Sau: nhánh `checkpoint/desktop-ui-baseline` (3 commit từ `793fce3`), tag local `desktop-ui-baseline-20261202`. Hai mục staged có sẵn (xóa `truth-or-dare.webp` br-t047, xóa `FeaturedGreenPlaySection.tsx`) được đưa vào commit 1.
- **Phân loại** — vào Git: `src/**`, `public/**`, `vite.config.ts` (commit 1); `tests/**`, `scripts/**`, `package.json` (commit 2); `docs/` (trừ HACKATHON_BASELINE), `logs/`, `planning/` (commit 3). Không vào Git: `brainroot-assets*/`, `tools/`, `tsconfig.tsbuildinfo`, kit, `internal-data/`, `dist-full/`, `evidence-baseline/`, `docs/HACKATHON_BASELINE.md` (bản local cũ hơn HEAD → OQ-24). `logs/WORK_LOG.md`: khôi phục dòng 30/11 22:00 bị mất trong working tree trước khi append (append-only).
- **Backup/bundle** — bản sao `C:\BrainrootBackups\p0-desktop-ui-baseline-20261202\repo-copy` (1896 tệp, 154.249.180 byte, manifest SHA-256 khớp); bundle cùng thư mục cha. Chi tiết/hash: `planning/SAFE_CHECKPOINT_REPORT.md`.
- **Kiểm thử thực tế** — tsc PASS; eslint src/tests/scripts/vite.config.ts PASS; `npm test` 134/134; build OFF (166 tệp) + DEMO (186 tệp) vào scratch + isolation PASS; `npm run lint` FAIL 51 `no-undef` do kit (TD-01, giữ nguyên); E2E, FULL: NOT RUN.
- **Trạng thái Git** — đã commit cục bộ; NO PUSH/PR/MERGE/DEPLOY. Triển khai: không (production FULL `702ff636` không đổi).
- **Bàn giao** — PO nghiệm thu checkpoint trước P-1.

## Session — 2026-12-02 — Claude Code — P-1 Engineering Foundation (BR-T049)
- **Phạm vi** — PO nghiệm thu P-0, bắt đầu P-1: dependency/lockfile, ESLint, TypeScript, Git EOL, hygiene. Không đổi sản phẩm; không commit/push/PR/merge/deploy/FULL.
- **Git** — nhánh `polish/p1-engineering-foundation` từ `62e0f14` (checkpoint + tag giữ nguyên). Thay đổi chưa commit: `.gitattributes`, `.gitignore`, `README.md`, `eslint.config.js`, `package.json`, `package-lock.json`, `tsconfig.node.json` (mới), 4 tệp test (typing). Giữ nguyên chưa commit: `docs/HACKATHON_BASELINE.md`, Phụ lục A của `SAFE_CHECKPOINT_REPORT.md`.
- **Thay đổi và lý do** — TA-04: `tsx` 4.23.15 cố định (bản `npx --yes` đang tải) + `@types/node` ^24.19.4. TD-01: ignore kit cụ thể, đưa `scripts/capture.ts` vào lint, `--max-warnings=0`. TA-05: `tsconfig.node.json`, `typecheck:tests/all`, sửa 11 lỗi typing. TA-17: audit ghi sai (đã có `* text=auto`); thêm `*.svg`/`*.json` `eol=lf` + nhị phân; không renormalize, không đổi byte. TD-02: `.gitignore` kit/assets/tsbuildinfo; `tools/` không ignore.
- **Kiểm thử thực tế** — lint PASS; `typecheck:all` PASS; `npm test` 134/134 (đầy đủ); môi trường sạch (`npm ci` + clone Windows mặc định, không `internal-data`): lint/typecheck:all PASS, unit 133 pass + 1 skip đúng thiết kế, build OFF (166) + DEMO (186) + isolation PASS, hash `explorer-seal.svg`/`roots.svg` khớp; **Full E2E 138/138** (≈16 phút); smoke 11 route ×3 (dev/OFF/DEMO) PASS. FULL NOT RUN.
- **Trạng thái Git** — PO đã nghiệm thu P-1; đã commit cục bộ 3 commit trên `polish/p1-engineering-foundation` (tooling / git attributes+hygiene / docs); chưa push/PR/merge/deploy. Triển khai: không.
- **Bàn giao** — chuyển sang P-2 (nhánh `polish/p2-security-release-readiness`).

## Session — 2026-12-02 — Claude Code — P-2 Security & Release Readiness (BR-T050)
- **Phạm vi** — PO nghiệm thu P-1 (3 commit cục bộ) rồi chuyển P-2 trong cùng lượt: dependency, header/CSP, cô lập dữ liệu, quyền riêng tư, SEO kỹ thuật. Không đổi UI/nội dung/game/routing/flag/CI; không push/PR/merge/deploy/FULL build; không đụng `dist-full/`.
- **Git** — nhánh `polish/p2-security-release-readiness` từ `9dfde64`. PO nghiệm thu có điều kiện; sau closeout manifest đã tạo 3 commit cục bộ. Giữ nguyên chưa commit: `docs/HACKATHON_BASELINE.md`, Phụ lục A `SAFE_CHECKPOINT_REPORT.md`, `tools/`.
- **Thay đổi và lý do** — TA-09: `npm update cross-spawn` (lockfile 7.0.6→7.1.2, trong `^7.0.6`), không `audit fix --force`. `engines >=22.13.0` (giao các engines trong lockfile; CI 24). TA-08: `_headers` sinh lúc build, CSP băm style nội tuyến thay vì `unsafe-inline`. TA-03: robots/sitemap theo chế độ build, og/twitter tĩnh khi biết origin, canonical/noindex theo route do JS đặt. P2-N1: title route V2 khi bật. Công cụ: `check-p2-build.mjs`, `audit-dist-contents.mjs`, `serve-dist-headers.mjs`; 6 unit test mới.
- **Sai sót và sửa** — `check-oqv2-isolation` lần đầu FAIL vì tên thuộc tính `oqv2Enabled` (code mới) khớp chuỗi cấm; đổi `gatedGameEnabled`, chạy lại PASS.
- **Kiểm thử thực tế** — lint, typecheck:all, unit 140/140 (bản sao sạch 139 + 1 skip), npm audit 0/0, build OFF/DEMO + isolation + check-p2-build + audit-dist-contents, mô phỏng header + CSP trong Chromium (0 vi phạm), npm ci sạch: PASS; Full E2E 138/138; FULL, Cloudflare thật, crawler/social thật: NOT RUN. Cảnh báo console còn lại: preload Hero không dùng (P2-N3), `GL Driver Message` WebGL.
- **Closeout (PO)** — 3 `asset-manifest.json` chuyển `public/`→`reference/` (SHA-256 giữ nguyên; không runtime dùng); build OFF 166/DEMO 186 tệp; check-p2-build, audit-dist-contents, isolation PASS; unit 141/141; không chạy lại Full E2E theo chỉ đạo.
- **Trạng thái Git** — đã commit cục bộ (3 commit); NO PUSH/PR/MERGE/DEPLOY. Triển khai: không.
- **Bàn giao** — P-3; xem `planning/P2_SECURITY_RELEASE_READINESS_REPORT.md` (mục 10–12) và OQ-25…27.

## Session — 2026-12-02 — Claude Code — P-3 Performance Optimization (BR-T051)
- **Phạm vi** — Closeout P-2 (PO nghiệm thu có điều kiện: manifest → `reference/`, 3 commit cục bộ, BR-T050 `ACCEPTED_LOCAL`) rồi P-3 trong cùng lượt: baseline hiệu năng, phông, ảnh/tài sản, bundle, rendering, loading/cache, ngân sách đề xuất. Không đổi UI đã nghiệm thu/nội dung/game/routing/flag/CI/dependency; không audit lại; không P-4; không push/PR/merge/deploy/FULL; không đụng `dist-full/`, `internal-data/`, `brainroot-assets*/`, `tools/`.
- **Git** — nhánh `polish/p3-performance-optimization` từ `50a22ae`. **P-3 NOT COMMITTED** theo chỉ đạo. Giữ nguyên chưa commit của phiên khác: `docs/HACKATHON_BASELINE.md`, Phụ lục A `SAFE_CHECKPOINT_REPORT.md`, `tools/`.
- **Thay đổi và lý do** — Đo bằng `scripts/measure-perf.mjs` (Chromium/CDP, desktop + throttled, cold + warm, 5 lần/điều kiện, build production OFF/DEMO ở thư mục tạm) trước khi sửa. Nguyên nhân: CSS Google Fonts chặn render + 2 origin ngoài (FCP); preload hero tĩnh lãng phí 270 KB ở 6 route; khung tải ToD `70svh` ≠ bàn chơi `max(560px,100svh)` (CLS 0,06). Sửa: tự host Be Vietnam Pro (18 WOFF2 chính thức, OFL, SHA-256 trong `reference/fonts/be-vietnam-pro/README.md`), bỏ Google Fonts + Patrick Hand, CSP thu hẹp (không nguồn ngoài), cache phông 7 ngày không `immutable`, gỡ preload hero, khung ToD khớp. 6 unit test mới.
- **Thử và bỏ** — Preload 7 phông (không cải thiện FCP/LCP nhất quán). Không tách bundle (TBT 0). Không nén lại ảnh (không công cụ, rủi ro chất lượng).
- **Sai sót và sửa** — (1) server mô phỏng ban đầu không gzip → viết lại có kiểm `Accept-Encoding`; (2) lần đầu sửa khung ToD theo quy tắc sai (`clamp(640px,…)` trong khi quy tắc có hiệu lực là `max(560px,100svh)` ở `truth-or-dare-final.css`) → CLS còn 0,018, đo lại rồi sửa đúng (10/10 lần hết dịch footer); (3) test mới lần đầu FAIL vì chú thích `_headers` chứa chữ "immutable" → đổi lời; (4) nhận định ban đầu "3,2 s LCP Home không tái hiện" **sai một phần**: tái hiện ở lần điều hướng đầu sau khi mở Chromium mới (P-2: 3460 ms) — đã sửa trong báo cáo.
- **Kiểm thử thực tế** — lint, typecheck:all, unit 147/147, build OFF/DEMO (CF_PAGES=1) + isolation + check-p2-build + audit-dist-contents (OFF 185 / DEMO 205 tệp), smoke 11 route × VI/EN (0 lỗi console/CSP/origin ngoài/yêu cầu lỗi), Full E2E 138/138 (một lần, cuối), ảnh chụp 28 cặp trùng 100 %: PASS. INP thật, Cloudflare thật, FULL: NOT RUN.
- **Trạng thái Git** — NOT COMMITTED; NO PUSH/PR/MERGE/DEPLOY. Triển khai: không.
- **Bàn giao** — PO nghiệm thu P-3; xem `planning/P3_PERFORMANCE_OPTIMIZATION_REPORT.md` (mục 9 ngân sách, mục 12 chưa giải quyết, mục 15 commit đề xuất) và OQ-28.

## Session — 2026-12-02 — Claude Code — R1 Release Polish (BR-T052)
- **Phạm vi** — Closeout P-3 (4 commit cục bộ, BR-T051 `ACCEPTED_LOCAL`, OQ-28a duyệt) rồi R1: gộp P-4/P-5/Responsive, ưu tiên 390×844 và 768×1024 (+360/430).
- **Git** — nhánh `polish/r1-release-polish` từ `22efc8c`. R1 đã được PO nghiệm thu (03/12) và commit cục bộ. Giữ nguyên `docs/HACKATHON_BASELINE.md`, Phụ lục A SAFE_CHECKPOINT_REPORT, `tools/`.
- **Thay đổi và lý do** — `vite.config.ts` mặc định Responsive; `truth-or-dare-final.css` bàn 1 cột ≤900 px; `green-connect.css` sửa tràn 48 px; `responsive-r1.css` hero Learn/Quest/About + vùng chạm; cập nhật AGENTS/QUALITY_AND_TESTING.
- **Sai sót và sửa** — đường dẫn Git Bash bị đổi (dùng `MSYS_NO_PATHCONV=1`); dev server cần base `/brainroot-2.0/`; giả lập mobile giữ viewport cũ (mỗi route một context); lần đầu sửa About cuối chồng linh vật lên chữ → sửa ở khối ≤767 px.
- **Kiểm thử thực tế** — lint, typecheck:all, unit 147/147, E2E mục tiêu 134/134, tràn ngang 32/32 + 16/16 (build DEMO + CSP), chứng nhận PNG/PDF (dev và build), build OFF/DEMO + isolation + check-p2-build + audit: PASS. NOT RUN: Full E2E, FULL, thiết bị thật, hiệu năng mobile, ván Ô ăn quan trọn vẹn trên mobile.
- **Trạng thái Git** — đã commit cục bộ (PO nghiệm thu 03/12); NO PUSH/PR/MERGE/DEPLOY.
- **Bàn giao** — `planning/R1_RELEASE_POLISH_REPORT.md` (checklist PO cho R2).

## Session — 2026-12-03 — Claude Code — R2 Final Acceptance (BR-T053)
- **Phạm vi** — Closeout R1 (3 commit cục bộ, nhánh `release/final-candidate`), RC FULL cục bộ, kiểm thử còn thiếu (ván Ô ăn quan trọn vẹn mobile, luồng chính), Final QA một lượt, kế hoạch phát hành.
- **Git** — `release/final-candidate` @ `49b01cd`. R2 NOT COMMITTED. Giữ nguyên `docs/HACKATHON_BASELINE.md`, Phụ lục A SAFE_CHECKPOINT, `tools/`, `dist-full/`.
- **Thay đổi và lý do** — `immutable` cho `/assets/*.js|css` (OQ-28a, PO duyệt), mô phỏng `*` giữa đường dẫn trong `serve-dist-headers.mjs`, test P-3 cập nhật; playbook ghi mặc định Responsive. Build FULL dùng tham chiếu OQ-19 `BR-RC1-PUBLICATION-20261124` vào thư mục tạm.
- **Sai sót và sửa** — heredoc Python làm hỏng regex trong test/serve (escape) → sửa bằng Edit và chạy lại test; `audit-dist-contents` không có chế độ FULL nên báo 1 FAIL có chủ đích (100 thẻ).
- **Kiểm thử thực tế** — lint, typecheck:all, unit 147/147, Full E2E 138/138, build OFF/DEMO/FULL + isolation + p2-build, smoke FULL 1440/1280/768/390, ván Ô ăn quan trọn vẹn (390/768/360/1440), ToD, chứng nhận PNG/PDF, luồng chính VI/EN: PASS. NOT RUN: thiết bị thật, Cloudflare Preview/Production.
- **Trạng thái Git** — R2 NOT COMMITTED; NO PUSH/PR/MERGE/DEPLOY.
- **Bàn giao** — `planning/R2_FINAL_ACCEPTANCE_REPORT.md` (bảng D1–D13, kế hoạch R3).

## 2026-12-03 — BR-T054 R3 Release & Project Closure
- Commit R2 (282f0a7), push `release/final-candidate`, Preview FULL `4887d6d1` (sửa lỗi 404.html tự gây), PR + CI PASS, merge `0441323`, build FULL mới từ cây mã tương đương, deploy production `555438d4`, tag `v2.0.0`.
- Kiểm thử: headers/CSP/cache, 12 route + deep-link, 16 lượt desktop, VI/EN mobile/tablet nạp trang, Ô ăn quan trọn ván, ToD, chứng nhận PNG/PDF, redirect GitHub Pages, isolation FULL — PASS. NOT RUN: thiết bị thật, hiệu năng mobile.
- Quyết định PO: xác nhận quyền artwork/mascot/logo và công bố FULL; cho push, Preview, merge, deploy.
- Rủi ro đã ghi: merge vào `main` kích hoạt build production Git không-FULL (đã bị bản FULL thủ công thay thế).

## 2026-12-03 — BR-T055 v2.0.1 Green Connect Image Hotfix
- Bật 7 ảnh cộng đồng (PO xác nhận quyền), asset local, credit/nguồn tham chiếu; sửa 2 test; PR #29 merge `83a2482`; deploy FULL `b2df2d16`; tag `v2.0.1`.
- Kiểm thử: 7/7 ảnh thẻ+modal, VI/EN, 1440/390, CSP, isolation FULL, E2E Green Connect 25/25, unit 147/147. NOT RUN: Full E2E (theo chỉ đạo).

## 2026-12-03 — BR-T056 v2.0.2 Green Stories photos
- Bật 3 ảnh câu chuyện (PO xác nhận quyền), sửa test, PR #30 merge `1f09262`, deploy FULL `34697043`, tag `v2.0.2`. Kiểm thử: 10/10 ảnh, VI/EN, 1440/390, isolation FULL, E2E Green Connect 25/25. NOT RUN: Full E2E (theo chỉ đạo).
