# Release Playbook — Brainroot website (BR-T041 / BR-T046)

Cloudflare Pages là website production chính thức duy nhất (canonical production); GitHub Pages hoạt động như **Redirect Gateway** tự động chuyển hướng sang Cloudflare Pages (`BR-T046`). **Không push/PR/merge/deploy cho tới khi Product Owner ra lệnh trực tiếp.**

## 1. Cấu hình theo host
| | Cloudflare Pages (canonical production) | GitHub Pages (Redirect Gateway) |
|---|---|---|
| Build / Deploy | Production FULL: `npm run build:full`, upload `dist-full/` qua Wrangler. Preview Git: `npm ci && npm run build`, output `dist` | workflow `.github/workflows/deploy.yml` chạy CI (`typecheck`, `lint`, `test`, `build`) và chỉ upload/deploy `github-pages-redirect/` từ `main` |
| Base URL | `/` — tự đặt khi `CF_PAGES=1` (Cloudflare đặt sẵn), hoặc `VITE_BASE_PATH=/` | `/brainroot-2.0/` (chỉ bỏ prefix này ở đầu pathname và chuyển hướng về `https://brainroot-55i.pages.dev`) |
| SPA / deep-link | Cloudflare tự fallback về `index.html` **khi không có `404.html`**; lệnh build của dashboard Cloudflare xóa `dist/404.html` (`rm -f dist/404.html` trong build command; repo không tự xóa); `npm run build:full` (host cloudflare) tự xóa | `github-pages-redirect/index.html` và `404.html` tự động `location.replace()` sang `https://brainroot-55i.pages.dev`, giữ nguyên đường dẫn, query và hash; vẫn giữ `public/404.html` và base `/brainroot-2.0/` trong source nếu cần build lại |
| Chế độ V2 | biến môi trường Pages: `VITE_OQV2_MODE` | Không phục vụ bản React OFF trên GitHub Pages nữa (chuyển hướng toàn bộ sang Cloudflare production FULL) |

Đã kiểm thử bằng máy chủ mô phỏng hai host trên 4 bản build (gh/cf × cờ tắt/bật): deep-link `/games/fact-act`, `/learn`, `/about`, `/games/o-an-quan-xanh`, `/games/o-an-quan-xanh/play?x=1#h` và 404 đều đúng. Xem trạng thái production và bằng chứng release mới nhất trong `planning/PROJECT_STATE.md`.

## 2. Ba chế độ phát hành (BR-T042)
Chọn bằng biến build `VITE_OQV2_MODE`. **Mặc định OFF.** (`VITE_ENABLE_OQV2=true` cũ chỉ còn nghĩa là DEMO, không bao giờ là FULL.)

| Chế độ | Cấu hình build | Nội dung V2 | Kiểm tra bắt buộc |
|---|---|---|---|
| **OFF** (mặc định) | không đặt gì (hoặc `VITE_OQV2_MODE=off`) | không có: mã, asset, thẻ đều bị loại; `/games/o-an-quan-xanh/play` → 404 của app | `node scripts/check-oqv2-isolation.mjs dist` |
| **DEMO** | `VITE_OQV2_MODE=demo` | trò chơi đầy đủ, thẻ DEMO tự viết (nhãn "THẺ DEMO") | `node scripts/check-oqv2-isolation.mjs dist --leak-only` |
| **FULL** | `VITE_OQV2_MODE=full` + `OQV2_PUBLICATION_APPROVAL=<mã văn bản cho phép>` + `OQV2_DECK_FILE=<đường dẫn bộ thẻ>` | trò chơi đầy đủ với 100 thẻ gốc + đáp án + tiêu chí | `node scripts/check-oqv2-isolation.mjs dist --full` (OQV2_DECK_FILE trỏ cùng tệp) |

Quy tắc của FULL (thực thi trong `scripts/oqv2-release.ts`, có unit test):
- Thiếu `OQV2_PUBLICATION_APPROVAL` → **build thất bại** với thông báo rõ ràng. Thiếu/hỏng tệp bộ thẻ hoặc không đủ 100 thẻ phân bố 7/7/6 → **build thất bại**. Không bao giờ âm thầm chuyển sang DEMO.
- `npm run dev` (chế độ `dev`) vẫn dùng `internal-data/cards.internal.json` nếu có, để phát triển/kiểm thử cục bộ.
- Siêu dữ liệu nguồn (tên PDF, số trang) bị bỏ khỏi bundle FULL.
- Đặt `OQV2_PUBLICATION_APPROVAL` là tuyên bố rằng quyền công bố đã được cấp **bằng văn bản**; không đặt nó "cho chạy thử" trên pipeline thật.

**Cảnh báo bảo mật:** mọi dữ liệu đưa vào bundle (kể cả FULL) được gửi tới trình duyệt và người dùng có thể xem/tải (DevTools, tải tệp JS). Cờ tính năng, minify, đặt tên chunk **không** phải biện pháp bảo mật. Nếu cần giữ đáp án bí mật phải kiểm tra phía máy chủ, hiện chưa có.

Ba kiểm tra tách biệt: *loại trừ khi OFF*, *chống rò rỉ khi DEMO*, *đủ 100 thẻ và không lộ siêu dữ liệu khi FULL*. Với cả ba, đã thử 6 biến thể (chế độ × host) trong thư mục tạm; bản FULL thử dùng mã tham chiếu thử, không commit, không triển khai.

## 2b. Ngôn ngữ
Giao diện V2 có VI/EN theo ngôn ngữ chung của website (`useI18n`); đổi ngôn ngữ giữa ván không mất tiến độ. Nội dung thẻ giữ tiếng Việt gốc (không dịch; `OQ-21`). Tên người chơi mặc định được đặt theo ngôn ngữ lúc bắt đầu ván.

## 3. Cờ tắt không có nghĩa là repo được bảo mật
Repository vẫn chứa: mã V2, art ArtPack V3 (`src/features/oanquan-v2/assets/`), tài liệu `docs/oanquan-v2/`, thẻ DEMO. Nếu repo công khai, những thứ này hiển thị. Đã quét toàn bộ lịch sử git và cây làm việc: **không** có 100 thẻ thật/đáp án/PDF/`internal-data` (`internal-data/` gitignore; không PDF nào được theo dõi). Chỉ một tiêu đề thẻ mẫu ("Ma Trận Rửa Bát") đã có sẵn trong tài liệu G0.5 từ BR-T033.

## 4. Phạm vi duyệt RC1

- Product Owner đã duyệt công bố 100 thẻ gốc, đáp án và tiêu chí đánh giá cho Hackathon, tham chiếu `BR-RC1-PUBLICATION-20261124` (OQ-19). Quyết định bao gồm deploy Cloudflare production thủ công và tắt automatic production deployments.
- Quyền ArtPack V3 cho RC1/Hackathon đã được duyệt theo OQ-20. Quyền thương mại theo BR-T002, nội dung Fact–Act theo BR-T005 và dịch bộ thẻ theo OQ-21 theo dõi ở các mục riêng.
- Theo ma trận Desktop-only trong [QUALITY_AND_TESTING.md](QUALITY_AND_TESTING.md). Màn hình nhỏ chỉ smoke truy cập.

## 5. Preview Git và GitHub Pages

Cloudflare Preview vẫn build từ các nhánh ngoài `main`, mặc định OFF. GitHub Pages (`https://quanggaming418-debug.github.io/brainroot-2.0/`) là **Redirect Gateway** chuyển hướng toàn bộ truy cập sang `https://brainroot-55i.pages.dev/` (không deploy bản React OFF lên GitHub Pages). Deploy FULL lên Cloudflare production tiếp tục thực hiện từ artifact cục bộ để Git không cần chứa bộ dữ liệu nguồn.

## 6. Build FULL và triển khai Cloudflare Pages (RC1)

### 6.0 Cấu hình đã xác minh ngày 24/11/2026

- Pages project `brainroot` giữ Git integration và URL [brainroot-55i.pages.dev](https://brainroot-55i.pages.dev/). Production branch `main`, automatic production deployments **tắt**, automatic preview deployments **mọi nhánh ngoài production**. Pages vẫn báo check cho các preview PR.
- Build command của preview giữ nguyên, output `dist`. `CF_PAGES=1` đặt base `/`; build command xử lý `dist/404.html`. npm và `package-lock.json` là nguồn dependency, không thêm lại `bun.lock`.
- **Production:** Cloudflare production FULL `702ff636-905f-4248-8259-92764ebf186a`, build từ `main` `64d750ebc7eb95ff2d30be4145217f069ae6453a` (PR #26, gỡ nhãn bản thảo Learn). Rollback về FULL `3c115ef7-01ba-4aeb-b4dd-b69a6da9746a` (BR-T047), rồi `10feaa4b-e3a9-46e6-bf9c-452958c9430e`. Automatic production deployments tắt; preview Git tiếp tục. **Từ R1 (03/12/2026) mặc định là Responsive**; `VITE_LAYOUT_MODE=desktop` bật lại Desktop-only. Bản FULL mới phải build lại từ commit phát hành (không dùng `dist-full/` cũ, vốn là Desktop-only).
- Worker phụ `brainroot-2-0` chỉ phục vụ bản tĩnh trên hostname Worker riêng. Đã ngắt kết nối Git ở chính Worker để dừng build dư thừa, giữ Worker và deployment đã có.

### 6.1 Quy trình phát hành FULL

1. Xác minh scope công bố đã được Product Owner phê duyệt. Lưu ID deployment production hiện tại và cấu hình Branch control để rollback. Kiểm tra `main` là production branch và automatic production deployments đang tắt.
2. Trên máy có bộ thẻ, chạy các lệnh bên dưới. Wrangler cần quyền Pages write. Nếu phiên hết hạn, chạy `npx wrangler login` và để Product Owner hoàn thành xác thực trình duyệt. Giữ tệp bộ thẻ và output FULL ngoài Git. Cloudflare Git build dùng OFF/DEMO, vì không có dữ liệu nguồn.

```powershell
$env:OQV2_PUBLICATION_APPROVAL = "<tham chiếu phê duyệt>"
npm ci
npm run build:full
node scripts/check-oqv2-isolation.mjs dist-full --full
npx wrangler pages deploy dist-full --project-name brainroot --branch main
```

3. Xác nhận deployment thành công và là production hiện hành của project. Kiểm tra URL chính, CTA ở trang chủ, thư viện và trang chi tiết, nhãn bộ 100 thẻ, đổi VI/EN, tải lại deep-link, hoàn thành một ván và quay về trang chủ. Dùng `/?preview=oanquan3d` để mở prototype rollback.
4. Nếu cần rollback, chọn deployment trước đó trong Pages → Deployments → Rollback. Giữ automatic production deployments tắt khi rollback thủ công để Git không tự ghi đè production.
5. Preview Git tiếp tục theo Branch control của project. Chỉ upload FULL lên các URL thuộc phạm vi được duyệt.

### 6.2 Header bảo mật, CSP và SEO kỹ thuật (P-2 / BR-T050)

Mọi bản build (`vite build`, kể cả `npm run build:full`) tự phát thêm vào thư mục output các tệp sau, nên `wrangler pages deploy dist-full` và build Git của Cloudflare đều mang theo chúng:

- `_headers` (sinh bởi `scripts/security-headers.ts`): CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`, `Cross-Origin-Opener-Policy`; `X-Robots-Tag: noindex` cho `/screenshots-16-9/*`; R2 (OQ-28a): `Cache-Control: public, max-age=31536000, immutable` chỉ cho `/assets/*.js` và `/assets/*.css` (tệp có băm nội dung; chưa kiểm cú pháp trên Cloudflare Preview). CSP không có `unsafe-eval`, không `unsafe-inline`, không ký tự đại diện; khối `<style>` nội tuyến của chế độ desktop-only được cho phép bằng **băm sha256** tính từ chính nội dung được chèn. Không còn nguồn ngoài nào (từ P-3 phông Be Vietnam Pro được tự host tại `/assets/fonts/be-vietnam-pro/`, giấy phép SIL OFL 1.1 kèm theo; `fonts.googleapis.com` và `fonts.gstatic.com` đã được gỡ khỏi CSP).
- `robots.txt` (luôn có; chặn `/screenshots*`) và `sitemap.xml` (chỉ khi biết origin: `CF_PAGES=1` dùng `https://brainroot-55i.pages.dev`, hoặc `VITE_SITE_URL=https://…`). Sitemap theo chế độ build: OFF = 7 route; DEMO/FULL thêm `/games/o-an-quan-xanh/play`.
- `og:image`/`twitter:*` tuyệt đối trong `index.html` (cùng điều kiện origin). Canonical, `og:url`, `og:title` và `robots` theo route được đặt **ở trình duyệt sau khi JS chạy** (không có SSR).

Kiểm tra sau build (chỉ đọc):

```powershell
node scripts/check-p2-build.mjs dist --mode off --expect-origin https://brainroot-55i.pages.dev
node scripts/audit-dist-contents.mjs dist
node scripts/serve-dist-headers.mjs dist 4180   # máy chủ cục bộ mô phỏng _headers + SPA fallback (KHÔNG thay thế kiểm tra trên Cloudflare)
```

**Chưa kiểm chứng trên hosting thật.** Trước khi gộp vào `main`, mở URL Cloudflare Preview của nhánh và xác nhận bằng DevTools/`curl -I`: header có mặt trên `/` và trên một đường dẫn sâu (ví dụ `/quest`), không có vi phạm CSP ở console trên mọi route, phông Google Fonts vẫn tải, chứng nhận Quest tải PNG/PDF được. Sau khi đổi origin hoặc thêm dịch vụ ngoài phải cập nhật `scripts/security-headers.ts` rồi build lại.

## 7. Trước khi push (rà soát PR đơn nhất)
Xem `planning/PROJECT_STATE.md` và nội dung PR dự thảo do BR-T042 chuẩn bị. Quyền công bố art V3 trên repo công khai và website cho Hackathon đã được Product Owner xác nhận (24/11/2026, `OQ-20`), nguồn gốc ghi ở `docs/oanquan-v2/ASSET_AUDIT_DRAFT.md` §5; không bao gồm quyền thương mại hay cấp phép lại. Còn lại: khai báo AI nếu BTC yêu cầu (`docs/HACKATHON_COMPLIANCE.md`).

## Ghi chú vận hành thực tế (R3, 03/12/2026)
- Merge/push vào `main` hiện tự kích hoạt build production từ Git (không có dữ liệu FULL). Sau mỗi thay đổi mã trên `main`, deploy lại FULL thủ công (`npm run build:full` → `wrangler pages deploy <thư mục mới> --project-name brainroot --branch main`). Commit chỉ tài liệu dùng `[CF-Pages-Skip]`.
- Deploy tay luôn xóa `404.html` (mất SPA fallback nếu còn). Production hiện tại: deployment `555438d4-3474-49e2-95b5-161694119464`, rollback `702ff636-905f-4248-8259-92764ebf186a`.
