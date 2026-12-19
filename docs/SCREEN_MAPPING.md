# Phase 2.7 screen mapping

The approved Google AI Studio frontend at [source commit `9ab023a`](https://github.com/anhphu24/food-rescue-frontend/commit/9ab023a129c9a17505e5c2e3a63b512fd03d870f) is the current UI/UX reference. Its 17 React TSX screens were selectively integrated. This project keeps `HashRouter` so every Phase 2.5 `/#/screen-id` entry point still works; the source repository uses `BrowserRouter`. All canonical routes below are hash URLs such as `/#/products`. The 17 old Stitch HTML files were removed after Project Owner approval; they remain recoverable from commit `56c99cf` in the retained original monorepo checkout. The 16 historical screenshots and design guide under `references/` remain for visual comparison and never execute in the app. The additional [S02-B reference image](../references/screens/store/product-registration.png) was reconstructed by rendering the approved React TSX page from commit `9ab023a129c9a17505e5c2e3a63b512fd03d870f` at 1440 × 900; the Stitch HTML in that commit was consulted only as supplementary evidence. It is a reconstructed reference, not an original historical screenshot.

| Screen | Canonical route | Legacy route | Active component under `src/pages/` | Function |
|---|---|---|---|---|
| C01 | `/#/` | `/#/c01` | `customer/HomePage.tsx` | Home, nearby stores, featured products |
| C02 | `/#/products` | `/#/c02` | `customer/ProductSearchPage.tsx` | Search and filter store products |
| C03 | `/#/products/:lotId` | `/#/c03` | `customer/ProductDetailPage.tsx` | Product detail, price and availability |
| C04 | `/#/ai-recipes` | `/#/c04`, `/#/c04_ai` | `customer/AIRecipePage.tsx` | Approved branch recipes and signed-in AI ranking with stored fallback; separate, unreviewed external source links have no recipe-set or coupon action |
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

## Phase 3.3B visual comparison

Chromium 148 で全17画面を desktop（1440 × 900）と mobile（390 × 844）の両方で表示し、同じサイズでレンダリングした承認済み React 版と比較した。実際の PostgreSQL データと認証状態を使用したため、商品・レシピ画像、価格、件数、クーポン状態などの差分は画面データの差として扱う。C03・C05・C08 の旧 URL は有効な詳細 URL に転送された。初回の C06 直接表示ではレシピ未選択の空状態を確認した。その後、新宿店（架空）でレシピセット選択からクーポン取得、レジ確認、利用確定まで一度だけ実施し、C06・C08・S05・S01 の内容表示を desktop/mobile の両方で確認した。確定前後の店舗集計は利用件数 `0 → 1`、食品ロス削減量 `0 → 0.95 kg`、推定CO₂削減量 `0 → 2.014 kg-CO₂`、関連売上 `0 → 355円` で、ページ再読込後も表示された。全34初回表示で画像読み込み失敗とブラウザーコンソールエラーは検出されなかった。C09 の長いアカウント名による mobile 横スクロール、S05 の割引表示の文字詰まり、および実データ入力時の対象商品行の縦長表示を修正し、再表示して横スクロールや文字の重なりがないことを確認した。カテゴリー別 SVG 画像や空状態は承認済みデザインとの相違点として残るため、画面全体のピクセル一致は主張しない。

C04 の追加確認では、ログイン済みの利用者が新宿店を選び「レシピを更新」を一度押した。セッションと CSRF を伴う POST に対して mode=live_ai が返り、画面に AI 推薦メッセージとレシピ３件が表示された。返された ID 6・9・8 は PostgreSQL 上で承認済みであり、同店の期限内・在庫ありの商品で必須食材を満たすことを確認した。推薦結果から食材セット詳細へ移動でき、既存の使用済みクーポン一覧と詳細も再表示できた。店舗管理者向けの新規下書き生成については、この実通信確認に含めていない。S01 の最終 mobile 表示では推計値 2.014 kg-CO₂ を確認した。

## Phase 3.4A 設計上の画面影響

時間帯別価格と購入確定後の在庫更新は設計段階です。既存の17画面、URL、別名、デザイン、API通信は変更していません。主な変更候補は C01–C06 の価格・在庫再表示、S03 の理由付き在庫調整、S05 の現物ロット・数量・税込単価の確認、S06 の店舗別時間帯設定です。C07–C10、S01・S02・S02-B・S04 は発行済み券の条件、購入履歴、既存の集計と権限を保持します。全17画面の個別影響と未決定事項は[バックエンドの Phase 3.4A 設計案](https://github.com/anhphu24/Graduation-project/blob/master/docs/architecture/PHASE34A_PRICING_INVENTORY_DESIGN.md)を参照してください。承認前に画面表示や計算規則を変更しません。

## Phase 3.3D 最新結合確認（2026年12月14日）

既存の17ルートを desktop（1440×900）と mobile（390×844）で再表示した。期限内の架空在庫を３店舗へ補充した後、C03 の商品詳細と C05 のレシピセットを実データで表示し、C01 の食材・店舗検索、C08 の token 直接 URL と再読込を確認した。新宿店で食材セット８、クーポン７、利用履歴７の新規テスト操作を行い、C06→S05→S01 と PostgreSQL の反映を確認した。全34表示で予期しない API/JavaScript エラーやページ全体の横はみ出しを検出しなかった。C06 の直接 URL は食材未選択の空状態となる。外部 AI・検索 API は呼び出していない。

画面別の現行接続判定は、C02・C03・C05・C07・C08・C10・S02・S03・S04・S05 が **FULLY CONNECTED**、C01・C04・C06・C09・S01・S02-B・S06 が **PARTIALLY CONNECTED**。判定は現行仕様に対するもので、C06 の２段階書込みの競合、未接続の現在地／カメラ、未承認の時間帯別価格／在庫自動減算を完了扱いにしない。C03 の産地は DB の記録値のみ示し、40商品の未登録値を推測で補わない。詳細とテスト証拠は [バックエンドの Phase 3.3D 結合修正記録](https://github.com/anhphu24/Graduation-project/blob/master/docs/PHASE33D_INTEGRATION.md)を参照。

## Phase 3.3E 最新結合判定

C06 は `POST /api/v1/me/coupon-acquisitions` に移行し、食材セット・クーポン・発行監査を一つの PostgreSQL トランザクションで保存する。同じキャンペーン、店舗、レシピ、ロット、数量の再送は同じ結果を返し、異なる選択は競合となる。旧 R4/C3 は互換性のため維持する。

操作監査後の接続判定は **FULLY CONNECTED 11画面**（C02・C03・C05・C06・C07・C08・C10・S02・S03・S04・S05）、**PARTIALLY CONNECTED 6画面**（C01・C04・C09・S01・S02-B・S06）。C03 の売り場案内は商品名を示し、店頭スタッフにこの画面を見せるよう案内する。棚の内部位置は店舗担当者に限り、顧客の食材セットや C08 にも表示しない。C01 の現在地と地図画像、C04 の未審査外部資料、C09 の根拠がない購入統計、S01 のサーバー保存を伴わないタスク確認、S02-B のカメラ・ライト、S06 の時間帯別設定は画面で利用範囲を明示している。Q34-01～Q34-07 は承認済みで、実効売価の計算とレジ確定時の在庫減算はバックエンドで行う。S05 の代替ロット選択・実効売価表示、S06 の時間帯割引設定は Phase 3.4C の対象。

C05 の「クーポンの使い方」でも、取得条件を満たさない場合は取得ボタンを無効にし、理由を表示する。

## アカウントと画面遷移

| 入口・操作 | セッションに応じた動作 |
| --- | --- |
| 利用者ヘッダー | 初期照会中はログインボタンを表示しない。未ログインなら C10、ログイン中なら実際の会員名・会員 ID を持つアカウントメニューを開く。店舗アカウントには店舗管理への入口を表示する。 |
| メニューの移動 | マイページ → C09、マイクーポン → C07。店舗変更には既存の店舗選択ダイアログを使う。Escape・メニュー外のクリック・項目の選択・画面移動で閉じる。 |
| C06・C07・C08・C09 | 未ログイン時は C10 を経由し、ログインしたロールが利用できるアプリ内の URL に戻る。店舗権限は Django が検証する。 |
| C10 | 認証済み顧客が直接開くと C09、店舗アカウントは S01 へ移動する。照会失敗時は再試行を表示する。 |
| ログアウト・利用者切替 | Django がログアウトを確認したらホームに戻り、個人プロフィール、保有券、お気に入り状態、食材選択などの一時データを消去する。失敗時は日本語で知らせる。公開の店舗選択は従来どおり端末内に保持する。 |
| C08 の店舗案内 | 顧客は表示した券をレジで提示し、スタッフは自身の店舗画面で照合する。顧客用画面から店舗 API の操作は行わない。 |

顧客セッションの確認は `/api/v1/auth/me` を共用する。認証が必要な処理の 401 はセッションを再照会し、403、通信失敗、サーバーエラーはそれぞれの操作のエラーとして扱う。認証情報は Django セッション Cookie と CSRF トークンを使用する。
