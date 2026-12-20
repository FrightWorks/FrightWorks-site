import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per game in src/content/games/. The file name is the URL slug
// (/games/<slug>/). Add a file here to add a game to the home page and the site.
const games = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/games' }),
  schema: ({ image }) => {
    // A picture in a showcase block. `label` is shown on or under it; `alt` describes it when the label doesn't.
    const picture = z.object({ src: image(), label: z.string(), alt: z.string().optional() });
    // What every showcase block has: a heading, a line or two of text, and a smaller note under the pictures.
    const block = { title: z.string(), text: z.string().optional(), note: z.string().optional() };
    return z.object({
      title: z.string(),
      // The game page's name in the browser tab, search results and shared links, where "Unmasked"
      // alone says too little. The title is used when it's missing.
      pageTitle: z.string().optional(),
      // playable: released; in-development: being worked on ("Coming soon"); planned: announced, not started.
      status: z.enum(['playable', 'in-development', 'planned']),
      // Shown as a chip, e.g. "GameCube · 2002". Omit while unannounced.
      original: z.string().optional(),
      summary: z.string(),
      // Longer line under the title on the game's own page. The summary is used when it's missing.
      intro: z.string().optional(),
      // Sort order on the home page, lowest first.
      order: z.number(),
      // GitHub repo ("owner/name"). Releases and download links come from it.
      repo: z.string().optional(),
      // Wide screenshot of the port: the banner of the game's page, its card on the home page and
      // one of the home page's hero pictures.
      hero: image().optional(),
      heroAlt: z.string().optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      // Front of the original GameCube case, shown beside the cover on the game's card.
      boxart: image().optional(),
      // Shown as a strip on the game's page; the home page's card shows the first four.
      highlights: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
      // "Getting started" cards on the game's page, in order. Plain text; `note` is a smaller line under it.
      steps: z.array(z.object({ title: z.string(), text: z.string(), note: z.string().optional() })).default([]),
      // "What the port changes" on the game's page: blocks shown in this order (src/components/Showcase.astro).
      //   compare: two pictures of one view. `slider` lays them over each other with a handle to drag, so
      //            both must be the same size and line up; `side` puts them next to each other.
      //   switch:  one view with a button per picture, e.g. an effect off and on. Same size, same view.
      //   row:     small pictures in a row, each with its label.
      showcase: z
        .array(
          z.discriminatedUnion('type', [
            z.object({
              type: z.literal('compare'),
              ...block,
              layout: z.enum(['slider', 'side']).default('slider'),
              before: picture,
              after: picture,
            }),
            z.object({ type: z.literal('switch'), ...block, options: z.array(picture).min(2).max(6) }),
            z.object({ type: z.literal('row'), ...block, items: z.array(picture).min(1) }),
          ]),
        )
        .default([]),
      screenshots: z.array(z.object({ src: image(), caption: z.string() })).default([]),
      // Line under the screenshots heading, e.g. how current a work-in-progress gallery is.
      screenshotsNote: z.string().optional(),
      // Release assets with stable names, served from /releases/latest/download/<file>.
      downloads: z
        .object({
          windowsInstaller: z.string().optional(),
          linuxAppImage: z.string().optional(),
          // Patterns for the versioned portable builds, matched against the latest release's assets.
          zipPattern: z.string().optional(),
          tarballPattern: z.string().optional(),
          // The game's page on RecompLauncher, if it's listed there.
          recompLauncher: z.string().url().optional(),
        })
        .optional(),
      requirements: z.string().optional(),
    });
  },
});

// A game's player's guide: src/content/guides/<slug>.md, same file name as the game. It becomes
// /games/<slug>/guide/, and the game's page links to each of its "## " sections.
const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    // Line under the guide's title, and under "Player's guide" on the game's page.
    summary: z.string().optional(),
  }),
});

// The settings menus a guide rebuilds, to click through (src/components/SettingsMenu.astro): one YAML file per menu
// in src/content/menus/. <slug>.yaml is that game's own menu (no100f: F10); launcher.yaml is the FrightWorks
// Launcher's, shown on the guide of every game that has a menu file. Everything in them is the menu's own wording:
// take it from the game's (or the launcher's) source at its latest release, and put that release in `version`.
const menus = defineCollection({
  loader: glob({ pattern: '**/*.yaml', base: './src/content/menus' }),
  schema: () => {
    const row = z.object({
      label: z.string(),
      //   choice: one of `choices`, starting on `default` (a choice's label)
      //   toggle: a switch, starting `on` or off
      //   slider: a bar from `min` to `max` in steps of `step`, starting at `start`, shown with `unit` after it
      //   action: opens or does something; `value` is the text on its right (a button's name, a key)
      //   info:   a name and a value that can't be picked
      kind: z.enum(['choice', 'toggle', 'slider', 'action', 'info']),
      // What the menu says about the row. A blank line starts a new paragraph.
      help: z.string().optional(),
      choices: z.array(z.object({ label: z.string(), note: z.string().optional() })).optional(),
      default: z.string().optional(),
      on: z.boolean().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      step: z.number().optional(),
      start: z.number().optional(),
      unit: z.string().optional(),
      value: z.string().optional(),
      // Read when the game starts: the menu marks a changed one "Restart".
      restart: z.boolean().default(false),
      // A small label after the name, for a row only some players have ("Windows").
      only: z.string().optional(),
      // launcher.yaml: the row (or section) shows only for a game whose own file lists this in `features`.
      feature: z.string().optional(),
    });
    const section = <T extends z.ZodTypeAny>(rows: T) =>
      z.object({
        title: z.string().optional(),
        // Dim text under the title.
        note: z.string().optional(),
        feature: z.string().optional(),
        rows: z.array(rows).default([]),
      });
    // A row can open a page of its own (F10's rows with an arrow), one level deep.
    const topRow = row.extend({
      page: z.object({ title: z.string(), sections: z.array(section(row)).min(1) }).optional(),
    });
    return z.object({
      // The heading over the menu, and how to open the real one.
      title: z.string(),
      where: z.string(),
      // The release the menu was written from, as its tag ("v1.3.0").
      version: z.string(),
      // A game's file: the launcher features its launcher-game/game.json has (plus "discord", "achievements" and
      // "texturePacks" when it has those), which decide the rows of launcher.yaml shown on its guide.
      features: z.array(z.string()).default([]),
      // The menus it has: one for F10, several for the launcher (Settings, Mods, Extras, Launcher). `hint` is the
      // line under a menu's name on the launcher's main screen.
      screens: z
        .array(
          z.object({
            name: z.string(),
            hint: z.string().optional(),
            pages: z.array(z.object({ name: z.string(), sections: z.array(section(topRow)).min(1) })).min(1),
          }),
        )
        .min(1),
    });
  },
});

export const collections = { games, guides, menus };
