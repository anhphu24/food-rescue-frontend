# Food Rescue Frontend

Food Rescue helps customers discover products, explore recipe-based ingredient sets, and use discount coupons. This repository contains the independent, Japanese-language React frontend for customers and store staff. It currently uses browser-local mock data. The separate [Django backend](https://github.com/anhphu24/Graduation-project) is not connected yet.

## Architecture and stack

The application uses React, TypeScript, Vite, React Router, and Tailwind CSS. It contains 10 customer screens and 7 store management screens. `HashRouter` supports direct links and refreshes through URLs such as `/#/products` and `/#/store/register`; existing route aliases are preserved. Page components load with `React.lazy()`, so each route's page code is requested when needed. Shared navigation remains visible while a page loads.

| Technology | Version in the verified local installation |
| --- | --- |
| Node.js / npm | 24.16.0 / 11.13.0 |
| React / React DOM | 19.3.1 / 19.3.1 |
| React Router DOM | 7.18.7 |
| TypeScript | 5.8.3 |
| Vite | 6.4.6 |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.5 / 4.3.5 |

The dependency constraints are defined in [`package.json`](package.json); [`package-lock.json`](package-lock.json) records the reproducible installation.

## Repository structure

```text
src/
  pages/customer/       Ten customer TSX pages
  pages/store/          Seven store management TSX pages
  components/           Shared interface components
  layouts/              Customer and store navigation/layouts
  context/              Browser-local demo state
  data/                 Screen metadata and fictional seed data
  styles/               Application styling
  types/                Shared TypeScript types
  utils/                Demo rules and regression tests
  App.tsx               Routes and legacy route aliases
  main.tsx              React entry point
docs/                   Screen and route mapping
references/             Visual design references
index.html              Vite HTML entry point
vite.config.ts          Vite configuration
package.json            Dependencies and scripts
.env.example            Prototype-mode documentation example
```

See [Screen Mapping](docs/SCREEN_MAPPING.md) for every screen, URL, alias, and page component. The visual reference is [Design System](references/design-system/DESIGN.md).

### Customer screens

Home, product search, product detail, AI recipe suggestions, recipe-set detail, coupon confirmation, saved coupons, coupon barcode, customer profile, and account access.

### Store management screens

Dashboard, product master, product registration, lot inventory, coupon management, register verification, and store settings.

## Run on Windows PowerShell

From this repository root, install dependencies and start Vite:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:3000/`. Vite's scripts include `--configLoader runner` for this checkout. Stop the server with Ctrl+C.

In another PowerShell terminal, run TypeScript checking, the 9 existing frontend regression tests, and a production build:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

To inspect the production build locally:

```powershell
npm.cmd run preview
```

Open `http://localhost:3000/` for the preview. `dist/` is generated output and is excluded from Git. If the development server encounters dependency optimization issues in a synchronized checkout, the production build and preview provide another way to inspect the UI.

## State and integration boundary

Navigation preserves selected transient customer drafts: product-search filters, the recipe tab, selected recipe ingredients, and relevant scroll positions. Switching accounts or stores clears those drafts. Pages containing coupon status, inventory, pricing, or cashier verification are not kept mounted and must be refreshed from authoritative server data after API integration.

`src/context/`, `src/data/`, and `src/utils/` currently implement a browser-local demonstration. Recipe suggestions are fixed demo content, and cashier redemption is a local simulation. No Django API, PostgreSQL access, production authentication, or POS integration is implemented. Mock data and provisional behavior are not approved production business rules. The deferred decisions O-01–O-11 are maintained in the backend repository's `docs/BUSINESS_REQUIREMENTS.md`.

Future work will define REST contracts with the backend, replace mock data where appropriate, and test the complete customer-to-cashier flow. The current Japanese UI and routes remain the baseline for that integration.

## VS Code multi-root workspace

In VS Code, choose **File → Open Workspace from File** and select `../Food-Rescue.code-workspace` from this repository. It opens this frontend and the backend as separate Git repositories with practical development tasks.
