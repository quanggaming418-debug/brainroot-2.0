# TECHNICAL_DEBT_REGISTER — tổng hợp sau Desktop UI/UX Closeout (02/12/2026)

> **Chỉ ghi nhận và phân loại.** Chưa thực hiện Technical Audit hoặc Technical Polish. Nguồn: các lượt triển khai UI/UX 30/11–02/12/2026 (Homepage, Green Play, Truth or Dare, Ô ăn quan xanh, Quest + Certificate, Learn, Connect, About, điều hướng). Mức độ: **H** cao (nên xử lý trước phát hành), **M** trung bình, **L** thấp. Mỗi mục là đề xuất cho task Technical Polish sau, không phải cam kết.

## Cập nhật P-1 Engineering Foundation (02/12/2026, PO đã nghiệm thu; đã commit cục bộ)

| ID | Trạng thái sau P-1 | Bằng chứng |
|---|---|---|
| TD-01 | **RESOLVED** | `eslint.config.js` ignore kit; `npm run lint` PASS (149 tệp, 0 lỗi, 0 cảnh báo) ở repo đầy đủ và checkout sạch; không tắt rule |
| TD-02 | **MỘT PHẦN** | `.gitignore` bảo vệ kit, `brainroot-assets*/`, `evidence-baseline/`, `*.tsbuildinfo`; còn `tools/oanquan-rules-form/` untracked (PO quyết định); thư mục vật lý chưa di chuyển |
| TA-04 | **RESOLVED** | `tsx` 4.23.15 cố định + lockfile; `npm ci` sạch PASS; script dùng bản local |
| TA-05 | **RESOLVED** | `tsconfig.node.json`, `typecheck:tests`/`typecheck:all` PASS; strict giữ nguyên |
| TA-17 | **RESOLVED** | `.gitattributes`: SVG/JSON `eol=lf`, nhị phân tường minh; clone Windows mặc định giữ đúng hash seal/roots. **Đính chính:** audit ghi sai "không có `.gitattributes`" (đã có `* text=auto`) |
| TD-04, TA-09, TA-03, TA-06, TA-08, TA-12, TA-15, … | **CHƯA XỬ LÝ** | ngoài phạm vi P-1 |

Chi tiết: `planning/P1_ENGINEERING_FOUNDATION_REPORT.md`. TD-01, TA-04, TA-05, TA-17 đã `RESOLVED` (PO nghiệm thu P-1, có bằng chứng kiểm thử). TD-02 vẫn `MỘT PHẦN`.

## Cập nhật P-2 Security & Release Readiness (02/12/2026, PO nghiệm thu có điều kiện; ACCEPTED_LOCAL, đã commit cục bộ)

| ID | Trạng thái sau P-2 | Bằng chứng / ghi chú |
|---|---|---|
| TA-09 | **RESOLVED (cục bộ)** | lockfile `cross-spawn` 7.0.6 → 7.1.2; `npm audit` 0, `--omit=dev` 0; `npm ci` sạch PASS. Dev-only, không đổi dependency khai báo |
| Node `engines` | **RESOLVED (khai báo)** | `>=22.13.0` = giao các `engines` trong lockfile; CI Node 24, local 24.16. **Node của Cloudflare chưa xác minh** → OQ-27 |
| TA-08 | **CHUẨN BỊ TRONG REPO, CHƯA XÁC MINH TRÊN HOSTING** | `_headers` sinh lúc build; 0 vi phạm CSP trong Chromium trên OFF/DEMO; phép thử âm bị chặn. Phải kiểm trên Cloudflare Preview |
| TA-03 | **MỘT PHẦN** (soft-404 = finding chưa resolved, PO chấp nhận kiến trúc SPA) | robots/sitemap/og/twitter/canonical-runtime/noindex-runtime xong; **soft-404 (HTTP 200 cho URL lạ), canonical không có trong HTML ban đầu, redirect HTTP, hreflang: CHƯA** (cần hosting/SSR) |
| TA-07 | **GIẢM THIỂU** | `Disallow`, `X-Robots-Tag`, `noindex` runtime; tệp và route còn → OQ-26/P-4 |
| TA-10 | **GHI NHẬN** | Google Fonts là yêu cầu ngoài duy nhất; CSP cho phép tường minh; tự host cần phép → OQ-27 |
| TA-14 | **RESOLVED (closeout)** | 3 manifest chuyển khỏi `public/` sang `reference/` (giữ nguyên byte, SHA-256 trước = sau); 0 manifest trong dist OFF/DEMO; test + `audit-dist-contents` chặn tái diễn. Thông tin provenance/quyền giữ trong hồ sơ nội bộ |
| P2-N1 | **RESOLVED** | title route V2 khi bật (OFF vẫn NotFound) |
| P2-N2 | **MỞ** | `og:image` = artwork Hero (AI-generated, quyền chưa chốt, OQ-22) |
| P2-N3 | **MỞ (nit)** | `<link rel=preload>` Hero trong `index.html` tĩnh → cảnh báo console ở route khác `/` |

Chi tiết: `planning/P2_SECURITY_RELEASE_READINESS_REPORT.md`.

## Cập nhật P-3 Performance Optimization (02/12/2026; IMPLEMENTED_LOCAL, chưa commit)

| ID | Trạng thái sau P-3 | Bằng chứng / ghi chú |
|---|---|---|
| TA-10 | **RESOLVED (cục bộ)** | Be Vietnam Pro tự host (OFL kèm theo); CSP không còn `fonts.googleapis.com`/`fonts.gstatic.com`; smoke 22/22: 0 origin ngoài, 0 vi phạm CSP. Cần kiểm trên Cloudflare Preview (`_headers` mới) |
| P2-N3 | **RESOLVED** | Gỡ preload tĩnh hero; smoke 0 cảnh báo console |
| TD-11 | **MỞ — đã đo** | Ngân sách: About 3,35 MB (2,9 MB ảnh) vượt đề xuất 2,5 MB/route; Quest 2,2 MB. Không nén lại trong P-3 (không công cụ, rủi ro chất lượng artwork) |
| TD-12 | **MỞ** | Không đổi |
| TD-14 | **MỞ** | INP/tương tác chưa đo (chỉ TBT-lab = 0) |
| TD-15 | **GHI NHẬN** | Chunk Three.js đã lười; JS đầu 139 KB gz, TBT 0 → không tách thêm (bằng chứng trong báo cáo §7) |
| P3-N1 | **MỞ (nit)** | CSS đầu 182 KB (34 KB gz) chưa phân tích độ phủ → P-4 |
| P3-N2 | **MỞ** | ToD warm desktop LCP +68 ms (+15 %), lặp lại nhưng chưa giải thích; throttled warm không đổi |
| P3-N3 | **MỞ** | Cache tệp băm `/assets/*` (đề xuất `immutable` chỉ cho URL băm) chưa làm → OQ-28; Cloudflare thật NOT RUN (Brotli/edge cache/`_headers` cache phông) |
| P3-N4 | **GHI NHẬN** | Harness đo: lần điều hướng cold đầu tiên sau khi mở Chromium chậm bất thường (3460 ms ở P-2) — cần warm-up khi đo lại; giải thích "3,2 s LCP Home" của audit |
| P3-N5 | **GHI NHẬN** | Phông Patrick Hand bị gỡ (không dùng trong `src/`) |

Chi tiết: `planning/P3_PERFORMANCE_OPTIMIZATION_REPORT.md`.

## A. Quy trình, công cụ, kiểm thử
| ID | Mức | Vấn đề | Ghi chú |
|---|---|---|---|
| TD-01 | M | `npm run lint` (`eslint .`) FAIL (51 lỗi `no-undef`, thuần từ các thư mục `*-FinalDesignKit/` cục bộ chưa vào Git). `npx eslint src tests scripts vite.config.ts` PASS. | Cần `ignores` cho thư mục kit trong `eslint.config.*`, hoặc di chuyển kit ra ngoài repo. Không chạm khi chưa có task. |
| TD-02 | M | Thư mục kit nằm trong working tree (7–8 thư mục), một số chỉ được loại bằng `.git/info/exclude` cục bộ (không đi theo repo); `tools/`, `brainroot-assets*/` hiện `??` untracked; `tsconfig.tsbuildinfo` untracked. | Có nguy cơ vô tình `git add`. Cân nhắc `.gitignore` thống nhất cho kit/artifact build, và bỏ `tsconfig.tsbuildinfo`. |
| TD-03 | M | E2E tuần tự dài (full ≈ 35–40 phút, mỗi file một Vite dev server, cổng cố định). Hai lần chạy ToD E2E gặp timeout 20 giây ở nhóm 320 tổ hợp / phiên 20 thẻ khi máy tải nặng, chạy lại thì PASS. | Chưa có bằng chứng flaky do mã; cần tăng/chuẩn hóa timeout hoặc chia nhỏ. Home E2E từng có race cuộn mượt (đã sửa trong test). |
| TD-04 | L | Không có CI cho E2E (chỉ typecheck, lint, unit, build trong workflow); E2E chỉ chạy cục bộ. | `docs/QUALITY_AND_TESTING.md`. |
| TD-05 | L | Không có kiểm thử trên thiết bị thật (Safari iOS/Android, âm thanh) và không kiểm thử người dùng thật (đã ghi trong `docs/HACKATHON_BASELINE.md`). | Ngoài phạm vi desktop-only hiện hành. |

## B. Mã chết và trùng lặp sau gỡ/thay thế
| ID | Mức | Vấn đề | Ghi chú |
|---|---|---|---|
| TD-06 | M | Sau khi gỡ hai trang giới thiệu game (02/12): còn nội dung mồ côi trong `src/i18n/siteCopy.ts` (`getFactActDetailCopy`, nội dung trang chi tiết Ô ăn quan), `GREEN_PLAY_PRODUCTS` (`src/data/games.ts`), CSS `.gp-detail-*` / `.oq-hero*`, `OAnQuanTabletopExperience` + nhãn `standaloneBack` ở prototype 3D. | `tests/truth-or-dare-v1.test.ts` còn đọc `getFactActDetailCopy`; cần task dọn dẹp có test thay thế. |
| TD-07 | M | `src/styles/truth-or-dare-v1.css` (≈2200 dòng) giữ làm nền, `truth-or-dare-final.css` ghi đè bằng độ ưu tiên/thứ tự nạp (trùng selector giữa hai tệp). Tương tự `green-play.css`/`unified-world.css`/`about-v43.css` (đã xóa một phần). | Khó bảo trì; nên gộp khi Technical Polish. |
| TD-08 | L | Chuỗi sao chép/copy không còn dùng: `arrivalNote`, `wheelSafeExitLabel`, `rulebookDraftNotice` (vẫn có test yêu cầu độ dài), `SPREAD_FOOTNOTE`, `brandSubtitle` Truth or Dare; `FEATURED_GREEN_PLAY` (`landing.ts`) vì `FeaturedGreenPlaySection` đã xóa. | Giữ để không phá test; dọn cùng TD-06. |
| TD-09 | L | **Cập nhật R1 (02/12/2026):** mặc định đã là Responsive; bố cục mobile/tablet được rà ở 390/768 (+360/430) và sửa cho ToD, Connect, hero Learn/Quest/About (`responsive-r1.css`). Còn: chỉ kiểm Chromium giả lập, chưa thiết bị thật, chưa E2E responsive tự động; mã breakpoint cũ vẫn chồng với khối R1. | Backlog sau phát hành. |
| TD-10 | L | `src/features/oanquan-v2/ui/OAnQuanV2Page.tsx` đo chiều cao header bằng `ResizeObserver` để tính `--oqv2-host-h`; từ 02/12 header là overlay nên biến này dùng làm khoảng đệm trên (`padding-top`). Phụ thuộc selector `header`. | Cần test hồi quy nếu đổi header. |

## C. Hiệu năng và tài sản
| ID | Mức | Vấn đề | Ghi chú |
|---|---|---|---|
| TD-11 | M | Số lượng ảnh webp lớn trong `public/assets/` (Home, About v5, Connect, Learn, Quest, Green Play br-t048, ToD 20 mặt thẻ + nền bàn); chưa đo ngân sách tải (LCP/bytes) sau các redesign. | Cần Technical Audit hiệu năng. |
| TD-12 | M | Ảnh mặt thẻ Truth or Dare gốc 630×1080 (độ nét thấp, render tối đa ≈600px cao, phóng ở màn 2560×1440). Bố cục thẻ 7:12 giữ nhưng có thể mờ ở màn hình lớn. | Cần nguồn ảnh độ phân giải cao hơn từ đội thiết kế. |
| TD-13 | L | Bảng quay Green Penalty mới (SVG tự vẽ) dùng font hệ thống (`Georgia`/serif) cho dấu "?" nên hình dạng khác nhau giữa hệ điều hành. | Có thể chuyển "?" thành path. |
| TD-14 | L | Chatbot Brainie và Rulebook: hiệu ứng chuyển trang mới (02/12) đã chạy trong test nhưng chưa quay video kiểm tra mượt mà thực tế; chưa đo hiệu năng animation. | |
| TD-15 | L | Bundle: cảnh báo chunk lớn khi build (OFF/DEMO), do Three.js prototype 3D (`/?preview=oanquan3d`) và dữ liệu thẻ. | Có thể tách động. |

## D. Nội dung, pháp lý, quyền sử dụng (liên quan kỹ thuật)
| ID | Mức | Vấn đề | Ghi chú |
|---|---|---|---|
| TD-16 | H | Quyền sử dụng artwork của các redesign (nền cảnh, mascot pose, ảnh Home/About/Learn/Quest/Connect, mặt thẻ ToD ghép từ PDF) cần PO/đội xác nhận trước phát hành mới. | Xem `OQ-22`. |
| TD-17 | H | Ảnh người dùng của Green Connect (10 ảnh) chỉ chạy ở dev server (`allowRuntime=false`, plugin dev-only trong `vite.config.ts`); bản build dùng minh họa trung tính. Chưa có credit/nguồn ảnh. | `OQ-22`. |
| TD-18 | M | PDF gốc Truth or Dare có lớp chữ ẩn "SOPHIA" và cách gọi hai mặt trong luật khác bố trí vật lý; luật "không chọn Truth hai lượt liên tiếp" chưa có phê duyệt chính thức của đội. | `OQ-23`. |
| TD-19 | M | Kênh liên hệ chính thức (Connect/About) chưa có; nội dung Learn/Connect/About cần rà nguồn trước mỗi lần phát hành mới. | PO đã chốt giữ nguyên (30/11). |
| TD-20 | M | Tài liệu kiến trúc cũ còn nhắc `/games/fact-act`, `/games/o-an-quan-xanh` (IA/Blueprint đã thêm ghi chú thay thế; `docs/RELEASE_PLAYBOOK.md`, `planning/TASKS.md` BR-T004, `ScreenshotsGalleryPage` đã bỏ 03/05) — các nhật ký lịch sử giữ nguyên có chủ đích. | Không sửa tài liệu lịch sử. |
| TD-21 | L | `docs/HACKATHON_BASELINE.md` đang có thay đổi cục bộ chưa commit của phiên khác (giữ nguyên, không đụng). | |

## E. Rủi ro trong lúc triển khai (đã ghi nhận, chưa xử lý)
- Hiệu ứng `GardenTransitionBand` và Home giữ nguyên; chưa audit khả năng truy cập toàn site sau redesign (axe chỉ chạy trên trang/trạng thái có trong E2E).
- Các test E2E của ToD đo bằng harness chỉ dành cho test (`tests/e2e/harness/`), không phản ánh 100% trình duyệt thật; một tổ hợp (TD-02 Truth EN ở 1280×720) dùng reader thay vì chữ trên thẻ.
- `OQV2` OFF: thẻ Ô ăn quan trong thư viện trỏ về `/games` (không còn trang đích riêng); URL cũ redirect về `/games`.
