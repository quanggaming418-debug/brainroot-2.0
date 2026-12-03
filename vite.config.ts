import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, loadEnv, type Plugin, type UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { DESKTOP_LAYOUT_WIDTH } from './src/utils/layoutViewport.ts';
import { loadDevDeck, loadFullDeck, resolveOqv2Mode, type Oqv2Env, type Oqv2Mode } from './scripts/oqv2-release.ts';
import { buildHeadersFile, cspHash } from './scripts/security-headers.ts';
import { getIndexableRoutes, renderRobotsTxt, renderSitemapXml, resolveSiteOrigin } from './src/utils/seoRoutes.ts';

/**
 * ADR-0006, điều kiện 3: khi V2 ở chế độ OFF, cả cây module `oanquan-v2` (mã, asset, dữ liệu) không được nằm
 * trong đồ thị build; Rollup tự loại chunk là KHÔNG đủ vì asset vẫn được phát ra. Plugin thay module nhập của V2
 * bằng stub rỗng khi OFF. Plugin cũng cấp module ảo `virtual:oqv2-deck` (DEMO/DEV/FULL), xem scripts/oqv2-release.ts.
 */
function oqv2Gate(mode: Oqv2Mode, root: string, env: Oqv2Env): Plugin {
  const STUB = '\0oqv2-disabled';
  const DECK = '\0virtual:oqv2-deck';
  // BR-T047: ảnh bàn chơi V2 trên thư viện /games chỉ có mặt khi V2 chơi được; OFF thay bằng chuỗi rỗng để ảnh không vào dist/.
  const LIBRARY_ART_OFF = '\0oqv2-library-art-off';
  return {
    name: 'brainroot-oqv2-gate',
    enforce: 'pre',
    buildStart() {
      if (mode === 'full') {
        const deck = loadFullDeck(env, root);
        this.warn(`[oqv2] FULL: ${deck.cards.length} thẻ + đáp án sẽ được gửi tới trình duyệt và người dùng có thể truy xuất. Phải có quyền công bố bằng văn bản.`);
      }
    },
    resolveId(id) {
      if (id === 'virtual:oqv2-deck') return DECK;
      if (mode === 'off' && /features\/oanquan-v2\/ui\/OAnQuanV2Page/.test(id)) return STUB;
      if (mode === 'off' && /assets\/green-play-library\/o-an-quan-board\.webp$/.test(id)) return LIBRARY_ART_OFF;
      return null;
    },
    load(id) {
      if (id === STUB) return 'export default function OAnQuanV2Disabled() { return null; }';
      if (id === LIBRARY_ART_OFF) return "export default '';";
      if (id === DECK) {
        const raw = mode === 'full' ? loadFullDeck(env, root) : mode === 'dev' ? loadDevDeck(root) : null;
        // FULL: bỏ siêu dữ liệu nguồn (tên tệp PDF, số trang) khỏi bundle; chỉ giữ nội dung được phép công bố.
        const deck = raw && mode === 'full' ? { ...raw, cards: raw.cards.map(({ source: _source, ...card }) => card) } : raw;
        return `export default ${JSON.stringify({ mode, deck })};`;
      }
      return null;
    },
  };
}

/**
 * Green Connect review photos: user-supplied, rights NOT yet verified. Served ONLY by the dev server (apply: 'serve')
 * from the git-ignored kit folder, so they are never copied into public/ or dist/. A missing folder or file simply 404s
 * and the page falls back to its neutral illustration.
 */
function connectReviewPhotos(root: string): Plugin {
  const dir = join(root, 'GreenConnect-FinalDesignKit', 'review', 'photos');
  return {
    name: 'brainroot-connect-review-photos',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const match = /\/__connect-review\/([a-z0-9-]+\.webp)(?:\?.*)?$/.exec(req.url ?? '');
        const file = match ? join(dir, match[1]) : null;
        if (!file || !existsSync(file)) return next();
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'no-store');
        res.end(readFileSync(file));
      });
    },
  };
}

/** Nội dung khối `<style>` nội tuyến do plugin desktopViewport chèn; dùng chung để CSP băm đúng từng byte. */
function desktopViewportStyle(): string {
  return `@media (width < ${DESKTOP_LAYOUT_WIDTH}px) { html { min-width: ${DESKTOP_LAYOUT_WIDTH}px; } }`;
}

function desktopViewport(): Plugin {
  return {
    name: 'brainroot-desktop-viewport',
    transformIndexHtml(html) {
      const viewport = html.replace(
        /(<meta name="viewport" content=")width=device-width, initial-scale=1(?:\.0)?/,
        `$1width=${DESKTOP_LAYOUT_WIDTH}`,
      );
      return {
        html: viewport,
        tags: [{
          tag: 'style',
          children: desktopViewportStyle(),
          injectTo: 'head',
        }],
      };
    },
  };
}

/**
 * P-2 (BR-T050): metadata chia sẻ (og:image, twitter), robots.txt, sitemap.xml và `_headers` (CSP + header bảo mật).
 * Chỉ chạy khi build. Thẻ/URL tuyệt đối chỉ được phát khi biết origin (xem resolveSiteOrigin); không có origin
 * (ví dụ build GitHub Pages dự phòng) thì không đoán và không phát sitemap.
 */
function seoAndHeaders(opts: { origin: string; base: string; oqEnabled: boolean; desktopOnly: boolean }): Plugin {
  const OG_IMAGE_PATH = 'assets/hero-v4/hero-garden-v4.webp'; // artwork Hero đã dùng công khai; không tạo ảnh mới
  return {
    name: 'brainroot-seo-and-headers',
    apply: 'build',
    transformIndexHtml() {
      if (!opts.origin) return [];
      const image = `${opts.origin}${opts.base}${OG_IMAGE_PATH}`;
      const meta = (attr: 'name' | 'property', key: string, content: string) => ({
        tag: 'meta', attrs: { [attr]: key, content }, injectTo: 'head' as const,
      });
      return [
        meta('property', 'og:image', image),
        meta('property', 'og:image:width', '1672'),
        meta('property', 'og:image:height', '941'),
        meta('name', 'twitter:card', 'summary_large_image'),
        meta('name', 'twitter:title', 'Brainroot | From Brainrot to Brainroot'),
        meta('name', 'twitter:image', image),
      ];
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: renderRobotsTxt(opts.origin, opts.base) });
      if (opts.origin) {
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: renderSitemapXml(opts.origin, opts.base, getIndexableRoutes(opts.oqEnabled)),
        });
      }
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: buildHeadersFile({ inlineStyleHashes: opts.desktopOnly ? [cspHash(desktopViewportStyle())] : [] }),
      });
    },
  };
}

export default defineConfig(({ command, mode }): UserConfig => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env } as Oqv2Env & Record<string, string | undefined>;
  const oqMode = resolveOqv2Mode(env, command);
  // R1 (PO, 02/12/2026): mặc định khôi phục Responsive; `VITE_LAYOUT_MODE=desktop` quay lại chế độ Desktop-only (viewport 1280 + gỡ media query hẹp).
  const desktopOnly = env.VITE_LAYOUT_MODE === 'desktop';
  // Cloudflare Pages (host chính) phục vụ ở gốc `/` (Cloudflare tự đặt CF_PAGES=1); GitHub Pages (dự phòng) dưới `/brainroot-2.0/`.
  // KHÔNG xóa dist/404.html ở đây: lệnh build của dashboard Cloudflare đã tự xóa nó (`rm dist/404.html`); xóa trước sẽ làm lệnh đó thất bại.
  const base = env.VITE_BASE_PATH ?? (env.CF_PAGES === '1' ? '/' : '/brainroot-2.0/');
  const siteOrigin = resolveSiteOrigin(env);
  return {
    base,
    define: {
      __SITE_ORIGIN__: JSON.stringify(siteOrigin),
      __OQV2_MODE__: JSON.stringify(oqMode),
      __DESKTOP_ONLY__: desktopOnly,
    },
    css: desktopOnly ? {
      postcss: {
        plugins: [{
          postcssPlugin: 'brainroot-desktop-breakpoints',
          AtRule: {
            media(rule) {
              // Keep the responsive styles in source for the responsive build.
              const maxWidths = [...rule.params.matchAll(/\(\s*max-width\s*:\s*(\d+(?:\.\d+)?)px\s*\)/gi)];
              const narrowLayout = maxWidths.some(([, width]) => Number(width) < DESKTOP_LAYOUT_WIDTH);
              const compactLandscape = /\(max-height:\s*520px\)\s+and\s+\(orientation:\s*landscape\)/i.test(rule.params);
              if (narrowLayout || compactLandscape) rule.remove();
            },
          },
        }],
      },
    } : undefined,
    plugins: [oqv2Gate(oqMode, process.cwd(), env), connectReviewPhotos(process.cwd()), react(), desktopOnly && desktopViewport(),
      seoAndHeaders({ origin: siteOrigin, base, oqEnabled: oqMode !== 'off', desktopOnly })],
  };
});
