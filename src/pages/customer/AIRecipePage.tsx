import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/services';
import type { RecipeRecommendation, RecipeReference } from '../../api/types';

const RECIPE_IMAGE = 'https://lh3.googleusercontent.com/aida-public/AB6AXuATsXIwwo-pAMTGHj_Y_GQWW-X0waB60Herzlu6fmJh9Il74DrrOewDQVYVkmCo7skdnsRnZtwn4NAcaa-EQUAmY1Y8T3rwALzH14aEsIcWjCtWcKbKjIdVhBX42UxcQY9SwuvnuFbhWeusKgJ0kj5t5LWrEC8UgHy84RtVnahqDwUWYdKWJvNE7bTSurES4PujTs6A899mUyn-AqPNm4b-BI3JencDn_joiuLhxCo_';

export const AIRecipePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { selectedStore, storeLots, recipes, couponTemplates, toggleSaveRecipe, recipeFilterTab: activeTab, setRecipeFilterTab: setActiveTab, refreshCustomerData, apiError, customerLoading, session } = useApp();
  const selectedLot = storeLots.find((lot) => lot.id === searchParams.get('lot'));
  const savedRecipeIds = recipes.filter((r) => r.saved).map((r) => r.id);
  const [refreshing, setRefreshing] = useState(false);
  const [recommendation, setRecommendation] = useState<RecipeRecommendation | null>(null);
  const [recommendationMessage, setRecommendationMessage] = useState<string | null>(null);
  const [discoveredReferences, setDiscoveredReferences] = useState<RecipeReference[]>([]);
  const [discoveryMessage, setDiscoveryMessage] = useState<string | null>(null);
  const recommendationRequest = useRef(0);

  useEffect(() => {
    recommendationRequest.current += 1;
    setRefreshing(false);
    setRecommendation(null);
    setRecommendationMessage(null);
    setDiscoveredReferences([]);
    setDiscoveryMessage(null);
    return () => { recommendationRequest.current += 1; };
  }, [selectedStore.id, selectedLot?.id, session?.user.id]);

  const recommendedIds = recommendation?.recipes.map((recipe) => String(recipe.id));
  const visibleRecipes = recipes.filter((recipe) => recommendedIds
    ? recommendedIds.includes(recipe.id)
    : !selectedLot || recipe.ingredients.some((ingredient) => ingredient.id === selectedLot.productId)).map((recipe) => {
    const template = couponTemplates.find((item) => item.recipe_id === Number(recipe.id));
    return ({
    id: recipe.id, title: recipe.title, desc: recipe.subtitle, img: recipe.imageUrl || RECIPE_IMAGE,
    featured: false, topBadges: [{ icon: 'eco',
      label: recipe.originKind === 'discovered' ? '出典確認済み' :
        recipe.originKind === 'adapted' ? 'AIアレンジ・承認済み' :
          recipe.source === 'ai' ? 'AI案・承認済み' : '承認済みレシピ',
      cls: 'bg-primary text-on-primary' }],
    discountLabel: template ? `${template.discount_kind === 'yen' ? '¥' : ''}${template.discount_value}${template.discount_kind === 'percent' ? '%' : '引き'}` : '条件を確認',
    discountCompact: true, discountBoxCls: 'bg-secondary-container text-on-secondary-container',
    time: `${recipe.cookTimeMinutes}分`, timeMinutes: recipe.cookTimeMinutes, stars: '', difficulty: recipe.difficulty,
    addCount: `${recipe.ingredients.length}品`, addItems: recipe.ingredients.map((item) => ({ name: item.name, price: item.price ? `¥${item.price}` : '店舗で確認' })),
    servingsLabel: `${recipe.servings}人前`, origPrice: '', finalPrice: '店舗で確認', discountYen: recipe.categoryTag === '節約' ? 1 : 0,
    healthy: recipe.categoryTag === 'ヘルシー',
  }); }).sort((a, b) => {
    if (activeTab === 'quick') return a.timeMinutes - b.timeMinutes;
    if (activeTab === 'saving') return b.discountYen - a.discountYen;
    if (activeTab === 'healthy') return Number(b.healthy) - Number(a.healthy);
    if (recommendedIds) return recommendedIds.indexOf(a.id) - recommendedIds.indexOf(b.id);
    return 0;
  });

  const handleRefresh = async () => {
    if (refreshing) return;
    const requestId = ++recommendationRequest.current;
    setRefreshing(true);
    setRecommendationMessage(null);
    setDiscoveredReferences([]);
    setDiscoveryMessage('外部資料を検索中…');
    try {
      if (session?.profile?.role !== 'customer') {
        await refreshCustomerData();
        if (requestId !== recommendationRequest.current) return;
        setRecommendation(null);
        setDiscoveredReferences([]);
        setDiscoveryMessage(null);
        setRecommendationMessage('AI提案を利用するにはログインしてください。保存済みレシピを表示しています。');
        return;
      }
      const productIds = selectedLot ? [Number(selectedLot.productId)] : [];
      void api.recipes.discover(selectedStore.id, productIds)
        .then((discovery) => {
          if (requestId !== recommendationRequest.current) return;
          setDiscoveredReferences(discovery.references);
          setDiscoveryMessage(discovery.message);
        })
        .catch(() => {
          if (requestId !== recommendationRequest.current) return;
          setDiscoveryMessage('外部資料を取得できません。承認済みレシピをご利用ください。');
        });
      const result = await api.recipes.recommend(selectedStore.id, productIds);
      if (requestId !== recommendationRequest.current) return;
      await refreshCustomerData();
      if (requestId !== recommendationRequest.current) return;
      setRecommendation(result);
      setRecommendationMessage(result.mode === 'live_ai'
        ? 'AIが店舗の在庫から承認済みレシピを選びました。'
        : result.message || 'AIサービスを利用できないため、承認済みレシピを表示しています。');
    } catch {
      if (requestId !== recommendationRequest.current) return;
      await refreshCustomerData();
      if (requestId !== recommendationRequest.current) return;
      setRecommendation(null);
      setRecommendationMessage('AI提案を利用できません。承認済みレシピを表示しています。時間をおいて再試行してください。');
    } finally { if (requestId === recommendationRequest.current) setRefreshing(false); }
  };

  return (
    <div className="flex flex-col w-full">
      {/* Top Active Ingredient Context Bar */}
      <aside
        aria-label="選択中食材"
        className="w-full bg-surface-container-high/70 backdrop-blur-md px-margin-mobile lg:px-margin py-3 transition-colors"
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-y-2 gap-x-4">
          <div className="flex items-center gap-space-sm min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-on-primary shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[18px]">verified</span>
            </span>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-label-badge text-label-badge px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed uppercase tracking-wider shrink-0">
                起点食材
              </span>
              <p className="font-body-md text-body-md font-bold text-on-surface truncate">
                {selectedLot?.productName || '店舗の食材からレシピを探す'}
              </p>
              <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-primary">
                  storefront
                </span>
                {selectedStore.name}
                <span className="text-outline-variant">/</span>
                <strong className="font-label-numeric-md text-label-numeric-md text-secondary">
                  {selectedLot ? `¥${selectedLot.discountedPrice}` : '店舗の商品'}
                </strong>
                <span className="font-label-caption text-label-caption px-1.5 py-0.5 rounded bg-error-container text-on-error-container font-bold">
                  {selectedLot ? `-${selectedLot.discountPercent}%` : '在庫から確認'}
                </span>
              </span>
            </div>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 font-body-sm text-body-sm font-medium text-primary hover:text-primary-container px-3 py-1 rounded-full bg-surface-container-lowest shadow-sm hover:shadow transition-all shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">sync_alt</span>
            <span>食材を変更する</span>
          </Link>
        </div>
      </aside>

      {/* Main Hero Context & Question Module */}
      <section className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin pt-6 lg:pt-10 pb-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-surface-container-lowest via-surface-container-low to-surface-container p-6 lg:p-10 shadow-sm">
          <div className="pointer-events-none absolute -right-20 -top-24 w-80 h-80 rounded-full bg-tertiary-fixed/30 blur-3xl" />
          <div className="pointer-events-none absolute right-1/4 -bottom-20 w-64 h-64 rounded-full bg-secondary-fixed/40 blur-3xl" />
          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label-badge text-label-badge mb-4 shadow-sm">
              <span className="material-symbols-outlined text-[16px] animate-pulse">
                auto_awesome
              </span>
              <span>Food Rescue レシピ</span>
            </div>
            <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight mb-3">
              今日、何を作りますか？
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
              店舗で購入できる食材に合わせたレシピをご案内します。食材と価格を確認して、料理を選びましょう。
            </p>

            {/* Metric highlights pill row */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-surface-container-lowest/90 px-3.5 py-1.5 rounded-xl shadow-xs">
                <span className="material-symbols-outlined text-primary text-[20px] icon-filled">
                  eco
                </span>
                <span className="font-body-sm text-body-sm text-on-surface font-medium">
                  削減推定CO₂:{' '}
                  <strong className="font-label-numeric-md text-label-numeric-md text-primary">
                    購入確認後に集計
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2 bg-surface-container-lowest/90 px-3.5 py-1.5 rounded-xl shadow-xs">
                <span className="material-symbols-outlined text-secondary text-[20px] icon-filled">
                  confirmation_number
                </span>
                <span className="font-body-sm text-body-sm text-on-surface font-medium">
                  対象セット割:{' '}
                  <strong className="font-label-numeric-md text-label-numeric-md text-secondary">
                    対象クーポンを確認
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2 bg-surface-container-lowest/90 px-3.5 py-1.5 rounded-xl shadow-xs">
                <span className="material-symbols-outlined text-tertiary text-[20px]">shelves</span>
                <span className="font-body-sm text-body-sm text-on-surface font-medium">
                  売場連動:{' '}
                  <span className="text-on-surface-variant">青果・日配コーナーの在庫反映中</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Preset Switcher Row */}
      <section className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-container-low p-2 rounded-2xl">
          <div
            aria-label="レシピフィルター"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1"
            role="tablist"
          >
            {[
              { id: 'recommended' as const, icon: 'psychology', label: 'おすすめ', iconCls: '' },
              {
                id: 'quick' as const,
                icon: 'timer',
                label: '時短レシピ (15分以内)',
                iconCls: 'text-outline',
              },
              {
                id: 'saving' as const,
                icon: 'savings',
                label: '節約レシピ',
                iconCls: 'text-secondary',
              },
              {
                id: 'healthy' as const,
                icon: 'nutrition',
                label: 'ヘルシー野菜たっぷり',
                iconCls: 'text-tertiary',
              },
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-body-sm text-body-sm whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-on-primary font-bold shadow-sm'
                      : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface font-medium hover:bg-surface-variant'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      isSelected ? '' : tab.iconCls
                    }`}
                  >
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-tertiary-fixed" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-end px-1">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              aria-busy={refreshing}
              className="group flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-container-highest hover:bg-surface-variant text-on-surface transition-all text-left cursor-pointer"
            >
              <span
                className={`material-symbols-outlined text-[18px] text-primary transition-transform duration-500 ${
                  refreshing ? 'animate-spin' : 'group-hover:rotate-180'
                }`}
              >
                autorenew
              </span>
              <span className="font-body-sm text-body-sm font-medium">{refreshing ? 'レシピを探しています…' : 'レシピを更新'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Recipe Suggestions Bento Grid */}
      <section className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin py-4">
        {recommendationMessage && (
          <p role="status" aria-live="polite" className="mb-3 rounded-xl bg-surface-container-low px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">
            {recommendationMessage}
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter">
          {apiError && <p role="alert" className="text-error p-space-md">{apiError}</p>}
          {!visibleRecipes.length && <p role="status" className="p-space-md text-on-surface-variant">{customerLoading ? 'レシピを読み込み中…' : 'この店舗で紹介できるレシピはありません。'}</p>}
          {visibleRecipes.map((rec) => {
            const isSaved = savedRecipeIds.includes(rec.id);
            return (
              <article
                key={rec.id}
                className={`flex flex-col rounded-2xl bg-surface-container-lowest ${
                  rec.featured ? 'shadow-md hover:shadow-xl' : 'shadow-sm hover:shadow-md'
                } overflow-hidden relative group transition-all duration-300`}
              >
                <div className="relative w-full h-52 overflow-hidden bg-surface-container">
                  <img
                    alt={rec.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    src={rec.img}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/80 via-inverse-surface/20 to-transparent" />

                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {rec.topBadges.map((b, i) => (
                      <span
                        key={i}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label-badge text-label-badge shadow-sm ${b.cls}`}
                      >
                        <span
                          className={`material-symbols-outlined text-[14px] ${'iconCls' in b && b.iconCls ? b.iconCls : ''}`}
                        >
                          {b.icon}
                        </span>
                        <span>{b.label}</span>
                      </span>
                    ))}
                  </div>

                  {rec.discountCompact ? (
                    <div
                      className={`absolute bottom-3 right-3 ${rec.discountBoxCls} font-headline-md text-headline-md px-2.5 py-0.5 rounded-lg shadow-sm flex items-baseline gap-1`}
                    >
                      <span className="font-label-caption text-label-caption font-bold">
                        セット割
                      </span>
                      <span className="font-label-numeric-md text-label-numeric-md">
                        {rec.discountLabel}
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`absolute bottom-3 right-3 ${rec.discountBoxCls} font-headline-md text-headline-md px-3 py-1 rounded-xl shadow-md flex items-baseline gap-1`}
                    >
                      <span className="font-label-caption text-label-caption uppercase tracking-wider font-bold">
                        セット割
                      </span>
                      <span className="font-label-numeric-lg text-label-numeric-lg">
                        {rec.discountLabel}
                      </span>
                      <span className="font-body-sm text-body-sm">引き</span>
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-inverse-surface/70 backdrop-blur-sm text-inverse-on-surface font-body-sm text-body-sm">
                      <span className="material-symbols-outlined text-[15px] text-tertiary-fixed">
                        schedule
                      </span>
                      <span>{rec.time}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-inverse-surface/70 backdrop-blur-sm text-inverse-on-surface font-body-sm text-body-sm">
                      <span className="text-tertiary-fixed">{rec.stars}</span>
                      <span>{rec.difficulty}</span>
                    </span>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h2 className="font-headline-md text-headline-md text-on-surface">
                        {rec.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => session ? toggleSaveRecipe(rec.id) : navigate('/auth', { state: { returnTo: '/ai-recipes' } })}
                        className={`material-symbols-outlined cursor-pointer transition-colors ${
                          isSaved
                            ? 'text-secondary icon-filled'
                            : 'text-outline-variant hover:text-secondary'
                        }`}
                        title="お気に入りに保存"
                        aria-label={`${rec.title}をお気に入りに保存`}
                      >
                        bookmark
                      </button>
                    </div>
                    <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 mb-4">
                      {rec.desc}
                    </p>

                    <div className="bg-surface-container-low rounded-xl p-3 mb-4 space-y-2">
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="font-body-sm font-medium text-on-surface flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-primary text-[17px]">
                            add_shopping_cart
                          </span>
                          店内で買い足す食材
                        </span>
                        <span
                          className={`font-label-badge text-label-badge px-2 py-0.5 rounded-full font-bold ${
                            rec.featured
                              ? 'bg-primary-container text-on-primary-container'
                              : 'bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {rec.addCount}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {rec.addItems.map((it, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-container-lowest text-on-surface font-body-sm text-body-sm"
                          >
                            <span>{it.name}</span>
                            {'price' in it && it.price ? (
                              <span className="font-label-caption text-label-caption text-secondary font-bold">
                                {it.price}
                              </span>
                            ) : null}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between pt-1 pb-3">
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {rec.servingsLabel}
                      </span>
                      <div className="text-right">
                        <span className="line-through font-body-sm text-body-sm text-outline-variant mr-1.5">
                          {rec.origPrice}
                        </span>
                        <span className="font-label-numeric-lg text-label-numeric-lg text-secondary">
                          {rec.finalPrice}
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface">(税込)</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <Link
                      to={`/recipe-set/${rec.id}`}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-body-md text-body-md font-bold transition-all ${
                        rec.featured
                          ? 'bg-primary hover:bg-primary-container text-on-primary shadow-md hover:shadow-lg group-hover:translate-y-[-1px]'
                          : 'bg-surface-container-highest hover:bg-surface-variant text-on-surface'
                      }`}
                    >
                      <span>この料理の食材セットを見る</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {(discoveredReferences.length > 0 || discoveryMessage) && (
        <section className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin py-4" aria-label="外部レシピ資料">
          <div className="rounded-2xl bg-surface-container-low p-4 lg:p-6">
            <h2 className="font-headline-md text-headline-md text-on-surface">出典を確認できる料理の参考資料</h2>
            <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">
              店舗の食材を手がかりに探した外部資料です。内容と食材の適合は未審査のため、この一覧から食材セットやクーポンを作成できません。
            </p>
            {discoveryMessage && <p role="status" className="mt-3 font-body-sm text-body-sm text-on-surface-variant">{discoveryMessage}</p>}
            {discoveredReferences.length > 0 && (
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-gutter">
                {discoveredReferences.map((reference) => (
                  <article key={reference.source_url} className="rounded-xl bg-surface-container-lowest p-4 min-w-0">
                    <span className="font-label-caption text-label-caption text-primary">外部資料・未審査</span>
                    <h3 className="mt-1 font-body-md text-body-md font-bold text-on-surface break-words">{reference.original_dish_name}</h3>
                    {reference.cuisine && <p className="font-body-sm text-body-sm text-on-surface-variant">料理分野：{reference.cuisine}</p>}
                    <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant break-words">出典：{reference.source_site} / {reference.source_title}</p>
                    <a href={reference.source_url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"
                      className="mt-3 inline-flex items-center gap-1 font-body-sm text-body-sm font-bold text-primary underline">
                      元の資料を開く <span aria-hidden="true" className="material-symbols-outlined text-[16px]">open_in_new</span>
                    </a>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* How it Works / In-Store Guide Notice Callout */}
      <section className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin pt-4 pb-8">
        <div className="bg-surface-container-low rounded-2xl p-5 lg:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">checklist</span>
            </div>
            <div>
              <h3 className="font-body-lg text-body-lg font-bold text-on-surface">
                店内での買い回りとクーポンの使い方
              </h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                料理を選択すると、対象食材とクーポン条件が表示されます。売り場の商品を確認してカゴに入れ、お会計時にクーポン番号を店舗スタッフへ提示してください。
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-primary hover:text-primary-container font-body-sm text-body-sm font-bold"
            >
              <span className="material-symbols-outlined text-[18px]">help_outline</span>
              <span>お買い物ルールを確認</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
