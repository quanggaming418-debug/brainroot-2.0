# SAFE_CHECKPOINT_REPORT — P-0 Safe Checkpoint (02/12/2026)

> **Tác giả:** Claude Code · **Task:** BR-T048 (P-0 của kế hoạch Technical Polish, theo `planning/TECHNICAL_AUDIT_REPORT.md` mục 2/10) · **Quyền:** PO duyệt P-0 ngày 02/12/2026 (backup, nhánh, staging đường dẫn tường minh, commit/tag local, bundle).
> **Giới hạn đã tuân thủ:** không push, không PR, không merge, không deploy, không FULL, không chạm `dist-full/`, không `git add .`/`clean`/`reset --hard`/stash, không viết lại lịch sử, không sửa UI/mã/ESLint/dependency, không xóa tài nguyên gốc.
> **Phụ lục A (SHA-256 và kết quả khôi phục của bundle)** nằm ở cuối tệp này và chỉ có trong working tree (chưa commit), vì hash của bundle phụ thuộc commit chứa chính tệp này; commit thêm sẽ làm bundle lỗi thời. PO có thể cho phép commit riêng sau nghiệm thu.

---

## 1. Kết luận

Toàn bộ Desktop UI/UX Redesign đã nghiệm thu (BR-T048) hiện được bảo toàn bằng **3 lớp độc lập**: bản sao filesystem ngoài OneDrive (đã đối chiếu SHA-256 từng tệp), nhánh + 3 commit + tag local, và Git bundle đã `verify` + khôi phục thử vào thư mục độc lập. Production **không đổi** (FULL `702ff636-905f-4248-8259-92764ebf186a`). Không có push/PR/merge/deploy.

**Rủi ro lớn nhất còn lại:** cả ba lớp cùng nằm trên **một ổ vật lý** (NVMe, `C:`); máy chỉ có một ổ, không có ổ ngoài. Chưa có bản sao ở ổ độc lập hoặc remote. Xem mục 11.

## 2. Branch / HEAD / commit / tag

| Mục | Trước | Sau |
|---|---|---|
| Branch | `claude/baseline-no-user-testing` | `checkpoint/desktop-ui-baseline` (nhánh mới từ `793fce3`; nhánh cũ giữ nguyên ở `793fce3`) |
| HEAD | `793fce351df85ba9b9e3cfbfc96cc5d7d4e97105` | đầu nhánh checkpoint = commit docs (3/3), đích của tag |
| `origin/main` | `6abbb61` | không đổi (không fetch/push) |

| # | Commit | Nội dung | Tệp |
|---|---|---|---|
| 1/3 | `4fe5b0a` | Desktop UI/UX source + runtime assets: `src/**`, `public/**`, `vite.config.ts` | 194 (127 thêm, 47 sửa, 20 xóa; +9997/−3759 dòng; 90 ảnh/SVG ≈ 8,8 MB) |
| 2/3 | `e7bdb5f` | Tests, redirect E2E, `capture.ts`, `package.json` (chỉ thêm script `test:e2e`) | 17 |
| 3/3 | đầu nhánh (xem `git rev-parse checkpoint/desktop-ui-baseline`) | Docs/governance: `docs/` (trừ HACKATHON_BASELINE), `logs/`, `planning/` (gồm audit, TD register, báo cáo này) | 11 |

**Tag local:** `desktop-ui-baseline-20261202` (annotated) → commit 3/3. Không có quy ước tag sẵn có trong repo (không tag nào tồn tại trước đó). Tag **chưa push**.

Chia 3 commit theo dependency: commit 1 chứa toàn bộ mã + asset + `vite.config.ts` nên `tsc`/build ở commit 1 vẫn nhất quán (test và docs không ảnh hưởng build). Tests tách riêng vì chỉ phụ thuộc `src`.

## 3. Kiểm kê trước khi thực hiện (đối chiếu trạng thái thực tế, không dựa số báo cáo audit)

| Hạng mục | Thực tế lúc bắt đầu |
|---|---|
| Staged | 2: xóa `public/assets/green-play/br-t047/game-thumbnails/truth-or-dare.webp`, xóa `src/components/landing/FeaturedGreenPlaySection.tsx` |
| Unstaged | 63 `M`, 18 ` D` |
| Untracked | 246 tệp (gồm báo cáo audit vừa tạo; audit ghi 245 trước khi có báo cáo) |
| Ignored cần bảo toàn | 8 thư mục kit (`*-FinalDesignKit/`, `BR-T047-GreenPlay-DesignKit/`, `BR-T048-GreenPlay-PolishKit/`), `internal-data/`, `dist-full/`, `evidence-baseline/`, `dist/`, `node_modules/` |
| Thay đổi có sẵn của PO/phiên khác | `docs/HACKATHON_BASELINE.md` (xem 7); `logs/WORK_LOG.md` (xem 7) |
| Stash / worktree khác | không có |

**Xử lý hai mục staged có sẵn:** giữ nguyên là xóa đã staged và đưa vào **commit 1** (nội dung là xóa file khớp với redesign); không bị unstage/restage thủ công. Danh sách pathspec của commit 1 loại hai mục này vì index đã chứa chúng.

## 4. Lớp 1 — Bản sao filesystem

- **Đường dẫn:** `C:\BrainrootBackups\p0-desktop-ui-baseline-20261202\repo-copy` (ngoài OneDrive; `README-BACKUP.txt` và `SHA256-MANIFEST-repo-copy.txt` cùng thư mục cha).
- **Ổ đĩa:** máy chỉ có 1 ổ vật lý (Micron NVMe 477 GB, `C:`). Không có ổ độc lập/ổ ngoài → chưa đạt "ưu tiên ổ độc lập" (rủi ro 11.1).
- **Phương pháp:** `robocopy /E /COPY:DAT /DCOPY:DAT`; sao chép **trước** mọi thay đổi Git (nhánh/commit). Bản sao chứa `.git` (index staged hai mục xóa giữ nguyên), mã nguồn, mọi tệp chưa theo dõi, kit, `internal-data/`, `dist-full/`, `evidence-baseline/`, `brainroot-assets*/`, `tools/`, `tsconfig.tsbuildinfo`.
- **Loại trừ có chủ đích (tái tạo được):** `node_modules/` và `dist/` ở gốc repo. Không loại thêm gì.
- **Xác minh:** robocopy 1896 tệp/0 lỗi; đối chiếu bằng script riêng (manifest SHA-256 **toàn bộ 1896 tệp**, nguồn vs bản sao): số tệp 1896 = 1896, tổng 154.249.180 byte = 154.249.180 byte, **hai manifest giống hệt nhau**. Trong bản sao: `git rev-parse HEAD` = `793fce3…`, `git status` 133 mục (bằng nguồn), `git diff --cached` đúng 2 mục xóa, `git fsck` không lỗi.
- **Bảo mật:** bản sao chứa dữ liệu mật (`internal-data/`, bộ thẻ, kit). **Không upload/chia sẻ.**
- Manifest SHA-256 của bản sao lấy tại thời điểm trước commit; sau commit, working tree thay đổi theo ý muốn (thêm docs/ghi hồ sơ) nên bản sao là bản **trước checkpoint**, không phải bản sau.

## 5. Lớp 2 — Git checkpoint

### Phân loại A–G
| Nhóm | Nội dung | Xử lý |
|---|---|---|
| A. Mã nguồn sản phẩm | `src/**` (gồm 39 tệp mới: `src/features/{connect,quest,learn,about,truthOrDare}`, `src/styles/*.css`, `src/data/*`), `vite.config.ts` | **Vào Git** (commit 1) |
| B. Runtime assets đã dùng | `public/assets/**`: 88 tệp mới (85 webp + 3 svg) + sửa/xóa 11 tệp | **Vào Git** (commit 1) |
| C. Tests + build scripts | `tests/**` (gồm `tests/e2e/**`), `scripts/capture.ts`, `package.json` (+`test:e2e`) | **Vào Git** (commit 2) |
| D. Tài liệu quản trị | `docs/` (2 tệp), `logs/` (3), `planning/` (OPEN_QUESTIONS, PROJECT_STATE, TASKS, TECHNICAL_AUDIT_REPORT, TECHNICAL_DEBT_REGISTER, báo cáo này) | **Vào Git** (commit 3) |
| E. DesignKit/prototype/tham chiếu | 8 thư mục kit (ignored); `brainroot-assets/`, `brainroot-assets-v1/` (53+51 tệp `??`); `tools/oanquan-rules-form/` (2 tệp `??`) | **Không vào Git**; chỉ trong bản sao filesystem |
| F. Dữ liệu nội bộ/hạn chế | `internal-data/`, `dist-full/` (FULL bundle), `evidence-baseline/`, `.env*` | **Không vào Git** (đã ignored); chỉ trong bản sao |
| G. File sinh tự động/cache | `tsconfig.tsbuildinfo` (`??`), `node_modules/`, `dist/` | **Không vào Git**; `tsbuildinfo` có trong bản sao, `node_modules`/`dist` loại trừ |
| (giữ lại) | `docs/HACKATHON_BASELINE.md` | **Không commit** — xem 7/OQ-24 |

Phân hoạch đã kiểm chứng: 329 đường dẫn trong `git status` = G1 (194) + G2 (17) + G3 (10) + loại trừ (107) + giữ lại (1), giao nhau rỗng; sau khi thêm báo cáo này commit 3 có 11 tệp.

### Kiểm tra trước commit
- Staging bằng `git add -A --pathspec-from-file` (danh sách đường dẫn tường minh); **không** `git add .`.
- Trước mỗi commit: `git diff --cached --name-only` = đúng danh sách nhóm (không tệp ngoài nhóm, không tệp thiếu); quét mẫu cấm (`internal`, `.pdf`, `.zip`, `.env`, `DesignKit`, `PolishKit`, `brainroot-assets`, `dist-full`, `cards.internal`, `connect-review`, `tsbuildinfo`, `tools/`) → **không khớp**.
- Quét bí mật mẫu (api key/secret/token/private key) trên 112 tệp văn bản đưa vào commit (ngoài docs/logs/planning) → **không phát hiện**.
- Tệp lớn nhất đưa vào: `public/assets/about-v5/map/world-diorama.webp` 622 KB; không tệp mới > 1 MB.

### Tệp tracked nhạy cảm/bất thường đã tồn tại từ trước (báo cáo riêng; **không xóa, không viết lại lịch sử**)
1. `src/features/oanquan-v2/content/internalDeck.ts`, `docs/oanquan-v2/INTERNAL_DECK_BR-T038.md`, `tests/oanquan-v2-internal-deck.test.ts`: tracked, nhưng chỉ chứa **schema/logic**, không chứa nội dung 100 thẻ (dữ liệu thật ở `internal-data/` đã ignore). Chấp nhận được; chỉ cần theo dõi khi phát hành.
2. `public/screenshots-16-9/*.png` (10 tệp, 6,1 MB) và `reference/hero-v4/preview/*` (GIF/PNG ≈ 4,9 MB): tracked từ trước; ảnh chụp có trang đã gỡ (audit TA-07). Không đổi.
3. `public/assets/truth-or-dare/v1/experience/cards/front/*` (20 mặt thẻ, **mới** trong checkpoint này) và mặt sau thẻ gốc: ghép/cắt từ PDF nguồn Truth or Dare; thuộc runtime asset PO đã nghiệm thu, nhưng **quyền sử dụng artwork chưa chốt (OQ-22/TD-16)**. Đưa vào Git cục bộ là chấp nhận được; **không push/phát hành trước khi OQ-22 chốt.**

## 6. File vào Git / chỉ lưu filesystem / loại trừ

- **Vào Git (tổng 222 tệp qua 3 commit):** 194 + 17 + 11 như mục 2/5.
- **Chỉ lưu trong bản sao filesystem (không vào Git):** `brainroot-assets/` (53 tệp), `brainroot-assets-v1/` (51), `tools/oanquan-rules-form/` (2), `tsconfig.tsbuildinfo`, 8 thư mục kit, `internal-data/`, `dist-full/`, `evidence-baseline/`, bản local của `docs/HACKATHON_BASELINE.md`. Lý do: AGENTS.md yêu cầu bảo toàn nguồn/asset/kit/dữ liệu nội bộ cục bộ nhưng không đưa vào phát hành; chưa có quy tắc `.gitignore` cho `brainroot-assets*/`, `tools/`, `tsbuildinfo` (để P-1, TD-02).
- **Loại trừ khỏi bản sao (tái tạo được):** `node_modules/`, `dist/`.
- **Trong working tree sau checkpoint:** các mục "chỉ lưu filesystem" vẫn nguyên chỗ (không xóa, không di chuyển).

## 7. Thay đổi có sẵn của PO/phiên khác và cách xử lý

| Tệp | Phát hiện | Xử lý |
|---|---|---|
| `docs/HACKATHON_BASELINE.md` | Bản working tree **cũ hơn** HEAD `793fce3`: HEAD (commit `793fce3`, 30/11 17:07) ghi "chưa có thử nghiệm với người dùng thật"; bản local còn lời văn trước đó (`[PO ĐIỀN: số người…]`), mtime 30/11 17:08 — sau commit. Commit bản local sẽ **hoàn nguyên** nội dung đã commit. | **Không commit, không sửa**; giữ ` M` trong working tree và trong bản sao. Ghi `OQ-24`; PO chọn bản đúng. |
| `logs/WORK_LOG.md` | Bản working tree thiếu dòng `2026-11-30 22:00 baseline update` đã có ở HEAD (diff hiện là thay dòng chứ không phải append). | Khôi phục đúng dòng đó (append-only), rồi thêm dòng BR-T048 (18:07) và P-0 (19:30). Diff cuối là thuần append 3 dòng. |
| Hai mục staged | xem mục 3 | vào commit 1 |

## 7b. Hồ sơ quản trị đã cập nhật (commit 3)
`planning/TASKS.md` (BR-T048 `IN_REVIEW` → `ACCEPTED_LOCAL`, chưa `MERGED/RELEASED`), `planning/PROJECT_STATE.md` (dòng cập nhật + mục Checkpoint P-0), `planning/OPEN_QUESTIONS.md` (+OQ-24), `logs/HANDOFF.md`, `logs/CLAUDE_CODE_LOG.md`, `logs/WORK_LOG.md`, `docs/INFORMATION_ARCHITECTURE.md` và `docs/UX_UI_MASTER_BLUEPRINT.md` (ghi chú thay thế trang giới thiệu, từ BR-T048). **Không đánh dấu production đã cập nhật.**

## 8. Kết quả kiểm thử thực tế (trên trạng thái mã của commit 1+2; commit 3 chỉ là docs)

| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Typecheck | `npx tsc --noEmit` | **PASS** (exit 0) |
| ESLint phạm vi mã | `npx eslint src tests scripts vite.config.ts` | **PASS** (0 lỗi, 0 cảnh báo) |
| Lint toàn repo | `npm run lint` | **FAIL — 51 lỗi `no-undef`**, toàn bộ từ thư mục kit cục bộ (TD-01); giữ nguyên, **không sửa trong P-0** |
| Unit | `npm test` | **PASS 134/134** (0 skip) |
| Build OFF | `VITE_OQV2_MODE=off vite build --outDir <scratch>` | **PASS** (166 tệp) |
| Isolation OFF | `check-oqv2-isolation.mjs <scratch>` | **PASS** — không dấu vết V2/thẻ nội bộ |
| Build DEMO | `VITE_OQV2_MODE=demo vite build --outDir <scratch>` | **PASS** (186 tệp) |
| Isolation DEMO | `check-oqv2-isolation.mjs <scratch> --leak-only` | **PASS** — không rò rỉ dữ liệu nội bộ |
| Tệp cấm trong build | `find` `*.pdf`, `*internal*`, `*connect-review*` | không có |
| E2E đầy đủ | — | **NOT RUN** trong P-0. Kết quả trước đó giữ đúng phạm vi: 134/134 **trước** redirect; 86/86 tập bị ảnh hưởng **sau** redirect (BR-T048 Closeout) |
| FULL build / `dist-full/` | — | **NOT RUN**, không chạm (mtime 30/11/2026 17:02) |

Ghi chú: build chỉ ghi vào thư mục tạm của phiên (scratchpad), không vào `dist/` hay `dist-full/`.

## 9. Trạng thái cuối

- Nhánh `checkpoint/desktop-ui-baseline`, 3 commit chồng lên `793fce3`; tag `desktop-ui-baseline-20261202`.
- **Staging:** rỗng sau commit 3.
- **Working tree (không sạch có chủ đích):** ` M docs/HACKATHON_BASELINE.md` (OQ-24); `?? brainroot-assets/`, `?? brainroot-assets-v1/`, `?? tools/`, `?? tsconfig.tsbuildinfo` (không vào Git theo chính sách); và phụ lục A của báo cáo này (sửa chưa commit sau khi tạo bundle). Kit/`internal-data/`/`dist-full/`/`evidence-baseline/` vẫn ignored và nguyên vẹn.
- Remote: không đổi; nhánh/tag chỉ ở local.

## 10. Hướng dẫn khôi phục an toàn

> Dùng thư mục **mới, rỗng**; không ghi đè repo gốc. Không chạy `git clean`/`reset --hard` trên repo gốc.

**A. Từ Git bundle (khôi phục mã đã commit, không gồm tệp chỉ-filesystem):**
```powershell
git bundle verify "C:\BrainrootBackups\p0-desktop-ui-baseline-20261202\brainroot-desktop-ui-baseline-20261202.bundle"
git clone --branch checkpoint/desktop-ui-baseline "C:\BrainrootBackups\p0-desktop-ui-baseline-20261202\brainroot-desktop-ui-baseline-20261202.bundle" C:\restore\brainroot-restore
cd C:\restore\brainroot-restore; git rev-parse HEAD; git tag --list
npm ci
```
(Đối chiếu `HEAD` với commit đầu nhánh ghi ở phụ lục A; bundle gồm tag `desktop-ui-baseline-20261202`.)

**B. Từ bản sao filesystem (gồm kit, dữ liệu nội bộ, tệp chưa theo dõi, `.git` trước checkpoint):** sao chép `repo-copy` ra thư mục mới (`robocopy <repo-copy> <đích> /E /COPY:DAT`), đối chiếu với `SHA256-MANIFEST-repo-copy.txt`, rồi `npm ci`. Nhánh checkpoint **không** có trong bản này (nó sinh trước checkpoint); lấy mã đã commit từ bundle (A).

**C. Khôi phục tệp chỉ-filesystem vào repo đã clone từ bundle:** chép riêng `internal-data/`, `dist-full/`, kit, `brainroot-assets*/`, `tools/` từ `repo-copy` vào repo mới (các mục này đã ignored hoặc không theo dõi nên không ghi đè mã đã commit). Dữ liệu mật — chỉ trên máy tin cậy.

## 11. Rủi ro còn tồn tại

1. **Một ổ vật lý duy nhất:** backup, bundle và repo cùng một NVMe; chưa có bản sao ở ổ ngoài/ổ khác/remote. *Khuyến nghị:* chép `C:\BrainrootBackups\p0-desktop-ui-baseline-20261202\` sang ổ ngoài hoặc kho riêng tư (dữ liệu mật → không dùng dịch vụ công khai; remote Git riêng tư cần PO duyệt, xem OQ-22).
2. **Repo vẫn nằm trong OneDrive** (TA-19): `.git` và working tree tiếp tục đồng bộ; chưa đổi vị trí.
3. **Quyền artwork chưa chốt** (OQ-22/TD-16): 20 mặt thẻ ToD và asset redesign đã vào lịch sử Git local; **không push/phát hành** trước khi chốt. Nếu quyết định gỡ, cần viết lại lịch sử (ngoài P-0).
4. **Bản local `HACKATHON_BASELINE.md`** chưa commit (OQ-24); nếu mất ổ đĩa, bản này chỉ còn trong `repo-copy`.
5. **Tệp chưa vào Git** (`brainroot-assets*/`, `tools/`, `tsbuildinfo`) và dữ liệu ignored chỉ tồn tại trong working tree và `repo-copy`; chưa có quy tắc `.gitignore` (TD-02 → P-1).
6. **CRLF/LF:** nhiều tệp cảnh báo khi Git chạm; không có `.gitattributes` (TA-17). Commit giữ nguyên byte hiện có, không renormalize.
7. **`npm run lint` vẫn FAIL cục bộ** (TD-01). E2E đầy đủ chưa chạy ở commit checkpoint (NOT RUN).
8. Bản sao filesystem là bản **trước** checkpoint (không chứa nhánh/tag mới); lớp bundle mới chứa chúng.

## 12. Nghiệm thu đề nghị
PO kiểm tra: (a) 3 commit và tag; (b) bản sao + bundle ở mục 4/phụ lục A; (c) quyết định OQ-24 và vị trí lưu bản sao thứ hai; rồi cho phép chuyển sang P-1. **Dừng tại P-0.**

---

## Phụ lục A — Bundle: SHA-256 và kiểm tra khôi phục
*(được điền sau khi tạo bundle; chỉ có trong working tree, chưa commit)*
