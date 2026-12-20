# FrightWorks site

Source for https://frightworks.dev, the website of the FrightWorks GitHub org (unofficial PC ports of Scooby-Doo!
games). Static site built with Astro by `.github/workflows/deploy.yml` and self-hosted behind Cloudflare: the web server
pulls the `github-pages` artifact of each successful run on `main` within a few minutes (GitHub Pages is no longer used).

## Commands

- `npm install`, then `npm run dev` (http://localhost:4321) or `npm run build` (output in `dist/`), `npm run preview`
- Node 22.23.4 or newer (CI uses 24)

## Layout

- `src/content/games/*.md`: one file per game; the file name is the URL slug (`/games/<slug>/`). The schema is in
  `src/content.config.ts`. Adding a game = adding a file plus its screenshots under `src/assets/screenshots/<slug>/`.
- `src/pages/index.astro`: the landing page for every port. Nothing on it is written for one game: the hero pictures
  come from each game's `hero` and `screenshots` in turn, the main button downloads the FrightWorks Launcher's Windows
  installer (names in `src/lib/links.ts`; the Linux AppImage is the link under it), playable games get a wide card (`FeatureCard.astro`) and the others the dashed `GameCard.astro`.
- `src/pages/games/[slug].astro`: one template for every game page. A section shows only when the game's file has data
  for it (`downloads`, `highlights`, `steps`, `showcase`, `screenshots`). Game-specific text belongs in the game's
  file, not in the template. Other pages and released games link to `/games/<slug>/` and its `#download` anchor: keep
  both. `pageTitle` is the page's name in the tab, search results and shared links. A released game's page also
  carries schema.org data (`jsonLd`, written out by `Base.astro`) and, once the banner has scrolled away, a sticky
  bar with a link per section and a Download button (`SectionBar.astro`).
- `src/content/guides/<slug>.md` → `/games/<slug>/guide/` (`src/pages/games/[slug]/guide.astro`): the game's
  player's guide, the reference text that would bury the game page (installing, Linux, keys, updates, file
  locations, disc extras). The game page shows a "Player's guide" box with a link per `## ` section of the guide.
  Each link's list item carries the section's id, so links to the game page's old sections
  (`/games/no100f/#keys`, `#linux-beta`, `#updates`, ...) land on the pointer: when a section is renamed, old links
  to it stop landing there, so keep the headings stable.
- "All downloads" shows each file's SHA-256 (`Checksum.astro`), read from the release's asset digests at build time
  and labelled with that release's tag. It is the checksum of the release the site was last built for.
- `src/layouts/Base.astro`: the page head. A page without a picture of its own shares the banner of the first game
  that has one (`src/lib/share.ts`). Icons in `public/` are rendered from `favicon.svg` (ImageMagick):
  `apple-touch-icon.png` (180), `icon-192.png` and `icon-512.png` (listed in `manifest.json`), `favicon.ico`
  (16/32/48). Render them again when the SVG changes.
- `src/components/Header.astro`: at phone width GitHub and Discord are icons beside the logo, so the page links fit
  on one line. A new link has to fit that line at 360 px, or go in the footer.
- `src/pages/warm.txt.ts` → `/warm.txt`: every file in `public/`, one path per line. The VPS cache warmer
  (frightworks-infra, `vps/cache-warm.sh`) reads it, because nothing links to most of those files.
- `src/components/Showcase.astro`: "What the port changes" on a game page, drawn from the game's `showcase` list: a
  before and after slider or side-by-side pair (`compare`), one view with a button per picture (`switch`), small
  pictures in a row (`row`). Pictures live in `src/assets/showcase/<slug>/`. The two pictures of a slider and all
  pictures of a switch must be the same size and the same view. Show only what the game's latest release does, and
  say so in the block's `note` when a picture isn't what it may be taken for (the no100f "original" side is the port
  at the original settings, not a GameCube capture).
- `src/content/menus/*.yaml` → the guide's Settings section (`src/components/SettingsMenu.astro`, with
  `SettingsRows.astro`; `src/lib/menus.ts` picks the files): the settings menus rebuilt to click through, each row
  with what it does and what its values mean. `<slug>.yaml` is that game's own menu (no100f: F10) and
  `launcher.yaml` the FrightWorks Launcher's, shown on the guide of every game that has a menu file, without the
  rows whose `feature` that game's file doesn't list. The pages, rows, values, defaults and help text are the
  menus' own, taken from the source at the latest release (no100f: `settings_table.h` and `settings_overlay.cpp`;
  launcher: `MainWindow.cs` and `MainWindow.Games.cs`), and `version` says which release: when a release changes a
  menu, bring the file up to it. It is a model, and says so: nothing in it may look like it changes the game. The
  frame uses the menus' own colours, not the site's tokens. The section's id is `settings`, and the game page
  links to it: keep it.
- `src/lib/releases.ts`: fetches each game's latest GitHub release at build time (uses `GITHUB_TOKEN` if set). Never
  call the GitHub API from the browser. If the API fails the build still succeeds and pages fall back to
  `/releases/latest` links.
- Download buttons for stably named assets (`FrightWorks-win-Setup.exe`, `FrightWorks.AppImage`) use
  `/releases/latest/download/<file>` and need no rebuild; the version label and the versioned zip need one.
- `public/discord/no100f/*.jpg`: the area pictures the no100f game shows in a player's Discord status (Discord loads
  them by URL, e.g. `https://frightworks.dev/discord/no100f/cemetery.jpg`), plus `logo.jpg`, the FrightWorks no100f
  logo (512x512, from `Org Assets/FrightWorks-No100F-Icon.png`). Released builds point at these exact names: replace a
  picture in place, never rename or delete one.
- `stats/`: the download stats collector (`dashboard.py`, Python 3, standard library only: the server runs it with
  the system Python). Not part of the site build: the web server runs it every 5 minutes and serves the result as
  `/stats.json`, which `src/pages/stats.astro` loads in the browser and draws with `src/lib/stats-view.ts`. Read
  `stats/README.md` first. Keep existing `stats.json` fields stable; if one has to change meaning or go away, bump
  `DATA_SCHEMA` in `dashboard.py` and `SCHEMA` in `stats-view.ts` in the same PR. `asset-types.json` reaches the
  server from `main` by itself within the hour; a change to `dashboard.py`, or a rule with a new `type`, only when a
  maintainer installs it again, so say so in the PR. Tests: `python -m unittest discover -s stats/tests`. Never commit
  snapshots (`stats/data/`) or a token.
- `src/styles/global.css`: design tokens. The look is "Stormy Night": dark-only, night navy, lantern amber accent,
  Luckiest Guy display (same font as the no100f launcher) with Figtree body, both self-hosted via Fontsource.
  Keep new UI on these tokens.

## Rules

- No game data, ROM/ISO links or ripped assets on the site. Screenshots of the ports are fine.
- Original GameCube box art and original title screens are allowed for identifying a game (cards, game pages). Use
  the least restrictive source available (currently libretro-thumbnails), check each image, and credit the source on
  `/credits/`. Files live in `src/assets/boxart/` and `src/assets/title-screens/`.
- Keep the Warner Bros. / THQ / Heavy Iron disclaimer in the footer.
- Facts about a game (features, requirements, file paths) come from that game's repo README; don't invent them.
- The no100f README is a quick start (rewritten 2026-12-05, FrightWorks/FrightWorks-no100f#271): what you need, the
  downloads, the first run and the keys, one feature list, a help table and the credits. It has one screenshot and
  sends readers here for the rest, so the showcase (comparisons, effects, more screenshots) lives on this site and
  not there. This site links to its `#features` section. The details are in that repo's `docs/`: `playing.md`
  (installing, updates, file locations, moving from an earlier version, keys, controllers, Linux, developer tools),
  `disc.md` (which disc version,
  formats, checksums), `ps2-xbox-extras.md` (cutscenes, textures and sound from the player's own PS2 or Xbox disc) and
  `building.md`. Take no100f facts from the README plus those pages. That repo's `.agents/REPO.md` (Docs) asks a PR
  that changes one of those facts to say so: bring the same change here.
- Run `npm run build` before committing; it must finish without errors. It ends with `scripts/check-dist.mjs`, which
  fails the build if a file that something outside this repo loads by exact URL (the Discord pictures, the game,
  guide, bot and stats pages, `warm.txt`) is missing from `dist/`. Add to its list when a new outside link appears.
