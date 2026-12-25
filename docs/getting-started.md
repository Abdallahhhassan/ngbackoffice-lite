# Getting started

## Requirements

Node 22.22 or newer, or Node 24.15 or newer (see `.nvmrc`), and npm. These are Angular 22's requirements.

```bash
npm install
npm start            # http://localhost:4200
```

The demo signs in with any email and keeps its data in your browser's localStorage. Use
**Reset demo data** in the sidebar to start over, and the **Viewing as** switch to see the app as an
admin, editor or viewer.

## Project layout

```
src/app/
  resources/      one *.resource.ts per data type, plus demo data
  engine/         the resource engine (core is framework-free, ui is Angular)
  features/       hand-built pages: dashboard, settings, profile, sign-in, errors
  layout/         shell (sidebar, top bar), auth layout, logo
  widgets/        icons, stat card
  core/           auth, i18n, theme, toasts, confirm dialog, settings
```

## The first changes most people make

1. **Brand:** colors in `src/styles.css` (`--color-brand` and friends), logo in `layout/logo.component.ts`,
   name in `index.html` and `core/i18n/en.ts` (`app.name`). See `theming.md`.
2. **Resources:** replace the sample resources in `src/app/resources/` with yours (`resources.md`). Update `RESOURCE_LIST` in `resources/index.ts`.
3. **API:** switch the data provider in `app.config.ts` (`data-providers.md`).
4. **Sign-in:** replace the demo `AuthService` with your backend (`auth.md`).
5. **Demo off:** set `demo: false` in `APP_CONFIG` in `app.config.ts`.
6. **Pro links:** delete `src/app/pro.ts` and the two "Get Pro" links in `layout/shell.component.ts`.
