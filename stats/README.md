# Download stats collector

`dashboard.py` collects the download counts of a FrightWorks game's GitHub releases and writes `stats.json`, the
file behind https://frightworks.dev/stats/. It isn't part of the site build: the FrightWorks web server runs it every
5 minutes and serves the result as https://frightworks.dev/stats.json, which the stats page loads in the browser
(`src/pages/stats.astro`, `src/lib/stats-view.ts`).

It lived in the `FrightWorks/download-stats` repo until December 2026. It moved here so the collector, the format of
`stats.json` and the page that draws it change together.

## Run

```
python stats/dashboard.py --data-dir some/scratch/dir     # Python 3, standard library only
python -m unittest discover -s stats/tests
```

It lists every release of `FrightWorks/FrightWorks-no100f` with each asset's download count, using `gh api` if `gh`
is installed and logged in, otherwise the REST API (set `GITHUB_TOKEN` to raise the rate limit; when it's set, the
REST API is used even if `gh` is installed). Options: `--repo OWNER/NAME`, `--out PATH`, `--md PATH`, `--json PATH`,
`--map PATH`, `--data-dir PATH`, plus the two the server uses:

- `--cache PATH`: keeps the last API answer and its ETag, and asks GitHub conditionally (`If-None-Match`). When
  nothing changed GitHub answers 304 Not Modified, and an authorized 304 doesn't count against the rate limit.
- `--prune`: thins out old snapshots: all of the last 2 days, then the last one of each UTC hour up to 30 days, then
  the last one of each US Central day (enough for the 7-day change and the per-day chart).

`--out ""` and `--md ""` skip the redirect page and the markdown table (`--json` is then required).

Without options it writes `stats/output/` (a redirect page and `stats.json`), `stats/STATS.md` and a snapshot in
`stats/data/`. All three are git-ignored. To look at the stats page with local numbers, point the site build at
the file: `STATS_FILE=stats/output/stats.json npm run dev`.

## Output

- `stats.json` (`schema` 1): versions, per-platform numbers, the all-versions total, the 7-day change, and new
  downloads per day (`daily` for the current version, `dailyAll` for every published version with the tags released
  each day, by US Central date). The page reads it at build time (the fallback) and in the browser when it opens, so
  keep existing fields stable, and bump `DATA_SCHEMA` in `dashboard.py` together with `src/lib/stats-view.ts` if one
  has to change meaning or go away.
- "Downloads" = Windows installer + zip, or the Linux AppImage + tarball (GitHub counts requests, not people).
  "Update files" = that version's own `.nupkg` packages. "Update checks" = the busiest update-feed file
  (`releases.*.json`, `RELEASES*`). The `RELEASES`, `releases.*.json`, `assets.*.json` and `.nupkg` files are fetched
  by the in-app updater, so their counts reflect update checks and installs, not extra players.
- `<data-dir>/<UTC timestamp>.json`: raw per-asset counts from each run. GitHub only reports cumulative counts, so
  these snapshots are the history the 7-day change and the per-day chart come from. The real ones live only on the
  web server (and in its backups); the snapshots from 2026-11-12 to 2026-11-27 that seeded it are in the retired
  `FrightWorks/download-stats` repo under `data/`.

## Where it runs

On the FrightWorks web server: a systemd timer runs `dashboard.py` every 5 minutes with `--cache` and `--prune`,
which is one GitHub API request per run, many of them free 304s. A new release shows up on the stats page within
about 5 minutes.

- `asset-types.json` reaches the server by itself: it checks this file on `main` at most once an hour and uses it as
  long as it's valid and each rule's `type` is one the server already knows.
- A change to `dashboard.py`, or a rule with a new `type`, reaches the server only when a maintainer installs it
  again. Say so in the PR.

## Editing the file descriptions

`asset-types.json` maps an asset name pattern (`fnmatch` wildcards, case-insensitive) to a `type` (the rollup label)
and a `description` (shown per file). The first matching rule wins, so put specific patterns above general ones.
Assets that match nothing show as "unclassified"; the script also lists them on stderr. A new release file with a
new kind of name needs a rule here.
