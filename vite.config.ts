import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const CANONICAL_ORIGIN = 'https://www.botvexapi.com';

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function prerenderSitemapSeoPlugin(): Plugin {
  return {
    name: 'botvex-prerender-sitemap-seo',
    apply: 'build',
    async closeBundle() {
      const distDir = path.join(rootDir, 'dist');
      const indexPath = path.join(distDir, 'index.html');
      const sitemapPath = path.join(rootDir, 'public', 'sitemap.xml');
      if (!fs.existsSync(indexPath) || !fs.existsSync(sitemapPath)) {
        return;
      }

      const { injectRouteSeoMeta, resolveRouteSeoMeta } = await import(
        './lib/seoMeta.ts'
      );

      const templateHtml = fs.readFileSync(indexPath, 'utf-8');
      const sitemapXml = fs.readFileSync(sitemapPath, 'utf-8');
      const routePaths = Array.from(
        new Set(
          [...sitemapXml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/gi)]
            .map((match) => {
              try {
                return new URL(match[1].trim()).pathname;
              } catch {
                return '';
              }
            })
            .filter((routePath) => routePath.startsWith('/')),
        ),
      );

      for (const routePath of routePaths) {
        const meta = resolveRouteSeoMeta(routePath);
        if (meta.canonicalPath !== routePath || meta.robots !== 'index, follow') {
          continue;
        }

        let html = injectRouteSeoMeta(templateHtml, routePath, CANONICAL_ORIGIN);

        if (routePath === '/') {
          fs.writeFileSync(indexPath, html, 'utf-8');
          continue;
        }

        const safeSlug = routePath.replace(/^\/+|\/+$/g, '');
        if (!safeSlug || safeSlug.includes('..')) {
          continue;
        }

        // Clean semantic fallback for crawlers/browsers without JavaScript
        const noscriptBlock = `    <noscript><main style="max-width:720px;margin:40px auto;padding:0 20px;font-family:system-ui,sans-serif;line-height:1.6;"><h1>${escapeHtmlText(meta.title)}</h1><p>${escapeHtmlText(meta.description)}</p><p><a href="${CANONICAL_ORIGIN}/">BotVex API</a></p></main></noscript>\n`;
        if (html.includes('</body>')) {
          html = html.replace('</body>', `${noscriptBlock}  </body>`);
        }

        // Write flat <route>.html so both Cloudflare Pages and Vercel (cleanUrls)
        // serve HTTP 200 without trailing-slash 308 redirects.
        const outFile = path.join(distDir, `${safeSlug}.html`);
        fs.mkdirSync(path.dirname(outFile), { recursive: true });
        fs.writeFileSync(outFile, html, 'utf-8');
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), prerenderSitemapSeoPlugin()],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (
              id.includes('node_modules/motion/') ||
              id.includes('node_modules/framer-motion/')
            ) {
              return 'motion-vendor';
            }
            if (id.includes('node_modules/@supabase/')) {
              return 'supabase-vendor';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'icons-vendor';
            }
            if (id.includes('node_modules/three/')) {
              return 'three-vendor';
            }
            if (
              id.includes('node_modules/jspdf/') ||
              id.includes('node_modules/html2canvas/') ||
              id.includes('node_modules/canvg/')
            ) {
              return 'pdf-vendor';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
