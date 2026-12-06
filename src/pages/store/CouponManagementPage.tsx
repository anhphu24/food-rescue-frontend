import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { api, type Campaign, type StaffProduct, type RecipeSummary, type Dashboard } from '../../api/services';
import { ApiError } from '../../api/client';
import { useStoreAccess } from '../../layouts/StoreLayout';
import { formatPercent, formatYen } from '../../utils/formatDisplay';

type CampaignTab = 'published' | 'draft' | 'ended';

export const CouponManagementPage: React.FC = () => {
  const { selectedStore } = useApp();
  const { role } = useStoreAccess();
  const canManage = role === 'manager' || role === 'editor';
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [products, setProducts] = useState<StaffProduct[]>([]);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [tab, setTab] = useState<CampaignTab>('published');
  const [search, setSearch] = useState('');

  // Create form state
  const [recipeMode, setRecipeMode] = useState<'ai' | 'custom'>('custom');
  const [recipeId, setRecipeId] = useState('');
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [terms, setTerms] = useState('');
  const [discountValue, setDiscountValue] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [targetProducts, setTargetProducts] = useState<Array<{product_id: number; required_quantity: number; required: boolean; position: number}>>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [saveState, setSaveState] = useState<'idle' | 'syncing' | 'done'>('idle');

  useEffect(() => {
    if (!selectedStore.id) { setLoading(false); return; }
    let live = true;
    setLoading(true); setError(''); setCampaigns([]); setProducts([]); setRecipes([]); setDashboard(null);
    const load = async () => {
      try {
        const fetchAll = async <T,>(loadPage: (page: number) => Promise<{results: T[]; next: string | null}>) => {
          const items: T[] = [];
          for (let page = 1; page <= 50; page++) { const result = await loadPage(page); items.push(...result.results); if (!result.next) break; }
          return items;
        };
        const [offers, catalog, suggestions, totals] = await Promise.all([
          fetchAll((page) => api.coupons.managed(selectedStore.id, { page })),
          fetchAll((page) => api.products.list(selectedStore.id, { page, page_size: 100 })),
          fetchAll((page) => api.recipes.list(selectedStore.id, { page, page_size: 100 })),
          api.branches.dashboard(selectedStore.id),
        ]);
        if (live) { setCampaigns(offers); setProducts(catalog); setRecipes(suggestions); setDashboard(totals); }
      } catch (cause) { if (live) setError(cause instanceof ApiError ? cause.message : 'クーポン管理情報を取得できません。'); }
      finally { if (live) setLoading(false); }
    };
    void load();
    return () => { live = false; };
  }, [selectedStore.id]);

  const visibleCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (tab === 'published' && (!c.active || new Date(c.valid_until) <= new Date())) return false;
      if (tab === 'draft' && (c.active || new Date(c.valid_until) <= new Date())) return false;
      if (tab === 'ended' && new Date(c.valid_until) > new Date()) return false;
      if (!q) return true;
      const productNames = c.target_products.map((target) => products.find((item) => item.id === target.product_id)?.name || '').join(' ');
      return `${c.title} ${c.terms} ${c.code} ${productNames}`.toLowerCase().includes(q);
    });
  }, [campaigns, products, tab, search]);

  const activeCount = campaigns.filter((c) => c.active && new Date(c.valid_until) > new Date()).length;

  const handlePublish = async (asDraft = false) => {
    if (!canManage || saveState === 'syncing') return;
    if (!title.trim() || !code.trim() || !terms.trim() || !discountValue.trim() || !validFrom || !validUntil || !targetProducts.length) {
      setError('コード、名称、利用条件、割引額、有効期間、対象商品を入力してください。'); return;
    }
    setSaveState('syncing'); setError('');
    try {
      const body = { code: code.trim(), title: title.trim(), terms: terms.trim(),
        discount_kind: discountType === 'fixed' ? 'yen' : 'percent', discount_value: discountValue,
        valid_from: new Date(validFrom).toISOString(), valid_until: new Date(validUntil).toISOString(),
        active: !asDraft, recipe_id: recipeId ? Number(recipeId) : null, target_products: targetProducts };
      const saved = editingId ? await api.coupons.updateCampaign(selectedStore.id, editingId, body)
        : await api.coupons.createCampaign(selectedStore.id, body);
      setCampaigns((previous) => [saved, ...previous.filter((item) => item.id !== saved.id)]);
      setEditingId(null); setTitle(''); setCode(''); setTerms(''); setDiscountValue(''); setValidFrom(''); setValidUntil(''); setTargetProducts([]); setRecipeId('');
      setSaveState('done'); setTimeout(() => setSaveState('idle'), 2000);
    } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'クーポンを保存できません。'); setSaveState('idle'); }
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Stats Strip (Exact Stitch S04) */}
      <div className="px-space-md lg:px-space-lg pt-space-md pb-space-xs grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-space-md">
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-body-sm text-on-surface-variant">現在配信中クーポン</span>
            <div className="flex items-baseline gap-space-xs mt-1">
              <span className="font-headline-xl text-primary font-bold">{activeCount}</span>
              <span className="font-body-sm text-on-surface-variant">/ 全{campaigns.length}件</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <span className="material-symbols-outlined icon-filled text-[28px]">
              confirmation_number
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-body-sm text-on-surface-variant">確認済みクーポン利用</span>
            <div className="flex items-baseline gap-space-xs mt-1">
              <span className="font-headline-xl text-on-surface font-bold">{dashboard?.coupon_redemption_count ?? '—'}</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[28px]">point_of_sale</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-body-sm text-on-surface-variant">確認済み関連売上</span>
            <div className="flex items-baseline gap-space-xs mt-1">
              <span className="font-label-numeric-lg text-secondary font-bold">{dashboard ? `¥${formatYen(dashboard.related_sales_revenue_yen)}` : '—'}</span>
              <span className="font-label-caption text-on-surface-variant">確定済み利用分</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-xl bg-secondary-fixed/50 flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[28px]">trending_down</span>
          </div>
        </div>

        <div className="bg-primary p-space-md rounded-xl shadow-sm text-on-primary flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-primary-container/40 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-center justify-between relative z-10">
            <span className="font-label-badge uppercase tracking-wider text-primary-fixed">
              レシピ連動
            </span>
            <span className="material-symbols-outlined text-[20px] text-primary-fixed animate-pulse">
              auto_awesome
            </span>
          </div>
          <div className="relative z-10 mt-2">
            <div className="font-headline-md">承認済みレシピ {recipes.length}件</div>
            <p className="font-label-caption text-primary-fixed-dim mt-0.5">
              保存済みの承認レシピから選択できます
            </p>
          </div>
        </div>
      </div>

      {/* Main Work Area Split */}
      {loading && <p role="status" className="px-space-lg text-on-surface-variant">クーポン情報を読み込み中…</p>}
      {error && <p role="alert" className="mx-space-lg bg-error-container text-on-error-container p-space-sm rounded-xl">{error}</p>}
      {!loading && !error && !campaigns.length && <p className="px-space-lg text-on-surface-variant">この店舗にクーポン設定はありません。</p>}
      <div className="px-space-md lg:px-space-lg py-space-md flex flex-col lg:flex-row gap-space-lg items-start">
        {/* Left Column: Filter & Coupons List */}
        <div className="w-full lg:w-7/12 xl:w-2/3 flex flex-col gap-space-md">
          {/* Action Bar & Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm bg-surface-container-lowest p-space-sm rounded-xl shadow-sm">
            <div className="flex items-center gap-space-xs overflow-x-auto">
              {(
                [
                  { key: 'published', label: '公開中', count: activeCount },
                  { key: 'draft', label: '下書き・停止中', count: campaigns.filter((c) => !c.active && new Date(c.valid_until) > new Date()).length },
                  { key: 'ended', label: '期限切れ', count: campaigns.filter((c) => new Date(c.valid_until) <= new Date()).length },
                ] as const
              ).map((t) => {
                const active = tab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`px-space-md py-space-xs rounded-lg font-body-sm flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'font-bold bg-primary text-on-primary shadow-sm'
                        : 'text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <span>{t.label}</span>
                    <span
                      className={`px-1.5 rounded-full text-label-caption font-bold ${
                        active ? 'bg-white/20' : 'bg-surface-container-high'
                      }`}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-space-xs justify-end">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="クーポン名・商品検索..."
                  className="bg-surface-container-low pl-8 pr-3 py-1.5 rounded-lg text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-1 focus:ring-primary w-44 sm:w-56"
                />
                <span className="material-symbols-outlined text-[18px] text-outline absolute left-2 pointer-events-none">
                  search
                </span>
              </div>
            </div>
          </div>

          {/* In-Store Policy Alert Box */}
          <div className="bg-surface-container-high p-space-sm rounded-xl flex items-start gap-space-sm text-on-surface">
            <span className="material-symbols-outlined text-secondary text-[22px] shrink-0 mt-0.5">
              info
            </span>
            <div className="flex flex-col">
              <div className="font-body-sm font-bold text-on-secondary-container">
                店舗レジ精算ルール（運用必読）
              </div>
              <p className="font-body-sm text-on-surface-variant leading-relaxed">
                本システムは
                <span className="font-bold text-on-surface underline decoration-secondary">
                  取り置き・予約機能を持たない店頭専用クーポン
                </span>
                です。お客様が対象商品を買い物カゴに入れ、店頭で提示したクーポンをスタッフが照合し、値引きを手動で適用します。
              </p>
            </div>
          </div>

          {/* Coupon Cards List */}
          <div className="flex flex-col gap-space-sm">
            {visibleCampaigns.map((camp) => {
              return (
                <div
                  key={camp.id}
                  className="bg-surface-container-lowest p-space-md rounded-xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group"
                >
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                      camp.active ? 'bg-primary' : 'bg-secondary'
                    }`}
                  />
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-space-sm">
                    <div className="flex items-start gap-space-md min-w-0">
                      <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-surface-container relative">
                        <span className="material-symbols-outlined text-primary text-[36px] h-full flex items-center justify-center" aria-hidden="true">restaurant_menu</span>
                        <span className="absolute top-1 left-1 bg-primary text-on-primary font-label-badge px-1 py-0.5 rounded shadow-sm">
                          {camp.recipe_id ? 'レシピ連動' : '商品指定'}
                        </span>
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-space-xs flex-wrap">
                          <span className="bg-secondary-fixed text-on-secondary-fixed font-label-badge px-2 py-0.5 rounded-full font-bold">
                            {camp.target_products.length}品の購入条件
                          </span>
                          <span className="font-label-badge text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                            ID: {camp.code}
                          </span>
                        </div>
                        <h3 className="font-headline-md text-on-surface mt-1 truncate">
                          {camp.title}
                        </h3>
                        <div className="flex items-center gap-space-xs mt-1 text-on-surface-variant font-body-sm">
                          <span className="material-symbols-outlined text-[16px] text-primary">
                            lunch_dining
                          </span>
                          <span className="truncate">対象: {camp.target_products.map((target) => products.find((p) => p.id === target.product_id)?.name || `商品 ${target.product_id}`).join(' ＋ ')}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                      <div className="flex items-baseline gap-1 text-secondary font-bold">
                        <span className="font-label-caption">レジで手動適用</span>
                        <span className="font-headline-lg">
                          {camp.discount_kind === 'yen' ? `¥${formatYen(camp.discount_value)}` : `${formatPercent(camp.discount_value)}%`}
                        </span>
                        <span className="font-body-sm">
                          {camp.discount_kind === 'yen' ? '引' : 'OFF'}
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={camp.active}
                          disabled={!canManage}
                          onChange={async () => {
                            setError('');
                            try { const saved = await api.coupons.updateCampaign(selectedStore.id, camp.id, { active: !camp.active }); setCampaigns((previous) => previous.map((item) => item.id === camp.id ? saved : item)); }
                            catch (cause) { setError(cause instanceof ApiError ? cause.message : '配信状態を変更できません。'); }
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-surface-container-high rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                        <span className="ml-2 font-label-badge text-primary font-bold">
                          {camp.active ? '公開中' : '停止中'}
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="mt-space-sm pt-space-sm bg-surface-container-low/60 p-space-sm rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-space-sm">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-space-xs font-body-sm text-on-surface flex-wrap">
                        <span className="material-symbols-outlined text-outline text-[16px]">
                          schedule
                        </span>
                        <span className="font-bold">{new Date(camp.valid_from).toLocaleString('ja-JP')} ～ {new Date(camp.valid_until).toLocaleString('ja-JP')}</span>
                        <span className="font-label-caption bg-secondary/10 text-secondary px-1.5 py-0.5 rounded font-bold">
                          有効期間
                        </span>
                      </div>
                      <div className="flex items-center gap-space-xs font-label-caption text-on-surface-variant">
                        <span className="material-symbols-outlined text-[14px] text-tertiary">
                          check_circle
                        </span>
                        <span>{camp.terms}</span>
                      </div>
                    </div>

                    <div className="hidden flex-col min-w-[190px]">
                      <div className="flex justify-between items-baseline mb-1">
                        <span className="font-label-caption text-on-surface-variant">消化状況</span>
                        <span className="font-body-sm text-on-surface font-bold">
                          —{' '}
                          <span className="font-normal text-on-surface-variant">
                            / — 回
                          </span>{' '}

                        </span>
                      </div>
                      <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            'bg-primary'
                          }`}
                          style={{ width: '0%' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-space-xs flex items-center justify-between">
                    <span className="font-label-caption text-outline">{camp.published_at ? `公開日 ${new Date(camp.published_at).toLocaleDateString('ja-JP')}` : '下書き'}</span>
                    <div className="flex items-center gap-space-xs">
                      <button
                        type="button"
                        onClick={() => { setEditingId(null); setCode(''); setTitle(`${camp.title}（複製）`); setTerms(camp.terms); setDiscountType(camp.discount_kind === 'yen' ? 'fixed' : 'percent'); setDiscountValue(camp.discount_value); setTargetProducts(camp.target_products); setRecipeId(camp.recipe_id ? String(camp.recipe_id) : ''); }}
                        className="px-space-sm py-1 rounded hover:bg-surface-container font-body-sm text-on-surface-variant hover:text-on-surface flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">content_copy</span>
                        <span>複製</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setEditingId(camp.id); setCode(camp.code); setTitle(camp.title); setTerms(camp.terms); setDiscountType(camp.discount_kind === 'yen' ? 'fixed' : 'percent'); setDiscountValue(camp.discount_value); setTargetProducts(camp.target_products); setRecipeId(camp.recipe_id ? String(camp.recipe_id) : ''); setValidFrom(camp.valid_from.slice(0, 16)); setValidUntil(camp.valid_until.slice(0, 16)); }}
                        className="px-space-sm py-1 rounded hover:bg-surface-container font-body-sm text-primary font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                        <span>編集</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Interactive Create / Edit Coupon Panel (Exact Stitch S04) */}
        <div className="w-full lg:w-5/12 xl:w-1/3 bg-surface-container-lowest p-space-lg rounded-2xl shadow-sm flex flex-col gap-space-md lg:sticky lg:top-20">
          <div className="flex items-center justify-between pb-space-sm bg-surface-container-low -mx-space-lg -mt-space-lg p-space-md rounded-t-2xl">
            <div className="flex items-center gap-space-xs">
              <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">add_box</span>
              </div>
              <div>
                <h2 className="font-headline-md text-on-surface">{editingId ? 'クーポン編集' : '新規クーポン作成'}</h2>
                <p className="font-label-caption text-on-surface-variant">
                  店頭での購入条件設定
                </p>
              </div>
            </div>
            <span className="font-label-badge bg-primary/10 text-primary px-2 py-0.5 rounded font-bold">
              ドラフト
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-body-sm font-bold text-on-surface flex items-center justify-between">
              <span>1. レシピ連動・対象パターン</span>
              <span className="font-label-badge text-primary flex items-center gap-0.5">
                <span className="material-symbols-outlined text-[14px]">restaurant_menu</span> 承認済みレシピ
              </span>
            </label>
            <div className="grid grid-cols-2 gap-space-xs">
              <button
                type="button"
                onClick={() => setRecipeMode('ai')}
                className={`font-body-sm font-bold py-2 px-space-sm rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                  recipeMode === 'ai'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">restaurant_menu</span>
                <span>保存済みレシピ連動</span>
              </button>
              <button
                type="button"
                onClick={() => { setRecipeMode('custom'); setRecipeId(''); }}
                className={`font-body-sm font-bold py-2 px-space-sm rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                  recipeMode === 'custom'
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'bg-surface-container text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">category</span>
                <span>カスタム商品指定</span>
              </button>
            </div>
            <select
              value={recipeId}
              onChange={(e) => setRecipeId(e.target.value)}
              disabled={recipeMode === 'custom'}
              className="mt-1 w-full bg-surface-container-low px-3 py-2 rounded-lg text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">レシピを指定しない</option>
              {recipes.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.title}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-body-sm font-bold text-on-surface">クーポンコード</label>
            <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} className="w-full bg-surface-container-low px-3 py-2 rounded-lg text-body-sm text-on-surface" />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-body-sm font-bold text-on-surface">2. クーポン表示名</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-surface-container-low px-3 py-2 rounded-lg text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="font-label-caption text-outline">
              ※ 公開したクーポンは対象店舗のお客様画面に表示されます
            </span>
          </div>

          <div className="flex flex-col gap-1.5 bg-surface-container-low p-space-sm rounded-xl">
            <span className="font-body-sm font-bold text-on-surface">
              3. 対象商品と必要数量
            </span>
            <div className="flex flex-col gap-1.5 mt-1">
              {products.map((item) => {
                const existing = targetProducts.find((target) => target.product_id === item.id);
                return <div key={item.id} className="flex items-center gap-2 text-body-sm text-on-surface flex-wrap">
                  <label className="flex items-center gap-2 flex-1 min-w-[150px]"><input type="checkbox" checked={Boolean(existing)} onChange={(event) => setTargetProducts((previous) => event.target.checked
                    ? [...previous, { product_id: item.id, required_quantity: 1, required: true, position: previous.length }]
                    : previous.filter((target) => target.product_id !== item.id).map((target, position) => ({ ...target, position })))} className="accent-primary rounded h-4 w-4" /><span className="truncate">{item.name}</span></label>
                  {existing && <><label className="text-xs">数量<input type="number" min={1} max={32767} value={existing.required_quantity} onChange={(event) => setTargetProducts((previous) => previous.map((target) => target.product_id === item.id ? { ...target, required_quantity: Number(event.target.value) } : target))} className="w-16 ml-1 p-1 bg-surface-container-lowest rounded" /></label>
                    <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={existing.required} onChange={(event) => setTargetProducts((previous) => previous.map((target) => target.product_id === item.id ? { ...target, required: event.target.checked } : target))} />必須</label></>}
                </div>;
              })}
            </div>
            <div className="mt-2 pt-2 bg-surface-container-lowest/80 p-2 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-on-secondary-container">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  verified_user
                </span>
                <span className="font-label-caption font-bold">
                  必須商品と数量を店頭で確認します
                </span>
              </div>
              <span className="font-label-badge text-primary bg-primary/10 px-2 py-0.5 rounded font-bold">
                  {targetProducts.length}品選択中
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-body-sm font-bold text-on-surface">4. 割引額 / 種別設定</label>
            <div className="grid grid-cols-2 gap-space-sm">
              <label className="bg-surface-container-low hover:bg-surface-container p-space-sm rounded-xl cursor-pointer flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="discount-type"
                    checked={discountType === 'fixed'}
                    onChange={() => setDiscountType('fixed')}
                    className="accent-secondary"
                  />
                  <span className="font-body-sm font-bold text-on-surface">定額値引き</span>
                </div>
                <div className="flex items-baseline gap-1 mt-1 pl-5">
                  <span className="font-headline-md text-secondary font-bold">定額</span>
                  <span className="font-label-caption text-on-surface-variant">引き</span>
                </div>
              </label>
              <label className="bg-surface-container-low hover:bg-surface-container p-space-sm rounded-xl cursor-pointer flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="discount-type"
                    checked={discountType === 'percent'}
                    onChange={() => setDiscountType('percent')}
                    className="accent-secondary"
                  />
                  <span className="font-body-sm font-bold text-on-surface">定率割引</span>
                </div>
                <div className="flex items-baseline gap-1 mt-1 pl-5">
                  <span className="font-headline-md text-outline font-bold">定率</span>
                  <span className="font-label-caption text-on-surface-variant">% OFF</span>
                </div>
              </label>
            </div>
          </div>

          <label className="font-body-sm font-bold text-on-surface">割引額（円または%）<input type="number" min="0.01" step="0.01" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} className="block w-full bg-surface-container-low px-3 py-2 rounded-lg text-body-sm text-on-surface" /></label>
          <label className="font-body-sm font-bold text-on-surface">利用条件<textarea value={terms} onChange={(e) => setTerms(e.target.value)} className="block w-full bg-surface-container-low px-3 py-2 rounded-lg text-body-sm text-on-surface" /></label>

          <div className="grid grid-cols-2 gap-space-sm">
            <div className="flex flex-col gap-1">
              <label className="font-label-caption font-bold text-on-surface">有効開始</label>
              <input type="datetime-local" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-body-sm text-on-surface font-bold" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-label-caption font-bold text-on-surface">有効終了</label>
              <input type="datetime-local" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg text-body-sm text-on-surface font-bold" />
            </div>
          </div>

          <div className="bg-surface-container p-space-sm rounded-xl flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-outline">
              do_not_disturb_on
            </span>
            <span className="font-label-caption text-on-surface-variant leading-snug">
              取り置きや事前予約は行われません。店頭スタッフが購入商品を確認します。
            </span>
          </div>

          <div className="flex flex-col gap-space-xs mt-space-xs">
            <button
              type="button"
              disabled={!canManage || saveState === 'syncing'}
              onClick={() => handlePublish(false)}
              className={`w-full py-3 rounded-xl font-body-sm font-bold shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
                saveState === 'done'
                  ? 'bg-tertiary-container text-on-tertiary-container'
                  : 'bg-primary hover:bg-primary-container text-on-primary'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] ${
                  saveState === 'syncing' ? 'animate-spin' : ''
                }`}
              >
                {saveState === 'syncing'
                  ? 'sync'
                  : saveState === 'done'
                    ? 'task_alt'
                    : 'check_circle'}
              </span>
              <span>
                {saveState === 'syncing'
                  ? '保存中...'
                  : saveState === 'done'
                    ? 'サーバーに保存しました'
                    : '保存して公開する'}
              </span>
            </button>
            <button
              type="button"
              disabled={!canManage || saveState === 'syncing'}
              onClick={() => handlePublish(true)}
              className="w-full bg-surface-container hover:bg-surface-container-high text-on-surface py-2 rounded-xl font-body-sm font-bold transition-colors cursor-pointer"
            >
              下書きとして一時保存
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
