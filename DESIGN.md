# JellyNet design

## Cinema marquee

Household viewers should be able to choose a title from a sofa or while holding a phone. The home starts with edge-to-edge library artwork. A graduated wine-red scrim keeps the title and actions readable, and the first shelf begins where the artwork fades. Phone layouts keep the featured title compact so the shelf appears in the first viewport.

- Use wine-red surfaces, cream text, and amber for primary actions, current navigation, and keyboard focus.
- Keep metadata subordinate to the title. Use normal text links for secondary actions and give poster shelves enough space to scan.
- Keep the navigation drawer flat and grouped by task. Use the same focus treatment for cards, links, and form controls.
- Use artwork supplied by the Jellyfin library. Give the layout a usable fallback when artwork is absent. Keep the featured banner static.

## Personal color palettes

Each user's saved home layout can select Ruby Matinee (wine red and amber), Midnight Premiere (navy and blue), Carbon Cut (charcoal and silver), Velvet Afterhours (plum and lilac), or Forest Encore (evergreen and mint). The default remains Ruby Matinee. Presets change shared semantic tokens across home, native routes, menus, and plugin surfaces. Preview applies immediately in Customize Home; leaving without saving restores the saved palette. Account changes clear the palette before another user's settings load.

Customize Home separates appearance, home essentials, and shelf arrangement. Palette previews show a small cinema composition. Shelves use a selectable list beside the editor on desktop and a single column on phones. Reordering has explicit arrow controls with accessible names. Save remains visible at the bottom; errors preserve the draft.
