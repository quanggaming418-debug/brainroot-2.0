# R2 — Final Acceptance (BR-T053) · Báo cáo ngắn

**Ngày:** 03/12/2026 · **Agent:** Claude Code · **Nhánh:** `release/final-candidate` (từ HEAD R1 `49b01cd`) · **Trạng thái:** `IMPLEMENTED_LOCAL` — **R2 NOT COMMITTED**, chờ PO. NO PUSH / PR / MERGE / DEPLOY. Chưa chạm Cloudflare (dashboard, Preview, Production).

## 1. Closeout R1
R1 `ACCEPTED_LOCAL`, 3 commit cục bộ: `b851d7b` (mã Responsive), `50de01f` (AGENTS/QUALITY), `49b01cd` (hồ sơ). Checkpoint P-0 giữ nguyên. Không chạy lại kiểm thử R1 đã PASS. Còn nguyên chưa commit, không thuộc phạm vi: `docs/HACKATHON_BASELINE.md`, Phụ lục A của `planning/SAFE_CHECKPOINT_REPORT.md`, `tools/`.

## 2. Release Candidate
| Mục | Giá trị |
|---|---|
| Commit mã nguồn | HEAD `49b01cd` + thay đổi R2 chưa commit (xem mục 7). Bó mã gửi trình duyệt **không đổi** so với R1; R2 chỉ thêm `_headers` |
| Bản phát hành | **FULL** (100 thẻ), Cloudflare (`CF_PAGES=1`, base `/`), Responsive, Node 24 (CI dùng 24; `engines >=22.13.0`; máy build 24.16.0) |
| Artifact thử | Thư mục tạm mới (ngoài repo), 204 tệp, 22 MB; vân tay bó: sha256 danh sách tệp `e9b5f971fc61ff1b…`; JS/CSS vào: `index-CK89Ale5.js`, `index-CdOtass_.css` (build lặp lại cho cùng tên tệp: xác định được). `dist-full/` cũ (30/11) **không bị ghi đè** |
| Chính sách dữ liệu FULL | OQ-19 **RESOLVED 24/11/2026**: PO cho công bố 100 thẻ, đáp án, tiêu chí, tham chiếu `BR-RC1-PUBLICATION-20261124`; build cục bộ dùng tham chiếu này. **Phạm vi ghi là "Hackathon/RC1"** → cần PO xác nhận áp dụng cho phát hành cuối (D2) |

## 3. Kết quả kiểm thử
| Kiểm thử | Kết quả |
|---|---|
| Lint (`--max-warnings=0`), `typecheck:all` | PASS |
| Unit | PASS 147/147 |
| **Full E2E một lần** (`npm run test:e2e`, desktop) | **PASS 138/138** (~15 phút) |
| Build OFF + DEMO (`CF_PAGES=1`): isolation (OFF; DEMO `--leak-only`), `check-p2-build`, `audit-dist-contents` | PASS |
| Build FULL: `check-oqv2-isolation --full` | PASS (đủ 100 thẻ, không lộ tên tệp nguồn) |
| FULL: `check-p2-build --mode full` (robots, sitemap 8 URL, canonical động, og:image, title) | PASS |
| FULL: `audit-dist-contents` | 1 FAIL **có chủ đích**: cờ "100 thẻ trong bundle" (công cụ chỉ có chế độ OFF/DEMO; FULL được phép). Mọi mục khác sạch: 0 PDF/ZIP/PSD/key (magic bytes), 0 `.map`, 0 `.env`, 0 DesignKit/`internal-data`/đường dẫn máy, 0 email, 0 secret |
| FULL qua máy chủ mô phỏng CSP (`_headers`): 8 route + `/screenshots` + URL lạ → 200 SPA, `/assets/thiếu.js` → 404; CSP/XFO/nosniff/Referrer/Permissions/COOP có; `/screenshots-16-9/` không liệt kê | PASS |
| FULL smoke: 8 route × 1440 và 1280 (tràn ngang, lỗi console/CSP); ở 390 và 768 sáu route Learn/Quest/Connect/About/Games/Home (luồng bên dưới) + Truth or Dare + Ô ăn quan (ván trọn) | 0 tràn, 0 lỗi |
| **Ô ăn quan xanh: chơi trọn một ván tới màn kết thúc** (bản FULL, bot Playwright chọn ô hợp lệ + trả lời thẻ): 390×844 (6 lượt chọn hướng, 7 thẻ), 768×1024, 360×740, 1440×900 | PASS cả 4: kết thúc ván hiển thị điểm; 0 tràn ngang; hộp thẻ luôn nằm trong màn hình; 0 lỗi |
| Truth or Dare 390 & 768: vào chơi → chọn → bốc → bài lật; Rulebook; vòng quay Green Penalty quay được | PASS |
| Chứng nhận PNG + PDF tải được (390, 768; dưới CSP) | PASS |
| Luồng chính Learn/Quest/Connect/About/Games/Home (bấm tới 14 điều khiển/trang), VI và EN, nạp lại deep-link, 390 và 768 | PASS 24/24: 0 tràn ngang, 0 lỗi |
| Menu hamburger 390: mở được, các mục điều hướng cao 36–46 px | PASS |
| Thiết bị thật iOS/Android, hiệu năng mobile, nghe âm thanh | **NOT RUN** (ngoài phạm vi; chỉ giả lập Chromium) |
| Cloudflare Preview/Production | **NOT RUN** (chờ PO) |

## 4. Lỗi đã sửa trong R2
Không có lỗi chức năng/hiển thị mới ở bản release candidate. Một thay đổi cấu hình đã được PO duyệt (OQ-28a): `scripts/security-headers.ts` thêm `Cache-Control: public, max-age=31536000, immutable` cho `/assets/*.js` và `/assets/*.css` — chỉ JS/CSS có băm nội dung (build tự kiểm: 0 tệp .js/.css không băm; `public/` không có .js/.css); **không** áp cho HTML, `/assets/fonts/*` (vẫn 7 ngày) hay ảnh URL cố định. `scripts/serve-dist-headers.mjs` hỗ trợ `*` giữa đường dẫn để mô phỏng; test P-3 cập nhật (147/147). Cú pháp này **chưa kiểm trên Cloudflare Preview**: nếu không khớp, chỉ mất lợi ích cache, không hỏng nội dung.

## 5. Release blockers thực sự
1. **D1 — quyền artwork (OQ-22/TD-16):** chưa xác nhận. Đây là blocker phát hành duy nhất không thể tự xử lý; không tự đánh dấu resolved.
2. **D3 — ảnh Green Connect (TD-17):** bản FULL đang dùng minh họa trung tính (đúng chỉ đạo); chỉ đổi khi PO/đội cấp credit.
3. **Chưa kiểm trên Cloudflare Preview:** CSP/`_headers` (kể cả quy tắc `immutable`), phông tự host, SPA fallback — chỉ kiểm bằng máy chủ mô phỏng cục bộ. Cần PO cấp phép Preview riêng.
Không có blocker kỹ thuật nào khác.

## 6. Bảng quyết định PO (duy nhất)
Mặc định đề xuất = **A**. "Chặn" = cần trả lời trước khi phát hành.
| # | Quyết định | Đề xuất A | Chặn? |
|---|---|---|---|
| D1 | **OQ-22** Quyền dùng artwork redesign (nền cảnh, mascot pose, ảnh Home/About/Learn/Quest/Connect, mặt thẻ ToD ghép từ PDF; Hero AI-generated). Ghi chú: OQ-20 (ArtPack V3) chỉ duyệt cho RC1/Hackathon | A: xác nhận bằng văn bản được dùng để phát hành · B: thay bằng ảnh có quyền rõ ràng | **Có** |
| D2 | **OQ-19** Công bố 100 thẻ/đáp án/tiêu chí: duyệt 24/11 ghi "phục vụ Hackathon" | A: xác nhận phạm vi áp dụng cho phát hành cuối (giữ mã `BR-RC1-PUBLICATION-20261124`) · B: phát hành bản DEMO (OFF/DEMO) | **Có** |
| D3 | **TD-17** Ảnh Green Connect | A: phát hành với minh họa trung tính · B: cung cấp ảnh + credit | Không |
| D4 | **OQ-02** Mascot/logo official | A: xác nhận file/quyền đang dùng hợp lệ · B: ghi chú "bản thảo" | Có (gộp với D1) |
| D5 | **OQ-03** Bộ thẻ web free: ToD 20/63 lá (đã chốt giữ) | A: giữ 20/63 và ghi nhận đã duyệt nội dung | Không |
| D6 | **OQ-23** ToD: lớp chữ ẩn "SOPHIA", cách gọi hai mặt, luật "không chọn Truth hai lượt liên tiếp" | A: giữ nguyên, ghi nhận đã duyệt | Không |
| D7 | **OQ-24** `docs/HACKATHON_BASELINE.md`. Đã đối chiếu: bản **HEAD** (mới, ghi thẳng "chưa có thử nghiệm với người dùng thật", có ảnh chứng 30/11) vs bản **local** (cũ hơn: còn `[PO ĐIỀN]`/`[PO CHỌN]`, bỏ dòng ảnh minh chứng) | A: giữ HEAD, bỏ thay đổi local (không mất thông tin thật) · B: giữ local | Không |
| D8 | **OQ-25** Origin chuẩn và `og:image` | A: giữ `https://brainroot-55i.pages.dev` + `og:image` Hero (phụ thuộc D1); không làm 404/redirect HTTP thật | Không |
| D9 | **OQ-27** (a) thông báo quyền riêng tư (chỉ `localStorage`, không cookie/analytics) · (c) ghim Node 24 · (d) HSTS | A: thêm một dòng ngắn do đội soạn; ghim Node 24 khi PO cấp quyền dashboard; HSTS sau khi Preview kiểm CSP | Không |
| D10 | **OQ-26** `/screenshots` (noindex, 10 PNG) | A: giữ nguyên | Không |
| D11 | Phạm vi push | A: chỉ push nhánh `release/final-candidate` (mục 8); `tools/`, `HACKATHON_BASELINE.md` local, Phụ lục A SAFE_CHECKPOINT không đưa lên | Có (cấp phép) |
| D12 | Cấp phép Preview Cloudflare (nhánh ngoài `main` tự tạo Preview) | A: cho phép sau khi D11 | Có |
| D13 | Cấp phép production: ghi đè `dist-full/` cũ bằng bản mới, hay triển khai từ thư mục build mới | A: build lại từ đúng commit phát hành vào thư mục mới, không xóa `dist-full/` cũ (rollback cục bộ) | Có |

## 7. Git status
Nhánh `release/final-candidate` @ `49b01cd` (R1 đã commit; ahead `main` 17 commit, `main` = `origin/main` = `6abbb61`).
R2 **chưa commit**: `scripts/security-headers.ts`, `scripts/serve-dist-headers.mjs`, `tests/p3-performance.test.ts`, `docs/RELEASE_PLAYBOOK.md`, `planning/{TASKS,PROJECT_STATE,R2_FINAL_ACCEPTANCE_REPORT}.md`, `logs/{HANDOFF,WORK_LOG,CLAUDE_CODE_LOG}.md`. Không thuộc phạm vi, còn nguyên: `docs/HACKATHON_BASELINE.md`, `planning/SAFE_CHECKPOINT_REPORT.md` (Phụ lục A), `tools/` (untracked). Bị gitignore, tuyệt đối không push: `internal-data/`, `dist-full/`, `dist/`, `brainroot-assets*/`, 8 thư mục DesignKit/PolishKit, `evidence-baseline/`, `.env*`, `tsconfig.tsbuildinfo`. Không có PDF/ZIP/`.map`/DesignKit nào đang được Git theo dõi; 3 tệp liên quan "internal deck" đã theo dõi chỉ là schema/loader/test và tài liệu, không chứa nội dung thẻ.

## 8. Kế hoạch R3 (chưa thực hiện, chờ cấp phép từng bước)
1. **Commit R2** (sau nghiệm thu) lên `release/final-candidate`; chốt D1–D13.
2. **Push** nhánh `release/final-candidate` (chỉ nhánh này). CI (`deploy.yml`: typecheck, lint, test, build OFF, Node 24) chạy trên push/PR vào `main`; deploy GitHub chỉ publish `github-pages-redirect/` từ `main`.
3. **Cloudflare Preview** (tự dựng cho nhánh ngoài `main`, build OFF/DEMO, output `dist`): kiểm `_headers` (CSP, `immutable` JS/CSS, phông 7 ngày), phông tự host, SPA/deep-link, không console lỗi. Không đổi dashboard/DNS/Node trừ khi PO cho phép (ghim Node 24 là D9c).
4. **PR → merge vào `main`** (PO duyệt; automatic production deployments đang **tắt** nên merge không tự deploy).
5. **Production FULL:** từ đúng commit `main`, `npm ci`; đặt `OQV2_PUBLICATION_APPROVAL=BR-RC1-PUBLICATION-20261124` (hoặc mã mới theo D2); build FULL (`CF_PAGES=1`, Node 24) vào thư mục mới (không xóa `dist-full/` cũ); `check-oqv2-isolation --full`, `check-p2-build --mode full`, so vân tay với bản RC; rồi `npx wrangler pages deploy <thư-mục-mới> --project-name brainroot --branch main` (cần Wrangler đăng nhập do PO).
6. **Smoke production** (`https://brainroot-55i.pages.dev/`): 8 route + deep-link tải lại, header CSP/`immutable`, robots/sitemap/canonical, VI/EN, chơi trọn một ván Ô ăn quan, Truth or Dare, chứng nhận PNG/PDF, 390 và 1440.
7. **Rollback:** Pages → Deployments → Rollback về deployment production hiện tại `702ff636-905f-4248-8259-92764ebf186a` (ghi lại ID/Branch control trước khi deploy; dự phòng `3c115ef7…`, `10feaa4b…`); giữ automatic production deployments tắt. Ghi chú: cấu hình Cloudflare trên là đã xác minh 24/11/2026 trong `RELEASE_PLAYBOOK` §6.0, **chưa xác minh lại hôm nay** (không truy cập dashboard).
8. **Đóng dự án:** cập nhật hồ sơ, dọn nhánh/worktree theo Repository Hygiene sau khi merge; chuyển technical debt không chặn phát hành sang Post-launch Backlog (R1 report §6).
