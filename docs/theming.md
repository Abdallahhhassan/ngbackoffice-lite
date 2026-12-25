# Theming

All colors are tokens in `src/styles.css`. Components use semantic names (`bg-card`, `text-muted`,
`bg-brand`, `border-line`...), never raw colors, so changing a token re-skins everything.

- **Brand:** `--color-brand`, `--color-brand-hover`, `--color-brand-soft`.
- **Dark mode:** the `.dark` block redefines the same tokens. It's a real palette, not a CSS filter, so
  images and charts keep their colors. `ThemeService` supports light, dark and system.
- **Status colors:** `success`, `warning`, `danger`, `info`, each with a `-soft` background.
- **Fonts:** Inter, self-hosted from the `@fontsource` package and listed in the
  `styles` array in `angular.json`. Nothing is loaded from Google. To change fonts, swap the package and update `--font-sans`.
- **Density:** `:root.compact` sets `--row-py` for table rows. Users pick it in Settings.
- **Brand color at runtime:** Settings writes `--color-brand` on `<html>`; remove that section if you
  don't want users to change it.
- **Logo:** `layout/logo.component.ts` and `public/favicon.svg`.

Shared classes (`btn-primary`, `card`, `input`, `badge`, `menu`...) are `@utility` blocks at the bottom of
`styles.css`.
