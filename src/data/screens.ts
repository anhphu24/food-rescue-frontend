export type ScreenId =
  | 'c01'
  | 'c02'
  | 'c03'
  | 'c04'
  | 'c05'
  | 'c06'
  | 'c07'
  | 'c08'
  | 'c09'
  | 'c10'
  | 's01'
  | 's02'
  | 's02-b'
  | 's03'
  | 's04'
  | 's05'
  | 's06';

export type PortalType = 'customer' | 'store';

export interface ScreenDefinition {
  id: ScreenId;
  code: string;
  portal: PortalType;
  label: string;
  pageTitle: string;
  description: string;
  icon: string;
}

export const SCREENS: ScreenDefinition[] = [
  {
    id: 'c01',
    code: 'C01',
    portal: 'customer',
    label: 'ホーム',
    pageTitle: 'ホーム (C01) | Food Rescue',
    description: '近隣店舗・おすすめ見切り品',
    icon: 'home',
  },
  {
    id: 'c02',
    code: 'C02',
    portal: 'customer',
    label: '食材を探す',
    pageTitle: '食材検索・商品一覧 (C02) | Food Rescue',
    description: '店舗別の見切り品・通常食材一覧',
    icon: 'search',
  },
  {
    id: 'c03',
    code: 'C03',
    portal: 'customer',
    label: '商品詳細',
    pageTitle: '商品詳細 (C03) | Food Rescue',
    description: '見切り価格・消費期限・売場位置',
    icon: 'inventory_2',
  },
  {
    id: 'c04',
    code: 'C04',
    portal: 'customer',
    label: 'AIレシピ',
    pageTitle: 'AIレシピ提案 (C04) | Food Rescue',
    description: '同一店舗在庫での献立・追加食材提案',
    icon: 'auto_awesome',
  },
  {
    id: 'c05',
    code: 'C05',
    portal: 'customer',
    label: 'レシピセット詳細',
    pageTitle: 'レシピセット詳細 (C05) | Food Rescue',
    description: '対象3品・セット割引額と店頭条件確認',
    icon: 'restaurant_menu',
  },
  {
    id: 'c06',
    code: 'C06',
    portal: 'customer',
    label: 'クーポン取得確認',
    pageTitle: 'クーポン取得確認 (C06) | Food Rescue',
    description: '非予約ルール確認・デモクーポン獲得',
    icon: 'confirmation_number',
  },
  {
    id: 'c07',
    code: 'C07',
    portal: 'customer',
    label: 'マイクーポン',
    pageTitle: 'マイクーポン (C07) | Food Rescue',
    description: '保有クーポン一覧（利用可能/使用済み/期限切れ）',
    icon: 'local_offer',
  },
  {
    id: 'c08',
    code: 'C08',
    portal: 'customer',
    label: 'レジ提示バーコード',
    pageTitle: 'クーポン詳細・レジ提示 (C08) | Food Rescue',
    description: '店頭レジ提示用コード・対象商品チェック',
    icon: 'qr_code_2',
  },
  {
    id: 'c09',
    code: 'C09',
    portal: 'customer',
    label: 'マイページ',
    pageTitle: 'マイページ (C09) | Food Rescue',
    description: '架空デモ基準住所・近隣優先・削減履歴',
    icon: 'person',
  },
  {
    id: 'c10',
    code: 'C10',
    portal: 'customer',
    label: 'ログイン・登録',
    pageTitle: 'ログイン・新規登録 (C10) | Food Rescue',
    description: 'デモ用ログイン / 会員登録 / ゲスト利用',
    icon: 'login',
  },
  {
    id: 's01',
    code: 'S01',
    portal: 'store',
    label: 'ダッシュボード',
    pageTitle: '店舗ダッシュボード (S01) | Food Rescue 店舗管理',
    description: '出品数・本日期限・クーポン消化状況',
    icon: 'dashboard',
  },
  {
    id: 's02',
    code: 'S02',
    portal: 'store',
    label: '商品マスター',
    pageTitle: '商品マスター管理 (S02) | Food Rescue 店舗管理',
    description: '全チェーン共通商品マスター・JAN検索',
    icon: 'category',
  },
  {
    id: 's02-b',
    code: 'S02-B',
    portal: 'store',
    label: '商品新規登録 (JAN/手動)',
    pageTitle: '商品マスター新規登録 (S02-B) | Food Rescue 店舗管理',
    description: 'JANスキャン重複検知・手入力登録',
    icon: 'barcode_scanner',
  },
  {
    id: 's03',
    code: 'S03',
    portal: 'store',
    label: 'ロット・在庫管理',
    pageTitle: 'ロット・在庫管理 (S03) | Food Rescue 店舗管理',
    description: '店舗別ロット・賞味期限・店頭参考在庫（予約枠なし）',
    icon: 'inventory',
  },
  {
    id: 's04',
    code: 'S04',
    portal: 'store',
    label: 'クーポン管理',
    pageTitle: 'クーポン管理 (S04) | Food Rescue 店舗管理',
    description: 'レシピ連動クーポン作成・公開前確認ステップ',
    icon: 'sell',
  },
  {
    id: 's05',
    code: 'S05',
    portal: 'store',
    label: 'レジ利用確認',
    pageTitle: 'レジ利用確認・消込 (S05) | Food Rescue 店舗管理',
    description: 'コード照合・現物チェック手動確認・デモ消込',
    icon: 'point_of_sale',
  },
  {
    id: 's06',
    code: 'S06',
    portal: 'store',
    label: '店舗設定・スタッフ',
    pageTitle: '店舗設定・スタッフ管理 (S06) | Food Rescue 店舗管理',
    description: '営業時間・見切り設定・スタッフ権限',
    icon: 'settings',
  },
];

export const SCREEN_MAP: Record<ScreenId, ScreenDefinition> = SCREENS.reduce(
  (acc, screen) => {
    acc[screen.id] = screen;
    return acc;
  },
  {} as Record<ScreenId, ScreenDefinition>,
);

export const CUSTOMER_SCREENS = SCREENS.filter((s) => s.portal === 'customer');
export const STORE_SCREENS = SCREENS.filter((s) => s.portal === 'store');

export function parseScreenIdFromHash(hash: string): ScreenId {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (cleaned === 'c04_ai') return 'c04';
  if (cleaned === 's02_b') return 's02-b';
  if (cleaned === 's02b') return 's02-b';
  if (cleaned in SCREEN_MAP) {
    return cleaned as ScreenId;
  }
  return 'c01';
}
