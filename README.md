# Food Rescue frontend

This is the canonical customer and store UI: React 19, TypeScript, Vite 6 and Tailwind 4. Phase 2.7 integrates the approved native TSX design from [Google AI Studio source commit `9ab023a`](https://github.com/anhphu24/food-rescue-frontend/commit/9ab023a129c9a17505e5c2e3a63b512fd03d870f). The 10 customer and 7 store screens are mapped in [SCREEN_MAPPING.md](docs/SCREEN_MAPPING.md). This integration branch preserves the existing frontend repository history and incorporates the finalized local Phase 2.7 baseline `14fac60`. This frontend is a browser-local demo; it does not call Django, PostgreSQL, a REST API or a POS system.

## Run and check

Use Node.js 20 or newer. On Windows PowerShell, use `npm.cmd`:

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Open `http://localhost:3000/`. This OneDrive-backed checkout needs Vite's `--configLoader runner`; the scripts include it. `build` and `preview` passed in Phase 2.7. The development server may fail during dependency optimization on the OneDrive reparse path; use `build` then `preview` for local inspection if that occurs. Route-level lazy loading reduced the initial JavaScript chunk from 717.40 kB to 342.57 kB (107.71 kB gzip after navigation-state work); the C01 home page adds 53.34 kB (10.84 kB gzip) when visited. The 500 kB build warning no longer appears. Shared navigation stays visible while a page chunk loads and shows a Japanese loading message.

For the 9 existing frontend regression tests, run `npm.cmd test` from this repository root.

## Architecture and demo scope

`src/pages/customer/` and `src/pages/store/` contain the 17 active TSX pages with descriptive English filenames; the legacy screen IDs and URL aliases are documented in [SCREEN_MAPPING.md](docs/SCREEN_MAPPING.md). `src/layouts/` contains the customer header/mobile tabs and store sidebar/drawer. `src/components/` contains the store switch modal and barcode rendering. `src/context/AppContext.tsx` holds mock state in browser `localStorage`, `src/data/seedData.ts` holds fictional seed data, and `src/utils/foodRescueLogic.ts` holds demo calculations and validation. No mock dataset should be treated as production business logic. A mock coupon acquisition does not hold inventory. Store redemption is a local simulation; coupon, inventory, tax, pricing and POS rules still need confirmed API contracts before Phase 3.

Navigation preserves only transient customer drafts in memory: C02 search filters, the C04 recipe tab, C05 selected ingredient IDs and Back/Forward scroll positions for those pages. Store or account changes clear these drafts; prices and coupon eligibility are recomputed from current context data. Coupon, inventory and cashier pages are not kept mounted. C04 currently displays fixed demo recipe cards, not generated AI results. A future REST API must refresh server-owned coupon, price, stock and redemption data on entry/mutation; this mock frontend has no backend freshness guarantee.

The source repository uses `BrowserRouter`; this project keeps `HashRouter` so direct access and refresh preserve the prior `/#/c01` through `/#/s06` routes and aliases. Canonical routes use readable English paths, such as `/#/products` and `/#/store/register`. Customer and staff store selections remain separate. The mobile bottom tabs were retained from the local project even though the source reference lacks them.

Images and fonts are loaded from Google-hosted URLs in the approved export. They loaded during browser QA, but an offline environment needs local asset packaging and image fallbacks before production. The 17 old Stitch `screen.html` files were removed after Project Owner approval and remain recoverable from commit `56c99cf` in the retained original monorepo checkout. The 16 historical screenshots and design guide remain for visual comparison; S02-B has no original screenshot. No `.aistudio` or `metadata.json` is needed to run this project.

The prior generic TSX pages, `AppShell`, `DemoStoreContext`, enhancement panels, `index.css`, and unused `lucide-react` dependency were removed after confirming the active route graph no longer imported them. The reference source's duplicate Stitch customer HTML under its store export was not copied. The frontend repository main branch before integration had no README or `docs/SCREEN_MAPPING.md`; these documents come from the finalized local baseline.

## Backend boundary and repository separation

The independent Django/PostgreSQL backend is [Graduation-project](https://github.com/anhphu24/Graduation-project). This frontend still uses browser-local mock data; REST API, authentication contract, deployment and rollback remain future work. The current branch is local only and has not been pushed.
