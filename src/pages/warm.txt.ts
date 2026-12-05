// /warm.txt: every file in public/, one URL path per line. The VPS cache warmer (frightworks-infra,
// vps/cache-warm.sh) finds pages through the sitemap and their /_astro/ files through the pages, but
// nothing links to most of public/ (the Discord pictures, the icons), so it reads this list for them.
import type { APIRoute } from 'astro';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const GET: APIRoute = () => {
  // The build runs from the repo root (npm run build).
  const root = join(process.cwd(), 'public');
  const paths = readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => '/' + relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
  return new Response(paths.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
