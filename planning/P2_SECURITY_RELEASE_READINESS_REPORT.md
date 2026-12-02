# P2_SECURITY_RELEASE_READINESS_REPORT — P-2 Security & Release Readiness (02/12/2026)

> **Tác giả:** Claude Code · **Task:** BR-T050 (Technical Polish P-2) · **Nhánh:** `polish/p2-security-release-readiness` (local, từ `9dfde64`) · **Trạng thái:** `ACCEPTED_LOCAL` — PO nghiệm thu **có điều kiện** (02/12/2026); điều kiện (Public Asset Hygiene cho manifest) đã hoàn thành ở mục 13; 3 commit cục bộ, chưa push/PR/merge/deploy.
> **Phạm vi:** bảo mật dependency, header/CSP, cô lập dữ liệu và tài nguyên công khai, quyền riêng tư, SEO kỹ thuật. Không đổi UI/nội dung/game/routing/feature flag/isolation, không tạo artwork, không đổi CI workflow, không push/PR/merge/deploy/FULL build, không động vào `dist-full/`.
> **Ranh giới trung thực:** mọi thứ gọi là "chuẩn bị trong repo" và "kiểm chứng cục bộ" **chưa** được kiểm chứng trên Cloudflare thật. Không có mục nào dưới đây được tuyên bố "release-ready".

---

## 1. Baseline và commit P-1

| Mục | Giá trị |
|---|---|
| Nhánh P-1 | `polish/p1-engineering-foundation` — 3 commit cục bộ (không push): `0243e0c` chore(tooling), `22260e2` chore(git), `9dfde64` docs(P-1). BR-T049 = `ACCEPTED_LOCAL` |
| Nhánh P-2 | `polish/p2-security-release-readiness` tạo từ `9dfde64` |
| Bảo tồn | Nhánh `checkpoint/desktop-ui-baseline` (`62e0f14`) và tag `desktop-ui-baseline-20261202` **không đổi**; backup/bundle P-0 không đụng; `dist-full/`, `internal-data/`, `brainroot-assets*/`, `tools/` nguyên vẹn; ` M docs/HACKATHON_BASELINE.md`, ` M planning/SAFE_CHECKPOINT_REPORT.md` (Phụ lục A) và `?? tools/` vẫn chưa commit theo thiết kế |
| Môi trường | Node `v24.16.0`, npm `11.13.0`, Windows 11 |
| Production hiện tại (đọc công khai bằng `curl`) | `brainroot-55i.pages.dev`: build FULL cũ `702ff636…` từ `main` `64d750e` — **cũ hơn** baseline local. Trạng thái "trước" của header/SEO bên dưới là của bản cũ đó |

## 2. Finding P-2 và nguyên nhân gốc

| ID | Kết quả | Nguyên nhân gốc / ghi chú |
|---|---|---|
| **TA-09** `cross-spawn` critical (GHSA-ghv9-86vm-4v8m) | **ĐÃ XỬ LÝ** (verified) | `eslint@10.15.0` kéo `cross-spawn@7.0.6` (khoảng bị ảnh hưởng `>=7.0.0 <7.1.0`; bản vá đầu tiên `7.1.0`). Dev-only (`npm audit --omit=dev` luôn = 0). Sửa tối thiểu: `npm update cross-spawn` → lockfile 7.0.6 → **7.1.2** (nằm trong khoảng `^7.0.6` eslint đã khai báo). Không `audit fix --force`, không đổi `package.json` dependency, không nâng eslint |
| Khai báo `engines` | **ĐÃ XỬ LÝ** | Thiếu ở `package.json`. Giao của mọi `engines` trong lockfile: `eslint ^20.19‖^22.13‖>=24`, `vite ^20.19‖>=22.12`, `puppeteer/playwright-axe >=22.12` → khai báo **`>=22.13.0`**. Đã đối chiếu CI (`node-version: 24`) và máy local (24.16.0). **Chưa xác minh** Node của Cloudflare Pages build (không có trong repo; cấu hình dashboard) — xem mục 11 |
| **TA-08** không có header bảo mật/CSP | **CHUẨN BỊ TRONG REPO + kiểm chứng cục bộ**; chưa kiểm chứng trên hosting | Chưa có `_headers`; production chỉ có header mặc định của Cloudflare |
| **TA-03** SEO | **XỬ LÝ MỘT PHẦN** | Chỉ có title/description/og:title/og:description; không robots/sitemap/canonical/og:image; `robots.txt`/`sitemap.xml` production trả HTML 200 (soft-404). Phần còn lại phụ thuộc hosting/SSR — mục 7 |
| **TA-07** `/screenshots` + `public/screenshots-16-9` (10 PNG, 6,1 MB, gồm ảnh trang đã gỡ) | **GIẢM THIỂU** (chưa gỡ) | Thêm `robots` Disallow, `X-Robots-Tag: noindex`, `noindex` runtime cho route. Tệp và route **giữ nguyên** (PO quyết định/P-4) |
| **TA-10** Google Fonts ngoài | **GHI NHẬN + cho phép tường minh trong CSP** | Tự host phông cần tải tệp phông (cần phép của PO) → OQ-27 |
| **TA-14** 3 `asset-manifest.json` công khai | **ĐÃ XỬ LÝ trong closeout (mục 13)** | Nội dung công bố "AI-generated", "release rights are pending", tham chiếu PDF thẻ. Đã chuyển khỏi `public/` sang `reference/` (giữ nguyên byte); không runtime/script nào dùng; không còn trong dist OFF/DEMO |
| **P2-N1 (mới)** route chơi V2 không có tiêu đề riêng | **ĐÃ XỬ LÝ** | `getRouteDocumentTitle('/games/o-an-quan-xanh/play')` trả tiêu đề "Không tìm thấy" ngay cả khi V2 bật → `og:title`/title ban đầu sai. Thêm tiêu đề chỉ khi V2 bật (OFF vẫn là NotFound) |
| **P2-N2 (mới)** `og:image` dùng artwork Hero | **GHI NHẬN** | `hero-garden-v4.webp` là artwork đã dùng công khai nhưng `asset-manifest.json` ghi là AI-generated, quyền chưa chốt (OQ-22). Xem OQ-26 |
| **P2-N3 (mới, nit)** cảnh báo trình duyệt "preload không dùng" | **GHI NHẬN** | `<link rel=preload>` ảnh Hero nằm trong `index.html` tĩnh nên tải cả ở route không dùng Hero (console warning ở mọi route ≠ `/`). Có sẵn từ trước; không sửa trong P-2 |

## 3. Bảo mật dependency — trước/sau

| Lệnh | Trước | Sau |
|---|---|---|
| `npm audit` | **1 critical** — `cross-spawn` 7.0.6 (qua `eslint@10.15.0`) | **0 vulnerabilities** |
| `npm audit --omit=dev` | 0 | 0 |
| `npm ls cross-spawn` | `7.0.6` | `7.1.2` (dedupe, chỉ qua eslint) |
| Thay đổi lockfile | — | 3 dòng của `node_modules/cross-spawn` (version/resolved/integrity) + trường `engines` của gói gốc. Bản sao lock trước P-2 lưu ngoài repo để so sánh |
| Dependency production | `react`, `react-dom`, `react-router-dom`, `three`, `@types/three` | **Không đổi** (không thêm gói mới) |

`cross-spawn@7.1.2` công bố 29/11/2026 (3 ngày trước); chỉ chạy trong ESLint/dev, không vào bundle. Nếu PO muốn ghim bản vá đầu tiên `7.1.0`, cần `overrides` — **không áp dụng** (thêm cấu hình không cần thiết).

## 4. Header bảo mật và CSP

**Cơ chế:** Cloudflare Pages `_headers`, **sinh lúc build** bởi plugin `seoAndHeaders` trong `vite.config.ts` từ `scripts/security-headers.ts`. Sinh (thay vì tệp tĩnh) để CSP băm đúng byte khối `<style>` nội tuyến mà plugin desktop-only chèn; nếu đổi breakpoint hoặc dùng `VITE_LAYOUT_MODE=responsive` thì băm tự đổi/bỏ (đã build thử `responsive`: không có `<style>` nội tuyến, `style-src` không còn băm, `check-p2-build` PASS). `npm run build:full` (host cloudflare) cũng sinh `_headers` vào `dist-full/` (chưa chạy FULL build — NOT RUN).

Chính sách (rút gọn; bản đầy đủ trong `_headers` sinh ra):

| Header | Giá trị | Lý do |
|---|---|---|
| `Content-Security-Policy` (**enforce**) | `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com 'sha256-VaORSCytaHOo1koGtwz7vKNnxoezBmujrvGF1XLBhiQ='; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; manifest-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` | Xem giải thích bên dưới |
| `X-Content-Type-Options` | `nosniff` | |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Link nguồn bên ngoài đều đã có `noopener noreferrer` |
| `Permissions-Policy` | tắt camera, microphone, geolocation, payment, usb, accelerometer, gyroscope, magnetometer | App không dùng; âm thanh Web Audio không cần quyền |
| `X-Frame-Options` | `DENY` | Bổ sung cho `frame-ancestors` (trình duyệt cũ) |
| `Cross-Origin-Opener-Policy` | `same-origin` | Không có popup/`window.opener` nào trong app |
| `/screenshots-16-9/*` | `X-Robots-Tag: noindex` | Khớp robots.txt |

**Giải thích CSP:**
- **Không** `unsafe-eval`, **không** `unsafe-inline` (kể cả style), **không** ký tự đại diện. Script chỉ `'self'` (Vite build không có `<script>` nội tuyến).
- Khối `<style>` nội tuyến duy nhất (`@media (width < 1280px) { html { min-width: 1280px; } }`) được cho phép bằng **băm sha256**, không mở `unsafe-inline`. Thuộc tính `style=""` do React gán qua CSSOM nên CSP không chặn (xác nhận: 0 vi phạm).
- Nguồn ngoài duy nhất: `fonts.googleapis.com` (CSS) và `fonts.gstatic.com` (phông). `data:`/`blob:` cho ảnh/phông nhúng và tệp chứng nhận tạo từ canvas; `worker-src blob:` và `media-src blob:` là dự phòng cho chứng nhận/âm thanh (chưa có worker/media thực tế trong app — có thể siết chặt thêm sau khi PO đồng ý).
- Chọn **enforce** thay vì Report-Only vì không có endpoint báo cáo (thêm endpoint = dịch vụ ngoài/tracking, ngoài phạm vi) và vì đã kiểm tra thực tế (mục 9). Rủi ro còn lại là khác biệt hành vi trên Cloudflare thật → bắt buộc kiểm trên Preview (mục 10).
- Kiểm chứng "CSP thật sự có hiệu lực" (phép thử âm trên trang được phục vụ với header): `<script>` nội tuyến chèn thêm bị chặn; `fetch` tới `example.com` bị chặn; ảnh/iframe ngoài bị chặn. *(Phép thử `eval()` qua công cụ tự động không đáng tin vì CDP bỏ qua CSP khi evaluate; thay vào đó, việc ứng dụng chạy đủ 11 URL + chứng nhận với 0 vi phạm cho thấy mã ứng dụng không dùng `eval`.)*

**Quan sát trên production hiện tại (curl, bản cũ):** Cloudflare đã tự thêm `referrer-policy: strict-origin-when-cross-origin`, `x-content-type-options: nosniff`, `Access-Control-Allow-Origin: *`, `Cache-Control: public, max-age=0, must-revalidate`; **không có** CSP, `X-Frame-Options`, `Permissions-Policy`, COOP, HSTS. `_headers` lặp lại hai header đầu để không phụ thuộc mặc định nền tảng; có thể xuất hiện giá trị lặp trên hosting thật (vô hại nhưng **chưa kiểm**). `Access-Control-Allow-Origin: *` là mặc định nền tảng cho tài nguyên tĩnh — không đụng.

**Không làm (cần PO/hosting):** HSTS (chỉ nên bật khi miền cuối cùng đã chốt), Cache-Control cho `/assets/*` (thư mục trộn tệp băm của Vite và ảnh không băm từ `public/` nên `immutable` sẽ sai), COEP (Google Fonts cross-origin sẽ vỡ). Cloudflare giới hạn độ dài dòng/số quy tắc của `_headers` (theo tài liệu nền tảng, **chưa kiểm lại trong phiên**); dòng dài nhất của ta 439 ký tự, 2 khối quy tắc.

## 5. Cô lập dữ liệu

Công cụ mới (chỉ đọc): `scripts/audit-dist-contents.mjs` — kiểm kê theo **tên**, **định dạng (magic bytes)** và **nội dung** (xem thêm `scripts/check-oqv2-isolation.mjs` hiện hữu). Đã chứng minh phát hiện được bằng thư mục thử có PDF/khóa AWS/đường dẫn local/`cards.internal.json` (FAIL đúng 5 quy tắc).

| Quét | OFF (`CF_PAGES=1`, 169 tệp, 18,68 MB) | DEMO (189 tệp, 20,79 MB) |
|---|---|---|
| Đuôi cấm (`.pdf .zip .map .psd .docx .pptx .xlsx .csv .env .bak .log .md …`) | 0 | 0 |
| Tên cấm (`internal`, `DesignKit`, `PolishKit`, `evidence`, `backup`, `dist-full`, `brainroot-assets`, `.git`, `node_modules`) | 0 | 0 |
| Magic bytes PDF/ZIP-OOXML/PSD/SQLite/PEM | 0 | 0 |
| Source map (`.map` hoặc `sourceMappingURL`) | 0 | 0 |
| Đường dẫn máy (`C:\Users`, `OneDrive`, `/Users/…`) | 0 | 0 |
| Chuỗi `internal-data`, `cards.internal`, `DesignKit`, `OQV2_PUBLICATION_APPROVAL`, `.pdf` | 0 | 0 |
| Mẫu bí mật (AWS, Google API, GitHub token, `sk-…`, JWT, khóa riêng, `service_role`, `SUPABASE_`) | 0 | 0 |
| Email trong bundle | 0 | 0 |
| Đối chiếu 100 thẻ Ô ăn quan nội bộ (đầu `title`/`sampleAnswer`) | 0/100 xuất hiện | 0/100 xuất hiện |
| `check-oqv2-isolation.mjs` | **PASS** (không dấu vết V2) | **PASS** (`--leak-only`) |

**Giới hạn thật:** (1) 43 thẻ Truth or Dare không công khai — văn bản gốc **không có** trong repo nên **không đối chiếu nội dung** được; chỉ đảm bảo không có PDF/ZIP/tệp nguồn (tên + magic bytes) và chỉ 20 thẻ công khai trong `truthOrDareCards.ts`. (2) FULL: **NOT RUN** (cấm build FULL); `dist-full/` không đụng. (3) Thư mục `evidence-baseline/`, backup P-0, ảnh chụp, secrets đều nằm ngoài `public/` và `dist/` (kiểm bằng tên + nội dung ở trên) và được `.gitignore`.

### 5.1 Kiểm kê tài nguyên công khai (chỉ kiểm kê — không xóa, không di chuyển)

- `public/` → dist: 116 `.webp`, 26 `.svg`, 13 `.png` (10 `screenshots-16-9` + 3 `assets/aistudio`), 3 `.json`; `404.html` (GitHub Pages; Cloudflare xóa bằng lệnh build của dashboard).
- **Không được tham chiếu tĩnh** bởi bundle (kiểm kê cho P-4, **không xóa**): 42 tệp, gồm 13 ảnh `about-v4`, `about-v5/transform/roots.svg`, 3 ảnh `assets/aistudio/*.png`, 20 mặt thẻ `truth-or-dare/.../front/TD-01…20.webp` (nạp động bằng `TruthOrDareFrontFace.tsx`: `…/front/${pairId}.webp`, nên "không tham chiếu tĩnh" ≠ mồ côi), 3 JSON manifest, 2 ảnh trang đã gỡ. *Danh sách đầy đủ chạy được bằng `node scripts/audit-dist-contents.mjs <dist> --json`.*

### 5.2 Phát hiện TA-14 (đã xử lý ở mục 13; mô tả giữ lại làm lịch sử)

`public/assets/green-play/asset-manifest.json`, `…/vis-008-asset-manifest.json`, `public/assets/hero-v4/asset-manifest.json` được phục vụ công khai (cả OFF/DEMO/production) và tự công bố nội bộ: *"AI-generated background"*, *"Final artwork D1 approval and release rights are pending"*, *"approved_use: internal prototype only until product owner artistic approval and rights review"*, tham chiếu *"Ô ăn quan xanh question-card PDF"* (chỉ tên, không có nội dung thẻ). Đây là siêu dữ liệu quy trình, không phải bí mật kỹ thuật, nhưng (a) tiết lộ trạng thái quyền artwork chưa chốt (OQ-22) và (b) manifest V2 xuất hiện trong bản OFF dù V2 tắt. **Ban đầu không đổi; PO yêu cầu xử lý khi nghiệm thu — xem mục 13.**

## 6. Quyền riêng tư và yêu cầu ngoài

Kiểm kê bằng quét mã + trình duyệt thật (454 yêu cầu OFF, 459 DEMO trên 11 URL + EN + chứng nhận):

| Hạng mục | Kết quả |
|---|---|
| Tracking/analytics/pixel/cookie banner/dịch vụ báo lỗi | **Không có** (không dependency, không script, không `fetch`/XHR/WebSocket/`sendBeacon` trong `src/`) |
| Cookie | **0 cookie** (kiểm `context.cookies()` sau khi duyệt 6 route) |
| Yêu cầu tới bên thứ ba | Chỉ **Google Fonts**: `fonts.googleapis.com/css2` và `fonts.gstatic.com/s/bevietnampro/…` (2 tệp woff2). Gửi tới Google IP + `Referer` dạng origin (`strict-origin-when-cross-origin`). Không có yêu cầu thất bại hay HTTP ≥ 400 |
| `localStorage` | `brainroot.locale.v1`, `brainroot.learnProgress.v1`, `brainroot.questBoard.v1`, `brainroot.greenQuest.v1`, `oq2-sound`, `oq2.speed` — **chỉ ghi khi người dùng tương tác**; duyệt thụ động 6 route = 0 khóa; `sessionStorage` = 0. Dữ liệu ở thiết bị, không gửi đi |
| Chứng nhận Green Explorer | Vẽ canvas cục bộ, tải bằng `blob:` URL; tên người dùng **không lưu, không gửi** (xác minh: tạo PNG và PDF thành công, không có yêu cầu mạng tương ứng, 0 vi phạm CSP) |
| Link ra ngoài | Nguồn nội dung (UNEP, World Bank, WHO, UNICEF, IEA, IFC, UN News, …) là `<a>`; mọi `target="_blank"` đều có `rel="noopener noreferrer"` (6/6). Không tự tải tài nguyên từ các miền này |
| Ảnh review Green Connect (quyền chưa xác minh) | Chỉ dev server phục vụ (`apply: 'serve'`) từ thư mục kit bị ignore; không có trong dist |
| Tuyên bố quyền riêng tư/pháp lý | **Không soạn trong P-2** (không bịa nội dung pháp lý). Có/không cần thông báo (Google Fonts, `localStorage`) và nội dung — **quyết định PO** (OQ-27) |

## 7. SEO kỹ thuật — trước/sau

| Hạng mục | Trước (production cũ + local) | Sau (local, build Cloudflare `CF_PAGES=1`) |
|---|---|---|
| `robots.txt` | production trả **HTML 200** (soft) | `User-agent: *`, `Allow: /`, `Disallow: /screenshots` (khớp tiền tố, gồm `/screenshots-16-9/`), `Sitemap: …/sitemap.xml` |
| `sitemap.xml` | production trả **HTML 200** (soft) | OFF: 7 URL (`/`, `/games`, `/games/fact-act/play`, `/quest`, `/learn`, `/connect`, `/about`); DEMO/FULL thêm `/games/o-an-quan-xanh/play`. Không có `/screenshots`, route đã gỡ, prototype, dữ liệu nội bộ. Khớp chế độ build (kiểm bằng `check-p2-build.mjs`) |
| `og:image` / `og:image:width/height` / `twitter:card/title/image` | không có | **Trong HTML ban đầu** (tĩnh): URL tuyệt đối tới `hero-garden-v4.webp` (artwork đã dùng công khai, 1672×941; không tạo ảnh mới). Lưu ý định dạng WebP: Facebook/X/Zalo thường hỗ trợ nhưng **chưa kiểm** trên nền tảng thật |
| `og:type/site_name/locale` | không có | trong HTML ban đầu |
| Canonical, `og:url`, `og:title`, `twitter:title` theo route | không có | **Chỉ do JS cập nhật** sau khi hydrate (`applyRouteSeo`). Đã xác minh bằng trình duyệt: 7 route công khai có canonical tuyệt đối đúng; EN giữ canonical |
| Route không công khai (`/screenshots`, URL không tồn tại, route V2 khi OFF) | không phân biệt | `robots=noindex,follow` + không canonical — **do JS cập nhật** |
| `description`/`og:description` VI/EN | Có (JS) | Giữ, thêm `twitter:description` đồng bộ |
| Title theo route VI/EN | Có | Giữ; thêm title cho route V2 khi bật |
| Build không biết origin (dev, GitHub Pages dự phòng) | — | Không phát og:image/twitter/sitemap/canonical tuyệt đối (không đoán); robots.txt không có dòng `Sitemap:` |
| `VITE_SITE_URL` | — | Ghi đè origin (chỉ `https://host`, sai định dạng → không phát gì, không đoán) |

**Phải nói thẳng (không tuyên bố đã giải quyết):**
1. **Soft-404 vẫn còn.** Mọi URL không tồn tại trả **HTTP 200** + HTML ứng dụng (đã xác nhận ở máy chủ mô phỏng và production); `noindex` do JS đặt, nên trình thu thập không chạy JS vẫn thấy HTML trang chủ cho URL lạ. Sửa thật cần cấu hình hosting (Cloudflare không trả 404 cho SPA fallback) hoặc prerender — ngoài phạm vi, **không SSR/framework**.
2. **Canonical/robots theo route không có trong HTML ban đầu** (không có SSR): trình thu thập có JS (Google) sẽ thấy; còn lại chỉ thấy phần tĩnh.
3. **Redirect cũ chỉ ở client:** `/games/fact-act` → `/games/fact-act/play`, `/games/o-an-quan-xanh` → `/play` hoặc `/games` là `<Navigate>` (HTTP 200 rồi đổi route); GitHub Pages → Cloudflare cũng là client-side. **Đề xuất chuẩn bị, chưa áp dụng** (quyết định hosting): `_redirects` Cloudflare `/games/fact-act /games/fact-act/play 301`; tuy nhiên `/games/o-an-quan-xanh` phụ thuộc chế độ build nên cần quy tắc riêng cho FULL/DEMO.
4. Chưa có `hreflang`: ngôn ngữ chuyển bằng nút (cùng URL), nên không có URL riêng cho EN.

## 8. Tệp đã thay đổi (chưa commit)

| Tệp | Loại | Nội dung |
|---|---|---|
| `package.json`, `package-lock.json` | sửa | `engines.node >=22.13.0`; lockfile `cross-spawn` 7.0.6→7.1.2 (+ `engines` gốc) |
| `vite.config.ts` | sửa | plugin `seoAndHeaders` (og/twitter, `robots.txt`, `sitemap.xml`, `_headers`); `define __SITE_ORIGIN__`; tách `desktopViewportStyle()` dùng chung cho băm CSP |
| `scripts/security-headers.ts` | mới | CSP + header, `cspHash` |
| `src/utils/seoRoutes.ts` | mới | route công khai, origin, sitemap/robots (hàm thuần) |
| `src/utils/documentSeo.ts` | mới | canonical/og/robots theo route (DOM) |
| `src/components/routing/RouteScrollAndFocus.tsx` | sửa | gọi `applyRouteSeo` cùng lúc đặt `document.title` |
| `src/utils/routeNavigation.ts` | sửa | title route V2 khi bật |
| `src/i18n/I18nContext.tsx` | sửa | đồng bộ `twitter:description` |
| `index.html` | sửa | thêm `og:type`, `og:site_name`, `og:locale` |
| `scripts/check-p2-build.mjs` | mới | kiểm tĩnh header/CSP/SEO của một thư mục build |
| `scripts/audit-dist-contents.mjs` | mới | kiểm kê/quét nội dung dist (chỉ đọc) |
| `scripts/serve-dist-headers.mjs` | mới | máy chủ cục bộ mô phỏng `_headers` + SPA fallback (thử nghiệm, không phải hosting) |
| `tests/p2-security-seo.test.ts` | mới | 6 unit test (sitemap/route, origin, base path, CSP, `_headers`, title V2) |
| `docs/RELEASE_PLAYBOOK.md` | sửa | §6.2 header/CSP/SEO + lệnh kiểm tra |
| `reference/green-play/vis-006-asset-manifest.json`, `reference/green-play/vis-008-asset-manifest.json` | di chuyển (`git mv`) | từ `public/assets/green-play/{asset-manifest,vis-008-asset-manifest}.json`, nội dung không đổi |
| `public/assets/hero-v4/asset-manifest.json` | gỡ khỏi `public/` | bản y hệt (cùng SHA-256) còn ở `reference/hero-v4/assets/asset-manifest.json` |
| `planning/*`, `logs/*` | sửa/mới | báo cáo này, TASKS, PROJECT_STATE, TECHNICAL_DEBT_REGISTER, OPEN_QUESTIONS, HANDOFF, `CLAUDE_CODE_LOG`, `WORK_LOG` |

Bundle: `index.js` 445.923 B (gz 139.409 B) so với 444.541 B (gz 138.853 B) trước P-2 (+1,4 KB / +0,56 KB gz). Không đổi UI/CSS.
Cách ly: workflow CI **không đổi** — đề xuất cho P-5 (không áp dụng): thêm bước `node scripts/check-p2-build.mjs dist …` và `node scripts/audit-dist-contents.mjs dist` sau `npm run build`, và `npm audit --omit=dev` làm cổng.

## 9. Kết quả kiểm thử thực tế

| # | Kiểm thử | Lệnh / bằng chứng | Kết quả |
|---|---|---|---|
| 1 | Cài sạch theo lockfile | `npm ci` trong bản sao sạch `C:\BrainrootP1Verify\p2` (không `node_modules`, không `internal-data`) | **PASS** (0 EBADENGINE, 0 vulnerabilities) |
| 2 | Lint | `npm run lint` (repo đầy đủ và bản sao sạch) | **PASS** 0 lỗi/0 cảnh báo |
| 3 | Typecheck | `npm run typecheck:all` (cả hai nơi) | **PASS** |
| 4 | Unit test | `npm test` — repo đầy đủ **140/140**; bản sao sạch (không `internal-data`) 139 pass + 1 skip thiết kế | **PASS** |
| 5 | Audit | `npm audit`; `npm audit --omit=dev` | **0 / 0 — PASS** |
| 6 | Build OFF + DEMO (scratch) | `CF_PAGES=1 vite build` OFF; `VITE_OQV2_MODE=demo` DEMO; thêm OFF không `CF_PAGES` (base `/brainroot-2.0/`) | **PASS** (169 / 189 / 169 tệp) |
| 7 | Isolation | `check-oqv2-isolation.mjs` OFF (đầy đủ) và DEMO `--leak-only` | **PASS** — *lần đầu FAIL do tên thuộc tính `oqv2Enabled` của code mới chứa chuỗi cấm; đã đổi tên `gatedGameEnabled` rồi chạy lại PASS* |
| 8 | `check-p2-build.mjs` | OFF/DEMO có origin; build không origin | **PASS** (header/CSP/băm style, sitemap đúng chế độ, og:image tồn tại, không canonical tĩnh) |
| 9 | `audit-dist-contents.mjs` | OFF/DEMO | **PASS** (mục 5); phát hiện đúng ở thư mục thử âm |
| 10 | Mô phỏng header + CSP trong trình duyệt thật | `serve-dist-headers.mjs` + Chromium (Playwright): 11 route (+ route V2, prototype 3D) OFF và DEMO, đổi EN, tải chứng nhận PNG/PDF | **0 vi phạm CSP**, 0 yêu cầu thất bại, 0 HTTP ≥ 400; miền ngoài chỉ Google Fonts; header có trên `/`, `/quest` và URL lạ (SPA fallback); `X-Robots-Tag` trên `/screenshots-16-9/*` |
| 11 | Phép thử âm CSP | chèn `<script>`, `fetch`/ảnh/iframe ngoài | **bị chặn** (đúng); thử `eval` không đáng tin qua CDP (ghi rõ ở mục 4) |
| 12 | Metadata runtime | canonical/og:url/robots theo route VI và EN | **PASS** (7 canonical đúng; `/screenshots`, URL lạ, V2-OFF → `noindex,follow`, không canonical) |
| 12b | Chạy lại trên bản build cuối (sau đổi tên thuộc tính) | quét Chromium OFF/DEMO + cookie + phép thử âm | **PASS** (0 vi phạm CSP, 0 cookie, 0 yêu cầu thất bại; chứng nhận PNG/PDF tạo được) |
| 13 | Smoke route | gộp trong #10 (mọi route, console, request) | **PASS**; cảnh báo console còn lại: preload Hero không dùng (P2-N3) và `GL Driver Message … ReadPixels` của WebGL prototype |
| 14 | Full E2E (app-wide: `RouteScrollAndFocus` thay đổi) | `npm run test:e2e` (tuần tự) | **PASS 138/138** (1001 s ≈ 16,7 phút; 0 lỗi, 0 skip) |
| 15 | FULL build / `dist-full` | — | **NOT RUN** (cấm); logic dùng chung plugin, `oqEnabled = mode ≠ off` |
| 16 | Kiểm chứng trên Cloudflare thật (header, Preview) | — | **NOT RUN** (cấm đổi hosting/deploy) |
| 17 | Mạng xã hội/crawler thật (og:image WebP, Rich Results) | — | **NOT RUN** |

## 10. Release blocker còn lại (không tuyên bố release-ready)

1. **Quyền artwork (OQ-22 / TD-16) và OQ-25** — chưa chốt; `og:image` (PO quyết định giữ trong local) gắn trực tiếp vào vấn đề này; việc phát hành phụ thuộc hai mục này.
2. **Kiểm chứng CSP/header trên Cloudflare Preview** — bắt buộc trước khi gộp vào `main`; hiện chỉ có mô phỏng cục bộ.
3. **Production cũ** (`702ff636…` từ `main 64d750e`): các nhánh P-0…P-2 chưa vào `main`; production **chưa** có header/robots/sitemap/SEO mới. Phát hành do PO thực hiện thủ công (`wrangler pages deploy dist-full`).
4. **Soft-404 / redirect HTTP / SSR** — cần quyết định hosting (mục 7).
5. **Quyết định nội dung pháp lý/quyền riêng tư** (có/không thông báo; Google Fonts) — OQ-27.
6. **Governance mở:** OQ-23 (ToD), OQ-24 (HACKATHON_BASELINE), TD-17/18/19; TD-04 (không có CI E2E).
7. **Node của Cloudflare build** chưa xác minh với `engines >=22.13.0`.

## 11. Quyết định cần Product Owner

| # | Quyết định | Đề xuất |
|---|---|---|
| D1 | Origin chuẩn cho canonical/sitemap: tiếp tục `brainroot-55i.pages.dev` hay tên miền riêng (`VITE_SITE_URL`)? | Giữ pages.dev cho đến khi có miền riêng |
| D2 | `og:image`: giữ artwork Hero (AI-generated, quyền chưa chốt — OQ-22) hay tạm bỏ `og:image` đến khi chốt? | Tạm bỏ nếu OQ-22 chưa xong (xóa 1 hằng số trong plugin) |
| D3 | Tự host Google Fonts (cần tải tệp phông OFL vào repo — cần phép) để bỏ yêu cầu bên thứ ba và siết CSP | Nên làm ở P-4/P-5 |
| D4 | Loại 3 `asset-manifest.json` và/hoặc `/screenshots`+`screenshots-16-9` khỏi bản công khai | Loại manifest khỏi dist; PO quyết định gallery |
| D5 | Thông báo quyền riêng tư/pháp lý và nội dung | PO/pháp lý soạn; agent không bịa |
| D6 | HSTS, hosting-level redirect `_redirects`, 404 thật | Chỉ sau khi chốt miền |
| D7 | Ghim Node cho Cloudflare build (dashboard) = 24 như CI; xác nhận `engines` | PO/hosting |
| D8 | CSP: giữ enforce hay chạy Report-Only trên Preview trước | Enforce trên Preview, kiểm rồi mới vào `main` |

## 12. Đề xuất commit P-2 (CHƯA thực hiện — chờ PO cho phép)

Đề xuất 3 commit, staging theo đường dẫn tường minh, **không** gồm `docs/HACKATHON_BASELINE.md`, Phụ lục A của `SAFE_CHECKPOINT_REPORT.md`, `tools/`:

1. `fix(deps): patch cross-spawn via lockfile and declare Node engines (P-2)` — `package.json`, `package-lock.json`.
2. `feat(security): CSP and security headers, robots/sitemap/og metadata, route SEO (P-2)` — `vite.config.ts`, `index.html`, `scripts/security-headers.ts`, `scripts/check-p2-build.mjs`, `scripts/audit-dist-contents.mjs`, `scripts/serve-dist-headers.mjs`, `src/utils/seoRoutes.ts`, `src/utils/documentSeo.ts`, `src/utils/routeNavigation.ts`, `src/components/routing/RouteScrollAndFocus.tsx`, `src/i18n/I18nContext.tsx`, `tests/p2-security-seo.test.ts`, `docs/RELEASE_PLAYBOOK.md`.
3. `docs(P-2): security and release-readiness report and governance records (BR-T050)` — `planning/*`, `logs/*` liên quan.

## 13. Closeout theo quyết định PO (02/12/2026)

**Quyết định PO được ghi nhận:** nghiệm thu P-2 có điều kiện; giữ `og:image` hiện tại ở local (phát hành vẫn phụ thuộc OQ-22/OQ-25); giữ kiến trúc SPA (canonical/redirect phía client chấp nhận tạm thời; **soft-404 vẫn là finding chưa resolved**; không SSR/Next.js/backend); Cloudflare thật **NOT RUN**; **không** đánh dấu isolation của 43 thẻ ToD không công khai là đã kiểm chứng tuyệt đối (chỉ kiểm theo tên/định dạng tệp; văn bản gốc không có trong repo).

**Điều kiện — Public Asset Hygiene (3 manifest):**
- *Có runtime/script dùng không?* Không. `grep -rniE "manifest|vis-00[68]"` trên `src/`, `scripts/`, `tests/`, `vite.config.ts`, `index.html`, `package.json`, `.github/` chỉ ra các tham chiếu tới **tên tài sản** (`vis-008-o-an-quan-concept.webp`…) và tới manifest của DesignKit trong test (đọc từ kit, không phải từ `public/`); không có `fetch`, `import` hay đường dẫn tới ba tệp JSON. Chỉ tài liệu kế hoạch nhắc tên tệp.
- *Phương án:* `git mv` hai manifest `green-play` sang `reference/green-play/` (đổi `asset-manifest.json` → `vis-006-asset-manifest.json` cho rõ nguồn, vì `id` là VIS-006) và gỡ bản `hero-v4` khỏi `public/` (đã có bản y hệt ở `reference/hero-v4/assets/`). Manifest nguồn gốc/quyền được giữ nguyên byte (SHA-256 trước = sau) tại `reference/green-play/vis-006-asset-manifest.json`, `reference/green-play/vis-008-asset-manifest.json` và `reference/hero-v4/assets/asset-manifest.json` (bản này vốn đã là bản sao y hệt của tệp public); không còn manifest nào trong `public/` hay `dist/`. Không sửa nội dung; thông tin provenance/quyền sử dụng/credit còn nguyên trong hồ sơ nội bộ và lịch sử Git.
- *Manifest V2 trong OFF:* không còn (`find` `*manifest*` trên build OFF/DEMO = 0).
- *Chốt chặn:* `audit-dist-contents.mjs` chặn tên `asset-manifest` trong dist; unit test mới khẳng định không có `*manifest*.json` dưới `public/` và ba bản được giữ trong `reference/`.

**Kiểm chứng sau chỉnh sửa (build vào thư mục tạm):** OFF `CF_PAGES=1` **166 tệp** (trước 169), DEMO **186 tệp** (trước 189); `check-p2-build` OFF/DEMO **PASS**; `audit-dist-contents` OFF/DEMO **PASS**; `check-oqv2-isolation` OFF **PASS**, DEMO `--leak-only` **PASS**; `npm test` **141/141**; lint PASS; `typecheck:all` PASS. Full E2E **không chạy lại** theo chỉ đạo (thay đổi chỉ gỡ các tệp JSON không được runtime sử dụng; đã xác minh ở trên; Full E2E 138/138 ở mục 9 vẫn là bản chạy gần nhất).

**Commit cục bộ:** 3 commit theo mục 12 (chi tiết SHA ở `logs/HANDOFF.md`); BR-T050 = `ACCEPTED_LOCAL`. OQ-26 còn lại phần `/screenshots` + `public/screenshots-16-9` (chưa gỡ, thuộc P-4/quyết định PO).
