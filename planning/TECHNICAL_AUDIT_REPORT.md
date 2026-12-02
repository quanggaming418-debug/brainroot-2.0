# TECHNICAL_AUDIT_REPORT — Brainroot 2.0 (Technical Audit, chỉ đọc)

> **Ngày:** 02/12/2026 · **Tác giả:** Claude Code · **Chế độ:** READ-ONLY (không sửa mã/cấu hình, không commit/stash/staging, không FULL, không chạm `dist-full/`).
> **Phạm vi:** repository local `brainroot-2.0`, thiết kế Desktop-only là Design Baseline cần giữ nguyên. Chưa thực hiện Technical Polish.
> **Quy ước nhãn xác minh:** `REPRODUCED` (đã tái hiện/đo) · `EVIDENCED` (có bằng chứng tĩnh trong repo/production) · `OPTIMIZATION` (đề xuất tối ưu) · `HYPOTHESIS` (giả thuyết chưa xác minh) · `PO-DECISION` (cần PO/đội quyết định).
> **ID phát hiện mới dùng tiền tố `TA-`** (tránh trùng `TD-01…TD-21` của `TECHNICAL_DEBT_REGISTER.md`; lưu ý `TD-01…TD-20` còn là ID thẻ Truth or Dare trong `truthOrDareData.ts`, dễ nhầm khi trao đổi).
> **Cập nhật 02/12/2026 (P-0):** TA-01 đã được giảm thiểu bằng checkpoint cục bộ (nhánh `checkpoint/desktop-ui-baseline`, tag `desktop-ui-baseline-20261202`, bản sao filesystem + Git bundle) — xem `planning/SAFE_CHECKPOINT_REPORT.md`. Nội dung audit bên dưới giữ nguyên như lúc kiểm toán (trạng thái "chưa có checkpoint" là trạng thái trước P-0).
> **Hồ sơ:** theo ràng buộc READ-ONLY, audit này **không** cập nhật `TASKS`/`PROJECT_STATE`/log/`HANDOFF`; việc ghi hồ sơ do PO quyết định sau khi duyệt (xem mục 12).

---

## 1. Executive Summary

**Kết luận ngắn:** mã nguồn desktop ở trạng thái tốt (typecheck, ESLint `src/tests/scripts`, unit 134/134, E2E bị ảnh hưởng 86/86, smoke 11 route dev/OFF/DEMO, cô lập OFF/DEMO PASS, `npm audit --omit=dev` = 0). **Rủi ro lớn nhất không nằm ở chất lượng mã mà ở chỗ toàn bộ thiết kế BR-T048 chỉ tồn tại trong working tree local, chưa có checkpoint nào.**

| # | Phát hiện quan trọng nhất | Mức |
|---|---|---|
| 1 | **TA-01** — 81 tệp tracked bị sửa/xóa + **245 tệp untracked** (49 tệp `src/tests/scripts`, ≈100 tệp asset runtime, bộ asset/kit nội bộ), nằm trong thư mục OneDrive, không commit/stash/nhánh remote. Một sự cố ổ đĩa/OneDrive/`git clean` nhầm là mất toàn bộ redesign. | **P0** |
| 2 | **TA-02** — Production hiện tại (FULL `702ff636`, build từ `main` `64d750e`) **không chứa** thiết kế mới: live `/quest`, `/learn`, `/connect` vẫn là trang cũ (5 request, `gp-detail-hero`). Baseline mới chưa từng được build FULL + QA trên production. | **P0 (release)** |
| 3 | **TA-03** — SEO/chia sẻ liên kết: không `robots.txt`, `sitemap.xml`, canonical, `og:image`, `og:url`; OG tĩnh cho mọi route. Route lạ và `robots.txt` trả **200 + HTML** (soft-404). | P1 |
| 4 | **TA-04** — `npm test`/`test:e2e` gọi `npx --yes tsx` mà `tsx` **không có** trong `package.json`/lockfile: tải bản mới nhất từ npm mỗi lần chạy (không tái lập, rủi ro chuỗi cung ứng, CI offline sẽ hỏng). | P1 |
| 5 | **TA-06** — Chưa có ngân sách hiệu năng; lần đo lạnh trang chủ trên bản build local có FCP/LCP ≈ 3,2 s (các route khác ≈ 0,25–0,55 s) — nguyên nhân chưa xác minh (nghi stylesheet Google Fonts chặn render lúc nguội). | P1 (đo lại) |

**Điểm tốt đã xác minh:** không có `dangerouslySetInnerHTML`/`eval`/`any`/`console.log`/`@ts-ignore`; không lộ secret trong mã tracked; localStorage bọc `try/catch` và chỉ chứa tiến độ cục bộ (không PII, không upload); có skip-link, `main#main-content`, focus trap + trả focus cho 6 dialog, `prefers-reduced-motion` ở 14 tệp CSS, 107/107 `<img>` có `alt`; không PDF/ZIP/dữ liệu thẻ/kit nào trong `public/` hay trong bản build OFF/DEMO; ảnh người dùng Connect chỉ phục vụ bởi dev server (`apply: 'serve'`).

**Chưa thể kết luận (NOT RUN / chưa đo):** FULL build; Full E2E sau redirect (chỉ chạy tập bị ảnh hưởng); LCP/CLS của luồng chơi Truth or Dare; screen reader thật; zoom 200–400%; thiết bị thật; độ phủ mã (không có công cụ coverage); Lighthouse; HTTP header sau CDN cho bản mới.

---

## 2. Baseline

| Mục | Giá trị | Nguồn |
|---|---|---|
| Workspace | `C:\Users\Windows\OneDrive\Documents\brainroot-2.0` (**trong OneDrive**) | `git`, đường dẫn |
| Branch / HEAD | `claude/baseline-no-user-testing` / `793fce3` (1 commit trước `origin/main` `6abbb61`, 0 sau) | `git rev-parse`, `git log origin/main..HEAD` |
| Stash / worktree | không có stash; 1 worktree (chính) | `git stash list`, `git worktree list` |
| Nhánh khác | local: `codex/br-t023-slice-b-qa`, `codex/br-t027-rules-content-gate`, `codex/hero-ambient-motion`, `codex/r0-stabilization`, `main`; remote: `claude/baseline-no-user-testing`, `codex/br-t027-rules-content-gate`, `codex/r0-stabilization`, `main` | `git branch -a` |
| Tracked: sửa / xóa | 63 `M` + 18 ` D` (81 tệp; `git diff --shortstat`: 2522 chèn, 3768 xóa) | `git status --porcelain` |
| Staged | **2** (xóa `public/.../truth-or-dare.webp` br-t047 và `FeaturedGreenPlaySection.tsx`; 141 dòng xóa) — không đổi so với đầu phiên | `git diff --cached --shortstat` |
| Untracked | **245 tệp** (49 trong `src/tests/scripts`) | `git ls-files --others --exclude-standard` |
| Ignored hiện diện | 8 thư mục `*-FinalDesignKit/`/`*-DesignKit/`/`*-PolishKit/`, `dist-full/`, `dist/`, `evidence-baseline/`, `internal-data/`, `node_modules/` | `git status --ignored` |
| Production | Cloudflare Pages FULL `702ff636-905f-4248-8259-92764ebf186a` (từ `main` `64d750e`); rollback `3c115ef7…` | `docs/RELEASE_PLAYBOOK.md §6.0`, `logs/HANDOFF.md` |
| Kiểm thử hiện có (phiên này) | `tsc` PASS; ESLint `src tests scripts vite.config.ts` PASS 0 cảnh báo; `npm test` 134/134; E2E tập bị ảnh hưởng 86/86; smoke 11 route PASS; build OFF + DEMO (scratch) + cô lập PASS; `npm run lint` **FAIL** (TD-01); Full E2E 134/134 chạy **trước** redirect | log phiên |

**Phân loại nội dung working tree**

| Loại | Thư mục / tệp | Vào Git? | Vào production? |
|---|---|---|---|
| Mã runtime | `src/**`, `index.html`, `vite.config.ts`, `public/404.html` | Có (cần commit) | Có (đã bundle) |
| Asset runtime | `public/assets/**` (≈12 MB), `src/assets/**` | Có (nhiều tệp mới `??`) | Có |
| Công cụ build/kiểm thử | `scripts/**`, `tests/**`, `.github/**`, `package*.json`, `eslint.config.js`, `tsconfig.json` | Có | Không |
| Docs/hồ sơ | `docs/**`, `planning/**`, `logs/**`, `templates/**` | Có | Không |
| DesignKit / prototype nguồn | `*-FinalDesignKit/`, `BR-T047-GreenPlay-DesignKit/`, `BR-T048-GreenPlay-PolishKit/` | **Không** (ignored; một phần chỉ qua `.git/info/exclude` local) | **Không bao giờ** |
| Asset kit gốc | `brainroot-assets/`, `brainroot-assets-v1/` | Hiện `??` (chưa ignore) | **Không bao giờ** |
| Dữ liệu nội bộ | `internal-data/` (100 thẻ), `dist-full/`, `evidence-baseline/` | Ignored | Chỉ `dist-full` qua phát hành FULL có phê duyệt |
| Công cụ cục bộ | `tools/` (`oanquan-rules-form/…`), `tsconfig.tsbuildinfo` | `??` | Không |
| Prototype 3D | `src/features/oanquan/**`, `/?preview=oanquan3d` | Có | Có (lazy chunk 586 KB) |

**Tệp tuyệt đối không được vào production:** PDF/ZIP gốc Truth or Dare và bộ thẻ nguồn, `internal-data/cards.internal.json`, `dist-full/` (trừ phát hành FULL có phê duyệt `OQV2_PUBLICATION_APPROVAL`), mọi `*DesignKit*`/`*PolishKit*`, `brainroot-assets*/`, `tools/`, `evidence-baseline/`, ảnh Connect `__connect-review/` (chưa rõ quyền), 43 thẻ ToD không công khai, `.env*`. **Đã xác minh:** `public/` không có PDF/ZIP/dữ liệu thẻ; bản build OFF/DEMO không chứa tệp tên `*.pdf`, `*internal*`, `*connect-review*`; `check-oqv2-isolation` PASS.

### Đề xuất checkpoint an toàn (CHỈ ĐỀ XUẤT — chưa thực hiện)
Mục tiêu: có điểm khôi phục mà **không** dùng `git add .`, không stash, không đổi staging hiện có khi chưa được duyệt.
1. **Bản sao ngoài OneDrive (không dùng Git, an toàn nhất, làm trước):** nén working tree (loại `node_modules/`, `dist/`) vào ổ đĩa khác. `internal-data/` và bộ thẻ là dữ liệu mật: chỉ để trong bản sao riêng tư, **không upload**.
2. **Nhánh checkpoint cục bộ (cần PO duyệt):** `git switch -c checkpoint/br-t048-desktop-baseline` từ HEAD, rồi `git add -- <danh sách đường dẫn tường minh>` theo từng nhóm (mỗi nhóm một commit cục bộ): (a) docs/planning/logs, (b) `public/assets/**` mới, (c) `src/**`, (d) `tests/**` + `scripts/**` + cấu hình. **Loại:** `internal-data/`, `dist-full/`, kit, `brainroot-assets*/`, `tools/`, `tsconfig.tsbuildinfo`. Quyết định riêng về 2 mục đã staged và `docs/HACKATHON_BASELINE.md` (TD-21, thay đổi của phiên khác). Chưa push.
3. **`git bundle`** của nhánh checkpoint ra ổ ngoài sau bước 2 (không phụ thuộc remote).
4. Chỉ khi PO đồng ý: đẩy nhánh checkpoint lên remote riêng/private (có nguy cơ lộ asset chưa rõ quyền — xem OQ-22; do đó chọn remote kín).
5. Trước khi commit: kiểm tra `git diff --cached --name-only` không chứa đường dẫn cấm; bổ sung `.gitignore` cho kit/`brainroot-assets*/`/`tools/`/`tsconfig.tsbuildinfo` (xem TA-08/TD-02).

---

## 3. System architecture (đã đối chiếu với mã nguồn)

- **Stack:** React 19, react-router-dom 7, TypeScript 5.9 strict (`noUnusedLocals/Parameters`), Vite 7.3, three (chỉ prototype 3D). Không backend, không API; nội dung tĩnh trong `src/data` + `src/i18n/siteCopy.ts`. Tiến độ người dùng (Quest, Learn, ngôn ngữ, âm thanh/tốc độ Ô ăn quan) ở `localStorage`.
- **Định tuyến** (`src/App.tsx:49-75`): `/`, `/games`, `/games/fact-act/play`, `/games/o-an-quan-xanh/play` (cổng `OQV2_ENABLED`), `/quest`, `/learn`, `/connect`, `/about`, `/screenshots`, `*`→NotFound. Redirect tương thích `/games/fact-act`, `/games/o-an-quan-xanh` bằng `<Navigate replace>` (phía client).
- **Chrome:** biến thể header `overlay-hero` vs `solid-ivory` quyết định trong `App.tsx` theo danh sách pathname; breadcrumb pill `hero-crumbs.css`; quy tắc brand pill theo trang bằng `.app-shell:has(...)`.
- **Cô lập Ô ăn quan V2:** `VITE_OQV2_MODE=off|demo|full`, plugin `oqv2Gate` (stub trang V2 + ảnh thư viện khi OFF), `scripts/check-oqv2-isolation.mjs`, `scripts/build-full.mjs` (yêu cầu `OQV2_PUBLICATION_APPROVAL`, xóa `404.html` cho Cloudflare tại `scripts/build-full.mjs:43`).
- **Desktop-only:** plugin PostCSS gỡ media query hẹp, plugin `desktopViewport` đặt viewport 1280; `VITE_LAYOUT_MODE=responsive` khôi phục (đã dùng để đo mục H).
- **Triển khai:** Cloudflare Pages (`CF_PAGES=1` → base `/`; FULL qua Wrangler thủ công, auto production deploy tắt); GitHub Pages chỉ là **Redirect Gateway** (`github-pages-redirect/`), CI `.github/workflows/deploy.yml` chạy `typecheck → lint → test → build` (không E2E).
- **Bundle (build OFF, scratch):** `index` 445 KB (138,5 KB gz); chunk lazy: ToD 58,7 KB, Certificate 12,7 KB, Three prototype 585,7 KB (148,6 KB gz); CSS 176 KB (32,9 KB gz). Mã nguồn ≈ 31 k dòng, trong đó CSS ≈ 321 KB.

---

## 4. Kết quả theo nhóm

### A. Kiến trúc frontend
- **Tốt:** route/lazy rõ ràng (3 chunk lazy), dữ liệu tách khỏi UI, engine Ô ăn quan/Truth or Dare thuần TS có unit test, `publicUrl()` chuẩn hóa base path, cổng build OFF/DEMO/FULL kiểm chứng được.
- **Rủi ro:** CSS là điểm nóng (xem B). Danh sách route overlay/solid trong `App.tsx` là mã cứng theo pathname — dễ lệch khi thêm route (đã từng phải sửa khi gỡ trang giới thiệu). `OAnQuanV2Page` phụ thuộc selector `header` (TD-10, chưa kiểm lại trong audit này).
- Không phát hiện phụ thuộc vòng hoặc singleton bất thường qua quét tĩnh (không chạy công cụ đồ thị phụ thuộc).

### B. Chất lượng mã
- Kiểu: 0 `any`, 0 `@ts-ignore`, 4 `eslint-disable` (đều `react-hooks/exhaustive-deps` có lý do). 0 `console.log`, 0 TODO/FIXME trong mã. ESLint `src tests scripts vite.config.ts`: 0 lỗi, 0 cảnh báo.
- **`npm run lint` FAIL — nguyên nhân gốc (REPRODUCED):** `eslint.config.js:8` `ignores` liệt kê `dist/`, `dist-full/`, `tools/`, `brainroot-assets*/`, … nhưng **không** có các thư mục `*DesignKit*`; 51 lỗi `no-undef` toàn bộ nằm trong kit. Trong checkout sạch (CI) kit không tồn tại nên lint PASS → lỗi chỉ ở máy này (TD-01).
- **`tsconfig.json:18` `include: ["src"]`:** `tests/`, `scripts/`, `vite.config.ts` không được kiểm kiểu bởi `npm run build`/`typecheck` (xem TA-05).
- **Mã chết / orphan (EVIDENCED, quét tĩnh theo tên mô-đun):** `src/components/common/ProductStatusLabel.tsx`, `src/components/common/EmptyUnavailableState.tsx`, `src/features/oanquan/boardRenderer.ts`, `src/styles/oanquan3d-prototype.css` (không nơi nào import; prototype dùng `oanquan-standalone.css`), `src/utils/assetUrl.ts` (chỉ test dùng). CSS `.gp-detail-*`: 18 quy tắc (`green-play.css` ×17, `unified-world.css` ×1) và **không còn** `className` tương ứng trong `.tsx`.
- **Trùng CSS:** `truth-or-dare-v1.css` (2219 dòng, 186 selector gốc `.tod-*`) và `truth-or-dare-final.css` (1037 dòng, 97) có **63 selector trùng** — final ghi đè bằng thứ tự nạp. `!important`: 6 (oanquan-v2.css), 5 (base.css), 3+3+2+2 ở tệp khác — số lượng nhỏ.
- **Phụ thuộc:** `@types/three` nằm ở `dependencies`; `puppeteer` (devDependency nặng) chỉ phục vụ `scripts/capture.ts`; không có `engines`/`.nvmrc`; `tsx` thiếu (TA-04). `npm outdated` (chỉ đọc): vite 7.3.8→8.4.1, `@vitejs/plugin-react` 5.2→6.3, typescript 5.9→7.0 (bản lớn — **không tự nâng**); patch/minor: eslint 10.15→10.16, playwright 1.65.1→1.65.2, react-router-dom 7.18.6→7.18.7, `@types/react`, `globals`, `@axe-core/playwright`.
- **Git:** 26 tệp có cảnh báo LF↔CRLF khi Git chạm vào, không có `.gitattributes` → nguy cơ diff nhiễu.
- **`.gitignore` phạm vi:** bảo vệ `internal-data/`, `dist-full/`, `.env*`; còn **kit chỉ được loại bằng `.git/info/exclude` (cục bộ, không theo repo)**; `brainroot-assets*/`, `tools/`, `tsconfig.tsbuildinfo` đang `??` (có thể bị `git add` nhầm).

### C. Hiệu năng
**Nhãn nguồn dữ liệu (quan trọng):** (1) *Build local* = bản build OFF scratch, máy chủ tĩnh localhost có gzip, không throttle, 1440×900, Chromium/Playwright; (2) *Production live* = `brainroot-55i.pages.dev` (bản **cũ** `702ff636`, FULL) đo từ máy này; (3) dev server không dùng để kết luận hiệu năng. Mọi số là một lần đo, không phải trung vị; không thay thế Lighthouse/RUM.

| Route | Build local: FCP / LCP (phần tử) / CLS / tổng truyền tải | Live (cũ): FCP / LCP / CLS / tổng |
|---|---|---|
| `/` | **3212 / 3240 ms** (`rootie.webp`) / 0,0021 / 2,14 MB (ảnh 1,97 MB) | 764 / 984 / 0,0021 / 1,77 MB |
| `/games` | 224 / 236 / 0,0025 / 1,15 MB | 520 / 612 / 0,0019 / 1,05 MB |
| `/games/fact-act/play` | 224 / 548 / **0,0597** / 1,22 MB | 484 / 1116 / 0,0274 / 0,78 MB |
| `/quest` | 292 / 324 / 0,0025 / 2,26 MB | 836 / 836 (h1 cũ) / 0,0015 / 0,66 MB |
| `/learn` | 248 / 272 / 0,0021 / 1,12 MB | 968 / 968 (h1 cũ) / 0,0014 / 0,66 MB |
| `/connect` | 332 / 372 / 0,0029 / 1,19 MB | 588 / 588 (h1 cũ) / 0,0012 / 0,66 MB |
| `/about` | 248 / 248 (h1) / 0,0021 / **3,44 MB** (21 ảnh) | 640 / 864 / 0,0014 / 1,69 MB (45 ảnh, 0 lazy) |

- **Đọc kết quả:** CLS tất cả < 0,1 (tốt); ToD 0,0597 là cao nhất (TA-11). Trang chủ build local nguội 3,2 s là **bất thường so với route khác (≈0,25–0,55 s)** — chưa xác minh nguyên nhân (giả thuyết: lần tải đầu phải chờ stylesheet Google Fonts render-blocking + DNS nguội; cần đo lại có/không có mạng tới `fonts.googleapis.com`). Live ở cột phải là bản cũ nên **không** so sánh trực tiếp với bản mới.
- **JS ban đầu:** 140 KB gz (index). Three.js (148 KB gz) chỉ tải khi vào `/?preview=oanquan3d` → ảnh hưởng thật tới người dùng thường: **không** (TD-15 mức thấp).
- **Ảnh:** 149 tệp raster = 20,5 MB (30 PNG = 8,5 MB, trong đó phần lớn là `public/screenshots-16-9`: 6,1 MB/10 PNG); 5 tệp > 500 KB (`about-v5/map/world-diorama.webp` 622 KB, `green-connect/.../green-village.webp` 514 KB, …). `/about` nặng nhất (3,4 MB). Có `fetchPriority="high"` cho hero (3 nơi), `loading="lazy"` 12/107 `<img>`, 74/107 `<img>` chưa có `width/height` (rủi ro CLS — OPTIMIZATION).
- **Phông:** Be Vietnam Pro + Patrick Hand tải từ Google Fonts (`index.html:17-21`, `display=swap`) — không self-host (TA-10).
- **Cache/nén:** tài nguyên có hash dưới `assets/`; header cache production của bản mới chưa kiểm (Cloudflare Pages mặc định). Không có `_headers`.
- **Animation:** chưa đo chi phí (TD-14); `longtask` quan sát được: 1 tác vụ 56–82 ms trên `/` build local và `/about` live — không đáng kể.

### D. Bảo mật & cô lập dữ liệu
- **Secrets:** quét `git grep` mẫu key/secret/token trong mã tracked: không có; `.env.example` chỉ có placeholder; biến công bố FULL (`OQV2_PUBLICATION_APPROVAL`, `OQV2_DECK_FILE`) không có tiền tố `VITE_` nên không vào mã.
- **XSS:** 0 `dangerouslySetInnerHTML`/`eval`/`new Function`/`document.write`; 1 `innerHTML = ''` (xóa container three.js, an toàn). `shared.tsx:61` render `<b>` trong i18n bằng cách tách chuỗi, không dùng innerHTML.
- **Yêu cầu bên ngoài:** chỉ Google Fonts; các URL còn lại trong mã là liên kết `<a>` tới nguồn (UNEP, World Bank, USTH, ULIS, Thế Hệ Xanh, GreenHub…). Không có analytics, không `fetch` API ngoài.
- **Header production (đo live):** không CSP, không `X-Frame-Options`/`frame-ancestors`, không `X-Content-Type-Options`/`Referrer-Policy` do repo đặt; repo không có `_headers`/`_redirects` (TA-08).
- **Phụ thuộc:** `npm audit --omit=dev` = **0**; `npm audit` đầy đủ = 1 critical `cross-spawn` 7.0.0–7.0.6 (GHSA-ghv9-86vm-4v8m, command injection trên Windows khi spawn batch) — chuỗi `eslint@10.15.0 → cross-spawn@7.0.6`, **chỉ dev-tool**, không vào bundle (TA-09). Không chạy `npm audit fix`.
- **Quyền riêng tư/localStorage:** khóa `brainroot.locale.v1`, `brainroot.learnProgress.v1`, bảng Quest, `oq2-sound`, tốc độ Ô ăn quan. Không PII ngoài ghi chú tùy chọn của Quest (văn bản người dùng nhập, ở lại trình duyệt); chứng nhận Explorer không lưu/không upload (`certificatePolicy.ts`, `certificateRenderer.ts`). Cần thông báo quyền riêng tư nếu đội muốn công bố rõ (PO-DECISION).
- **Cô lập OFF/DEMO/FULL:** build OFF/DEMO: `check-oqv2-isolation` PASS; không có PDF/ZIP/dữ liệu thẻ trong `public/`. FULL **NOT RUN**. Rủi ro còn lại: `public/assets/**/asset-manifest.json` (3 tệp) công khai (TA-14), `public/screenshots-16-9` chứa ảnh chụp các trang đã gỡ (TA-07), 20 ảnh mặt thẻ ToD (796 KB) cắt từ PDF gốc là **nội dung công khai có chủ đích** nhưng quyền artwork chưa chốt (OQ-22/TD-16).
- **Feature flag:** `OQV2` mặc định OFF; FULL chỉ chạy được khi có biến phê duyệt — không fallback sang DEMO. Cờ/minify **không** phải biện pháp bảo mật (đã ghi trong `.env.example` và playbook): dữ liệu FULL nằm trong mã gửi trình duyệt.

### E. Accessibility
**Desktop-baseline (đã xác minh):** `html lang` đồng bộ với VI/EN (`I18nContext.tsx:91`); skip-link (`App.tsx:42`); `main#main-content` có `tabIndex=-1` và được focus khi đổi route (`RouteScrollAndFocus`); `nav` có `aria-label`; `:focus-visible` toàn cục (`base.css:36`); 6 `role="dialog"` đều `aria-modal`; focus trap + trả focus (`useModalFocus`, `<dialog>` native ở Connect, `inert` ở GameScreen); popover Brainie đóng bằng Esc, trả focus; `aria-live` cho kết quả vòng quay/trạng thái; progressbar có nhãn; `prefers-reduced-motion` xử lý ở 14 tệp CSS và 8 tệp TS/TSX; 107/107 `<img>` có `alt`; axe chạy trong 69 E2E (không lỗi nghiêm trọng).
**Khoảng trống (xem TA-12):** chưa kiểm screen reader thực; axe chỉ chạy trên trạng thái có trong E2E; chưa đo tương phản thủ công trên mọi bề mặt có ảnh nền; chưa kiểm zoom 200–400% (Desktop-only đặt tối thiểu 1280 px, cuộn ngang được phép); 10 quy tắc `outline: none` (đều trên phần tử `tabindex=-1`/heading đích focus lập trình — chấp nhận được, cần xác nhận không rơi vào phần tử tương tác).
**Giai đoạn Responsive (tách riêng):** mục tiêu chạm < 24 px (1–4 phần tử/trang ở 390/768), hộp tìm kiếm Connect tràn — xem H.

### F. SEO
- `index.html`: `lang="vi"`, `title`, `description`, `og:title`, `og:description` **tĩnh**; tiêu đề theo route do `RouteScrollAndFocus` đặt lúc chạy (`routeNavigation.ts`, đủ VI/EN cho 7 route + `/screenshots`); `description` đổi theo ngôn ngữ (`I18nContext.tsx:95-99`).
- **Thiếu (EVIDENCED):** `robots.txt`, `sitemap.xml`, `<link rel="canonical">`, `og:image`, `og:url`, `og:type`, `twitter:*`, `hreflang` (VI/EN dùng chung URL, chọn bằng localStorage → công cụ tìm kiếm chỉ thấy VI), favicon/`apple-touch-icon` chưa kiểm.
- **404:** React có `NotFoundPage` nhưng host trả **200** cho route lạ và cho `/robots.txt`, `/sitemap.xml` (soft-404; do SPA fallback Cloudflare vì cố ý xóa `404.html`). Redirect `/games/fact-act` → `/games/fact-act/play` là phía client, **không phải HTTP 301** (đã ghi nhận ở BR-T046/playbook).
- SPA indexability: nội dung do JS dựng; không prerender — chấp nhận được cho dự án giáo dục/hackathon nhưng giảm khả năng chia sẻ và snippet (PO-DECISION về mức đầu tư).

### G. Kiểm thử & QA
- Unit `tests/*.test.ts`: 134 (grep khớp 134 chạy), 19 tệp trong `tests/`; E2E 69 test/6 tệp (`about` 14, `green-connect` 15, `green-learn` 17, `home` 11, `routing-redirect` 4 mới, `truth-or-dare` 8 nhóm tham số lớn). Không có công cụ coverage (`c8`/`nyc` hay `--experimental-test-coverage` chưa dùng) → độ phủ **không đo được ở trạng thái hiện tại**.
- E2E chạy tuần tự, mỗi tệp một Vite dev server (cổng cố định) → ≈ 35–40 phút; ToD có nhóm 320 tổ hợp/20 thẻ từng timeout 20 s khi máy tải (TD-03; chạy lại PASS).
- CI: `typecheck`, `lint`, `test`, `build` — không E2E, không axe, không `check:oqv2-isolation` (TD-04).
- **Khoảng trống đã biết:** Full E2E sau redirect chưa chạy lại (mới 86/86 tập bị ảnh hưởng); bảng quay 15 vị trí: **unit test động cơ phủ đủ 15 vị trí** (`tests/truth-or-dare-v1.test.ts:122-…`), nhưng **UI chưa phủ đủ 15 vị trí** (chưa kiểm trực quan từng góc dừng ở tầng giao diện); LCP/CLS luồng ToD chưa đo; axe chưa phủ mọi trạng thái; không thiết bị thật; chuỗi/tên test còn gắn nhãn lịch sử.
- 1 unit test bị skip trong môi trường thiếu bộ thẻ (ghi nhận ở lịch sử `BR-T047`) — bản local có bộ thẻ nên chạy đủ.

### H. Mức sẵn sàng Responsive (chỉ đánh giá; Desktop-only vẫn là chế độ hiện hành)
Phương pháp: dev server `VITE_LAYOUT_MODE=responsive VITE_OQV2_MODE=demo` ở cổng riêng 5199 (đã dừng), Chromium 390×844 và 768×1024, đo `scrollWidth` + ảnh chụp tạm trong scratchpad. **Không** sửa mã.

| Module | 390×844 | 768×1024 | Ghi chú |
|---|---|---|---|
| Homepage | không tràn ngang; có phần tử cảnh vượt khung (trang trí) | OK | `scene`/`scene__layer` ra ngoài viewport |
| Green Play (`/games`) | OK (1 mục tiêu chạm nhỏ) | OK | |
| Truth or Dare | **Hỏng bố cục về mặt hình ảnh:** bộ bài/thẻ tràn khỏi khung, panel bị che (đã xem ảnh chụp) | OK về `scrollWidth` | `tod-slot--center`, `tod-deck-*` vượt viewport |
| Ô ăn quan xanh | không tràn | OK | |
| Green Quest | không tràn (lá trang trí vượt khung) | tương tự | |
| Certificate | chưa chụp riêng (mở bằng dialog) | chưa chụp | NOT RUN |
| Green Learn | OK (3 mục tiêu chạm nhỏ) | OK | |
| Green Connect | **Tràn ngang 48 px** (`gc-controls`, `gc-search`); ảnh chụp: tiêu đề chồng nhau, chip lọc cắt | OK | **REPRODUCED** |
| About | OK | OK | |
| Header/Footer | header gọn (logo + VI/EN + menu) hiển thị đúng | OK | footer chưa chụp riêng |

→ Mã responsive **tồn tại nhưng chưa ổn định**; ToD và Connect cần việc thực ở giai đoạn Responsive (TA-13). Đây **không** phải lỗi của baseline desktop.

### I. Triển khai
- **Cloudflare Pages (production):** FULL thủ công bằng `npm run build:full` → `check-oqv2-isolation --full` → `wrangler pages deploy dist-full --project-name brainroot --branch main`; auto production deployments tắt; Git build (preview) chạy `rm -f dist/404.html` trong build command của dashboard (không phải trong repo — `vite.config.ts:95` ghi rõ cố ý không xóa). Rollback bằng Pages → Deployments → Rollback (ID ghi trong playbook).
- **GitHub Pages:** Redirect Gateway (`github-pages-redirect/{index,404}.html`) → Cloudflare, giữ path/query/hash; đây là chuyển hướng phía client.
- **Base path:** `/brainroot-2.0/` mặc định, `/` khi `CF_PAGES=1` hoặc `VITE_BASE_PATH`; hero preload trong `index.html:23-27` đã được bản build ghi lại base (đã xác minh trên build OFF).
- **Điểm yếu:** quy trình phát hành thủ công, phụ thuộc máy có bộ thẻ + phiên Wrangler (đã gây BLOCKED ở BR-T047); cấu hình xóa `404.html` nằm ngoài repo (dễ lệch nếu đổi project); không smoke test tự động sau deploy.

### J. Nội dung/quản trị còn treo (ghi nhận, **không** quyết định thay PO/đội)
Quyền sử dụng artwork và pose mascot/logo (OQ-22/TD-16); ảnh Green Connect chưa có credit/nguồn (TD-17); bộ thẻ ToD (lớp chữ ẩn "SOPHIA", hai mặt thẻ khác bố trí vật lý trong luật, luật "không chọn Truth hai lượt liên tiếp" chưa được đội phê duyệt — OQ-23/TD-18); nguồn số liệu giáo dục ở Learn/Connect/About cần rà trước mỗi lần phát hành; kênh liên hệ chính thức chưa có (TD-19); thông tin thương hiệu chưa xác nhận; điền `[PO ĐIỀN]` trong `docs/HACKATHON_BASELINE.md` và đóng băng baseline + tag (trước 14:00 19/12/2026 theo handoff).

---

## 5. Kiểm chứng 21 mục TD hiện có

| ID | Kết quả audit | Ghi chú / bằng chứng |
|---|---|---|
| TD-01 | **XÁC NHẬN** (REPRODUCED) | Nguyên nhân gốc: `eslint.config.js:8` thiếu ignore kit; lint trong checkout sạch PASS (kit không tồn tại ở CI). Chỉ lỗi cục bộ. |
| TD-02 | **XÁC NHẬN** | 8 kit ignored (7 chỉ trong `.git/info/exclude`); `tools/…`, `brainroot-assets*/`, `tsconfig.tsbuildinfo` đang `??`. |
| TD-03 | **MỘT PHẦN** | Không chạy lại E2E đầy đủ; cấu trúc (1 server/tệp, tuần tự) khớp mô tả; không có bằng chứng flaky do mã. |
| TD-04 | **XÁC NHẬN** | `.github/workflows/deploy.yml`: không E2E/axe/isolation. |
| TD-05 | **XÁC NHẬN** (vắng bằng chứng) | Không có kiểm thử thiết bị thật trong repo. |
| TD-06 | **MỘT PHẦN** | CSS `.gp-detail-*` mồ côi đã xác minh; `getFactActDetailCopy` (3 tham chiếu), `GREEN_PLAY_PRODUCTS` (15) vẫn còn được tham chiếu → cần phân tích từng ký hiệu khi dọn. Orphan mới: xem TA-12. |
| TD-07 | **XÁC NHẬN** (định lượng) | 63/97 selector gốc của `truth-or-dare-final.css` trùng với `v1.css`. |
| TD-08 | **MỘT PHẦN** | Mỗi chuỗi còn 2–5 tham chiếu (một số là test) → chưa thể coi là chết hoàn toàn. |
| TD-09 | **XÁC NHẬN + MỞ RỘNG** | Đo thực ở 390/768: xem H và TA-13. |
| TD-10 | **CHƯA XÁC MINH** | Không đọc lại mã `OAnQuanV2Page` trong lượt này. |
| TD-11 | **XÁC NHẬN + ĐO** | 20,5 MB raster/149 tệp, trang `/about` 3,4 MB; chưa có ngân sách → TA-06. |
| TD-12 | **CHƯA XÁC MINH LẠI** | Không đo lại kích thước ảnh mặt thẻ (20 tệp, 796 KB tổng). |
| TD-13 | **CHƯA XÁC MINH** | Không kiểm phông "?" của SVG vòng quay. |
| TD-14 | **XÁC NHẬN** (vắng bằng chứng) | Không có video/đo animation. |
| TD-15 | **XÁC NHẬN, hạ mức thực tế** | Chunk 585,7 KB chỉ tải ở `/?preview=oanquan3d`; initial JS 138,5 KB gz. |
| TD-16 | **XÁC NHẬN** (PO-DECISION) | OQ-22. |
| TD-17 | **XÁC NHẬN** | `vite.config.ts:48-59` plugin `apply: 'serve'`; bản build không chứa ảnh Connect review (đã kiểm `*connect-review*`). |
| TD-18 | **XÁC NHẬN** (PO-DECISION) | OQ-23. |
| TD-19 | **XÁC NHẬN** | Đã được PO chốt giữ nguyên 30/11. |
| TD-20 | **XÁC NHẬN** | Tài liệu lịch sử giữ có chủ đích. |
| TD-21 | **XÁC NHẬN** | `docs/HACKATHON_BASELINE.md` vẫn ` M`. |

**Mục TD cần nâng/hạ mức theo bằng chứng:** TD-15 nên hạ xuống L (đã L); TD-01 có thể ghi rõ "chỉ máy local"; TD-02 nên nâng liên kết với TA-01 (rủi ro `git add` nhầm khi checkpoint).

---

## 6. Phát hiện mới (TA-xx)

> Cột "Xác minh": R=REPRODUCED, E=EVIDENCED, O=OPTIMIZATION, H=HYPOTHESIS, P=PO-DECISION. Độ phức tạp S/M/L.

### P0
**TA-01 — Không có checkpoint cho toàn bộ BR-T048 (E)**
- *Bằng chứng:* `git status`: 63 M + 18 D + 2 staged-D + 245 `??`. Ví dụ `??`: `src/features/connect/`, `src/features/quest/certificate/`, `src/features/learn/*` (6 tệp), `src/features/about/About{Opening,Transformation,World,Workshop,Ending}.tsx`, `src/styles/{green-quest,green-learn,green-connect,about-world}.css`, `public/assets/{green-quest,green-learn,about-v5,home,green-connect,green-play/br-t048}`, `tests/green-{connect,learn-redesign,explorer-certificate}.test.ts`. `origin/main` chỉ có phiên bản cũ của các trang này (`src/pages/GreenConnectPage.tsx` dùng `DestinationIllustration`).
- *Tác động:* mất công việc nếu hỏng ổ đĩa/OneDrive xung đột/`git clean`/checkout nhầm; HEAD không chứa mã mà App hiện tại cần (khả năng build HEAD độc lập: **NOT RUN**). Repo nằm trong OneDrive làm tăng rủi ro tệp khóa/đồng bộ (TA-19).
- *Khắc phục:* thực hiện "Đề xuất checkpoint" mục 2 sau khi PO duyệt.
- *Tiêu chí:* nhánh checkpoint chứa mọi tệp `src/tests/scripts/public/docs` của BR-T048; `git diff --cached --name-only` không có đường dẫn cấm; bản sao ngoài OneDrive tồn tại; `git status` trên nhánh sạch ngoài tệp cố ý bỏ.
- *Phụ thuộc:* quyết định PO (commit cục bộ), xử lý 2 mục staged + `HACKATHON_BASELINE`. *Độ phức tạp:* S (đề xuất) / M (phân nhóm commit).

**TA-02 — Baseline mới chưa từng lên production/QA FULL (E, release blocker)**
- *Bằng chứng:* live `/quest`, `/learn`, `/connect` có đúng 5 request và `h1.gp-detail-hero__title` (mẫu trang cũ); `docs/RELEASE_PLAYBOOK.md §6.0` ghi production từ `main` `64d750e`.
- *Tác động:* mọi cam kết "đã hoàn thiện" chỉ đúng ở local; phát hành cần build FULL, isolation `--full`, QA production, ghi ID deployment/rollback.
- *Khắc phục:* sau TA-01 + PO duyệt: PR → merge → FULL theo playbook §6.1; không thuộc audit này.
- *Tiêu chí:* production QA PASS 11 route, 0 lỗi console, rollback ID ghi lại.
- *Phụ thuộc:* TA-01, OQ-22/OQ-23, TD-16/17. *Độ phức tạp:* M.

### P1
**TA-03 — SEO/chia sẻ liên kết thiếu thành phần cơ bản (E)** — thiếu `robots.txt`, `sitemap.xml`, canonical, `og:image/og:url/og:type`, `twitter:*`; OG tĩnh một bộ cho mọi route; route lạ/`robots.txt` trả 200 HTML. *Tác động:* xem trước liên kết nghèo (đáng kể với hackathon/mạng xã hội), khó index đúng. *Khắc phục:* thêm `public/robots.txt`, `public/sitemap.xml` (đúng base Cloudflare), canonical/OG theo route (cập nhật cùng `RouteScrollAndFocus`), 1 ảnh OG thuộc bộ ảnh đã được duyệt (không tạo artwork mới); cân nhắc `_redirects` cho 301 và `noindex` ở NotFound. *Tiêu chí:* `/robots.txt` & `/sitemap.xml` trả đúng nội dung; kiểm bằng validator xem trước liên kết. *Phụ thuộc:* PO chọn ảnh OG (OQ-22). *S–M.*

**TA-04 — `tsx` không được pin trong dependencies (E)** — `package.json` `test`/`test:e2e` dùng `npx --yes tsx`; `package-lock.json` không có `node_modules/tsx`. *Tác động:* mỗi lần chạy có thể tải phiên bản khác từ npm (không tái lập, rủi ro supply-chain, hỏng khi offline/CI có firewall). *Khắc phục:* thêm `tsx` vào `devDependencies` + lockfile (cần PO duyệt thay đổi phụ thuộc) và đổi script thành `tsx --test …`. *Tiêu chí:* `npm ci && npm test` chạy không truy cập `npx --yes`. *S.*

**TA-06 — Chưa có ngân sách hiệu năng + lần đo lạnh trang chủ bất thường (E + H)** — xem C. *Khắc phục:* đo lại có throttle (4× CPU, 4G) trên bản build cho 7 route + luồng ToD; đặt ngân sách (ví dụ JS ban đầu ≤ 150 KB gz, tổng ảnh/route, LCP ≤ 2,5 s p75); xác minh/loại giả thuyết Google Fonts; cân nhắc `preload` phông hoặc self-host (liên quan TA-10). *Tiêu chí:* báo cáo đo có trung vị ≥5 lần, ngân sách được ghi vào `docs/QUALITY_AND_TESTING.md`. *M.*

### P2
**TA-05 — `tests/`, `scripts/`, `vite.config.ts` không được type-check (E)** — `tsconfig.json:18 include: ["src"]`; `scripts/capture.ts` còn bị ESLint bỏ qua (`eslint.config.js:8`). *Khắc phục:* thêm `tsconfig.node.json`/`tsconfig.test.json` và script `typecheck:all`; sửa lỗi kiểu nếu có (số lỗi chưa biết — NOT RUN). *S–M.*

**TA-07 — `public/screenshots-16-9` (10 PNG, 6,1 MB) và route `/screenshots` được phát hành, gồm ảnh các trang đã gỡ (E, P)** — ví dụ `03-fact-act-detail-16-9.png`, `05-o-an-quan-detail-16-9.png`; kiểm bằng build OFF. *Tác động:* tăng dung lượng deploy, thông tin cũ/lỗi thời, có thể lộ nội dung chưa duyệt. *Khắc phục (sau quyết định PO):* giữ + cập nhật hoặc bỏ khỏi `public/`/route; không tự xóa. *S.*

**TA-08 — Không có security headers/CSP, không `_headers`/`_redirects` (E)** — đo live. *Tác động:* thấp (site tĩnh, không auth/PII) nhưng thiếu `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. *Khắc phục:* `public/_headers` với bộ tối thiểu; CSP cần tính Google Fonts và `blob:`/`data:` của chứng nhận; thử ở preview trước. Nên cùng thêm `.gitignore` cho kit/`brainroot-assets*/`/`tools/`/`tsbuildinfo` (TD-02). *M.*

**TA-09 — `npm audit`: 1 critical `cross-spawn` (dev-only) (E)** — chuỗi `eslint@10.15.0`; `--omit=dev` = 0. *Khắc phục:* cập nhật lockfile (`eslint` 10.16 hoặc `overrides`) sau PO duyệt; không tự `npm audit fix`. *Tiêu chí:* `npm audit` 0 critical, tsc/lint/test PASS. *S.*

**TA-10 — Phụ thuộc Google Fonts bên ngoài (E, P)** — `index.html:17-21`: render-blocking, gửi IP người dùng tới Google, phụ thuộc mạng. *Khắc phục:* self-host Be Vietnam Pro/Patrick Hand (kiểm giấy phép OFL, tập con Vietnamese) hoặc giữ nguyên nếu PO chấp nhận. *M.*

**TA-11 — CLS 0,0597 ở màn Truth or Dare vào trang (R, một lần đo)** — LCP là `card_back_original.webp` (`.tod-mini-card__art`); 74/107 `<img>` không có `width/height`. *Khắc phục:* đặt kích thước/`aspect-ratio` cho ảnh thẻ; đo lại. *Tiêu chí:* CLS < 0,02 ở 4 độ phân giải desktop. *S.*

**TA-12 — Khoảng trống kiểm thử a11y (E)** — chưa có screen reader, zoom 200–400%, tương phản thủ công, axe ở mọi trạng thái (dialog, rulebook, popover mở); `outline:none` trên 10 selector cần xác nhận không áp cho phần tử tương tác. *Khắc phục:* checklist thủ công + mở rộng axe E2E. *M.*

**TA-14 — `asset-manifest.json` ×3 trong `public/` (E)** — `public/assets/{green-play,hero-v4}/…` phát hành công khai; chứa đường dẫn/thông tin sản xuất. Thấp. *Khắc phục:* di chuyển ra ngoài `public/` nếu không cần (kiểm tra nơi tiêu thụ trước). *S.*

**TA-19 — Repo nằm trong OneDrive (E)** — đường dẫn `…\OneDrive\Documents\brainroot-2.0`; `node_modules` + `.git` + dữ liệu mật đồng bộ lên cloud cá nhân; nguy cơ xung đột khóa tệp/đồng bộ giữa chừng (HYPOTHESIS về sự cố, EVIDENCED về vị trí). *Khắc phục:* PO cân nhắc đưa repo ra ngoài OneDrive hoặc loại `node_modules`/`internal-data`/`dist*` khỏi đồng bộ. *S (quyết định) / M.*

### P3
**TA-13 — Responsive chưa sẵn sàng (R, giai đoạn Responsive)** — Connect tràn ngang 48 px @390 (`gc-controls`, `gc-search`); ToD @390 bộ bài/thẻ vượt khung; mục tiêu chạm < 24 px ở 5 route. Không xử lý trong Technical Polish desktop; gộp vào kế hoạch Responsive khi PO bật. *L.*

**TA-15 — Orphan/mã chết mới (E)** — `ProductStatusLabel.tsx`, `EmptyUnavailableState.tsx`, `boardRenderer.ts`, `oanquan3d-prototype.css` (6 KB), `assetUrl.ts` (test-only), 18 quy tắc `.gp-detail-*`. Mở rộng TD-06. *Tiêu chí dọn:* xác nhận bằng đồ thị build (không chỉ grep), build + test PASS, không đổi ảnh chụp desktop. *S.*

**TA-16 — Hygiene phụ thuộc/công cụ (E/O)** — `@types/three` ở `dependencies`; `puppeteer` chỉ cho `capture.ts`; không `engines`/`.nvmrc`; bản lớn có sẵn (vite 8, plugin-react 6, TS 7) — **không nâng tự động**, lập kế hoạch riêng. *S–M.*

**TA-17 — LF/CRLF lẫn lộn (E)** *(đính chính P-1: repo **đã có** `.gitattributes` = `* text=auto`; ghi "không có" ở bản audit là sai. Nguyên nhân thật: `text=auto` + `core.autocrlf=true` làm checkout Windows ghi SVG bằng CRLF → sai hash. Xử lý ở P-1, xem `P1_ENGINEERING_FOUNDATION_REPORT.md`.)* — 26 tệp cảnh báo khi Git chạm; nguy cơ diff nhiễu khi checkpoint. *Khắc phục:* `.gitattributes` thống nhất (cần PO duyệt, đừng renormalize khi chưa checkpoint). *S.*

**TA-18 — Playwright browsers/E2E ngoài CI (E)** — hợp nhất với TD-04; đề xuất CI nhẹ: smoke + axe 3 route + `check:oqv2-isolation` trên build OFF/DEMO. *M.*

> Ghi chú: số `TA-xx` không liên tục là có chủ ý (nhóm theo mức); không trùng `TD-01…TD-21`.

---

## 7. Evidence — đường dẫn/dòng chính

| Chủ đề | Tham chiếu |
|---|---|
| ESLint ignores thiếu kit | `eslint.config.js:8` |
| tsconfig chỉ `src` | `tsconfig.json:13-18` |
| Script test dùng `npx --yes tsx` | `package.json` (`test`, `test:e2e`) |
| CI không E2E | `.github/workflows/deploy.yml` (steps `typecheck/lint/test/build`) |
| Routes + redirect | `src/App.tsx:49-75` |
| Skip-link, main | `src/App.tsx:42,48` |
| `lang`/description theo locale | `src/i18n/I18nContext.tsx:91-99` |
| Tiêu đề theo route | `src/utils/routeNavigation.ts:4-47` |
| OG/preload/phông tĩnh | `index.html:8-27` |
| Plugin ảnh Connect dev-only | `vite.config.ts:48-59` |
| Xóa `404.html` (FULL/Cloudflare) | `scripts/build-full.mjs:42-43`; lý do không xóa trong Vite: `vite.config.ts:95` |
| Wheel 15 vị trí (unit) | `tests/truth-or-dare-v1.test.ts:82,120-124,236` |
| Modal focus/Esc | `src/features/truthOrDare/useModalFocus.ts`, `HardcoverRulebookModal.tsx:51,119`, `GreenPenaltyWheelModal.tsx:43-56`, `BrainieFaqPopover.tsx:37-39`, `CommunityModal.tsx:27,58` |
| Số liệu bundle/ảnh/đo hiệu năng | build OFF/DEMO tại scratchpad phiên (`…\scratchpad\build-off`, `build-demo`), script đo `perf.mjs`/`resp.mjs` cùng thư mục |
| `npm audit`/`outdated` | chạy chỉ đọc trong phiên này |

---

## 8. Phân loại mức độ

| Mức | Mục |
|---|---|
| **P0** (blocker phát hành/rủi ro nghiêm trọng) | TA-01, TA-02 |
| **P1** (trước Final QA) | TA-03, TA-04, TA-06 |
| **P2** (chất lượng/bảo trì) | TA-05, TA-07, TA-08, TA-09, TA-10, TA-11, TA-12, TA-14, TA-19; TD-01, TD-02, TD-04, TD-07, TD-11 |
| **P3** (hoãn được) | TA-13, TA-15, TA-16, TA-17, TA-18; TD-03, TD-05, TD-06, TD-08…TD-10, TD-12…TD-15, TD-20, TD-21 |
| **PO/đội quyết định (không phải việc kỹ thuật)** | TD-16, TD-17, TD-18, TD-19, TA-07 (giữ/bỏ), TA-10 (self-host), TA-19 (vị trí repo), mức đầu tư SEO/prerender |

Không coi mọi thứ là nghiêm trọng: **không có lỗ hổng khai thác được trong bundle phát hành**, không lộ secret, không lộ dữ liệu thẻ trong build OFF/DEMO; rủi ro cao nhất là vận hành (mất công việc, chưa phát hành).

---

## 9. Phụ thuộc giữa các việc

```
TA-01 (checkpoint, cần PO) ──► mọi Polish có commit ──► TA-02 (PR/merge/FULL/QA)
TA-02 ◄── OQ-22/OQ-23, TD-16/17 (PO/đội)  ◄── TA-03 (ảnh OG phải thuộc bộ asset đã duyệt)
TA-04 (tsx pin) ──► TA-18 (CI E2E) ; TA-05 (type-check tests) ──► TA-15 (dọn mã chết an toàn)
TA-06 (đo/ngân sách) ──► TA-10 (self-host phông), TA-11 (CLS), ngân sách ảnh (TD-11/TD-12)
TA-08 (headers/CSP) ◄── TA-10 (nguồn phông quyết định CSP)
TD-07 (hợp nhất CSS ToD) ──► phải chạy lại ảnh chụp 4 độ phân giải desktop + E2E ToD
Responsive (TA-13, TD-09) ──► PO bật VITE_LAYOUT_MODE; độc lập với Polish
```

---

## 10. Kế hoạch Technical Polish đề xuất (chờ PO duyệt, theo mức độ + phụ thuộc)

| Giai đoạn | Nội dung | Điều kiện/cổng |
|---|---|---|
| **P-0 Bảo toàn** | TA-01 checkpoint (bản sao ngoài OneDrive → nhánh checkpoint → bundle), TD-02/TA-17 chốt `.gitignore`/`.gitattributes` | PO duyệt commit cục bộ; chưa push |
| **P-1 Hạ tầng kiểm chứng** | TA-04 (pin `tsx`), TD-01 (ignore kit trong ESLint), TA-05 (type-check test/script), TA-09 (lockfile `eslint`), mở rộng CI nhẹ (TA-18/TD-04) | PO duyệt thay đổi phụ thuộc |
| **P-2 Sẵn sàng phát hành** | TA-03 (SEO/OG/robots/sitemap), TA-08 (`_headers`), TA-07/TA-14 (quyết định tệp công khai thừa), chạy lại Full E2E | TA-01 xong; PO chọn ảnh OG |
| **P-3 Hiệu năng** | TA-06 đo có throttle + ngân sách, TA-11 CLS ToD, TA-10 phông (nếu PO đồng ý), ngân sách ảnh (TD-11/12) | sau P-2 |
| **P-4 Dọn mã** | TA-15/TD-06/TD-08, hợp nhất CSS TD-07 (cuối cùng, rủi ro hồi quy thị giác cao) | có ảnh chụp baseline trước/sau + E2E |
| **P-5 A11y & kiểm thử** | TA-12, bảng quay 15 vị trí ở tầng UI, ổn định timeout (TD-03), Full E2E đầy đủ | sau P-4 |
| **P-6 Phát hành** | TA-02: PR → merge → FULL + isolation `--full` + QA production + ghi rollback | PO cho phép; có bộ thẻ + Wrangler |
| **Giai đoạn riêng** | Responsive (TA-13/TD-09) | chỉ khi PO yêu cầu |

Mỗi giai đoạn: giữ Desktop Baseline (ảnh chụp 1280×720/1366×768/1440×900/1920×1080 trước–sau), tsc + eslint + `npm test` + E2E liên quan, không đổi logic game, không tạo artwork.

---

## 11. Release blockers

1. **TA-01** — chưa có commit/branch chứa thiết kế (không thể review/PR/merge).
2. **TA-02** — chưa build FULL + QA production cho baseline mới.
3. **TD-16/TD-17 (OQ-22)** — quyền artwork/ảnh Connect chưa chốt (PO/đội).
4. **OQ-23/TD-18** — nội dung ToD (SOPHIA, bố cục mặt thẻ, luật Truth liên tiếp) chưa được đội phê duyệt.
5. `docs/HACKATHON_BASELINE.md` còn `[PO ĐIỀN]` + tag baseline chưa tạo.
Không phải blocker: SEO/headers/hiệu năng (P1–P2 nhưng nên làm trước Final QA), dọn mã, Responsive.

---

## 12. PO decisions needed

1. Cho phép tạo **checkpoint** (nhánh `checkpoint/br-t048-desktop-baseline`, commit cục bộ, danh sách đường dẫn tường minh, chưa push)? Có xử lý 2 mục staged và `HACKATHON_BASELINE.md` cùng đợt hay tách riêng?
2. Vị trí repo: giữ trong OneDrive hay chuyển ra ngoài / loại thư mục nặng-mật khỏi đồng bộ?
3. `public/screenshots-16-9` + route `/screenshots`: giữ (cập nhật) hay bỏ khỏi bản phát hành?
4. Phông: giữ Google Fonts hay self-host (cần xác nhận giấy phép/phạm vi)?
5. Ảnh Open Graph: dùng ảnh nào đã được duyệt? Mức đầu tư SEO (prerender/hreflang VI-EN)?
6. Cho phép thay đổi phụ thuộc: pin `tsx` và cập nhật lockfile `eslint` (không nâng bản lớn)?
7. Cho phép CI chạy tập con E2E/axe/isolation (ảnh hưởng thời gian CI)?
8. Quyết định nội dung/pháp lý còn treo (OQ-22, OQ-23, kênh liên hệ, nguồn số liệu) — thuộc PO/đội, không xử lý kỹ thuật.
9. Thời điểm bật giai đoạn Responsive (không làm trong Polish desktop).

---

### Phụ lục — Việc đã/ chưa làm trong audit
- **Đã làm (chỉ đọc):** đọc tài liệu quản trị + cấu hình; kiểm kê Git; build OFF/DEMO vào scratchpad (có từ trước, tái sử dụng); đo hiệu năng bằng Playwright trên bản build local (máy chủ tĩnh scratch) và đọc production công khai; dev server Responsive cổng 5199 (đã dừng) để chụp/đo 390/768; `npm audit`/`npm outdated`; quét tĩnh mã/CSS/a11y/SEO.
- **Không làm:** sửa mã/cấu hình, staging/commit/stash, FULL build, chạm `dist-full/` (mtime vẫn `2026-11-30 17:02`), nâng phụ thuộc, deploy, đổi staging.
- **NOT RUN:** FULL build; Full E2E sau redirect; LCP/CLS luồng ToD; screen reader/zoom; thiết bị thật; Lighthouse; coverage; build HEAD độc lập (TA-01); kiểm tra lại TD-10, TD-12, TD-13.
