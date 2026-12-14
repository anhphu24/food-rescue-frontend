import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api, type Dashboard, type StaffLot } from '../../api/services';
import { ApiError } from '../../api/client';
import { useStoreAccess } from '../../layouts/StoreLayout';
import { formatKg, formatYen } from '../../utils/formatDisplay';
import { classifyExpiry } from '../../utils/japanDate';

export const StoreDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { role } = useStoreAccess();
  const { selectedStore } = useApp();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [lots, setLots] = useState<StaffLot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmedIds, setConfirmedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedStore.id) return;
    let live = true;
    setLoading(true); setError(''); setDashboard(null); setLots([]); setConfirmedIds([]);
    const allLots = async () => {
      const items: StaffLot[] = [];
      for (let page = 1; page <= 50; page++) {
        const result = await api.lots.staffList(selectedStore.id, { active: true, page, page_size: 100 });
        items.push(...result.results);
        if (!result.next) return items;
      }
      throw new Error('在庫の件数が多いため、すべてを取得できませんでした。');
    };
    Promise.all([api.branches.dashboard(selectedStore.id), allLots()])
      .then(([stats, items]) => { if (live) { setDashboard(stats); setLots(items); } })
      .catch((cause) => { if (live) setError(cause instanceof ApiError ? cause.message : '店舗データを取得できません。'); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [selectedStore.id]);

  const currentLots = useMemo(() => lots.filter((lot) => lot.quantity > 0 && classifyExpiry(lot.expiry_date, lot.expiry_time) !== 'expired'), [lots]);
  const urgentLots = useMemo(() => currentLots.filter((lot) => classifyExpiry(lot.expiry_date, lot.expiry_time) === 'today'), [currentLots]);
  const expiredLots = useMemo(() => lots.filter((lot) => lot.quantity > 0 && classifyExpiry(lot.expiry_date, lot.expiry_time) === 'expired'), [lots]);
  const urgentRows = urgentLots.slice(0, 5).map((lot) => ({
    id: String(lot.id), badge: lot.sale_price === lot.regular_price ? '通常価格' : '見切り品',
    badgeClass: 'bg-secondary text-on-secondary', name: lot.product.name,
    shelf: lot.shelf_location || '売場未設定', expiry: lot.expiry_date,
    expiryIcon: 'schedule', expiryClass: 'text-error', stock: String(lot.quantity),
    orig: `¥${formatYen(lot.regular_price)}`, price: `¥${formatYen(lot.sale_price)}`, priceClass: 'text-secondary',
  }));

  const toggleConfirm = (id: string) => {
    setConfirmedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const redeemedTodayCount = dashboard?.coupon_redemption_count ?? 0;

  return (
    <div className="p-space-lg flex flex-col gap-space-lg max-w-[1600px] mx-auto w-full">
      {/* Store Welcome & Command Strip - Exact Stitch s01/code.html */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md bg-surface-container-lowest p-space-lg rounded-xl shadow-sm">
        <div className="flex flex-col gap-space-xs">
          <div className="flex items-center gap-space-sm flex-wrap">
            <h1 className="font-headline-lg text-headline-lg text-on-surface">
              店舗オペレーション司令塔
            </h1>
            <span className="font-label-badge text-label-badge bg-surface-container-high text-on-surface-variant px-space-sm py-0.5 rounded-full">
              店舗ID: {selectedStore.id}
            </span>
            <span className="font-label-badge text-label-badge bg-secondary-fixed text-on-secondary-fixed-variant px-space-sm py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              {loading ? '読込中' : error ? '取得できません' : '確認済みデータ'}
            </span>
          </div>
          <div className="flex items-center gap-space-md text-on-surface-variant font-body-sm text-body-sm flex-wrap">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-primary">
                calendar_today
              </span>
              {new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date())} 現在
            </span>
            <span className="text-outline-variant">|</span>
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-secondary">
                wb_cloudy
              </span>
              店舗の在庫・利用実績を表示
            </span>
            <span className="text-outline-variant">|</span>
            <span className="text-primary font-bold">店頭での購入確認</span>
          </div>
        </div>

        <div className="flex items-center gap-space-sm flex-wrap shrink-0">
          {role !== 'staff' && <button
            type="button"
            onClick={() => navigate('/store/coupons')}
            className="flex items-center gap-space-xs bg-surface-container hover:bg-surface-container-high text-on-surface px-space-md py-space-sm rounded-xl font-body-sm text-body-sm font-bold transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">sell</span>
            <span>クーポン管理</span>
          </button>}
          <button
            type="button"
            onClick={() => navigate('/store/register')}
            className="flex items-center gap-space-xs bg-surface-container hover:bg-surface-container-high text-on-surface px-space-md py-space-sm rounded-xl font-body-sm text-body-sm font-bold transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">qr_code_scanner</span>
            <span>クーポン利用確認</span>
          </button>
          {role !== 'staff' && <button
            type="button"
            onClick={() => navigate('/store/lots')}
            className="flex items-center gap-space-xs bg-primary hover:bg-primary-container text-on-primary px-space-md py-space-sm rounded-xl font-body-sm text-body-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>+ 新規ロット・見切り登録</span>
          </button>}
        </div>
      </div>

      {error && <div role="alert" className="bg-error-container text-on-error-container p-space-md rounded-xl">{error}</div>}
      {/* Core KPI Grid (4 Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
        {/* KPI 1 */}
        <div className="bg-surface-container-lowest p-space-lg rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-surface-container-low rounded-full opacity-60 pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-body-sm text-on-surface-variant font-bold">
              出品中レスキュー品
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
            </div>
          </div>
          <div className="my-space-sm flex items-baseline gap-space-xs">
            <span className="font-headline-xl text-headline-xl text-on-surface font-bold">{loading || error ? '—' : currentLots.length}</span>
            <span className="font-body-md text-body-md text-on-surface-variant">品</span>
            <span className="ml-auto font-label-badge text-label-badge bg-primary-fixed text-on-primary-fixed px-space-xs py-0.5 rounded flex items-center">
              対象ロット
            </span>
          </div>
          <div className="flex items-center justify-between text-on-surface-variant font-label-caption text-label-caption pt-space-xs">
            <span>現在の店舗在庫</span>
            <span className="text-primary font-bold">期限内・在庫あり</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-surface-container-lowest p-space-lg rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden border-l-4 border-error group hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs">
              <span className="font-body-sm text-body-sm text-on-surface-variant font-bold">
                本日消費期限・要対応
              </span>
              <span className="w-2 h-2 rounded-full bg-error animate-ping" />
            </div>
            <div className="w-8 h-8 rounded-lg bg-error-container flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[20px]">priority_high</span>
            </div>
          </div>
          <div className="my-space-sm flex items-baseline gap-space-xs">
            <span className="font-headline-xl text-headline-xl text-error font-bold">{loading || error ? '—' : urgentLots.length}</span>
            <span className="font-body-md text-body-md text-error">品</span>
            <span className="ml-auto font-label-badge text-label-badge bg-error-container text-on-error-container px-space-xs py-0.5 rounded">
              期限を確認
            </span>
          </div>
          <div className="flex items-center gap-space-xs text-on-surface-variant font-label-caption text-label-caption pt-space-xs">
            <span className="bg-surface-container px-1.5 py-0.5 rounded">本日期限のロット</span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-surface-container-lowest p-space-lg rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-body-sm text-on-surface-variant font-bold">
              クーポン利用確定数
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">receipt_long</span>
            </div>
          </div>
          <div className="my-space-sm flex items-baseline gap-space-xs">
            <span className="font-headline-xl text-headline-xl text-on-surface font-bold">
              {loading || error ? '—' : redeemedTodayCount}
            </span>
            <span className="font-body-md text-body-md text-on-surface-variant">件</span>
            <span className="ml-auto text-on-surface-variant font-body-sm text-body-sm">
              関連売上 ¥{formatYen(dashboard?.related_sales_revenue_yen)}
            </span>
          </div>
          <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
            <div className="bg-secondary h-full rounded-full" style={{ width: dashboard ? '100%' : '0%' }} />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-surface-container-lowest p-space-lg rounded-xl shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="font-body-sm text-body-sm text-on-surface-variant font-bold">
              食品ロス削減実績
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <span className="material-symbols-outlined text-[20px]">compost</span>
            </div>
          </div>
          <div className="my-space-sm flex flex-wrap items-baseline gap-space-xs">
            <span className="font-headline-xl text-headline-xl text-primary font-bold">{formatKg(dashboard?.food_waste_reduction_kg)}</span>
            <span className="font-body-md text-body-md text-on-surface-variant">kg</span>
            <span className="ml-auto max-w-full text-right break-words font-label-badge text-label-badge bg-surface-container text-on-surface-variant px-space-xs py-0.5 rounded">
              推定CO₂削減量 {dashboard
                ? dashboard.co2_available && dashboard.co2_reduction_kg !== null
                  ? `${formatKg(dashboard.co2_reduction_kg)} kg-CO₂`
                  : '算出不可（係数不明）'
                : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between text-on-surface-variant font-label-caption text-label-caption pt-space-xs">
            <span>レジで購入確認した商品を集計</span>
            <span className="text-primary font-bold">重複利用は除外</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Work Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column (8 of 12 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {/* Urgent Action Lots Section */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-md">
            <div className="flex items-center justify-between flex-wrap gap-space-xs">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[22px]">alarm</span>
                <span className="font-headline-md text-headline-md text-on-surface">
                  期限間近・早急な対応が必要な店頭ロット
                </span>
              </div>
              <Link
                to="/store/lots"
                className="text-primary hover:text-primary-container font-body-sm text-body-sm font-bold flex items-center gap-0.5"
              >
                <span>ロット一覧 (全{urgentLots.length}件)</span>
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </Link>
            </div>
            <div className="text-on-surface-variant font-body-sm text-body-sm">
              本日期限の在庫ロットです。価格と売場を確認してください。{!loading && !error && `期限切れは ${expiredLots.length} 件あり、販売対象に含みません。`}
            </div>

            <div className="flex flex-col gap-space-sm">
              {urgentRows.length === 0 && <p className="font-body-sm text-on-surface-variant">対象ロットはありません。</p>}
              {urgentRows.map((item) => {
                const isDone = confirmedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="bg-surface p-space-md rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md hover:bg-surface-container-low transition-colors shadow-sm"
                  >
                    <div className="flex items-center gap-space-md min-w-0">
                      <div className="w-16 h-16 rounded-lg bg-surface-container-high shrink-0 overflow-hidden relative">
                        <span className="material-symbols-outlined text-primary text-[32px] flex items-center justify-center h-full">inventory_2</span>
                        <span
                          className={`absolute top-1 left-1 ${item.badgeClass} font-label-badge text-[10px] px-1 rounded font-bold`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-space-xs flex-wrap">
                          <span className="font-body-md text-body-md text-on-surface font-bold truncate">
                            {item.name}
                          </span>
                          <span className="font-label-badge text-label-badge bg-surface-container px-space-xs py-0.5 rounded text-on-surface-variant">
                            {item.shelf}
                          </span>
                        </div>
                        <div className="flex items-center gap-space-md mt-1 text-on-surface-variant font-body-sm text-body-sm flex-wrap">
                          <span className={`${item.expiryClass} font-bold flex items-center gap-0.5`}>
                            <span className="material-symbols-outlined text-[14px]">
                              {item.expiryIcon}
                            </span>
                            {item.expiry}
                          </span>
                          <span>
                            店頭残: <b className="text-on-surface font-bold">{item.stock}</b>
                          </span>
                          <span className="line-through text-outline">{item.orig}</span>
                          <span className={`${item.priceClass} font-bold text-headline-md`}>
                            {item.price}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-space-xs w-full md:w-auto justify-end shrink-0 pt-space-xs md:pt-0">
                      {role !== 'staff' && <button
                        type="button"
                        onClick={() => navigate('/store/lots')}
                        className="px-space-sm py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-on-surface font-body-sm text-body-sm font-bold transition-colors cursor-pointer"
                      >
                        価格変更
                      </button>}
                      {role !== 'staff' && <button
                        type="button"
                        onClick={() => navigate('/store/coupons')}
                        className="px-space-sm py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-body-sm text-body-sm font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">soup_kitchen</span>
                        <span>レシピ連動</span>
                      </button>}
                      <button
                        type="button"
                        onClick={() => toggleConfirm(item.id)}
                        className={`px-space-sm py-1.5 rounded-lg font-body-sm text-body-sm font-bold transition-colors cursor-pointer ${
                          isDone
                            ? 'bg-primary-fixed text-on-primary-fixed'
                            : 'bg-primary text-on-primary hover:bg-primary-container'
                        }`}
                      >
                        {isDone ? '✓ 画面内で確認' : '画面内で確認'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real-Time Register Coupon Usage Log */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-md">
            <h2 className="font-headline-md text-on-surface">クーポン利用実績</h2>
            <p className="font-body-sm text-on-surface-variant">レジで確認・確定された利用 {redeemedTodayCount} 件 ／ 関連売上 ¥{formatYen(dashboard?.related_sales_revenue_yen)}</p>
            <p className="font-label-caption text-on-surface-variant">個別の利用履歴一覧はこの画面では表示できません。クーポンの確認はレジ利用確認画面から行ってください。</p>
          </div>
        </div>

        {/* Right Column (4 of 12 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-space-lg">
          {/* Recipe Synergy Ranking */}
          <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-md">
            <h2 className="font-headline-md text-on-surface">レシピ連動</h2>
            <p className="font-body-sm text-on-surface-variant">レシピ別の利用ランキングは現在表示できません。</p>
            <Link to="/store/coupons" className="text-primary font-bold">クーポン管理へ</Link>
          </div>
          <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-md">
            <h2 className="font-headline-md text-on-surface">システム連携ステータス</h2>
            <p className="font-body-sm text-on-surface-variant">{error ? 'サーバーに接続できません。' : loading ? 'データを確認中…' : '店舗データを取得しました。'}</p>
            <p className="font-label-caption text-on-surface-variant">POS連携・在庫自動同期・来店予測には対応していません。</p>
          </div>
        </div>
      </div>
    </div>
  );
};
