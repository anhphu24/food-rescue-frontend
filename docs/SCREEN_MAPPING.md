# Phase 2.7 screen mapping

The approved Google AI Studio frontend at [source commit `9ab023a`](https://github.com/anhphu24/food-rescue-frontend/commit/9ab023a129c9a17505e5c2e3a63b512fd03d870f) is the current UI/UX reference. Its 17 React TSX screens were selectively integrated. This project keeps `HashRouter` so every Phase 2.5 `/#/screen-id` entry point still works; the source repository uses `BrowserRouter`. All canonical routes below are hash URLs such as `/#/products`. The 17 old Stitch HTML files were removed after Project Owner approval; they remain recoverable from commit `56c99cf` in the retained original monorepo checkout. The 16 historical screenshots under `references/screens/` and design guide under `references/design-system/` remain for visual comparison and never execute in the app.

| Screen | Canonical route | Legacy route | Active component under `src/pages/` | Function |
|---|---|---|---|---|
| C01 | `/#/` | `/#/c01` | `customer/HomePage.tsx` | Home, nearby stores, featured products |
| C02 | `/#/products` | `/#/c02` | `customer/ProductSearchPage.tsx` | Search and filter store products |
| C03 | `/#/products/:lotId` | `/#/c03` | `customer/ProductDetailPage.tsx` | Product detail, price and availability |
| C04 | `/#/ai-recipes` | `/#/c04`, `/#/c04_ai` | `customer/AIRecipePage.tsx` | Approved branch recipes; signed-in refresh requests AI ranking, with stored-recipe fallback |
| C05 | `/#/recipe-set/:recipeId` | `/#/c05` | `customer/RecipeSetDetailPage.tsx` | Recipe ingredients and store lots |
| C06 | `/#/coupon-confirm` | `/#/c06` | `customer/CouponConfirmationPage.tsx` | Coupon acquisition confirmation |
| C07 | `/#/my-coupons` | `/#/c07` | `customer/MyCouponsPage.tsx` | Customer coupon list |
| C08 | `/#/my-coupons/:token` | `/#/c08` | `customer/CouponBarcodePage.tsx` | Coupon status and cashier presentation |
| C09 | `/#/mypage` | `/#/c09` | `customer/CustomerProfilePage.tsx` | Customer profile |
| C10 | `/#/auth` | `/#/c10` | `customer/AccountAccessPage.tsx` | Login and registration |
| S01 | `/#/store` | `/#/s01` | `store/StoreDashboardPage.tsx` | Store dashboard |
| S02 | `/#/store/products` | `/#/s02` | `store/ProductMasterPage.tsx` | Product master list and quick add |
| S02-B | `/#/store/products/new` | `/#/s02-b`, `/#/s02_b`, `/#/s02b` | `store/ProductRegistrationPage.tsx` | JAN entry and product registration |
| S03 | `/#/store/lots` | `/#/s03` | `store/LotInventoryPage.tsx` | Store lot and inventory management |
| S04 | `/#/store/coupons` | `/#/s04` | `store/CouponManagementPage.tsx` | Coupon campaign management |
| S05 | `/#/store/register` | `/#/s05` | `store/RegisterVerificationPage.tsx` | Cashier purchase verification and coupon redemption |
| S06 | `/#/store/settings` | `/#/s06` | `store/StoreSettingsPage.tsx` | Store and staff settings |

`App.tsx` defines routes, titles and legacy redirects. C03/C05/C08 aliases resolve the first available record or return to the corresponding list when no record exists; canonical detail URLs require a valid ID or token. `CustomerLayout.tsx` and `StoreLayout.tsx` own responsive navigation. `src/api/` owns HTTP communication and data adapters; `AppContext.tsx` keeps session, branch selection and temporary screen state. The obsolete runtime fixture `seedData.ts` was removed; tests use local fixtures and API adapters. The source repository has no `docs/SCREEN_MAPPING.md`; this local mapping is retained and updated.
