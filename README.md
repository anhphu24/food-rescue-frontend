# Food Rescue フロントエンド

## プロジェクト概要・開発目的

Food Rescue は、食品ロスの削減を目的とした卒業制作です。利用者が店舗の商品からレシピに必要な食材を探し、食材セットに対応する割引クーポンを提示できる仕組みを設計しています。このリポジトリには、利用者向け画面と店舗スタッフ向け画面の React フロントエンドを収めています。

`master` は開発・結合確認用のブランチです。正式版の既定ブランチ `main` への反映は、Project Owner が承認する Pull Request を通じて行います。

## システム概要・主な機能

日本語の画面を **利用者向け10画面、店舗向け7画面** 用意しています。

- 利用者向け：ホーム、商品検索・詳細、レシピ提案、食材セット、クーポン確認・一覧・提示、マイページ、アカウント画面
- 店舗向け：ダッシュボード、商品マスター、商品登録、在庫ロット、クーポン管理、レジでの確認、店舗設定

画面と URL の対応および Phase 3.3D の結合確認は [画面一覧](docs/SCREEN_MAPPING.md) を参照してください。ルーティングには `HashRouter` を使用し、既存の画面 ID による URL も転送します。各画面は `React.lazy()` で必要時に読み込みます。検索条件、選択した食材、一部のスクロール位置は画面移動後も保持し、アカウントまたは店舗の切り替え時には利用者固有の一時状態を消去します。

**現在の実装範囲：** 17 画面から Django REST API に接続し、店舗、商品、在庫、レシピ、食材セット、クーポン、レジ確認、店舗集計を PostgreSQL のデータで表示・操作します。統合用データベースには架空の３店舗・商品40件・承認済みレシピ13件を用意できます。現行画面では商品・レシピ画像として同梱のカテゴリー別 SVG を表示します。ログインには Django セッションと CSRF 保護を使用します。レシピ画面の更新操作は、ログインした利用者についてバックエンドの AI 提案 API を呼び出し、在庫に合う既存の承認済みレシピを順位付けします。AI 提案が利用できない場合は承認済みレシピを表示し、その状態を画面で知らせます。管理者・編集者向けの新規レシピ下書き生成は別の操作で、Django Admin で内容を確認し、承認後に公開します。POS 連携、オンライン決済、注文・予約機能はありません。

店舗の公開ロット、承認済みレシピ、クーポンは API の次ページを継続取得し、100件を超えても一覧から欠落させません。クーポン詳細は URL の token を使って本人用 API から再取得します。店舗在庫の期限区分は日本時間で判定します。現在地取得とカメラによる JAN 読取は利用不可と表示し、JAN 手入力を使用します。現行のレジ画面でも、対象ロットの購入確定時にバックエンドが在庫を一度だけ減算します。別ロットの選択、時間帯割引後の単価提示、割引時間帯の設定画面は Phase 3.4C の対象です。

店舗ダッシュボードの「推定CO₂削減量」（`kg-CO₂`）は、レジで確認された対象商品の重量とバックエンドに設定された換算係数から算出する参考値です。係数が不明な場合は「算出不可（係数不明）」と表示します。レシピの閲覧やクーポンの取得だけでは実績に加算しません。デモ用の換算係数 `2.12 kg-CO₂/kg` は、[消費者庁の資料](https://www.caa.go.jp/notice/assets/consumer_education_cms201_260630_03.pdf)に記載された2024年度の食品ロス `461万t` と温室効果ガス `978万t-CO₂` の比率を小数第2位で丸めたものです。画面の数値は全国平均に基づく推計であり、実際の排出削減量を測定した値ではありません。

C04 では、承認済みレシピと外部の未審査資料を分けて表示します。資料候補には確認できた出典のタイトルと URL を示し、元のページを開けますが、アプリ内の食材セットやクーポンには直接つなぎません。外部検索が失敗しても承認済みレシピの表示は続きます。海外料理名は元の表記を残し、内容の日本語化・安全性確認・公開判断は担当者の審査対象です。

バックエンドで Tavily を設定した場合、C04 の外部資料候補は店舗の期限内在庫を手がかりに検索されます。検索元の題名と URL は未審査資料として表示し、利用者に食材セットやクーポンへの操作は提供しません。検索が利用できない場合は Wikibooks の資料候補と PostgreSQL の承認済みレシピを利用します。出典付きの日本語レシピ下書きは管理者・編集者向け API で作成し、Django Admin の審査前には公開しません。

## 使用技術

以下は、ローカル環境で確認したインストール済みバージョンです。依存関係の指定は `package.json`、固定された依存関係は `package-lock.json` を参照してください。

| 技術 | バージョン |
| --- | --- |
| Node.js / npm | 24.16.0 / 11.13.0 |
| React / React DOM | 19.3.1 / 19.3.1 |
| React Router DOM | 7.18.7 |
| TypeScript | 5.8.3 |
| Vite | 6.4.6 |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.5 / 4.3.5 |

## システム構成・ディレクトリ構成

フロントエンドと [Django バックエンド](https://github.com/anhphu24/Graduation-project) は独立した Git リポジトリです。開発時は Vite が同一オリジンの `/api` リクエストをローカル Django サーバーへ転送します。API の型と通信処理は `src/api/` にまとめています。

```text
src/
  pages/customer/    利用者向け10画面
  pages/store/       店舗向け7画面
  components/        共通 UI 部品
  layouts/           利用者・店舗のナビゲーション
  api/               Django API 通信・型・画面データ変換
  context/           セッション、店舗選択、画面の一時状態
  data/              画面表示用の定数
  styles/            共通スタイル
  types/             TypeScript の共通型
  utils/             画面用ロジックと回帰テスト
  App.tsx            ルートと旧 URL の転送
  main.tsx           React の起動処理
docs/                 画面と URL の対応表
references/           デザイン資料と画面比較用画像
index.html           Vite のエントリーポイント
```

## データベース構成

このリポジトリにはデータベースやマイグレーションを含みません。永続データはバックエンド側の PostgreSQL に保存します。スキーマと API 契約はバックエンドリポジトリで管理します。画面デザインの資料は [デザインガイド](references/design-system/DESIGN.md) を参照してください。

## 開発環境・環境構築手順

Node.js と npm を用意し、Windows PowerShell でこのリポジトリのルートに移動して依存関係をインストールします。

```powershell
npm.cmd ci
```

## 起動方法

```powershell
npm.cmd run dev
```

先にバックエンドを `http://127.0.0.1:8000/` で起動してください。フロントエンド起動後に `http://127.0.0.1:3000/` を開きます。停止するには各ターミナルで `Ctrl+C` を押します。別の API URL を使う場合は `VITE_API_BASE_URL` を設定し、Django 側の CSRF・オリジン設定も合わせて確認してください。

開発サーバーは `127.0.0.1:3000` で待ち受けます。ポートが使用中の場合は別のポートに切り替えず、エラーを表示します。日常利用では、兄弟リポジトリのバックエンドで先に次のコマンドを実行し、別のターミナルで上記のフロントエンドを起動してください。

```powershell
# backend ディレクトリで実行
.\scripts\start_local.ps1
```

| 入口 | ローカル URL |
| --- | --- |
| 利用者の商品検索 | <http://127.0.0.1:3000/#/products> |
| 新規登録・ログイン | <http://127.0.0.1:3000/#/auth> |
| 店舗ダッシュボード（店舗アカウントでログイン） | <http://127.0.0.1:3000/#/store> |
| Django 管理サイト（管理サイトの権限が必要） | <http://127.0.0.1:8000/admin/> |

商品一覧に期限内の在庫が少ない場合は、バックエンドの [デモ在庫の確認・補充手順](https://github.com/anhphu24/Graduation-project/blob/master/README.md) を参照してください。デモ3店舗では補充後に32・32・8商品を表示できます。対象の40商品には産地・製造地、商品説明、規格があり、3店舗の営業時間と発信できない電話番号を含めて「デモ用架空データ」としてバックエンドから取得します。商品画像は同梱のカテゴリー別イラストです。画面のアイコンと書体は Google Fonts を使用するため、配信元に接続できない環境では表示が変わります。

VS Code では **File → Open Workspace from File** から `../Food-Rescue.code-workspace` を開くと、フロントエンドとバックエンドを別々の作業フォルダーとして扱えます。

## 環境変数

通常のローカル起動ではフロントエンド側の環境変数は不要です。API は既定で `/api/v1` を使用します。ブラウザーの同一オリジンを通じてセッション Cookie と CSRF トークンを送ります。認証情報や実際の接続情報を Git に登録しないでください。

## テスト実行方法・ビルド

このリポジトリのルートで実行します。

```powershell
npm.cmd run lint   # TypeScript の型チェック
npm.cmd test       # 既存の回帰テスト
npm.cmd run build  # 本番用ビルド
npm.cmd run preview
```

`preview` はビルド済みの画面を `http://localhost:3000/` で表示します。生成される `dist/` と `node_modules/` は Git の対象外です。
単一の既存テストモジュールは、例えば `npm.cmd test -- --file src/api/acquisition.test.ts` で実行できます。

両リポジトリを開いた環境では、バックエンドのリポジトリルートから以下の共通コマンドを実行できます。Windows は `python`、Linux は `python3` を使用します。Codex は不要です。

```powershell
python scripts/verify_local.py --mode frontend
python scripts/verify_local.py --mode full
python scripts/verify_local.py --mode focused --frontend-test-file src/api/acquisition.test.ts
python scripts/verify_local.py --mode browser
```

検証結果はバックエンドの Git 管理外 `artifacts/verification/` に詳細ログと `summary.json`・`summary.md` として保存されます。`browser` は自動 E2E ランナーと隔離済み Django サーバーの起動手順が検証されるまで `NOT_RUN` を返します。画面の受入確認と独立 QA は別途必要です。
OneDrive の同期処理が `dist/` 内のファイルを使用中にしている場合は、次のように同期対象外の一時ディレクトリへビルドできます。

```powershell
npm.cmd run build -- --outDir "$env:TEMP\food-rescue-frontend-dist"
```

## 設計書・関連リポジトリ

- [画面とルートの対応表](docs/SCREEN_MAPPING.md)
- [デザインガイド](references/design-system/DESIGN.md)
- [Food Rescue バックエンド](https://github.com/anhphu24/Graduation-project)：Django、PostgreSQL、業務要件、データベース設計書

## Phase 3.3E クーポン取得

C06 は食材セット作成とクーポン発行を一つの API 要求で行います。通信が途切れた場合、同じ選択内容を保持して再試行し、バックエンドに保存済みの結果を取得できます。クーポン取得だけで在庫数量は変わりません。従来の個別 API は互換性のため維持しています。

## アカウント操作のブラウザー回帰テスト

ヘッダー右上のアカウントから、会員情報、保有クーポン、利用店舗の変更、ログアウトを操作できます。ゲストの操作、通信失敗、セッション期限切れ、別の会員への切替も検証します。詳細は [画面一覧](docs/SCREEN_MAPPING.md) を参照してください。

ローカルの両サーバーを起動し、Python の Playwright と Chromium が利用できる環境で、フロントエンドのルートから実行します。異なる2名の検証用顧客を用意し、1人目には保有クーポンが必要です。同じターミナルの環境変数 `FOOD_RESCUE_QA_CUSTOMER_1_EMAIL`、`FOOD_RESCUE_QA_CUSTOMER_1_PASSWORD`、`FOOD_RESCUE_QA_CUSTOMER_2_EMAIL`、`FOOD_RESCUE_QA_CUSTOMER_2_PASSWORD` にローカルで設定した値を使います。

```powershell
python scripts/test_account_navigation.py
```

3サイズの Chromium で実際の Django セッションを検証します。失敗時の表示は、対象の HTTP 応答だけをブラウザー内で置き換えて検証します。画面表示と操作結果は区別して記録し、画面が描画されただけで操作を合格と判定しません。
