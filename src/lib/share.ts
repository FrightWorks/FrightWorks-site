import { getImage } from 'astro:assets';
import { getCollection } from 'astro:content';

/**
 * The picture a link to the site shows (Discord, chat apps, social sites) when the page has none of
 * its own: the banner of the first game that has one.
 */
export async function defaultShareImage(): Promise<string | undefined> {
  const games = (await getCollection('games')).sort((a, b) => a.data.order - b.data.order);
  const src = games.map((g) => g.data.hero).find((img) => img !== undefined);
  if (!src) return undefined;
  return (await getImage({ src, width: Math.min(1200, src.width), format: 'jpg' })).src;
}
