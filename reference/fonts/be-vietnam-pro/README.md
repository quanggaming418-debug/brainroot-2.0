# Be Vietnam Pro — nguồn gốc và giấy phép (P-3 / BR-T051)

Phông **Be Vietnam Pro** được tự host trong `public/assets/fonts/be-vietnam-pro/` (thay cho Google Fonts) để bỏ yêu cầu ngoại vi,
chặn render do CSS ngoài và thu hẹp CSP.

- **Giấy phép:** SIL Open Font License 1.1 — bản đầy đủ nằm cạnh các tệp phông: `public/assets/fonts/be-vietnam-pro/OFL.txt`
  (có trong output build, đúng điều kiện OFL về việc đính kèm giấy phép khi phân phối lại).
- **Tác giả / bản quyền:** Copyright 2021 The Be Vietnam Pro Project Authors (https://github.com/bettergui/BeVietnamPro);
  thiết kế: Lâm Bảo, Tony Le, ViệtAnh Nguyễn (theo `METADATA.pb` của Google Fonts, cũng lưu cạnh tệp này).
- **Nguồn tải:** các tệp WOFF2 chính thức mà Google Fonts phục vụ cho CSS
  `https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800;900&display=swap` (đúng các độ đậm của `index.html` cũ),
  tải ngày 2026-12-02; CSS gốc trả về được lưu nguyên trong `google-fonts-css2.original.css`. Giấy phép và `METADATA.pb` lấy từ
  kho `google/fonts` (thư mục `ofl/bevietnampro`).
- **Không tự tạo tập con, không biến đổi glyph:** 18 tệp = 6 độ đậm (400/500/600/700/800/900) × 3 tập con unicode-range
  (`vietnamese`, `latin-ext`, `latin`) y hệt cấu trúc Google phục vụ trước đây; `src/styles/fonts.css` sao nguyên `unicode-range`
  và giữ `font-display: swap`.
- **Patrick Hand** (từng nằm trong URL Google Fonts) không có `font-family` nào dùng trong `src/` → không tự host.
- Thay/cập nhật phông = tải lại tệp, cập nhật bảng SHA-256 dưới đây và đổi tên tệp (URL phông cố định, cache 7 ngày, không `immutable` — xem `scripts/security-headers.ts`).

## SHA-256 các tệp đã nhúng

| Tệp | SHA-256 |
|---|---|
| `BeVietnamPro-400-latin-ext.woff2` | `f7a2811e471c2973a1179ce39da3ad6bb8082381aa8d1535ccfcbc3d6d78a052` |
| `BeVietnamPro-400-latin.woff2` | `03d1b589cff172e1a670b3573e731d3380bc326f80cf83b0d3504e3188e2e074` |
| `BeVietnamPro-400-vietnamese.woff2` | `dc085e2fba3414e5c5bf1e6172f921a9f81c5859946a4ed3d63c1e470d96a9e2` |
| `BeVietnamPro-500-latin-ext.woff2` | `947d592eb7676914507ff68fc11fcf2cfdecd6ebaf0fa2af6047f66a63ea7d0f` |
| `BeVietnamPro-500-latin.woff2` | `b621f77d35f777023aa11ca524462d511b4b28a813adbc0e9d15a10fc61dfe4e` |
| `BeVietnamPro-500-vietnamese.woff2` | `86341610cbe907eecf461c9159c168d5efb52bb1a33963813a08f520555d8e66` |
| `BeVietnamPro-600-latin-ext.woff2` | `20cc75daeaaaa0fa8af2b616b2de2b2900f0ce14ae8e9faa47d272cedd93827f` |
| `BeVietnamPro-600-latin.woff2` | `9503dec2a7c532c8331e9600bcafea287a4fd208573b8668d85ab8d8de1863c7` |
| `BeVietnamPro-600-vietnamese.woff2` | `97658c6f9a384f29a3005c3d96e2a0d1c810192cf68979071c290f5a377a9f99` |
| `BeVietnamPro-700-latin-ext.woff2` | `33d57e5bd840b03921568e08d2be1082d453e55f1ba55f421e41a1aa54e12601` |
| `BeVietnamPro-700-latin.woff2` | `a193dd87699bd2e18ddf72dc271493ea82a23dad9f5c334d9f2a257b1e05fc30` |
| `BeVietnamPro-700-vietnamese.woff2` | `4f58af2d1c3e28a9ba14c51c82db2751d78344b75bdcb34de24a1031ebe59da6` |
| `BeVietnamPro-800-latin-ext.woff2` | `85a2008e6d5f2381a076d36d38771957b118683d0fff3029844737aff6b96a10` |
| `BeVietnamPro-800-latin.woff2` | `7c5d0871188c09339a6eb46948420ed9b11f3d06ea3ff1c5d1cf41b06a3504e7` |
| `BeVietnamPro-800-vietnamese.woff2` | `26b241d1d5f489c8a65c1a3c4cdcdb48dd114a9ed7e0c0180182191f087cbe96` |
| `BeVietnamPro-900-latin-ext.woff2` | `8734a69a892ce1efb37eeda024affe833d99f4cde8fce0c0bbfb4afa5255e6b0` |
| `BeVietnamPro-900-latin.woff2` | `b7437222bf15d6be4394c13ec31188e1bf8b9be13e6c38dc4c18ad14511b4888` |
| `BeVietnamPro-900-vietnamese.woff2` | `70b8feb4c47c137c77ba65d3ef73d5eeda852af1d7ce26f307d7853983948795` |
