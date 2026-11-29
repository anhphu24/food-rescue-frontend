# Food Rescue フロントエンド

## プロジェクト概要・開発目的

Food Rescue は、食品ロスの削減を目的とした卒業制作です。利用者が店舗の商品からレシピに必要な食材を探し、食材セットに対応する割引クーポンを提示できる仕組みを設計しています。このリポジトリには、利用者向け画面と店舗スタッフ向け画面の React フロントエンドを収めています。

## システム概要・主な機能

日本語の画面を **利用者向け10画面、店舗向け7画面** 用意しています。

- 利用者向け：ホーム、商品検索・詳細、レシピ提案、食材セット、クーポン確認・一覧・提示、マイページ、アカウント画面
- 店舗向け：ダッシュボード、商品マスター、商品登録、在庫ロット、クーポン管理、レジでの確認、店舗設定

画面と URL の対応は [画面一覧](docs/SCREEN_MAPPING.md) を参照してください。ルーティングには `HashRouter` を使用し、既存の画面 ID による URL も転送します。各画面は `React.lazy()` で必要時に読み込みます。検索条件、選択した食材、一部のスクロール位置は画面移動後も保持し、アカウントまたは店舗の切り替え時には利用者固有の一時状態を消去します。

**現在の実装範囲：** 画面の表示と操作にはブラウザー内のサンプルデータを使用しています。レシピ提案とレジでのクーポン確認も画面上の動作確認用です。Django REST API、PostgreSQL、実際の認証、POS、オンライン決済には接続していません。割引や在庫に関するサンプルの挙動は、確定した業務規則ではありません。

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

フロントエンドと [Django バックエンド](https://github.com/anhphu24/Graduation-project) は独立した Git リポジトリです。API 接続は今後の開発対象です。

```text
src/
  pages/customer/    利用者向け10画面
  pages/store/       店舗向け7画面
  components/        共通 UI 部品
  layouts/           利用者・店舗のナビゲーション
  context/           ブラウザー内のサンプル状態
  data/              画面情報とサンプルデータ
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

このリポジトリにはデータベースやマイグレーションを含みません。PostgreSQL のスキーマと設計書はバックエンドリポジトリで管理します。画面デザインの資料は [デザインガイド](references/design-system/DESIGN.md) を参照してください。

## 開発環境・環境構築手順

Node.js と npm を用意し、Windows PowerShell でこのリポジトリのルートに移動して依存関係をインストールします。

```powershell
npm.cmd ci
```

## 起動方法

```powershell
npm.cmd run dev
```

起動後、`http://localhost:3000/` を開いてください。停止するにはターミナルで `Ctrl+C` を押します。

VS Code では **File → Open Workspace from File** から `../Food-Rescue.code-workspace` を開くと、フロントエンドとバックエンドを別々の作業フォルダーとして扱えます。

## 環境変数

現時点の画面起動に必須の環境変数はありません。`.env.example` にある `VITE_APP_MODE=client_prototype` は試作モードを示す例であり、API 接続設定ではありません。認証情報や実際の接続情報を Git に登録しないでください。

## テスト実行方法・ビルド

このリポジトリのルートで実行します。

```powershell
npm.cmd run lint   # TypeScript の型チェック
npm.cmd test       # 既存の回帰テスト
npm.cmd run build  # 本番用ビルド
npm.cmd run preview
```

`preview` はビルド済みの画面を `http://localhost:3000/` で表示します。生成される `dist/` と `node_modules/` は Git の対象外です。

## 設計書・関連リポジトリ

- [画面とルートの対応表](docs/SCREEN_MAPPING.md)
- [デザインガイド](references/design-system/DESIGN.md)
- [Food Rescue バックエンド](https://github.com/anhphu24/Graduation-project)：Django、PostgreSQL、業務要件、データベース設計書
