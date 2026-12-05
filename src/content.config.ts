import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per game in src/content/games/. The file name is the URL slug
// (/games/<slug>/). Add a file here to add a game to the home page and the site.
const games = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/games' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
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
    }),
});

export const collections = { games };
