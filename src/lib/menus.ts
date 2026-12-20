import { getEntry, type CollectionEntry } from 'astro:content';

// The settings menus a game's guide rebuilds (src/components/SettingsMenu.astro), in the order shown: the game's
// own (src/content/menus/<slug>.yaml), then the FrightWorks Launcher's with the rows that game has. None for a game
// without a menu file.
export interface GuideMenu {
  entry: CollectionEntry<'menus'>;
  // The launcher's menu: the features of the game it is shown for.
  features?: string[];
}

export async function guideMenus(slug: string): Promise<GuideMenu[]> {
  const own = await getEntry('menus', slug);
  if (!own) return [];
  const launcher = await getEntry('menus', 'launcher');
  return launcher ? [{ entry: own }, { entry: launcher, features: own.data.features }] : [{ entry: own }];
}

// The guide's section that holds them: its heading, and its entry in the lists of the guide's sections.
export const SETTINGS_SECTION = { slug: 'settings', text: 'Settings' };
