import {existsSync, readdirSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig, loadEnv} from 'vite';

// Removes every `_src` folder (raw image/video sources) from the build output.
function dropSources(dir: string) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    if (!entry.isDirectory()) continue;
    const path = join(dir, entry.name);
    if (entry.name === '_src') rmSync(path, {recursive: true, force: true});
    else dropSources(path);
  }
}

// robots.txt always; sitemap.xml and the Sitemap line only when SITE_URL is set (e.g. https://irondistrict.example).
function siteFiles(siteUrl: string) {
  const base = siteUrl.replace(/\/+$/, '');
  const robots = ['User-agent: *', 'Disallow: /', ...(base ? ['', `Sitemap: ${base}/sitemap.xml`] : []), ''].join('\n');
  const sitemap = base && [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    `  <url><loc>${base}/</loc></url>`,
    '</urlset>', '',
  ].join('\n');
  return {robots, sitemap};
}

export default defineConfig({
  plugins: [
    react(), tailwindcss(),
    {
      name: 'drop-media-sources',
      apply: 'build',
      closeBundle() {
        dropSources(fileURLToPath(new URL('./dist/', import.meta.url)));
      },
    },
    {
      name: 'site-files',
      apply: 'build',
      generateBundle() {
        const siteUrl = process.env.SITE_URL ?? loadEnv('production', process.cwd(), '').SITE_URL ?? '';
        const {robots, sitemap} = siteFiles(siteUrl.trim());
        this.emitFile({type: 'asset', fileName: 'robots.txt', source: robots});
        if (sitemap) this.emitFile({type: 'asset', fileName: 'sitemap.xml', source: sitemap});
      },
    },
  ],
  server: {
    watch: {ignored: ['**/public/**/_src/**']},
  },
  build: {
    target: 'es2020',
    // The deferred WebGL renderer is intentionally separate from the boot bundle.
    chunkSizeWarningLimit: 575,
  },
});
