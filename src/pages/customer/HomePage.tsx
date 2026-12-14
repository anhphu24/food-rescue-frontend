import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { prioritizeStoresByAddress } from '../../utils/foodRescueLogic';
import { productImageFallback } from '../../api/adapters';


export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    stores,
    selectedStore,
    selectStore,
    setStoreModalOpen,
    user,
    storeLots,
    apiError,
    customerLoading,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [areaQuery, setAreaQuery] = useState('');
  const [appliedAreaQuery, setAppliedAreaQuery] = useState('');
  const [mapView, setMapView] = useState<'map' | 'list'>('map');
  const featuredLots = storeLots.filter((lot) => lot.storeId === selectedStore.id && lot.status === 'active');
  const quickTags = [...new Set(featuredLots.map((lot) => lot.productName))].slice(0, 4);

  const orderedStores = prioritizeStoresByAddress(stores, user.prioritizeNearbyByAddress);
  const filteredStores = appliedAreaQuery
    ? orderedStores.filter(
        (s) =>
          s.name.includes(appliedAreaQuery) ||
          s.address.includes(appliedAreaQuery)
      )
    : orderedStores;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  const handleQuickTag = (tag: string) => {
    navigate(`/products?q=${encodeURIComponent(tag)}`);
  };

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section - Exact Stitch c01/code.html */}
      <section className="relative w-full overflow-hidden bg-surface-container-low pb-space-xl pt-space-lg lg:pt-space-xl">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-primary-fixed-dim/20 blur-3xl pointer-events-none" />
        <div className="absolute left-1/4 -bottom-16 w-80 h-80 rounded-full bg-secondary-fixed/30 blur-2xl pointer-events-none" />
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin relative z-10">
          {/* Store Badge & Mode Indicator */}
          <div className="flex flex-wrap items-center gap-space-sm mb-space-md">
            <div className="inline-flex items-center gap-space-xs px-space-md py-1.5 rounded-full bg-surface-container-lowest shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
              <span className="font-body-sm text-body-sm text-on-surface-variant">現在選択中:</span>
              <span className="font-body-md text-body-md font-bold text-on-surface">
                {selectedStore.name}
              </span>
              <button
                type="button"
                onClick={() => setStoreModalOpen(true)}
                className="ml-1 text-primary hover:text-primary-container font-body-sm text-body-sm font-bold flex items-center cursor-pointer"
              >
                変更
                <span className="material-symbols-outlined text-[16px]">expand_more</span>
              </button>
            </div>
            <div className="hidden sm:inline-flex items-center gap-1 text-label-badge text-primary bg-primary-fixed/50 px-2.5 py-1 rounded-full font-bold">
              <span className="material-symbols-outlined text-[14px]">eco</span>
              {featuredLots.length}点の掲載食材
            </div>
          </div>

          {/* Main Copy Block with Asymmetric Visual Balancing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-center">
            <div className="lg:col-span-7 space-y-space-md">
              <div className="inline-block">
                <span className="font-label-badge text-label-badge uppercase tracking-wider text-primary font-bold bg-tertiary-fixed/60 px-space-sm py-0.5 rounded">
                  Food Loss × Recipe Sets
                </span>
              </div>
              <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight leading-tight">
                今日の食材から、
                <br className="hidden sm:inline" />
                <span className="text-primary underline decoration-tertiary-fixed-dim decoration-wavy decoration-2">
                  お得な献立
                </span>
                を見つけよう。
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                買いたい食材を選び、店舗で紹介しているレシピとクーポンの対象条件を確認できます。
              </p>

              {/* Search Bar & Instant Actions */}
              <div className="pt-space-xs max-w-xl">
                <form
                  className="flex flex-col sm:flex-row gap-space-xs bg-surface-container-lowest p-2 rounded-xl shadow-md"
                  onSubmit={handleSearch}
                >
                  <div className="relative flex-1 flex items-center">
                    <span className="material-symbols-outlined absolute left-3 text-outline text-[22px]">
                      search
                    </span>
                    <input
                      className="w-full pl-10 pr-3 py-3 bg-transparent text-on-surface placeholder:text-outline focus:outline-none font-body-md text-body-md"
                      placeholder="牛肉、玉ねぎ、トマト、白菜など食材名..."
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <button
                    className="px-space-lg py-3 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-body-md text-body-md font-bold transition-transform active:scale-95 flex items-center justify-center gap-space-xs shadow-sm cursor-pointer"
                    type="submit"
                  >
                    <span>検索</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </form>

                {/* Popular Quick Tags */}
                {quickTags.length > 0 && <div className="flex flex-wrap items-center gap-space-xs mt-space-sm font-body-sm text-body-sm text-on-surface-variant">
                  <span className="font-label-caption text-label-caption font-bold text-outline">
                    店舗の掲載食材:
                  </span>
                  {quickTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleQuickTag(tag)}
                      className="px-2.5 py-1 rounded-full bg-surface-container hover:bg-surface-variant text-on-surface transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>}
              </div>

              {/* Hero Main Action Button */}
              <div className="pt-space-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-space-md">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center gap-space-sm px-space-xl py-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary font-headline-md text-body-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-0.5 active:translate-y-0 text-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[24px]">shopping_basket</span>
                  <span>食材を探す (スタート)</span>
                </Link>
                <div className="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
                  <span className="material-symbols-outlined text-primary text-[20px]">
                    verified
                  </span>
                  <span>予約・取り置き不要。店頭で選んでレジで提示</span>
                </div>
              </div>
            </div>

            {/* Recently listed products from the selected branch */}
            <div className="lg:col-span-5 relative mt-space-md lg:mt-0">
              <div className="relative mx-auto max-w-md bg-surface-container-lowest rounded-2xl p-space-md shadow-xl overflow-hidden">
                <div className="flex items-center justify-between pb-space-sm mb-space-sm border-b border-surface-container">
                  <span className="font-headline-md text-body-md text-on-surface">店舗の掲載食材</span>
                  <span className="font-label-badge text-label-badge px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed">{featuredLots.length}点</span>
                </div>
                {apiError && <p role="alert" className="font-body-sm text-error">{apiError}</p>}
                {!featuredLots.length && <p role="status" className="py-space-lg text-on-surface-variant">{customerLoading ? '食材を読み込み中…' : 'この店舗の掲載食材はありません。'}</p>}
                <div className="space-y-space-sm">
                  {featuredLots.slice(0, 3).map((lot) => (
                    <Link key={lot.id} to={`/products/${lot.id}`} className="flex items-center gap-space-sm p-space-xs rounded-xl hover:bg-surface-container-low transition-colors">
                      <img alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" src={lot.imageUrl || productImageFallback} />
                      <div className="flex-1 min-w-0">
                        <p className="font-body-md font-bold text-on-surface truncate">{lot.productName}</p>
                        <p className="font-label-caption text-on-surface-variant">期限: {lot.expiryLabel}</p>
                      </div>
                      <span className="font-label-numeric-md text-secondary">¥{lot.discountedPrice.toLocaleString()}</span>
                    </Link>
                  ))}
                </div>
                <Link to="/products" className="mt-space-sm pt-space-xs bg-surface-container-high/50 -mx-space-md -mb-space-md p-space-sm text-center block text-primary font-bold">すべての商品を見る</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Store Locator & Map Section */}
      <section className="w-full py-space-xl bg-surface border-b border-surface-container">
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin">
          {/* Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md mb-space-md">
            <div>
              <div className="inline-block mb-1">
                <span className="font-label-badge text-label-badge uppercase tracking-wider text-primary font-bold bg-primary-fixed/50 px-space-sm py-0.5 rounded">
                  STORE LOCATOR &amp; MAP
                </span>
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
                お近くのスーパーを探す・選択中の店舗
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-3xl mt-1 leading-relaxed">
                店舗名または住所で加盟店を探せます。選択した店舗の掲載商品とレシピをご確認ください。
              </p>
            </div>

            {/* Controls / Toggles */}
            <div className="flex flex-wrap items-center gap-space-xs">
              <div className="inline-flex rounded-xl bg-surface-container p-1 shadow-sm">
                <button
                  type="button"
                  onClick={() => setMapView('map')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-body-sm text-body-sm cursor-pointer transition-colors ${
                    mapView === 'map'
                      ? 'bg-surface-container-lowest text-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface font-medium'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">map</span>
                  <span>所在地表示</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMapView('list')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-body-sm text-body-sm cursor-pointer transition-colors ${
                    mapView === 'list'
                      ? 'bg-surface-container-lowest text-primary font-bold shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface font-medium'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    format_list_bulleted
                  </span>
                  <span>店舗リスト表示</span>
                </button>
              </div>
              <button
                type="button"
                disabled
                title="現在地による店舗検索は利用できません"
                className="inline-flex items-center gap-1 px-space-md py-2 rounded-xl bg-surface-container-high hover:bg-surface-variant text-on-surface font-body-sm text-body-sm font-medium transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">
                  my_location
                </span>
                <span>現在地検索は利用できません</span>
              </button>
            </div>
          </div>

          {/* Address Status Bar & Area Search */}
          <div className="bg-surface-container-low rounded-2xl p-space-md mb-space-md border border-outline-variant/30 flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-space-sm">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-fixed/40 text-on-primary-fixed-variant text-body-sm font-bold">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  home_pin
                </span>
                <span>
                  {user.address?.prefecture || user.address?.city
                    ? `登録住所: ${user.address.prefecture}${user.address.city}${user.address.street}`
                    : '店舗名または住所から検索してください'}
                </span>
              </div>
              <span className="text-label-caption text-on-surface-variant">
                店舗名・住所から検索できます。住所登録時の近隣優先は店舗一覧に反映されます。
              </span>
            </div>
            <form
              className="flex items-center gap-space-xs w-full lg:w-auto"
              onSubmit={(e) => { e.preventDefault(); setAppliedAreaQuery(areaQuery.trim()); }}
            >
              <div className="relative flex-1 sm:w-72">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-outline text-[18px]">
                  location_city
                </span>
                <input
                  type="text"
                  value={areaQuery}
                  onChange={(e) => setAreaQuery(e.target.value)}
                  placeholder="店舗名・市区町村"
                  className="w-full pl-9 pr-3 py-2 bg-surface-container-lowest text-on-surface placeholder:text-outline rounded-lg font-body-sm text-body-sm border border-outline-variant/30 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <button
                type="submit"
                className="px-space-md py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-body-sm text-body-sm font-bold transition-colors cursor-pointer flex-shrink-0"
              >
                検索
              </button>
            </form>
            {appliedAreaQuery && <span role="status" className="font-label-caption text-on-surface-variant">検索結果: {filteredStores.length}店舗</span>}
          </div>

          {/* Store Map & Cards Grid (2 Column) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md items-start">
            {mapView === 'map' && (
              <div className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-space-md shadow-sm border border-outline-variant/30">
                <div className="flex items-center gap-2 mb-space-sm">
                  <span className="material-symbols-outlined text-primary text-[20px]">location_on</span>
                  <h3 className="font-headline-md font-bold text-on-surface">店舗所在地</h3>
                </div>
                <div className="rounded-xl bg-surface-container-high p-space-md min-h-80 flex flex-col gap-space-sm">
                  {filteredStores.length === 0 && <p role="status" className="text-on-surface-variant">該当する店舗はありません。</p>}
                  {filteredStores.map((store) => (
                    <button key={store.id} type="button" onClick={() => selectStore(store.id)}
                      className={`rounded-xl p-space-sm text-left bg-surface-container-lowest hover:bg-primary-fixed transition-colors ${store.id === selectedStore.id ? 'ring-2 ring-primary' : ''}`}>
                      <span className="font-bold text-on-surface">{store.name}</span>
                      <span className="block text-on-surface-variant font-body-sm">{store.address}</span>
                    </button>
                  ))}
                </div>
                <p className="font-label-caption text-outline mt-space-xs">地図画像は提供されていません。住所を確認して店舗を選択してください。</p>
              </div>
            )}

            {/* Right: Store Cards List */}
            <div
              className={
                mapView === 'map'
                  ? 'lg:col-span-5 space-y-space-sm'
                  : 'lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-space-md'
              }
            >
              {filteredStores.map((st, idx) => {
                const isSelected = st.id === selectedStore.id;
                const rescueDisplay = st.id === selectedStore.id ? featuredLots.length : null;
                const distDisplay = st.address;

                if (isSelected) {
                  return (
                    <div
                      key={st.id}
                      className="bg-surface-container-lowest rounded-2xl p-space-md border-2 border-primary shadow-md relative"
                    >
                      <div className="flex items-start justify-between gap-space-sm mb-2">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-bold text-[11px]">
                              現在選択中
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-primary-fixed/50 text-primary font-bold text-[11px]">
                              優先（登録住所から {distDisplay}）
                            </span>
                          </div>
                          <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
                            {st.name}
                          </h3>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-primary-fixed/40 text-primary flex items-center justify-center flex-shrink-0">
                          <span className="material-symbols-outlined text-[24px]">storefront</span>
                        </div>
                      </div>

                      <div className="space-y-1 font-body-sm text-body-sm text-on-surface-variant mb-space-sm">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[16px] text-outline">
                            schedule
                          </span>
                          <span>営業時間: {st.hours}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[16px] text-outline">
                            pin_drop
                          </span>
                          <span>{st.address}</span>
                        </div>
                      </div>

                      <div className="bg-surface-container-low rounded-xl p-2.5 mb-space-sm flex items-center justify-around text-center">
                        <div>
                          <p className="text-label-caption text-on-surface-variant">
                            掲載商品
                          </p>
                          <p className="font-label-numeric-md text-label-numeric-md text-secondary">
                            {rescueDisplay === null ? '選択後に確認' : `${rescueDisplay}品`}
                          </p>
                        </div>
                        <div className="w-px h-6 bg-surface-container" />
                        <div>
                          <p className="text-label-caption text-on-surface-variant">
                            レスキュー総数
                          </p>
                          <p className="font-label-numeric-md text-label-numeric-md text-primary">
                            {featuredLots.length}品
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled
                        className="w-full py-2.5 rounded-xl bg-primary/10 text-primary font-body-sm text-body-sm font-bold flex items-center justify-center gap-1.5 cursor-default"
                      >
                        <span className="material-symbols-outlined text-[18px]">check_circle</span>
                        <span>この店舗で買い物中（商品一覧に反映済み）</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={st.id}
                    className="bg-surface-container-lowest rounded-2xl p-space-md border border-outline-variant/30 shadow-sm hover:shadow-md transition-shadow relative"
                  >
                    <div className="flex items-start justify-between gap-space-sm mb-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-bold text-[11px]">
                            {distDisplay}
                          </span>
                        </div>
                        <h3 className="font-headline-md text-body-lg text-on-surface font-bold">
                          {st.name}
                        </h3>
                      </div>
                      <div className="w-9 h-9 rounded-full bg-surface-container text-outline flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[20px]">store</span>
                      </div>
                    </div>

                    <div className="space-y-1 font-body-sm text-body-sm text-on-surface-variant mb-space-sm">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-outline">
                          schedule
                        </span>
                        <span>営業時間: {st.hours}</span>
                      </div>
                      <div className="flex items-center gap-2 text-secondary font-bold">
                        <span className="material-symbols-outlined text-[16px]">inventory_2</span>
                        <span>掲載商品: {rescueDisplay === null ? '店舗を選択して確認' : `${rescueDisplay}品`}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => selectStore(st.id)}
                      className="w-full py-2.5 rounded-xl bg-surface-container hover:bg-surface-variant text-on-surface font-body-sm text-body-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">swap_horiz</span>
                      <span>この店舗に変更する</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Store Sync Informational Notice Badge */}
          <div className="mt-space-md p-space-sm rounded-xl bg-primary-fixed/20 border border-primary-fixed flex items-start sm:items-center gap-space-sm text-on-surface">
            <span className="material-symbols-outlined text-primary text-[22px] flex-shrink-0">
              sync
            </span>
            <p className="font-body-sm text-body-sm text-on-surface leading-normal">
              <strong>店舗連動:</strong>{' '}
              店舗を変更すると、表示される食材・価格とレシピが選択店舗に合わせて更新されます。予約・取り置きは行われません。
            </p>
          </div>
        </div>
      </section>

      {/* 3-Step Guided Journey Section */}
      <section className="w-full py-space-xl bg-surface-container-lowest">
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin">
          <div className="text-center max-w-2xl mx-auto mb-space-lg">
            <span className="font-label-badge text-label-badge font-bold text-primary tracking-widest uppercase bg-surface-container px-3 py-1 rounded-full">
              Simple 3 Steps
            </span>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mt-space-xs">
              店頭で完結する、新しいお買い物体験
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              スマホでお取り置きの手続きは一切不要。店内の棚から直接手に取り、レジでサッと割引。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md relative">
            {/* Step 1 */}
            <div className="relative bg-surface rounded-2xl p-space-md shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-space-sm">
                  <span className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-numeric-md text-label-numeric-md">
                    1
                  </span>
                  <span className="material-symbols-outlined text-outline text-[28px]">
                    checklist
                  </span>
                </div>
                <p className="font-label-caption text-label-caption text-primary font-bold uppercase tracking-wider">
                  STEP 01
                </p>
                <h3 className="font-headline-md text-headline-md text-on-surface mt-1">
                  買いたい食材を選ぶ
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 leading-relaxed">
                  店舗に掲載された食材を検索し、価格と期限を確認できます。
                </p>
              </div>
              <div className="mt-space-md pt-space-xs flex items-center gap-2 text-primary font-body-sm text-body-sm font-medium">
                <span className="material-symbols-outlined text-[18px]">touch_app</span>
                <span>気になる食材をタップするだけ</span>
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative bg-surface rounded-2xl p-space-md shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-space-sm">
                  <span className="w-10 h-10 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-label-numeric-md text-label-numeric-md">
                    2
                  </span>
                  <span className="material-symbols-outlined text-outline text-[28px]">
                    psychology
                  </span>
                </div>
                <p className="font-label-caption text-label-caption text-secondary font-bold uppercase tracking-wider">
                  STEP 02
                </p>
                <h3 className="font-headline-md text-headline-md text-on-surface mt-1">
                  レシピと買い足し食材を確認
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 leading-relaxed">
                  店舗で紹介しているレシピから料理を選び、必要な食材とクーポン条件を確認できます。
                </p>
              </div>
              <div className="mt-space-md pt-space-xs flex items-center gap-2 text-secondary font-body-sm text-body-sm font-medium">
                <span className="material-symbols-outlined text-[18px]">percent</span>
                <span>クーポン条件を確認</span>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative bg-surface rounded-2xl p-space-md shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-space-sm">
                  <span className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-numeric-md text-label-numeric-md">
                    3
                  </span>
                  <span className="material-symbols-outlined text-outline text-[28px]">
                    point_of_sale
                  </span>
                </div>
                <p className="font-label-caption text-label-caption text-primary font-bold uppercase tracking-wider">
                  STEP 03
                </p>
                <h3 className="font-headline-md text-headline-md text-on-surface mt-1">
                  お店で取ってレジで提示
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 leading-relaxed">
                  商品はスーパーで購入し、店舗スタッフにクーポンを提示します。スタッフが購入商品と適用条件を確認します。
                </p>
              </div>
              <div className="mt-space-md pt-space-xs flex items-center gap-2 text-primary font-body-sm text-body-sm font-medium">
                <span className="material-symbols-outlined text-[18px]">store</span>
                <span>決済はお店のレジで普段通り</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured products from the selected branch */}
      <section className="w-full py-space-xl bg-background">
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-space-lg gap-space-sm">
            <div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">店舗のおすすめ食材</h2>
              <p className="font-body-sm text-on-surface-variant mt-1">食材をタップして詳細やレシピを確認しましょう。</p>
            </div>
            <Link to="/products" className="inline-flex items-center gap-1 font-body-md text-primary font-bold">
              すべての商品を見る ({featuredLots.length}件)
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </Link>
          </div>
          {!featuredLots.length && <p role="status" className="rounded-2xl bg-surface-container-lowest p-space-lg text-on-surface-variant">{customerLoading ? '食材を読み込み中…' : 'この店舗の掲載食材はありません。'}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
            {featuredLots.slice(0, 4).map((lot) => (
              <article key={lot.id} className="group bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                <Link to={`/products/${lot.id}`} className="block">
                  <img alt="" src={lot.imageUrl || productImageFallback} className="w-full h-44 object-cover" />
                  <div className="p-space-md">
                    <p className="font-body-sm text-on-surface-variant">{selectedStore.name}</p>
                    <h3 className="font-headline-md text-on-surface font-bold">{lot.productName}</h3>
                    <p className="font-label-caption text-on-surface-variant">期限: {lot.expiryLabel}</p>
                    <div className="flex items-baseline gap-2 mt-space-sm">
                      {lot.discountPercent > 0 && <span className="line-through text-outline">¥{lot.originalPrice.toLocaleString()}</span>}
                      <strong className="font-label-numeric-lg text-secondary">¥{lot.discountedPrice.toLocaleString()}</strong>
                      <span className="font-label-caption text-on-surface-variant">税込</span>
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Ingredient Categories Section */}
      <section className="w-full py-space-xl bg-surface-container-low">
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-space-lg gap-space-sm">
            <div>
              <span className="font-label-badge text-label-badge font-bold text-primary tracking-widest uppercase bg-surface-container-highest px-3 py-1 rounded-full">
                Browse by Department
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface mt-space-xs">
                食材カテゴリーから探す
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                スーパーの売り場ごとに、本日のレスキュー値引き食材をチェックできます。
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-space-sm">
            <Link
              to="/products?category=精肉"
              className="group bg-surface-container-lowest rounded-2xl p-space-md shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer hover:-translate-y-1"
            >
              <div className="w-16 h-16 rounded-full bg-secondary-fixed/50 flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-on-secondary transition-colors mb-space-sm">
                <span className="material-symbols-outlined text-[32px]">set_meal</span>
              </div>
              <span className="font-headline-md text-body-lg text-on-surface font-bold">
                精肉・お肉
              </span>
              <span className="font-label-caption text-label-caption text-on-surface-variant mt-1">
                牛・豚・鶏肉・加工肉
              </span>
              <span className="mt-space-sm font-label-badge text-label-badge text-primary bg-primary-fixed/40 px-2 py-0.5 rounded-full font-bold">
                {featuredLots.filter((lot) => lot.category === '精肉').length}品掲載
              </span>
            </Link>

            <Link
              to="/products?category=鮮魚"
              className="group bg-surface-container-lowest rounded-2xl p-space-md shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer hover:-translate-y-1"
            >
              <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-on-primary transition-colors mb-space-sm">
                <span className="material-symbols-outlined text-[32px]">phishing</span>
              </div>
              <span className="font-headline-md text-body-lg text-on-surface font-bold">
                鮮魚・魚介
              </span>
              <span className="font-label-caption text-label-caption text-on-surface-variant mt-1">
                刺身・切り身・貝類
              </span>
              <span className="mt-space-sm font-label-badge text-label-badge text-primary bg-primary-fixed/40 px-2 py-0.5 rounded-full font-bold">
                {featuredLots.filter((lot) => lot.category === '鮮魚').length}品掲載
              </span>
            </Link>

            <Link
              to="/products?category=青果"
              className="group bg-surface-container-lowest rounded-2xl p-space-md shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer hover:-translate-y-1"
            >
              <div className="w-16 h-16 rounded-full bg-tertiary-fixed/60 flex items-center justify-center text-tertiary group-hover:bg-tertiary group-hover:text-on-tertiary transition-colors mb-space-sm">
                <span className="material-symbols-outlined text-[32px]">nutrition</span>
              </div>
              <span className="font-headline-md text-body-lg text-on-surface font-bold">
                青果・野菜・果物
              </span>
              <span className="font-label-caption text-label-caption text-on-surface-variant mt-1">
                旬の野菜・不揃い果物
              </span>
              <span className="mt-space-sm font-label-badge text-label-badge text-primary bg-primary-fixed/40 px-2 py-0.5 rounded-full font-bold">
                {featuredLots.filter((lot) => lot.category === '青果').length}品掲載
              </span>
            </Link>

            <Link
              to="/products?category=惣菜・弁当"
              className="group bg-surface-container-lowest rounded-2xl p-space-md shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer hover:-translate-y-1"
            >
              <div className="w-16 h-16 rounded-full bg-surface-variant flex items-center justify-center text-on-surface group-hover:bg-inverse-surface group-hover:text-inverse-on-surface transition-colors mb-space-sm">
                <span className="material-symbols-outlined text-[32px]">bento</span>
              </div>
              <span className="font-headline-md text-body-lg text-on-surface font-bold">
                日配品・豆腐・納豆
              </span>
              <span className="font-label-caption text-label-caption text-on-surface-variant mt-1">
                麺類・練り物・惣菜
              </span>
              <span className="mt-space-sm font-label-badge text-label-badge text-primary bg-primary-fixed/40 px-2 py-0.5 rounded-full font-bold">
                {featuredLots.filter((lot) => lot.category === '惣菜・弁当').length}品掲載
              </span>
            </Link>

            <Link
              to="/products?category=日配・乳製品"
              className="group bg-surface-container-lowest rounded-2xl p-space-md shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer hover:-translate-y-1 col-span-2 sm:col-span-1"
            >
              <div className="w-16 h-16 rounded-full bg-secondary-fixed flex items-center justify-center text-secondary group-hover:bg-secondary-container group-hover:text-on-primary transition-colors mb-space-sm">
                <span className="material-symbols-outlined text-[32px]">egg_alt</span>
              </div>
              <span className="font-headline-md text-body-lg text-on-surface font-bold">
                乳製品・卵
              </span>
              <span className="font-label-caption text-label-caption text-on-surface-variant mt-1">
                牛乳・チーズ・ヨーグルト
              </span>
              <span className="mt-space-sm font-label-badge text-label-badge text-primary bg-primary-fixed/40 px-2 py-0.5 rounded-full font-bold">
                {featuredLots.filter((lot) => lot.category === '日配・乳製品').length}品掲載
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive AI Suggestion Banner */}
      <section className="w-full py-space-xl bg-surface-container-lowest">
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin">
          <div className="relative rounded-3xl bg-primary text-on-primary p-space-lg lg:p-space-xl overflow-hidden shadow-xl">
            <div className="absolute -right-10 -bottom-10 w-80 h-80 rounded-full bg-primary-fixed-dim/20 blur-2xl" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-center">
              <div className="lg:col-span-8 space-y-space-sm">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-label-badge font-bold">
                  <span className="material-symbols-outlined text-[16px]">psychology</span>
                  レシピを探す
                </div>
                <h2 className="font-headline-xl text-headline-xl text-on-primary tracking-tight">
                  食材を組み合わせると、
                  <br className="hidden sm:inline" />
                  追加の「まとめ買い割クーポン」が届きます
                </h2>
                <p className="font-body-md text-body-md text-on-primary-container max-w-2xl leading-relaxed">
                  店舗の掲載食材からレシピを探し、選んだレシピに合う食材と対象クーポンを確認できます。
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-center">
                <Link
                  to="/ai-recipes"
                  className="w-full sm:w-auto px-space-xl py-4 rounded-xl bg-surface-container-lowest text-primary hover:bg-surface hover:text-primary-container font-headline-md text-body-lg font-bold shadow-lg text-center transition-transform active:scale-95 cursor-pointer"
                >
                  食材を選んでレシピを見る
                </Link>
                <span className="text-label-caption text-on-primary/80 mt-2">
                  ※事前決済なし・レジでスタッフが購入内容を確認
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Service Commitment Banner */}
      <section className="w-full py-space-lg bg-surface-container-high/40">
        <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin">
          <div className="rounded-2xl bg-surface-container-lowest p-space-md lg:p-space-lg shadow-sm flex flex-col sm:flex-row items-center gap-space-md">
            <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed/70 text-on-tertiary-fixed-variant flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[32px]">shield</span>
            </div>
            <div className="space-y-1 text-center sm:text-left flex-1">
              <p className="font-headline-md text-body-lg text-on-surface font-bold">
                Food Rescueからのお約束（ご利用前にお読みください）
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                Food Rescueはお取り置きやネット決済ではありません。スーパーの店頭で実際にお手に取り、レジでクーポンをご提示いただくエコでお得なサービスです。在庫は実店舗の店頭状況と連動するため、ご来店時の売り切れはご容赦ください。
              </p>
            </div>
            <div className="flex-shrink-0">
              <Link
                to="/products"
                className="px-space-md py-2 rounded-lg bg-surface-container hover:bg-surface-variant text-on-surface font-body-sm text-body-sm font-bold transition-colors inline-block cursor-pointer"
              >
                お買い物を始める
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
