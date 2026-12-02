# P1_ENGINEERING_FOUNDATION_REPORT — P-1 Engineering Foundation (02/12/2026)

> **Tác giả:** Claude Code · **Task:** BR-T049 (Technical Polish P-1) · **Nhánh làm việc:** `polish/p1-engineering-foundation` (local, từ `62e0f14`) · **Trạng thái:** PO đã nghiệm thu P-1 (02/12/2026); đã commit cục bộ 3 commit; chưa push/PR/merge/deploy.
> **Phạm vi:** chuẩn hóa môi trường phát triển, dependency, lint, TypeScript, Git/EOL và khả năng tái lập kiểm thử. **Không** đổi UI, nội dung, game, routing, isolation, SEO/headers, Cloudflare/GitHub Pages, responsive. **Không** push/PR/merge/deploy/FULL; `dist-full/` không đụng (mtime `2026-11-30 17:02`).

---

## 1. Baseline trước khi thực hiện

| Mục | Giá trị |
|---|---|
| Nhánh/HEAD | `checkpoint/desktop-ui-baseline` @ `62e0f14` (Desktop UI Baseline chính thức theo PO) |
| Tag | `desktop-ui-baseline-20261202` → `62e0f14` (không di chuyển; annotated) |
| Git status trước P-1 | ` M docs/HACKATHON_BASELINE.md`, ` M planning/SAFE_CHECKPOINT_REPORT.md` (Phụ lục A, chưa commit), `?? brainroot-assets/`, `?? brainroot-assets-v1/`, `?? tools/`, `?? tsconfig.tsbuildinfo` |
| Nhánh P-1 | `polish/p1-engineering-foundation` tạo từ `62e0f14`; nhánh/tag checkpoint **nguyên vẹn** |
| Bảo tồn | `docs/HACKATHON_BASELINE.md` (OQ-24, không chọn phiên bản) và Phụ lục A của `SAFE_CHECKPOINT_REPORT.md` **không bị sửa/commit**; backup + bundle P-0 không ghi đè (SHA-256 bundle sau P-1 vẫn `c1e89b3e…a4c6`) |
| Môi trường | Node `v24.16.0`, npm `11.13.0`, Windows 11; `core.autocrlf=true` (system gitconfig Git for Windows) |

## 2. Finding/technical debt đã xử lý và nguyên nhân gốc

| ID | Kết quả | Nguyên nhân gốc (đã xác minh bằng mã nguồn hiện hành) |
|---|---|---|
| **TA-04** | **ĐÃ XỬ LÝ** (verified) | `package.json` gọi `npx --yes tsx …`; `tsx` không có trong `package.json` và `package-lock.json` (đếm `node_modules/tsx` trong lock = 0) → mỗi lần chạy tải bản mới nhất từ npm. |
| **TD-01** | **ĐÃ XỬ LÝ** (verified, local và checkout sạch) | `eslint.config.js` `ignores` thiếu các thư mục `*DesignKit*`; `eslint .` lint 6 tệp mẫu trong kit (`AboutBrainroot-FinalDesignKit` 1, `AboutBrainroot-Redesign-FinalDesignKit` 3, `TruthOrDare-FinalDesignKit` 2) → 51 lỗi, **toàn bộ** nằm trong 2 kit (không lỗi nào ở `src/tests/scripts`). |
| **TA-05** (TS cho tests/scripts) | **ĐÃ XỬ LÝ** (verified) | `tsconfig.json` chỉ `include: ["src"]` và `@types/node` chưa được cài → `tests/`, `scripts/`, `vite.config.ts` không bao giờ được type-check. Khi bật kiểm tra lộ ra 11 lỗi typing thật (mục 4). |
| **TA-17** (EOL) | **ĐÃ XỬ LÝ** (verified bằng clone mới) | **Đính chính audit:** audit ghi "không có `.gitattributes`" là **sai** — repo đã có `.gitattributes` (`* text=auto`). Nguyên nhân thật: `text=auto` + `core.autocrlf=true` làm checkout Windows ghi text file bằng CRLF; chỉ 2 tệp văn bản bị test băm byte: `public/assets/green-quest/certificate/explorer-seal.svg` và `public/assets/about-v5/transform/roots.svg` (các tệp hash khác là `.webp` nhị phân, không bị đổi). Index không có blob CRLF (`i/crlf` = 0, `i/mixed` = 0) nên nội dung Git đúng. |
| **TD-02** | **XỬ LÝ MỘT PHẦN** | Kit, `brainroot-assets*/`, `evidence-baseline/`, `*.tsbuildinfo` nay được `.gitignore` của repo bảo vệ (trước đó kit chỉ nằm trong `.git/info/exclude` cục bộ). **Còn lại:** `tools/oanquan-rules-form/` vẫn `??` (cố ý, không ignore — quyết định PO, mục 10); các thư mục vật lý vẫn ở working tree (không di chuyển/xóa theo yêu cầu). |
| `tsconfig.tsbuildinfo` | **ĐÃ XỬ LÝ** (ignore) | Không script/cấu hình nào của repo sinh ra tệp này (`grep tsbuildinfo` = 0; không `incremental`/`composite`); mtime 02/12 17:52 → sinh thủ công (nghi `tsc -b`/IDE). Là generated file → `*.tsbuildinfo` vào `.gitignore`. |

**Không xử lý trong P-1 (đúng phạm vi):** TA-03 (SEO), TA-06 (hiệu năng), TA-08 (headers), TA-09 (`cross-spawn` dev-only; không chạy `npm audit fix`), TD-04 (CI E2E), TA-10…TA-16, TA-18/19, dọn mã chết. Không mục nào ở trên bị đánh dấu resolved nếu chưa kiểm chứng.

## 3. Danh sách tệp thay đổi (12 sửa + 2 mới; chưa commit)

| Tệp | Thay đổi |
|---|---|
| `package.json` | script `test`/`test:e2e` dùng `tsx` local (bỏ `npx --yes`); `lint` đổi `--max-warnings=9999` → `--max-warnings=0`; thêm `typecheck:tests`, `typecheck:all`; thêm devDependencies `tsx` (cố định), `@types/node` |
| `package-lock.json` | +38 dòng: chỉ thêm `tsx`, `@types/node`, `undici-types` (dev); **không** đổi phiên bản của gói có sẵn |
| `eslint.config.js` | mở rộng `ignores` (mục 6); bỏ ignore `scripts/capture.ts` |
| `tsconfig.node.json` (mới) | cấu hình type-check cho `tests`, `scripts`, `vite.config.ts` |
| `.gitattributes` | thêm chính sách EOL cho SVG/JSON và nhị phân (mục 7) |
| `.gitignore` | thêm kit, `brainroot-assets*/`, `evidence-baseline/`, `*.tsbuildinfo` (mục 7) |
| `README.md` | 1 dòng: `npx --yes tsx` → `npx tsx` |
| `tests/e2e/about.e2e.test.ts`, `tests/e2e/home.e2e.test.ts` | 3 chỗ `t.remove()` → `(t as ChildNode).remove()` (chỉ typing) |
| `tests/e2e/truth-or-dare.e2e.test.ts` | 2 `import('/brainroot-2.0/…')` phía trình duyệt: URL đặt vào biến + ép kiểu `as typeof import('…')` (chỉ typing; hành vi không đổi) |
| `tests/oanquan-v2-internal-deck.test.ts` | `as unknown as {id:string}[]` + thêm `assert.ok(c.source, …)` trước truy cập `c.source` (typing/guard; test chỉ chạy khi có `internal-data`) |
| **Không đổi** | `src/**`, `public/**`, `vite.config.ts`, mọi luật/engine/UI/routing; `docs/HACKATHON_BASELINE.md`, Phụ lục A (giữ nguyên chưa commit) |

## 4. Dependency trước/sau

| Gói | Trước | Sau | Lý do |
|---|---|---|---|
| `tsx` | không khai báo (tải `latest` mỗi lần qua `npx --yes`) | `devDependencies`: **`4.23.15`** (cố định, `--save-exact`) | Đây đúng là bản đang chạy thành công (cache npx `4.23.15` = `dist-tags.latest`); engines `node >=18` tương thích Node 24, dùng lại `esbuild 0.28.2` đã có từ `vite` (không thêm bản esbuild thứ hai) |
| `@types/node` | không có (không cài) | `devDependencies`: `^24.19.4` (lock `24.19.4`) | Khớp Node 24 (CI dùng Node 24); bắt buộc để type-check `node:test`/`node:fs` trong tests/scripts |
| `undici-types` | — | `7.24.6` (dev, transitive của `@types/node`) | phụ thuộc gián tiếp |
| Production dependencies | `@types/three`, `react`, `react-dom`, `react-router-dom`, `three` | **không đổi** | không động tới runtime |
| Các gói khác | — | **không đổi, không nâng cấp** | không nâng hàng loạt; không `npm audit fix` |

Kiểm tra lockfile: `npm ci` trong thư mục độc lập thành công (exit 0); `tsx` có trong `node_modules/.bin`; `npm install` chạy với `--ignore-scripts` để không chạy postinstall ngoài ý muốn.

## 5. Lint và TypeScript: trước/sau

| | Trước | Sau |
|---|---|---|
| `npm run lint` | `eslint . --max-warnings=9999` → **FAIL 51 lỗi** (trong kit) | `eslint . --max-warnings=0` → **PASS** (149 tệp lint, 0 lỗi, 0 cảnh báo) |
| Phạm vi lint | `src`, `tests`, `scripts` (trừ `capture.ts`), cấu hình + kit cục bộ | `src`, `tests`, `scripts` (**gồm `capture.ts`**), `eslint.config.js`, `vite.config.ts`; **không** còn kit |
| Rule | giữ nguyên (`js.recommended`, `tseslint.recommended`, `react-hooks`) | **giữ nguyên**, không tắt rule nào |
| `typecheck` | `tsc --noEmit` (chỉ `src`) | không đổi |
| Type-check tests/scripts | **không có** | `typecheck:tests` = `tsc --noEmit -p tsconfig.node.json` (extends `tsconfig.json`: **strict giữ nguyên**, `types: ["node"]`, include `tests`, `scripts`, `vite.config.ts`, `src/vite-env.d.ts`) |
| Gộp | — | `typecheck:all` = `typecheck` + `typecheck:tests` |
| `build` | `tsc --noEmit && vite build` | không đổi (chỉ type-check `src`, giữ nguyên hành vi build Cloudflare) |

**11 lỗi typing được sửa tối thiểu (không `any`, không `@ts-ignore`):** 3× `import.meta.env` (thiếu `src/vite-env.d.ts` trong include → thêm vào `tsconfig.node.json`); 3× `Node.remove` ở E2E; 2× TS2307 import phía trình duyệt ở E2E ToD; 3× tại `oanquan-v2-internal-deck.test.ts` (ép `readonly`, `source` có thể `undefined`).

`ignores` của ESLint (mỗi mục có lý do): `dist/**`, `dist-full/**`, `node_modules/**`, `coverage/**`, `test-results/**`, `playwright-report/**` (sinh tự động); `**/*-DesignKit/**`, `**/*-FinalDesignKit/**`, `**/*-PolishKit/**` (mã mẫu của kit thiết kế, tên cụ thể — không dùng glob rộng kiểu `*Kit*`); `reference/**`, `tools/**` (Apps Script, không thuộc website), `brainroot-assets*/**`, `internal-data/**`, `evidence-baseline/**` (tham chiếu/nội bộ). **Mã sản phẩm không bị ignore.**

## 6. Git ignore và chính sách EOL

**`.gitattributes` (mới/sửa):** giữ `* text=auto`; thêm `*.svg text eol=lf`, `*.json text eol=lf`; `*.webp *.png *.jpg *.jpeg *.gif *.avif *.ico *.woff2 *.pdf *.zip binary`.
- Lý do: `eol=lf` ép worktree LF dù `core.autocrlf=true`; hash SVG ổn định trên mọi hệ điều hành. Nhị phân khai báo tường minh để Git không bao giờ đoán nhầm.
- **Không renormalize:** không `git add --renormalize`, **không tệp nào bị đổi byte**; index đã LF toàn bộ. Sau khi thêm attributes, `git status` không phát sinh tệp ` M` nào (9 SVG và 3 JSON đang CRLF trong worktree vẫn "sạch" nhờ chuẩn hóa khi so sánh).
- **Bảo tồn hash:** `explorer-seal.svg` = `2a15fcc66e43184572343f361d1650be155df87e88e843ae4397f8fbe7c7c74a`; `roots.svg` = `86b23969bdc7f2b68a2c53b23d13cdccf5ee2f43e14ca3a720ab2bab844b5ce8` — hash expected **không đổi**.
- Phạm vi: SVG (47 tệp tracked, 11 có ký tự xuống dòng), JSON (13 tệp tracked) được rà; test byte-hash chỉ trên `.webp`/`.svg` (3 tệp test: `br-t031-about-v43`, `br-t047-green-play-library`, `green-explorer-certificate`).

**`.gitignore` (thêm):** `/*-DesignKit/`, `/*-FinalDesignKit/`, `/*-PolishKit/`, `/brainroot-assets/`, `/brainroot-assets-v1/`, `/evidence-baseline/`, `*.tsbuildinfo`. Đã kiểm `git ls-files -ci --exclude-standard` = rỗng (không tệp tracked nào bị ảnh hưởng).

**Phân loại thư mục:**

| Nhóm | Thư mục/tệp | Vai trò xác minh | Xử lý |
|---|---|---|---|
| A. Runtime assets | `public/assets/**`, `src/assets/**` | được import/serve và băm SHA-256 bằng test | tracked (không đổi) |
| B. Development tools | `tools/oanquan-rules-form/` (`Code.gs`, `README.md`) | Google Apps Script dựng Form chốt luật; README nêu "không thuộc website, không import vào `src/`, không deploy"; không script/test tham chiếu | **không ignore**, vẫn `??` — PO quyết định có track không; `scripts/**` (tracked) là tool sản phẩm |
| C. Thiết kế/tham chiếu | 8 thư mục `*-DesignKit/`, `brainroot-assets/`, `brainroot-assets-v1/`; tracked: `reference/`, `design/`, `dev/`, `prompts/` | `vite.config.ts` chỉ đọc `GreenConnect-FinalDesignKit/review/photos` ở **dev server** (thiếu thì 404, bản build không dùng); không test/script nào đọc kit | kit + `brainroot-assets*` → `.gitignore`; thư mục tracked giữ nguyên |
| D. Dữ liệu nội bộ | `internal-data/`, `dist-full/`, `evidence-baseline/` | `internal-data`: bộ 100 thẻ; `dist-full`: bundle FULL | đã/ nay ignored; **không chạm**; isolation không đổi |
| E. Generated | `dist/`, `node_modules/`, `tsconfig.tsbuildinfo`, `coverage/`, `test-results/`, `playwright-report/` | sinh tự động | ignored (`*.tsbuildinfo` thêm mới) |

Không xóa/di chuyển tệp gốc; `.git/info/exclude` cục bộ giữ nguyên (nay trùng với `.gitignore` của repo).

## 7. Kết quả cài đặt sạch (clean installation)

Quy trình: clone `checkpoint/desktop-ui-baseline` vào `C:\BrainrootP1Verify\stage`, chép các tệp P-1, commit **trong repo tạm đó** (không phải repo dự án), rồi `git clone` lần hai (cấu hình Git Windows mặc định, `autocrlf=true`) vào `C:\BrainrootP1Verify\clean`.

| Kiểm tra (môi trường sạch, **không có `internal-data/`**, không kit) | Kết quả |
|---|---|
| Clone Windows mặc định: `git ls-files --eol -- '*.svg' '*.json'` | 25 tệp `i/lf w/lf attr/text` + 36 tệp `i/none` — **không có CRLF** |
| SHA-256 `explorer-seal.svg` | `2a15fcc6…c74a` **khớp** |
| SHA-256 `roots.svg` | `86b23969…5ce8` **khớp** |
| `git status` sau clone | 0 mục |
| `PUPPETEER_SKIP_DOWNLOAD=true npm ci` | **PASS** (exit 0, `tsx` trong `.bin`) |
| `npm run lint` | **PASS** (0 lỗi, 0 cảnh báo) |
| `npm run typecheck:all` | **PASS** |
| `npm test` | **133 pass, 0 fail, 1 skip** — skip duy nhất là `internal deck (if present locally)`, đúng thiết kế (không có `internal-data/`); **không phải lỗi** |
| Build OFF → thư mục tạm + `check-oqv2-isolation` | **PASS** (166 tệp, không dấu vết V2/thẻ) |
| Build DEMO → thư mục tạm + `check-oqv2-isolation --leak-only` | **PASS** (186 tệp, không rò rỉ nội bộ) |
| E2E | **NOT RUN trong môi trường sạch** (cần trình duyệt Playwright; chạy ở môi trường đầy đủ bên dưới) |

## 8. Kết quả kiểm thử thực tế (môi trường đầy đủ: repo dự án, có `internal-data/` và `node_modules`)

| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Lint chính thức | `npm run lint` | **PASS** (exit 0, 149 tệp, 0 lỗi, 0 cảnh báo) |
| Typecheck src + tests/scripts | `npm run typecheck:all` | **PASS** |
| Unit | `npm test` | **134/134 PASS**, 0 skip (có bộ thẻ nội bộ nên test deck chạy thật) |
| **Full E2E sau redirect** | `npm run test:e2e` (tuần tự, `--test-concurrency=1`) | **138/138 PASS**, 0 fail/cancel/skip, `duration_ms` 960.977 (≈ 16 phút; gồm 4 test `routing-redirect`). Không timeout |
| Smoke toàn bộ route (11 route gồm 2 redirect + 404 app) | script smoke (dev server) | **PASS** — 11/11, mỗi route 1 `h1`, 0 cuộn ngang, 0 lỗi console |
| Smoke trên build OFF (tĩnh) | cùng script | **PASS** 11/11 (`/games/o-an-quan-xanh` → `/games`; `/play` là trang 404 của app — hành vi OFF đã biết) |
| Smoke trên build DEMO (tĩnh) | cùng script | **PASS** 11/11 |
| Build OFF (repo đầy đủ) + isolation | `vite build --outDir <tạm>` + `check-oqv2-isolation` | **PASS** (166 tệp) |
| Build DEMO (repo đầy đủ) + isolation | `… --leak-only` | **PASS** (186 tệp) |
| FULL build / `dist-full/` | — | **NOT RUN**, không chạm |
| EOL + hash sau clone mới | mục 7 | **PASS** |

Ghi chú: tất cả build ghi vào thư mục tạm của phiên, không vào `dist/` hay `dist-full/`. E2E chạy một mình (không có tiến trình nặng song song). Số E2E 138 = 134 (trước redirect) + 4 (redirect).

## 9. Vấn đề còn tồn tại

1. **CI chưa dùng các lệnh mới:** `.github/workflows/deploy.yml` vẫn `typecheck → lint → test → build`; chưa chạy `typecheck:all`, E2E, isolation (TD-04). Không sửa trong P-1 (workflow thuộc phạm vi deploy/CI cần PO duyệt). `npm test` trong CI sẽ dùng `tsx` local sau khi `npm ci` — đã kiểm chứng ở môi trường sạch.
2. **`npm audit` đầy đủ:** vẫn 1 critical `cross-spawn` (dev-only, qua `eslint`) — TA-09, chưa xử lý (không `audit fix`).
3. **Không có `engines`/`.nvmrc`:** `tsx --test tests/*.test.ts` dựa vào việc Node ≥ 21 tự mở rộng glob (đã chạy trên Node 24.16; CI Node 24). Đề xuất khai báo `engines` ở bước sau.
4. **`tools/oanquan-rules-form/`** vẫn untracked (PO quyết định track hay giữ cục bộ). `brainroot-assets*/` nay bị ignore (vẫn nguyên trong working tree + bản sao P-0).
5. **E2E chưa chạy trong checkout sạch** (cần Playwright browsers) — kết quả E2E là ở môi trường đầy đủ.
6. **CRLF cục bộ:** 163 tệp text trong working tree vẫn CRLF (do checkout cũ); Git coi là sạch. Không renormalize.
7. **OQ-22, OQ-23, OQ-24** (artwork/nội dung/`HACKATHON_BASELINE`) và **một ổ vật lý duy nhất** cho backup (rủi ro P-0) vẫn mở. Thư mục kiểm thử tạm `C:\BrainrootP1Verify\` (có `node_modules` riêng, ngoài repo) có thể xóa sau nghiệm thu.
8. Audit gốc (TECHNICAL_AUDIT_REPORT) ghi sai về `.gitattributes`; đã chú thích đính chính (không sửa lịch sử báo cáo).

## 10. Git status (cuối phiên, trước ghi hồ sơ)

Nhánh `polish/p1-engineering-foundation` = `62e0f14` (chưa commit nào). Working tree:
` M .gitattributes`, ` M .gitignore`, ` M README.md`, ` M eslint.config.js`, ` M package-lock.json`, ` M package.json`, ` M tests/e2e/about.e2e.test.ts`, ` M tests/e2e/home.e2e.test.ts`, ` M tests/e2e/truth-or-dare.e2e.test.ts`, ` M tests/oanquan-v2-internal-deck.test.ts`, `?? tsconfig.node.json`, `?? tools/`; kèm ` M docs/HACKATHON_BASELINE.md` và ` M planning/SAFE_CHECKPOINT_REPORT.md` (bảo tồn, không động tới) và hồ sơ P-1 (báo cáo này, TASKS, PROJECT_STATE, TECHNICAL_DEBT_REGISTER, TECHNICAL_AUDIT_REPORT chú thích, HANDOFF, logs). Staging: rỗng. `brainroot-assets*/` và `tsconfig.tsbuildinfo` nay hiển thị là ignored (không còn `??`).

## 11. Commit cục bộ sau nghiệm thu (đã thực hiện; SHA ghi ở `git log` nhánh P-1, nhóm đúng như dưới)

Staging bằng đường dẫn tường minh, 3 commit trên `polish/p1-engineering-foundation`:
1. `chore(tooling)`: `package.json`, `package-lock.json`, `eslint.config.js`, `tsconfig.node.json`, 4 tệp test (typing), `README.md`.
2. `chore(git)`: `.gitattributes`, `.gitignore`.
3. `docs(P-1)`: báo cáo này, `planning/TASKS.md`, `PROJECT_STATE.md`, `TECHNICAL_DEBT_REGISTER.md`, `TECHNICAL_AUDIT_REPORT.md`, `logs/HANDOFF.md`, `CLAUDE_CODE_LOG.md`, `WORK_LOG.md`.
**Loại khỏi commit:** `docs/HACKATHON_BASELINE.md` (OQ-24), Phụ lục A của `SAFE_CHECKPOINT_REPORT.md` (PO quyết định commit riêng), `tools/` (PO quyết định). Sau commit đề xuất tạo tag local `p1-engineering-foundation-20261202` và bundle mới (không ghi đè bundle P-0).

## 12. Cần PO quyết định
1. Nghiệm thu P-1 và cho phép 3 commit cục bộ nêu trên.
2. `tools/oanquan-rules-form/`: track vào Git hay giữ cục bộ?
3. Có thêm `typecheck:all` + isolation (+ E2E tập con) vào CI và khai báo `engines` Node ở bước kế tiếp không?
4. Giữ `--max-warnings=0` cho `lint` (hiện 0 cảnh báo; cảnh báo mới sẽ làm CI đỏ)?
5. OQ-24 (`HACKATHON_BASELINE.md`) và việc chép backup P-0 sang ổ/kho thứ hai.

**Dừng tại P-1** để PO nghiệm thu; chưa chuyển sang P-2.
