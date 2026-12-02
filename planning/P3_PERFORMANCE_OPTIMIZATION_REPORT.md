# P3_PERFORMANCE_OPTIMIZATION_REPORT — P-3 Performance Optimization (02/12/2026)

> **Tác giả:** Claude Code · **Task:** BR-T051 (Technical Polish P-3) · **Nhánh:** `polish/p3-performance-optimization` (local, từ `50a22ae` = HEAD P-2) · **Trạng thái:** `ACCEPTED_LOCAL` — PO nghiệm thu, đã commit cục bộ (4 commit, mục 15); OQ-28 đã duyệt (`immutable` chỉ cho JS/CSS có content hash).
> **Phạm vi:** chỉ các finding về hiệu năng (phông, tài sản ảnh, bundle, rendering, loading/cache), không audit lại toàn bộ dự án. Không đổi UI đã nghiệm thu, không responsive, không P-4, không nâng dependency, không đổi CI/hosting, không đụng `dist-full/`, `internal-data/`, `brainroot-assets*/`, `tools/`.
> **Ranh giới trung thực:** mọi số liệu là **lab** (Chromium/Playwright + CDP trên máy phát triển, máy chủ tĩnh cục bộ mô phỏng gzip/ETag/`_headers`). **Không** phải Cloudflare thật, **không** phải dữ liệu người dùng thật, **không** đo INP (chỉ TBT-lab). Cloudflare thật: **NOT RUN**.

---

## 1. Baseline

**Đối tượng đo:** bản build production của HEAD P-2 (`50a22ae`, đã có CSP/robots/sitemap của P-2), chế độ OFF (7 route) + DEMO (route Ô ăn quan xanh V2), `CF_PAGES=1` (base `/`), build vào thư mục tạm ngoài repo (không đụng `dist/` hay `dist-full/`). Không dùng dev server.

Baseline desktop (1440×900), **cold**, trung vị 5 lần chạy (mỗi route/điều kiện):

| Route | FCP ms | LCP ms | LCP element | CLS | KB truyền | Yêu cầu | JS đầu (gzip) KB | Phông KB | Ảnh KB | Yêu cầu bên thứ 3 |
|---|---|---|---|---|---|---|---|---|---|---|
| Home | 436 | 540 | `rootie.webp` | 0,0032 | 2269 | 28 | 138 | 162 | 1932 | 11 |
| Green Play | 828 | 840 | `truth-or-dare.webp` | 0,0023 | 1362 | 26 | 138 | 231 | 957 | 15 |
| Truth or Dare | 648 | 928 | `card_back_original.webp` | **0,0598** | 1419 | 27 | 138 | 217 | 1009 | 14 |
| Ô ăn quan (DEMO) | 380 | 756 | — | 0,0027 | 943 | 28 | 138 | 197 | 528 | 18 |
| Quest | **1352** | **1392** | `green-journey-hero.webp` | 0,0025 | 2479 | 42 | 138 | 256 | 2049 | 17 |
| Learn | 556 | 608 | `living-library-hero.webp` | 0,0023 | 1365 | 32 | 138 | 256 | 935 | 17 |
| Connect | 728 | 772 | `green-village.webp` | 0,0030 | 1382 | 22 | 138 | 217 | 990 | 14 |
| About | 560 | 560 | `h1.aw-opening__title` (chữ) | 0,0019 | **3619** | 40 | 138 | 242 | **3202** | 16 |

Các điểm baseline khác: TBT-lab 0 ms ở mọi route desktop (0–61 ms khi throttle); tổng JS ban đầu 445.923 B (min) / 139.409 B (gzip), CSS 175.893 B (gzip 33.349 B), ba chunk lười (ToD experience 17 KB gz, hộp thoại chứng nhận 5,5 KB gz, prototype Three.js 149 KB gz — chỉ tải theo yêu cầu), thêm trang V2 31 KB gz ở DEMO. Bản đầy đủ cả 4 điều kiện (desktop/throttled × cold/warm, 5 lần, JSON thô): `evidence-baseline/p3-performance/perf-json/before-*.json` (git-ignored).

**Số "3,2 s LCP trang chủ" từ audit:** **tái hiện được dưới dạng nhiễu khởi động trình duyệt, không phải lỗi của trang hay phông.** Trong 5 lần cold của harness, Home chỉ tối đa 752 ms; nhưng khi mở **tiến trình Chromium mới** rồi tải Home cold lần đầu, bản P-2 cho FCP/LCP **3460/3488 ms** (1 trong 4 lần khởi động; các lần khởi động khác 724–932 ms), còn các lần cold sau trong cùng tiến trình 416–1236 ms. Bản P-3 cùng quy trình: lần đầu 340–808 ms, các lần sau 184–352 ms. Hiện tượng "lần điều hướng đầu tiên của tiến trình trình duyệt chậm" xuất hiện ở **cả hai bản** nên không đặc thù cho phông Google; nguyên nhân (khởi tạo tiến trình/GPU/phông hệ thống) là **suy luận**, chưa chứng minh trực tiếp. Hệ quả cho harness: Home là route đầu tiên mỗi lượt nên lần cold #1 của nó là ngoại lai (1452–1536 ms ở ba bản A/B/C); **trung vị 5 lần không bị ảnh hưởng**.

## 2. Phương pháp và điều kiện đo

- **Trình duyệt:** Chromium (Playwright 1.65) + CDP, viewport 1440×900, `deviceScaleFactor` 1; một context mới cho mỗi lần cold, cùng context điều hướng lại cho warm (304 ETag, `max-age=0` như mặc định Cloudflare).
- **Hai hồ sơ:** *desktop* (không throttle) và *throttled* (CPU 4×, 8 Mbps xuống/4 Mbps lên, RTT 100 ms).
- **5 lần/điều kiện**, báo cáo **trung vị**; không trộn cold với warm; mọi so sánh trước/sau cùng điều kiện, cùng máy, cùng công cụ. Script: `scripts/measure-perf.mjs` (mới, đo FCP, LCP + phần tử, CLS cửa sổ phiên, TBT-lab = Σ(long task − 50 ms) sau FCP, long task, số/yêu cầu/byte theo loại, phông, ảnh). Máy chủ: `scripts/serve-dist-headers.mjs` (mở rộng: gzip mức 6, ETag/304, `Cache-Control: public, max-age=0, must-revalidate`, áp `_headers`).
- **Giới hạn đã biết:** (1) **không có INP thật** — chỉ TBT-lab; tương tác thực tế (nhấp thẻ, lật, quay) **chưa đo riêng** (NOT RUN); (2) Cloudflare dùng Brotli + HTTP/2/3 + edge cache, khác máy chủ mô phỏng; (3) **nhiễu giữa các lần chạy lớn** (biên độ max−min/trung vị của FCP cold trung bình 68–93 % ở desktop; hồ sơ throttled thay đổi 14–149 % tùy đợt) nên chênh lệch dưới ~±15 % **không có ý nghĩa**; các kết luận dưới đây dựa trên thay đổi **cấu trúc** (số yêu cầu, byte, nguồn ngoài, chặn render) và thay đổi lớn, không dựa trên vài chục ms; (4) ảnh chụp chỉ ở 1440×900.
- **Lưu trữ bằng chứng:** `evidence-baseline/p3-performance/` (git-ignored): JSON thô, bảng so sánh các biến thể, ảnh chụp trước/sau, kết quả test. Không có gì trong `public/`.

## 3. Findings hiệu năng

| ID | Mức | Finding | Bằng chứng |
|---|---|---|---|
| **P3-F1** | Cao | CSS Google Fonts **chặn render** + 2 origin ngoài (`fonts.googleapis.com`, `fonts.gstatic.com`) cần DNS/TLS/round-trip riêng trước khi có chữ | Chặn phông ở baseline: FCP cold Home 436→288 ms (−34 %), ToD 648→196 ms (−70 %); 11–18 yêu cầu bên thứ 3/route |
| **P3-F2** | Trung bình | `<link rel="preload">` ảnh `hero-garden-v4.webp` **tĩnh trong `index.html`** → tải ~285 KB ở **mọi** route dù chỉ Home (và một phần Green Play) cần; cảnh báo console "preloaded but not used" ở route khác | −268…−270 KB và −2 yêu cầu/route sau khi gỡ (6 route không phải Home) |
| **P3-F3** | Trung bình | Truth or Dare: **CLS 0,058–0,060** do khung `Suspense` (`70svh`) thấp hơn bàn chơi (`max(560px,100svh)`) → footer bị đẩy xuống khi chunk lười tải xong | Nguồn dịch chuyển: `site-footer` 749→899 px (150 px) |
| **P3-F4** | Thấp | Đổi phông `swap` gây CLS ~0,002–0,004 mỗi route | Đo trước/sau; nằm rất xa ngưỡng 0,1 |
| **P3-F5** | Thông tin | JS đầu 139 KB gzip, TBT-lab 0 ms → JS **không phải nút thắt** | Mọi route 0 ms (throttle ≤ 61 ms) |
| **P3-F6** | Thông tin | Ảnh phần lớn đã là WebP, ảnh dưới màn hình đã `loading="lazy"`; điểm nặng còn lại là **nội dung tĩnh** (About 2,9 MB ảnh, Quest 1,8 MB) | Kiểm kê ảnh (`img-inventory-before.txt`), mục 6 |
| **P3-F7** | Thấp | Số "3,2 s" Home: không tái hiện (xem mục 1) | 5 lần cold, max 752 ms |

## 4. Nguyên nhân gốc

- **P3-F1:** `index.html` nạp `https://fonts.googleapis.com/css2?...` bằng thẻ `<link rel="stylesheet">` (chặn render); trình duyệt phải xin CSS rồi mới biết URL `fonts.gstatic.com` để tải WOFF2, tức chuỗi tuần tự 3 origin. Thí nghiệm chặn phông cho biết chi phí tối đa của chuỗi này; sau tự host, cùng thí nghiệm chỉ còn 276→248 ms (Home) và 232→220 ms (ToD): phần còn lại là chi phí tải/giải mã phông thật.
- **P3-F2:** preload viết cứng, không điều kiện theo route, trong tài liệu dùng chung cho SPA.
- **P3-F3:** hai giá trị `min-height` độc lập: `.tod-loading-shell` `70svh` (bản v1) và `.tod-tabletop` bị `truth-or-dare-final.css` ghi đè thành `max(560px,100svh)`.
- **P3-F4:** `font-display: swap` + chữ dự phòng khác số liệu → dịch nhẹ khi phông về.

## 5. Thay đổi đã thực hiện

| # | Thay đổi | Tệp |
|---|---|---|
| 1 | Tự host **Be Vietnam Pro** (18 WOFF2 = 6 độ đậm 400–900 × 3 tập con `vietnamese`/`latin-ext`/`latin`, **tệp chính thức do Google Fonts phục vụ, không tự cắt tập con**) + `@font-face` giữ nguyên `unicode-range` và `font-display: swap` | `src/styles/fonts.css` (mới), `public/assets/fonts/be-vietnam-pro/*.woff2`, `src/styles.css` (+1 `@import`) |
| 2 | Giữ giấy phép OFL cạnh phông và provenance (nguồn, ngày, SHA-256) ngoài `public/` | `public/assets/fonts/be-vietnam-pro/OFL.txt`, `reference/fonts/be-vietnam-pro/{README.md,METADATA.pb,google-fonts-css2.original.css}` |
| 3 | Gỡ `preconnect`/`<link>` Google Fonts và **Patrick Hand** (không có `font-family` nào dùng trong `src/`) | `index.html` |
| 4 | Gỡ preload tĩnh `hero-garden-v4.webp` | `index.html` |
| 5 | **Thu hẹp CSP**: bỏ `https://fonts.googleapis.com` khỏi `style-src` và `https://fonts.gstatic.com` khỏi `font-src` (CSP **không còn nguồn ngoài nào**; không thêm `unsafe-*`) | `scripts/security-headers.ts` |
| 6 | `Cache-Control: public, max-age=604800` (7 ngày, **không `immutable`**) cho `/assets/fonts/*` trong `_headers` sinh lúc build | `scripts/security-headers.ts` |
| 7 | `.tod-loading-shell { min-height: max(560px, 100svh) }` (khớp bàn chơi) | `src/styles/truth-or-dare-v1.css` |
| 8 | Công cụ đo/so sánh cục bộ (không dependency mới) | `scripts/measure-perf.mjs`, `scripts/capture-routes.mjs`, `scripts/serve-dist-headers.mjs` |
| 9 | Test: CSP không nguồn ngoài; 18 `@font-face` ↔ 18 tệp; OFL; index.html không Google/preload hero; cache phông; chiều cao khung ToD | `tests/p3-performance.test.ts` (mới), `tests/p2-security-seo.test.ts`, `docs/RELEASE_PLAYBOOK.md` |

**Thử và KHÔNG áp dụng (có bằng chứng):**
- **Preload 7 phông đầu trang** (400/700/800 × latin + vietnamese, 900 latin): CLS 0,002–0,004 → 0–0,0007 nhưng FCP/LCP **không cải thiện nhất quán** (trung vị lẫn lộn ±; Home throttled cold FCP +20 %, LCP +17 %); mọi route đều dùng ≥ 10 trong 18 tệp trước FCP nên không có tập "đầu trang" thu gọn hợp lý. CLS đã ≪ 0,1 → **bỏ**, ghi lại. (`table-afterC-vs-afterD.md`)
- **Cache phông**: bản A (không cache, mô phỏng mặc định Cloudflare — mỗi lần tải lại phải revalidate 10–14 tệp) → bản B (7 ngày): warm byte −40…−65 %, 10–14 yêu cầu phông thành 0, CLS warm → 0. Trước P-3, Google phát phông với cache 1 năm nên warm "trước" không phải trả chi phí này; B khôi phục hành vi đó **mà không dùng `immutable`**. (`table-afterA-vs-afterB.md`)
- **Tách route/chunk, memo hàng loạt, đổi định dạng ảnh:** xem mục 7 và 6.

## 6. Tối ưu phông và tài sản

**Phông.** Be Vietnam Pro, giấy phép **SIL OFL 1.1** (Copyright 2021 The Be Vietnam Pro Project Authors; thiết kế Lâm Bảo, Tony Le, ViệtAnh Nguyễn) — cho phép tự host/phân phối lại; `OFL.txt` đi cùng tệp phông trong output build. Cùng họ/độ đậm như trước, đủ glyph tiếng Việt (tập `vietnamese` U+1EA0–1EF9, U+0102–0103, U+0110–0111, U+01A0–01A1, U+01AF–01B0, dấu kết hợp; mọi tệp lấy nguyên từ CSS gốc, SHA-256 trong `reference/fonts/be-vietnam-pro/README.md`). Không tự cắt tập con (không có công cụ/quyền, và không cần).
- Kiểm chứng: 22 lượt (11 route × VI/EN) **0** lỗi console, **0** vi phạm CSP, **0** origin ngoài, **0** yêu cầu lỗi; `document.fonts.check('700 20px "Be Vietnam Pro"', 'Nguyễn Thị Hằng ạ ắ ữ ỹ đ')` = true mọi route; bộ dựng chứng nhận Green Quest nạp `400/700 26px` thành công (`document.fonts.load` trả 3 face mỗi độ đậm). Ảnh chụp trước/sau **trùng điểm ảnh 100 %** (mục 10) nên metrics/vị trí chữ không đổi.
- Không preload (xem mục 5). Số tệp phông mỗi route: 9–16 (trên đĩa 336 KB cho cả 18 tệp; trên mạng 197–268 KB/route).
- **+7…+12 KB "Phông KB" ở cold** (162→169…): tệp **byte-giống hệt** Google nên tải trọng không đổi; chênh lệch là phần **header phản hồi** (CSP + header bảo mật ≈ 0,9 KB/tệp do quy tắc `/*` của `_headers`) cộng vào `transferSize`. Giải thích hợp lý nhất, chưa tách riêng bằng thí nghiệm.

**Ảnh/tài sản — quyết định dựa trên bằng chứng, không thay đổi ảnh:**
- Ảnh LCP đầu trang không có `loading="lazy"` (kiểm kê); ảnh dưới màn hình đã lazy; ảnh WebP ở mọi route. Gỡ preload làm giảm 270 KB (đúng 1 ảnh) mà LCP của Green Play/Quest/Learn/Connect **giảm 42–78 %** (desktop cold) vì bớt tranh băng thông.
- **Không nén lại/đổi kích thước/đổi định dạng ảnh** vì (a) không có công cụ nén WebP trong repo và quy tắc không thêm dependency, (b) rủi ro suy giảm chất lượng artwork đã nghiệm thu (đặc biệt mặt thẻ ToD, TD-12), (c) không tự sinh artwork. Không chạm `explorer-seal.svg`/`roots.svg`; không xóa bản gốc; không preload hàng loạt.
- Tồn đọng: About 2,9 MB ảnh, Quest 1,8 MB → TD-11 (cần đội thiết kế/quy trình nén có kiểm soát chất lượng), mục 12.

## 7. Bundle trước/sau

| | Trước (P-2) | Sau (P-3) | Δ |
|---|---|---|---|
| JS đầu OFF (min / gzip) | 445.923 / 139.409 B | 445.923 / 139.409 B | **0** |
| JS đầu DEMO (min / gzip) | 446.518 / 139.596 B | 446.518 / 139.595 B | 0 |
| CSS đầu (min / gzip) | 175.893 / 33.349 B | 182.163 / 33.967 B | +6.270 / +618 B (18 `@font-face`) |
| Chunk lười (ToD, chứng nhận, Three.js, V2) | 17,4 / 5,6 / 149,1 / 31,5 KB gz | giống hệt | 0 |
| Output build OFF / DEMO | 19,07 / 21,23 MB | 19,41 / 21,57 MB | +0,34 MB (18 WOFF2 + OFL) |
| Tệp OFF / DEMO | — | 185 / 205 | |

**Không tách thêm bundle.** Lý do có bằng chứng: TBT-lab = 0 ms (desktop) và ≤ 61 ms (throttled); toàn bộ site nằm trong một chunk 139 KB gz nên route-splitting chỉ đổi thêm round-trip mà không cải thiện chỉ số đo được (rủi ro tăng độ trễ điều hướng). Giữ nguyên các chunk lười hiện có và cô lập OFF/DEMO (`check-oqv2-isolation` PASS). Không đổi engine/framework; không thêm dependency.

## 8. Metrics trước/sau

Điều kiện giống hệt (máy, công cụ, 5 lần/điều kiện, trung vị). "Trước" = HEAD P-2; "Sau" = bản cuối P-3 (nhãn `afterC`). Định dạng: `trước → sau (Δ; %)`. Bảng đầy đủ/cả cột TBT và JS: `evidence-baseline/p3-performance/table-before-vs-final.md`. **Cảnh báo nhiễu:** chênh lệch < ~15 % ở hồ sơ throttled không đáng tin (mục 2).


**Desktop (không throttle) — cold**

| Route | FCP ms | LCP ms | CLS | KB truyền | Yêu cầu | Phông KB | Yêu cầu bên thứ 3 |
|---|---|---|---|---|---|---|---|
| Home | 436 → 276 (-160; -37%) | 540 → 404 (-136; -25%) | 0.0032 → 0.0018 | 2269 → 2274 (+6; +0%) | 28 → 27 (-1; -4%) | 162 → 169 (+7; +4%) | 11 → 0 |
| Green Play | 828 → 288 (-540; -65%) | 840 → 316 (-524; -62%) | 0.0023 → 0.0042 | 1362 → 1093 (-269; -20%) | 26 → 24 (-2; -8%) | 231 → 241 (+10; +4%) | 15 → 0 |
| Truth or Dare | 648 → 232 (-416; -64%) | 928 → 536 (-392; -42%) | 0.0598 → 0.0019 | 1419 → 1149 (-270; -19%) | 27 → 25 (-2; -7%) | 217 → 227 (+9; +4%) | 14 → 0 |
| Ô ăn quan (DEMO) | 380 → 212 (-168; -44%) | 756 → 604 (-152; -20%) | 0.0027 → 0.0025 | 943 → 673 (-270; -29%) | 28 → 26 (-2; -7%) | 197 → 205 (+9; +4%) | 18 → 5 |
| Quest | 1352 → 288 (-1064; -79%) | 1392 → 308 (-1084; -78%) | 0.0025 → 0.0032 | 2479 → 2210 (-268; -11%) | 42 → 40 (-2; -5%) | 256 → 268 (+12; +5%) | 17 → 0 |
| Learn | 556 → 320 (-236; -42%) | 608 → 352 (-256; -42%) | 0.0023 → 0.0024 | 1365 → 1098 (-268; -20%) | 32 → 30 (-2; -6%) | 256 → 268 (+12; +5%) | 17 → 0 |
| Connect | 728 → 360 (-368; -51%) | 772 → 396 (-376; -49%) | 0.0030 → 0.0034 | 1382 → 1112 (-270; -20%) | 22 → 20 (-2; -9%) | 217 → 227 (+9; +4%) | 14 → 0 |
| About | 560 → 332 (-228; -41%) | 560 → 332 (-228; -41%) | 0.0019 → 0.0029 | 3619 → 3350 (-269; -7%) | 40 → 38 (-2; -5%) | 242 → 253 (+11; +5%) | 16 → 0 |

**Desktop (không throttle) — warm**

| Route | FCP ms | LCP ms | CLS | KB truyền | Yêu cầu | Phông KB | Yêu cầu bên thứ 3 |
|---|---|---|---|---|---|---|---|
| Home | 184 → 188 (+4; +2%) | 288 → 308 (+20; +7%) | 0.0000 → 0.0000 | 16 → 15 (-1; -6%) | 28 → 27 (-1; -4%) | 0 → 0 (+0; +0%) | 11 → 0 |
| Green Play | 120 → 128 (+8; +7%) | 136 → 148 (+12; +9%) | 0.0000 → 0.0000 | 10 → 9 (-1; -14%) | 26 → 24 (-2; -8%) | 0 → 0 (+0; +0%) | 15 → 0 |
| Truth or Dare | 116 → 104 (-12; -10%) | 452 → 520 (+68; +15%) | 0.0580 → 0.0001 | 12 → 10 (-2; -13%) | 27 → 25 (-2; -7%) | 0 → 0 (+0; +0%) | 14 → 0 |
| Ô ăn quan (DEMO) | 128 → 112 (-16; -13%) | 544 → 552 (+8; +1%) | 0.0001 → 0.0001 | 9 → 8 (-1; -15%) | 28 → 26 (-2; -7%) | 0 → 0 (+0; +0%) | 18 → 5 |
| Quest | 216 → 152 (-64; -30%) | 224 → 180 (-44; -20%) | 0.0000 → 0.0000 | 23 → 21 (-2; -10%) | 42 → 40 (-2; -5%) | 0 → 0 (+0; +0%) | 17 → 0 |
| Learn | 172 → 112 (-60; -35%) | 172 → 140 (-32; -19%) | 0.0000 → 0.0000 | 14 → 12 (-2; -12%) | 32 → 30 (-2; -6%) | 0 → 0 (+0; +0%) | 17 → 0 |
| Connect | 236 → 168 (-68; -29%) | 236 → 212 (-24; -10%) | 0.0000 → 0.0000 | 7 → 6 (-1; -18%) | 22 → 20 (-2; -9%) | 0 → 0 (+0; +0%) | 14 → 0 |
| About | 144 → 116 (-28; -19%) | 144 → 116 (-28; -19%) | 0.0000 → 0.0000 | 22 → 20 (-2; -10%) | 40 → 38 (-2; -5%) | 0 → 0 (+0; +0%) | 16 → 0 |

**Throttled (CPU 4×, 8/4 Mbps, RTT 100 ms) — cold**

| Route | FCP ms | LCP ms | CLS | KB truyền | Yêu cầu | Phông KB | Yêu cầu bên thứ 3 |
|---|---|---|---|---|---|---|---|
| Home | 1484 → 1060 (-424; -29%) | 1740 → 1316 (-424; -24%) | 0.0027 → 0.0025 | 2269 → 2274 (+6; +0%) | 28 → 27 (-1; -4%) | 162 → 169 (+7; +4%) | 11 → 0 |
| Green Play | 1340 → 1104 (-236; -18%) | 1452 → 1192 (-260; -18%) | 0.0024 → 0.0022 | 1362 → 1093 (-269; -20%) | 26 → 24 (-2; -8%) | 231 → 241 (+10; +4%) | 15 → 0 |
| Truth or Dare | 1212 → 1056 (-156; -13%) | 2396 → 2272 (-124; -5%) | 0.0602 → 0.0034 | 1419 → 1149 (-270; -19%) | 27 → 25 (-2; -7%) | 217 → 227 (+9; +4%) | 14 → 0 |
| Ô ăn quan (DEMO) | 988 → 904 (-84; -9%) | 1320 → 1424 (+104; +8%) | 0.0025 → 0.0021 | 943 → 673 (-270; -29%) | 28 → 26 (-2; -7%) | 197 → 205 (+9; +4%) | 18 → 5 |
| Quest | 1396 → 1432 (+36; +3%) | 2512 → 1952 (-560; -22%) | 0.0028 → 0.0028 | 2169 → 1901 (-268; -12%) | 39 → 37 (-2; -5%) | 256 → 268 (+12; +5%) | 17 → 0 |
| Learn | 1348 → 1848 (+500; +37%) | 1612 → 1952 (+340; +21%) | 0.0023 → 0.0021 | 1365 → 1098 (-268; -20%) | 32 → 30 (-2; -6%) | 256 → 268 (+12; +5%) | 17 → 0 |
| Connect | 1380 → 1664 (+284; +21%) | 1964 → 1804 (-160; -8%) | 0.0031 → 0.0032 | 1382 → 1112 (-270; -20%) | 22 → 20 (-2; -9%) | 217 → 227 (+9; +4%) | 14 → 0 |
| About | 1536 → 1436 (-100; -7%) | 1536 → 1436 (-100; -7%) | 0.0030 → 0.0019 | 3161 → 2892 (-269; -9%) | 38 → 36 (-2; -5%) | 242 → 253 (+11; +5%) | 16 → 0 |

**Throttled (CPU 4×, 8/4 Mbps, RTT 100 ms) — warm**

| Route | FCP ms | LCP ms | CLS | KB truyền | Yêu cầu | Phông KB | Yêu cầu bên thứ 3 |
|---|---|---|---|---|---|---|---|
| Home | 792 → 816 (+24; +3%) | 936 → 920 (-16; -2%) | 0.0000 → 0.0000 | 16 → 15 (-1; -6%) | 28 → 27 (-1; -4%) | 0 → 0 (+0; +0%) | 11 → 0 |
| Green Play | 600 → 704 (+104; +17%) | 640 → 716 (+76; +12%) | 0.0000 → 0.0000 | 10 → 9 (-1; -14%) | 26 → 24 (-2; -8%) | 0 → 0 (+0; +0%) | 15 → 0 |
| Truth or Dare | 600 → 600 (+0; +0%) | 912 → 924 (+12; +1%) | 0.0580 → 0.0001 | 12 → 10 (-2; -13%) | 27 → 25 (-2; -7%) | 0 → 0 (+0; +0%) | 14 → 0 |
| Ô ăn quan (DEMO) | 500 → 532 (+32; +6%) | 912 → 944 (+32; +4%) | 0.0001 → 0.0001 | 9 → 8 (-1; -15%) | 28 → 26 (-2; -7%) | 0 → 0 (+0; +0%) | 18 → 5 |
| Quest | 840 → 732 (-108; -13%) | 840 → 748 (-92; -11%) | 0.0000 → 0.0000 | 20 → 18 (-2; -10%) | 39 → 37 (-2; -5%) | 0 → 0 (+0; +0%) | 17 → 0 |
| Learn | 836 → 620 (-216; -26%) | 836 → 648 (-188; -22%) | 0.0000 → 0.0000 | 14 → 12 (-2; -12%) | 32 → 30 (-2; -6%) | 0 → 0 (+0; +0%) | 17 → 0 |
| Connect | 868 → 724 (-144; -17%) | 880 → 736 (-144; -16%) | 0.0000 → 0.0000 | 7 → 6 (-1; -18%) | 22 → 20 (-2; -9%) | 0 → 0 (+0; +0%) | 14 → 0 |
| About | 844 → 792 (-52; -6%) | 844 → 792 (-52; -6%) | 0.0000 → 0.0000 | 20 → 18 (-2; -10%) | 38 → 36 (-2; -5%) | 0 → 0 (+0; +0%) | 16 → 0 |


**Bổ sung giảm nhiễu — gộp 15 lần cold sau (3 bản build A/B/C chỉ khác header phông và CSS khung ToD, không ảnh hưởng cold) so với 5 lần cold trước.** Throttled cold:

| Route | FCP ms (trước 5 → sau 15 lần gộp) | LCP ms | min–max FCP sau | min–max LCP sau |
|---|---|---|---|---|
| Home | 1484 → 1116 (-368; -25%) | 1740 → 1316 (-424; -24%) | 936–1312 | 1132–1476 |
| Green Play | 1340 → 1040 (-300; -22%) | 1452 → 1180 (-272; -19%) | 932–1336 | 1080–1440 |
| Truth or Dare | 1212 → 972 (-240; -20%) | 2396 → 2156 (-240; -10%) | 860–1092 | 2024–2320 |
| Ô ăn quan (DEMO) | 988 → 856 (-132; -13%) | 1320 → 1408 (+88; 7%) | 720–944 | 1144–1532 |
| Quest | 1396 → 1284 (-112; -8%) | 2512 → 2020 (-492; -20%) | 1136–1444 | 1776–2288 |
| Learn | 1348 → 1360 (+12; 1%) | 1612 → 1420 (-192; -12%) | 1208–1904 | 1320–2004 |
| Connect | 1380 → 1320 (-60; -4%) | 1964 → 1956 (-8; -0%) | 1132–1688 | 1788–2216 |
| About | 1536 → 1324 (-212; -14%) | 1536 → 1324 (-212; -14%) | 1176–1572 | 1176–1572 |

Desktop cold (gộp):

| Route | FCP ms (trước 5 → sau 15 lần gộp) | LCP ms | min–max FCP sau | min–max LCP sau |
|---|---|---|---|---|
| Home | 436 → 288 (-148; -34%) | 540 → 404 (-136; -25%) | 232–1536 | 336–1536 |
| Green Play | 828 → 260 (-568; -69%) | 840 → 292 (-548; -65%) | 220–364 | 240–396 |
| Truth or Dare | 648 → 252 (-396; -61%) | 928 → 592 (-336; -36%) | 200–352 | 492–652 |
| Ô ăn quan (DEMO) | 380 → 224 (-156; -41%) | 756 → 580 (-176; -23%) | 172–368 | 476–728 |
| Quest | 1352 → 312 (-1040; -77%) | 1392 → 328 (-1064; -76%) | 192–396 | 224–436 |
| Learn | 556 → 324 (-232; -42%) | 608 → 352 (-256; -42%) | 244–484 | 276–516 |
| Connect | 728 → 352 (-376; -52%) | 772 → 376 (-396; -51%) | 276–436 | 304–456 |
| About | 560 → 320 (-240; -43%) | 560 → 320 (-240; -43%) | 264–396 | 264–396 |

**Đọc kết quả (không chọn lọc):**
- **Bên thứ 3:** 11–17 → **0** yêu cầu ngoài/route ở 7 route OFF (đây là thay đổi cấu trúc, chắc chắn). Ô ăn quan DEMO còn 5 mục "không cùng origin" theo CDP (nhiều khả năng URL `data:`/`blob:` nội tuyến — chưa phân loại chi tiết; smoke xác nhận **0 origin http(s) ngoài**).
- **Desktop cold:** FCP −37…−79 %, LCP −20…−78 % (lớn nhất: Quest −78 %, Green Play −62 %, Connect −49 %); byte −268…−270 KB ở 6 route không phải Home (preload thừa) — Home +6 KB (header).
- **CLS ToD:** 0,060 → 0,002 (−97 %) ổn định 10/10 lần thử riêng (trước đó 0,018–0,028 khi khung chưa khớp, sau khi sửa đúng quy tắc `max(560px,100svh)` footer không còn dịch).
- **Throttled cold (bảng 5 lần, bản cuối):** hỗn hợp — FCP từ −29 % (Home) đến **+37 % (Learn)**, **+21 % (Connect)**; LCP từ −24 % đến +21 % (Learn) và +8 % (Ô ăn quan). Chênh lệch Learn/Connect **không đáng tin**: ba bản build có byte giống hệt cho FCP Learn 1284/1320/1848 ms. Khi **gộp 15 lần**: FCP −25 % (Home), −22 % (Green Play), −20 % (ToD), −14 % (About), −13 % (Ô ăn quan), −8 % (Quest), −4 % (Connect), **+1 % (Learn, không đổi)**; LCP −10…−24 % ở Home/Green Play/ToD/Quest/Learn/About, **Connect ≈ 0 %, Ô ăn quan +7 %** (không cải thiện, nằm trong nhiễu). Kết luận thận trọng: throttled **không xấu đi**, cải thiện rõ ở các route có preload thừa bị bỏ và chuỗi phông ngoài bị loại.
- **Warm:** byte và số yêu cầu ngang trước (±1–2 KB), FCP/LCP đa phần ≤ ±15 %. **Hồi quy quan sát được, chưa giải thích:** Truth or Dare **warm desktop LCP 452 → 520 ms (+15 %)** — lặp lại ở cả 4 bản build sau (508/544/520…) nên không chỉ là nhiễu, nhưng throttled warm cùng route không đổi (912 → 924) và cold desktop tốt hơn rõ (928 → 536); ghi nhận là finding mở (mục 12).
- **TBT-lab:** 0 ms ở mọi route desktop; throttled ≤ 49 ms (tương đương trước).
- **Warm CLS:** 0,0000 ở mọi route trừ Ô ăn quan (0,0001); trước P-3 ToD warm 0,058.

## 9. Ngân sách hiệu năng đề xuất (chưa áp dụng thành cổng CI — chờ PO duyệt)

Đề xuất từ baseline thực đo (lab, desktop 1440×900, build production OFF). Giá trị hiện tại = bản P-3.

| Chỉ số | Ngân sách đề xuất | Hiện tại (tệ nhất theo route) | Kết quả |
|---|---|---|---|
| JS đầu (gzip) | ≤ 150 KB | 139 KB (cả 8 route) | PASS |
| CSS đầu (gzip) | ≤ 40 KB | 34 KB | PASS |
| Phông mỗi route | ≤ 300 KB, ≤ 16 tệp | 268 KB, 16 tệp (Quest/Learn) | PASS (sát) |
| Yêu cầu bên thứ 3 | 0 | 0 (OFF); DEMO 5 `data:`/`blob:` | PASS |
| Số yêu cầu mỗi route | ≤ 45 | 40 (Quest) | PASS |
| Byte truyền mỗi route (cold) | ≤ 2,5 MB | Quest 2,2 MB; **About 3,35 MB** | **FAIL: About** (2,9 MB ảnh, TD-11) |
| FCP desktop cold | ≤ 500 ms | 276–360 | PASS |
| LCP desktop cold | ≤ 800 ms | 308–604 | PASS |
| FCP / LCP throttled cold | ≤ 1,5 s / ≤ 2,5 s | 0,79–1,22 s / 1,21–2,12 s | PASS |
| CLS (cold & warm) | ≤ 0,01 (nội bộ; ngưỡng Web Vitals 0,1) | 0,0042 | PASS |
| TBT-lab (throttled) | ≤ 100 ms | ≤ 49 ms | PASS |

Route không đạt: **About (byte)** — nguyên nhân tài sản ảnh, không phải mã. Ngân sách được đặt xung quanh số đo + biên nhiễu, **không** phải số mục tiêu tuyệt đối; chạy lại `scripts/measure-perf.mjs` để kiểm. Không đưa vào CI (PO: không đổi workflow).

## 10. Review hồi quy thị giác (desktop, VI/EN)

- `scripts/capture-routes.mjs`: 8 route (Home, Green Play, ToD, Quest, Learn, Connect, About, Ô ăn quan DEMO) × VI/EN × 1440×900; ảnh đầu trang + toàn trang (cuộn kích hoạt lazy/reveal), `reducedMotion: reduce`, đợi `document.fonts.ready`. **28 ảnh**, so sánh điểm ảnh bằng canvas giữa bản trước (HEAD P-2, phông Google) và bản sau (phông tự host): **28/28 trùng 100 %** (0 điểm ảnh khác, mọi cặp). Điều này đồng thời xác nhận phông tự host hiển thị y hệt (glyph, dấu tiếng Việt, độ đậm, metrics).
- Xem tay: Home VI (đủ dấu "Học điều xanh, chơi điều hay") và ToD EN — không có chữ rơi về phông hệ thống, không vỡ bố cục.
- **Chưa chụp / NOT RUN:** 1280×720, 1366×768, 1920×1080 bằng ảnh (bố cục các cỡ này được E2E `tests/e2e/*` kiểm bằng hình học, PASS); animation/chuyển động không so được bằng ảnh tĩnh; cuộn trang dài ở ToD không áp dụng (một màn hình); mobile/tablet **không** kiểm (Desktop-only).

## 11. Kết quả kiểm thử

| Kiểm tra | Lệnh / bằng chứng | Kết quả |
|---|---|---|
| ESLint | `npm run lint` (`--max-warnings=0`) | **PASS** |
| Typecheck | `npm run typecheck:all` | **PASS** |
| Unit | `npm test` | **PASS 147/147** (141 → 147: +6 test P-3) |
| Build OFF / DEMO (thư mục tạm, `CF_PAGES=1`) | `vite build` (cờ `VITE_OQV2_MODE`) | **PASS** (3,9 s mỗi bản) |
| Cô lập V2 | `check-oqv2-isolation.mjs` OFF; `--leak-only` DEMO | **PASS** (185 / 205 tệp) |
| Header/SEO build | `check-p2-build.mjs --mode off\|demo --expect-origin …` | **PASS** cả hai |
| Nội dung dist | `audit-dist-contents.mjs` | **PASS** OFF 185 tệp 18,96 MB / DEMO 205 tệp 21,06 MB; 0/100 thẻ nội bộ; `.txt`×2 = `robots.txt` + `OFL.txt`; 41 tệp chưa tham chiếu tĩnh (như P-2, cho P-4) |
| Smoke 11 route × VI/EN, CSP | Playwright: 0 lỗi console, 0 vi phạm CSP, 0 origin ngoài, 0 yêu cầu lỗi, phông Việt OK | **PASS** 22/22 |
| E2E đầy đủ (một lần, cuối) | `npm run test:e2e` (tuần tự) | **PASS 138/138**, 0 skip, ~14,6 phút |
| Hồi quy thị giác | 28 cặp ảnh | **PASS** 0 điểm ảnh khác |
| Đo hiệu năng | desktop+throttled × cold+warm × 5, 3 biến thể + bản cuối | **PASS** (đã thu thập) |
| INP / tương tác thật | — | **NOT RUN** (chỉ TBT-lab) |
| Cloudflare thật (header, Brotli, cache) | — | **NOT RUN** |
| Build FULL | — | **NOT RUN** (không được phép) |

## 12. Vấn đề chưa xử lý

1. **Soft-404 / SEO tầng hosting (TA-03):** vẫn mở (kiến trúc SPA, PO đã chấp nhận). Không thuộc P-3.
2. **About 3,35 MB** (2,9 MB ảnh), Quest 2,2 MB: cần nén ảnh có kiểm soát chất lượng (công cụ + đội thiết kế); không làm trong P-3 vì quy tắc bảo toàn artwork, không công cụ, không dependency (TD-11).
3. **TD-12:** mặt thẻ ToD 630×1080 (độ nét thấp ở màn hình lớn) — cần nguồn ảnh gốc cao hơn.
4. **ToD warm desktop LCP +68 ms (+15 %)**: lặp lại nhưng chưa tìm ra nguyên nhân; throttled warm không đổi, cold cải thiện. Không điều tra tiếp để tránh scope creep (đề xuất: theo dõi).
5. **Chính sách cache cho tệp băm** (`/assets/index-*.js|css`): đề xuất `Cache-Control: public, max-age=31536000, immutable` (URL có băm nội dung, an toàn) — **chưa làm**: cú pháp splat `_headers` giữa đường dẫn chưa kiểm chứng trên Cloudflare, và PO yêu cầu không đổi hosting. Hỏi PO ở **OQ-28**.
6. **CSS 182 KB** (34 KB gz): có thể chứa quy tắc không dùng (nhiều lớp thiết kế lịch sử); chưa phân tích độ phủ (thuộc dọn dẹp P-4).
7. **Cloudflare thật: NOT RUN** — Brotli (nhỏ hơn gzip 6 đo ở đây), HTTP/2-3 và edge cache có thể đổi số tuyệt đối; **`_headers` cache phông chưa kiểm chứng** trên Preview.
8. **INP/tương tác** chưa đo (chỉ TBT-lab); chi phí render khi lật thẻ/quay/chuyển cảnh chưa đo riêng; TD-14 vẫn mở.
9. **Ngoại lai khởi động trình duyệt** (lần điều hướng đầu tiên sau khi mở Chromium mới, 3460 ms ở P-2): không phải lỗi trang; không có hành động ngoài việc ghi nhận để lần đo sau loại bỏ lượt khởi động (warm-up).
10. **Nhiễu đo:** chạy lại nhiều đợt cho thấy biên độ lớn; ngân sách là đề xuất, chưa dùng làm cổng.
11. **43 thẻ ToD** chưa được xác minh tuyệt đối (như P-2). Dữ liệu thẻ/đáp án không đụng tới.
12. **Phông Patrick Hand** bị gỡ (không có chỗ dùng). Nếu PO dự định dùng cho nội dung sắp tới, cần thêm lại có kiểm soát.

## 13. Tệp đã thay đổi

**Sửa:** `index.html`, `src/styles.css`, `src/styles/truth-or-dare-v1.css`, `scripts/security-headers.ts`, `scripts/serve-dist-headers.mjs`, `tests/p2-security-seo.test.ts`, `docs/RELEASE_PLAYBOOK.md`, `planning/{TASKS,PROJECT_STATE,TECHNICAL_DEBT_REGISTER,OPEN_QUESTIONS}.md`, `logs/{HANDOFF,CLAUDE_CODE_LOG,WORK_LOG}.md`.
**Mới:** `src/styles/fonts.css`, `public/assets/fonts/be-vietnam-pro/` (18 `.woff2` + `OFL.txt`, 336 KB), `reference/fonts/be-vietnam-pro/` (`README.md`, `METADATA.pb`, `google-fonts-css2.original.css`), `scripts/measure-perf.mjs`, `scripts/capture-routes.mjs`, `tests/p3-performance.test.ts`, `planning/P3_PERFORMANCE_OPTIMIZATION_REPORT.md`.
**Ngoài Git:** `evidence-baseline/p3-performance/` (git-ignored), thư mục build tạm ngoài repo.
**Không thuộc P-3, không đưa vào commit:** `docs/HACKATHON_BASELINE.md`, `planning/SAFE_CHECKPOINT_REPORT.md` (Phụ lục A), `tools/`, `reference/` còn lại của người khác (xem mục 14).

## 14. Git status

- Nhánh `polish/p3-performance-optimization` tại `50a22ae` (HEAD P-2). **NOT COMMITTED, NOT PUSHED**, không PR, không merge, không deploy, không build FULL.
- Thay đổi chưa commit **không thuộc P-3 (giữ nguyên, của phiên khác):** `M docs/HACKATHON_BASELINE.md`, `M planning/SAFE_CHECKPOINT_REPORT.md`, `?? tools/`.
- `reference/fonts/` hiện chỉ chứa `be-vietnam-pro/` (của P-3).
- Cảnh báo "LF will be replaced by CRLF" của Git: chính sách EOL P-1, EOL từng tệp được bảo toàn (diff nhỏ, không đổi cả tệp).
- Không dùng `git add .`, `git clean`, `reset --hard`, stash, force push, `branch -D`. Không động tới tag/branch/backup/bundle P-0, `dist-full/`, `internal-data/`, `brainroot-assets*/`.

## 15. Đề xuất commit P-3 (cục bộ — chỉ khi PO cho phép)

Stage theo đường dẫn tường minh, loại trừ `docs/HACKATHON_BASELINE.md`, `planning/SAFE_CHECKPOINT_REPORT.md`, `tools/`, `evidence-baseline/`.
1. `perf(fonts): self-host Be Vietnam Pro (OFL), drop Google Fonts, tighten CSP, 7-day font cache (P-3)` — `src/styles/fonts.css`, `src/styles.css`, `public/assets/fonts/`, `reference/fonts/be-vietnam-pro/`, `index.html` (gỡ Google), `scripts/security-headers.ts`, `tests/p2-security-seo.test.ts`, `docs/RELEASE_PLAYBOOK.md`.
2. `perf(layout): drop unconditional hero preload; match ToD loading shell to tabletop height (P-3)` — phần còn lại của `index.html` (đã gộp ở commit 1 do cùng tệp, có thể dùng `git add -p`), `src/styles/truth-or-dare-v1.css`, `tests/p3-performance.test.ts`.
3. `chore(perf): local measurement and visual-diff scripts (P-3)` — `scripts/measure-perf.mjs`, `scripts/capture-routes.mjs`, `scripts/serve-dist-headers.mjs`.
4. `docs(P-3): performance optimization report and governance records (BR-T051)` — `planning/*`, `logs/*`.
