// Runs after `astro build` (see package.json) and fails the build if a file that something outside
// this repo loads by exact URL is missing from dist/. Add to the lists; never take a name off one
// while anything released still asks for it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));

// Released builds of Night of 100 Frights load these for the player's Discord status
// (kAreaPictureBase in the game's no100f_discord_status.h, plus the logo).
const discordNo100f = [
  'attic-balconies',
  'cellars',
  'cemetery',
  'cliffs-caves',
  'first-floor',
  'fishing-village',
  'hedge-maze',
  'hub',
  'lighthouse',
  'logo',
  'secret-passages',
  'shipwreck',
  'super-secret-lab',
  'tower',
].map((name) => `discord/no100f/${name}.jpg`);

const required = [
  // The web server's deploy puller refuses a build without these two.
  'index.html',
  '404.html',
  // The VPS cache warmer starts from the sitemap, and reads warm.txt for the files no page links to.
  'sitemap-index.xml',
  'warm.txt',
  // Linked from released games, the Discord bot's app settings and the org profile.
  'games/no100f/index.html',
  // The game page's old section links (#keys, #linux-beta, ...) point here.
  'games/no100f/guide/index.html',
  'bot/privacy/index.html',
  'bot/terms/index.html',
  'stats/index.html',
  'credits/index.html',
  ...discordNo100f,
];

const missing = required.filter((file) => !existsSync(join(dist, file)));
if (missing.length > 0) {
  console.error(`[check-dist] missing from dist/:\n${missing.map((f) => `  ${f}`).join('\n')}`);
  process.exit(1);
}
console.log(`[check-dist] ${required.length} required files present.`);
