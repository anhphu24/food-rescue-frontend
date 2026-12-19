import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { calculateRecipeSetPricing } from '../../utils/foodRescueLogic';
import { productImageFallback } from '../../api/adapters';
import { selectUnissuedTemplate } from '../../utils/couponOwnership';


export const RecipeSetDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { recipes, couponTemplates, coupons, selectedStore, setPendingCouponSelection, recipeIngredientSelections, setRecipeIngredientSelection, apiError, customerLoading } = useApp();

  const recipe = recipes.find((r) => r.id === id);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
  useEffect(() => {
    setBarcodeModalOpen(false);
  }, [recipe?.id]);
  if (!recipe) return <div className="max-w-6xl mx-auto p-space-lg" role="status">{customerLoading ? 'レシピを読み込み中…' : apiError || 'レシピが見つかりません。'} <Link to="/ai-recipes">レシピ一覧へ</Link></div>;
  const mainIngredients = recipe.ingredients.filter((ingredient) => ingredient.group === 'main');
  const recommended = recipe.ingredients.filter((ingredient) => ingredient.group === 'recommended');
  const seasonings = recipe.ingredients.filter((ingredient) => ingredient.group === 'seasoning');
  const selectedIds = recipeIngredientSelections[recipe.id] ?? recommended.filter((ingredient) => ingredient.stockStatus === '掲載あり').map((ingredient) => ingredient.id);
  const selectedForGuide = recipe.ingredients.filter((ingredient) => ingredient.group === 'main' || selectedIds.includes(ingredient.id));
  const selectedProducts = new Set([...selectedIds, ...recipe.ingredients.filter((ingredient) => ingredient.group === 'main').map((ingredient) => ingredient.id)].map(Number));
  const { template, existingCoupon } = selectUnissuedTemplate(couponTemplates, (item) => item.recipe_id === Number(recipe.id)
    && item.target_products.every((target) => !target.required || selectedProducts.has(target.product_id))
    && recipe.ingredients.filter((ingredient) => selectedProducts.has(Number(ingredient.id)))
      .reduce((total, ingredient) => total + (item.target_products.find((target) => target.product_id === Number(ingredient.id))?.required_quantity || 1), 0)
      >= (item.min_required_items ?? 0), coupons);
  const discountLabel = template ? `${template.discount_kind === 'yen' ? '¥' : ''}${Number(template.discount_value).toLocaleString('ja-JP')}${template.discount_kind === 'percent' ? '%' : '引き'}` : '店舗の条件をご確認ください';
  const updateRecommendedSelection = (ingredientId: string, checked: boolean) => {
    setRecipeIngredientSelection(
      recipe.id,
      checked ? [...selectedIds, ingredientId] : selectedIds.filter((id) => id !== ingredientId),
    );
  };

  const totals = calculateRecipeSetPricing(recipe.ingredients, selectedIds, 0);
  const pricing = {
    isSetComplete: Boolean(template && template.target_products.every((target) => !target.required ||
      recipe.ingredients.some((ingredient) => Number(ingredient.id) === target.product_id && ingredient.stockStatus === '掲載あり'
        && (ingredient.group === 'main' || selectedIds.includes(ingredient.id))))),
    originalTotal: totals.regularTotal,
    shelfDiscount: totals.regularTotal - totals.shelfDiscountTotal,
    setDiscount: totals.setCouponDiscount,
    finalPrice: totals.finalTotal,
  };

  const handleProceedToCouponConfirm = () => {
    if (!pricing.isSetComplete || existingCoupon || customerLoading) return;
    setPendingCouponSelection({ recipeId: recipe.id, selectedIngredientIds: selectedIds });
    navigate('/coupon-confirm');
  };

  return (
    <div className="flex flex-col w-full">
      {/* Breadcrumb & Top Bar Context */}
      <div className="w-full bg-surface-container-low px-margin-mobile lg:px-margin py-space-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between text-body-sm font-body-sm text-on-surface-variant">
          <div className="flex items-center gap-space-xs flex-wrap">
            <Link
              to="/ai-recipes"
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              <span>AIレシピ一覧</span>
            </Link>
            <span>/</span>
            <span className="text-on-surface font-medium">
              {recipe.title} レシピセット
            </span>
          </div>
          <div className="flex items-center gap-space-xs text-primary font-medium bg-surface-container-lowest px-space-sm py-0.5 rounded-full shadow-sm">
            <span className="material-symbols-outlined text-[16px]">location_on</span>
            <span>{selectedStore.name} 在庫連動中</span>
          </div>
        </div>
      </div>

      <div className="w-full max-w-7xl mx-auto px-margin-mobile lg:px-margin py-space-md lg:py-space-lg">
        {/* Header Summary Block */}
        <div className="relative bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden mb-space-lg">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            {/* Visual Food Banner */}
            <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full">
              <img
                alt={`${recipe.title} レシピセット`}
                className="w-full h-full object-cover"
                src={recipe.imageUrl || productImageFallback}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent lg:hidden" />
              <div className="absolute top-space-sm left-space-sm flex flex-col gap-1">
                <span className="inline-flex items-center gap-1 bg-primary text-on-primary font-label-badge text-label-badge px-2.5 py-1 rounded-full shadow-sm">
                  <span className="material-symbols-outlined text-[14px]">eco</span>{' '}
                  食品ロス削減レシピ
                </span>
                <span className="inline-flex items-center gap-1 bg-secondary text-on-secondary font-label-badge text-label-badge px-2.5 py-1 rounded-full shadow-sm">
                  <span className="material-symbols-outlined text-[14px]">local_offer</span>{' '}
                  レシピセットの対象食材
                </span>
              </div>
            </div>

            {/* Recipe Meta Data */}
            <div className="lg:col-span-7 p-space-md lg:p-space-lg flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-space-sm text-secondary font-headline-md text-body-sm mb-space-xs">
                  <span className="material-symbols-outlined text-[18px]">verified_user</span>
                  <span>店頭レスキュー限定・店舗特別価格セット</span>
                </div>
                <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight mb-space-xs">
                  {recipe.title} レシピセット
                </h1>
                <p className="font-body-md text-body-md text-on-surface-variant mb-space-md leading-relaxed">
                  {recipe.subtitle}
                </p>

                {/* Quick Specs Bento */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-xs lg:gap-space-sm bg-surface-container-low rounded-xl p-space-sm">
                  <div className="flex flex-col items-center justify-center p-space-xs bg-surface-container-lowest rounded-lg text-center">
                    <span className="material-symbols-outlined text-primary text-[20px] mb-0.5">
                      schedule
                    </span>
                    <span className="font-label-caption text-label-caption text-on-surface-variant">
                      調理時間
                    </span>
                    <span className="font-headline-md text-body-lg text-on-surface font-bold">
                      {recipe.cookTimeMinutes}分
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center p-space-xs bg-surface-container-lowest rounded-lg text-center">
                    <span className="material-symbols-outlined text-primary text-[20px] mb-0.5">
                      groups
                    </span>
                    <span className="font-label-caption text-label-caption text-on-surface-variant">
                      分量
                    </span>
                    <span className="font-headline-md text-body-lg text-on-surface font-bold">
                      {recipe.servings}人前
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center p-space-xs bg-surface-container-lowest rounded-lg text-center">
                    <span className="material-symbols-outlined text-primary text-[20px] mb-0.5">
                      trending_up
                    </span>
                    <span className="font-label-caption text-label-caption text-on-surface-variant">
                      難易度
                    </span>
                    <span className="font-headline-md text-body-lg text-on-surface font-bold">
                      {recipe.difficulty}
                    </span>
                  </div>
                  <div className="flex flex-col items-center justify-center p-space-xs bg-surface-container-lowest rounded-lg text-center">
                    <span className="material-symbols-outlined text-secondary text-[20px] mb-0.5">
                      savings
                    </span>
                    <span className="font-label-caption text-label-caption text-on-surface-variant">
                      割引額
                    </span>
                    <span className="font-headline-md text-body-lg text-secondary font-bold">
                      {discountLabel}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-space-md pt-space-sm flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
                <div className="flex items-center gap-space-xs text-on-surface-variant font-body-sm text-body-sm">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    storefront
                  </span>
                  <span>
                    対象店舗：<strong className="text-on-surface">{selectedStore.name}</strong>{' '}
                  </span>
                </div>
                <div className="text-label-caption text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-md self-start sm:self-auto">
                  ※本画面は店頭購入支援ツールです（事前予約・決済不可）
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
          {/* Left Column: 3 Distinct Ingredient Groups + Step Guide */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-space-lg">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-label-caption font-label-caption text-primary uppercase tracking-wider font-bold">
                  In-Store Checklist
                </span>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  食材の3グループ区分
                </h2>
              </div>
              <span className="font-body-sm text-body-sm text-on-surface-variant hidden sm:inline-block">
                店頭でカゴに入れる品目をチェックできます
              </span>
            </div>

            {/* GROUP A */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
              <div className="bg-primary/10 px-space-md py-space-sm flex items-center justify-between">
                <div className="flex items-center gap-space-sm">
                  <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-headline-md text-body-sm flex items-center justify-center font-bold">
                    A
                  </span>
                  <div>
                    <span className="font-headline-md text-body-lg text-primary">
                      選択済みの主食材
                    </span>
                    <span className="text-label-caption text-on-surface-variant ml-2">
                      ※クーポン発券の必須条件
                    </span>
                  </div>
                </div>
                <span className="font-label-badge text-label-badge bg-primary text-on-primary px-2.5 py-0.5 rounded-full">
                  確定アイテム
                </span>
              </div>
              <div className="p-space-md space-y-space-sm">
                {mainIngredients.map((ingredient) => (
                  <div key={ingredient.id} className="flex flex-col sm:flex-row sm:items-center gap-space-md bg-surface-container-low/50 rounded-lg p-space-sm">
                    <div className="w-full sm:w-28 h-24 rounded-lg overflow-hidden flex-shrink-0 relative">
                      <img alt={ingredient.name} className="w-full h-full object-cover" src={ingredient.imageUrl || productImageFallback} />
                      <span className="absolute top-1 left-1 bg-secondary text-on-secondary font-label-badge text-label-badge px-1.5 py-0.5 rounded">対象商品</span>
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-space-sm">
                        <h3 className="font-headline-md text-body-lg text-on-surface">{ingredient.name}</h3>
                        <div className="text-right">
                          {ingredient.originalPrice > ingredient.price && <span className="font-label-caption text-label-caption text-on-surface-variant line-through block">参考 ¥{ingredient.originalPrice.toLocaleString()}</span>}
                          <span className="font-label-numeric-lg text-label-numeric-lg text-secondary">¥{ingredient.price.toLocaleString()}</span>
                          <span className="font-label-caption text-label-caption text-secondary font-normal">(税込)</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-space-xs mt-1">
                        {ingredient.expiryDate && <span className="inline-flex items-center gap-1 font-body-sm text-body-sm bg-error-container text-on-error-container px-2 py-0.5 rounded"><span className="material-symbols-outlined text-[14px]">warning</span>期限: {new Date(ingredient.expiryDate).toLocaleDateString('ja-JP')}</span>}
                        <span className="inline-flex items-center gap-1 font-body-sm text-body-sm bg-surface-container-high text-on-surface-variant px-2 py-0.5 rounded"><span className="material-symbols-outlined text-[14px]">inventory_2</span>{ingredient.stockStatus || '店頭在庫をご確認ください'}</span>
                      </div>
                      <div className="mt-space-sm pt-space-xs flex items-center justify-between font-body-sm text-body-sm">
                        <div className="flex items-center gap-1 text-primary font-medium"><span className="material-symbols-outlined text-[18px]">location_on</span>売り場: <strong>{ingredient.aisleLabel || '店頭'}</strong></div>
                        <span className="text-label-caption text-on-surface-variant">選択解除不可</span>
                      </div>
                    </div>
                  </div>
                ))}
                {!mainIngredients.length && <p className="text-on-surface-variant">必須食材は登録されていません。</p>}
              </div>
            </div>
            {/* GROUP B */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
              <div className="bg-secondary-fixed/50 px-space-md py-space-sm flex items-center justify-between">
                <div className="flex items-center gap-space-sm">
                  <span className="w-7 h-7 rounded-full bg-secondary text-on-secondary font-headline-md text-body-sm flex items-center justify-center font-bold">
                    B
                  </span>
                  <div>
                    <span className="font-headline-md text-body-lg text-secondary">
                      店内で追加購入をおすすめする食材
                    </span>
                    <span className="text-label-caption text-on-surface-variant ml-2">
                      ※食品ロス削減＆見切り品優先
                    </span>
                  </div>
                </div>
                <span className="font-label-badge text-label-badge bg-secondary-container text-on-secondary-container px-2.5 py-0.5 rounded-full font-bold">
                  対象食材を選択して条件を確認
                </span>
              </div>
              <div className="p-space-md space-y-space-md">
                <p className="font-body-sm text-body-sm text-on-surface-variant bg-surface-container-low p-2.5 rounded-lg flex items-start gap-2">
                  <span className="material-symbols-outlined text-secondary text-[18px] flex-shrink-0">
                    tips_and_updates
                  </span>
                  <span>
                    ご自宅にある食材はチェックを外して除外できます。ただし
                    <strong>対象食材を選び、店舗で購入条件をご確認ください。</strong>
                  </span>
                </p>

                {recommended.map((ingredient) => (
                  <label key={ingredient.id} className="flex flex-col sm:flex-row sm:items-center gap-space-md p-space-sm bg-surface-container-lowest hover:bg-surface-container-low/60 transition-colors rounded-lg cursor-pointer">
                    <div className="flex items-center gap-space-sm">
                      <input checked={selectedIds.includes(ingredient.id)} onChange={(event) => updateRecommendedSelection(ingredient.id, event.target.checked)} disabled={ingredient.stockStatus !== '掲載あり'} className="w-5 h-5 rounded text-primary focus:ring-primary accent-primary cursor-pointer" type="checkbox" />
                      <div className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 relative">
                        <img alt={ingredient.name} className="w-full h-full object-cover" src={ingredient.imageUrl || productImageFallback} />
                        {ingredient.isDiscounted && <span className="absolute bottom-0 inset-x-0 bg-primary/90 text-on-primary font-label-caption text-label-caption text-center py-0.5">見切り品</span>}
                      </div>
                    </div>
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-space-sm">
                        <div>
                          <h4 className="font-headline-md text-body-lg text-on-surface font-bold">{ingredient.name}</h4>
                          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">{ingredient.spec}</p>
                        </div>
                        <div className="text-right flex-shrink-0"><span className="font-label-numeric-md text-label-numeric-md text-on-surface">¥{ingredient.price.toLocaleString()}</span><span className="font-label-caption text-label-caption text-on-surface-variant block">(税込)</span></div>
                      </div>
                      <div className="flex items-center justify-between mt-space-xs font-body-sm text-body-sm">
                        <div className="flex items-center gap-1 text-primary"><span className="material-symbols-outlined text-[16px]">location_on</span>売り場: <strong>{ingredient.aisleLabel || '店頭'}</strong></div>
                        <span className="text-label-caption text-primary font-medium">{ingredient.stockStatus || '店頭でご確認ください'}</span>
                      </div>
                    </div>
                  </label>
                ))}
                {!recommended.length && <p className="text-on-surface-variant">追加で選べる食材はありません。</p>}
              </div>
            </div>
            {/* GROUP C */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
              <div className="bg-surface-container-high px-space-md py-space-sm flex items-center justify-between">
                <div className="flex items-center gap-space-sm">
                  <span className="w-7 h-7 rounded-full bg-outline text-surface-container-lowest font-headline-md text-body-sm flex items-center justify-center font-bold">
                    C
                  </span>
                  <div>
                    <span className="font-headline-md text-body-lg text-on-surface">
                      ご家庭にある基本調味料
                    </span>
                    <span className="text-label-caption text-secondary font-bold ml-2">
                      購入不要・クーポン対象外
                    </span>
                  </div>
                </div>
                <span className="font-label-badge text-label-badge bg-surface-container text-on-surface-variant px-2.5 py-0.5 rounded-full">
                  店頭での購入不要
                </span>
              </div>
              <div className="p-space-md">
                <div className="bg-surface-container-low/70 rounded-lg p-space-sm mb-space-sm text-body-sm font-body-sm text-on-surface-variant flex items-center gap-2">
                  <span className="material-symbols-outlined text-outline text-[18px]">home</span>
                  <span>
                    ※調味料はセット購入条件に含まれません。ご自宅のストックをご確認ください。
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-space-sm font-body-sm text-body-sm text-on-surface">
                  {seasonings.map((ingredient) => (
                    <div
                      key={ingredient.id}
                      className="flex items-center justify-between bg-surface-container-lowest p-2.5 rounded-lg shadow-sm"
                    >
                      <span className="text-on-surface-variant">{ingredient.name}</span>
                      <span className="font-label-numeric-md text-body-sm font-bold text-on-surface">
                        {ingredient.spec}
                      </span>
                    </div>
                  ))}
                  {!seasonings.length && <p className="text-on-surface-variant">登録された調味料はありません。</p>}
                </div>
              </div>
            </div>

            {/* RECIPE STEP GUIDE */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-md lg:p-space-lg">
              <div className="flex items-center justify-between mb-space-md">
                <div>
                  <span className="text-label-caption font-label-caption text-primary uppercase tracking-wider font-bold">
                    Simple {recipe.steps.length} Steps
                  </span>
                  <h2 className="font-headline-lg text-headline-lg text-on-surface">
                    作り方ステップガイド
                  </h2>
                </div>
                <div className="flex items-center gap-1 text-on-surface-variant text-body-sm font-body-sm">
                  <span className="material-symbols-outlined text-[18px]">timer</span>
                  <span>目安時間: {recipe.cookTimeMinutes}分</span>
                </div>
              </div>
              <div className="space-y-space-md">
                {recipe.steps.map((step) => (
                  <div key={step.stepNumber} className="flex gap-space-md items-start">
                    <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container font-headline-md text-body-md flex items-center justify-center flex-shrink-0 font-bold">
                      {step.stepNumber}
                    </div>
                    <div className="flex-1 bg-surface-container-low p-space-sm rounded-lg">
                      <h4 className="font-headline-md text-body-md text-on-surface mb-1 font-bold">
                        {step.title}
                      </h4>
                      <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Summary & Coupon Action Box */}
          <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20 flex flex-col gap-space-md">
            <div className="bg-surface-container-lowest rounded-xl shadow-md p-space-md lg:p-space-lg flex flex-col gap-space-md">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline-md text-body-lg text-on-surface">
                  セット割引サマリー
                </span>
                <div
                  className={`font-label-badge text-label-badge px-2.5 py-1 rounded-full flex items-center gap-1 transition-all ${
                    pricing.isSetComplete
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-surface-container-high text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {pricing.isSetComplete ? 'verified' : 'info'}
                  </span>
                  {pricing.isSetComplete ? `クーポン候補：${discountLabel}` : '必要な対象食材を選択してください'}
                </div>
              </div>

              {/* Price Calculation Rows */}
              <div className="bg-surface-container-low rounded-lg p-space-md space-y-space-xs font-body-md text-body-md">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>単品定価 合計参考価格</span>
                  <span className="font-label-numeric-md text-body-md text-on-surface-variant line-through">
                    ¥{pricing.originalTotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>店頭見切り品値引き</span>
                  <span className="font-label-numeric-md text-body-md">
                    -¥{pricing.shelfDiscount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-secondary font-medium">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">local_offer</span>
                    <span>クーポン割引条件</span>
                  </span>
                  <span className="font-label-numeric-md text-body-lg font-bold text-secondary">
                  {pricing.isSetComplete ? discountLabel : '条件未達'}
                  </span>
                </div>
                <div className="pt-space-xs flex items-baseline justify-between">
                  <div>
                    <span className="font-headline-md text-headline-md text-on-surface font-bold">
                    店頭表示価格の合計
                    </span>
                    <span className="font-label-caption text-label-caption text-on-surface-variant block">
                      ※店頭レジで金額を確認 (税込)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-label-numeric-lg text-headline-xl text-primary font-bold">
                      ¥{pricing.finalPrice.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Coupon Eligibility Criteria Status Box */}
              <div
                className={`p-space-sm rounded-lg font-body-sm text-body-sm flex items-start gap-2 transition-colors ${
                  pricing.isSetComplete && !existingCoupon && !customerLoading
                    ? 'bg-surface-container-low text-primary'
                    : 'bg-surface-container-high text-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] flex-shrink-0">
                  {pricing.isSetComplete && !existingCoupon ? 'check_circle' : 'warning'}
                </span>
                <span>
                  {existingCoupon ? 'このクーポンは取得済みです。マイクーポンから状態を確認してください。' : pricing.isSetComplete
                    ? '対象食材と数量をレジで店舗スタッフが確認します。'
                    : 'クーポン対象となる食材を選択してください。'}
                </span>
              </div>

              {/* Environmental Impact Note */}
              <div className="bg-primary/10 rounded-lg p-space-sm flex items-center gap-space-sm text-primary font-body-sm text-body-sm">
                <span className="material-symbols-outlined text-[24px]">energy_savings_leaf</span>
                <div>
                  <span className="font-bold">食品ロス削減へのご協力ありがとうございます。</span>
                  <p className="text-label-caption text-primary/80">
                    見切り食材を救うことでスーパーの廃棄削減を支援します
                  </p>
                </div>
              </div>

              {/* Main CTA Trigger */}
              <button
                type="button"
                onClick={handleProceedToCouponConfirm}
                disabled={!pricing.isSetComplete || Boolean(existingCoupon) || customerLoading}
                className={`w-full py-3.5 px-space-md rounded-xl font-headline-md text-body-lg font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${
                  pricing.isSetComplete && !existingCoupon && !customerLoading
                    ? 'bg-secondary-container hover:bg-secondary text-on-secondary-container hover:text-on-secondary'
                    : 'opacity-75 bg-outline-variant text-on-surface cursor-not-allowed'
                }`}
              >
                <span className="material-symbols-outlined text-[22px]">qr_code_2</span>
                <span>
                  {existingCoupon ? 'このクーポンは取得済みです' : pricing.isSetComplete
                    ? `このセットのクーポンを確認する (${discountLabel})`
                    : '通常価格で確認中（クーポン条件未達成）'}
                </span>
              </button>
              {existingCoupon && <Link to={`/my-coupons/${existingCoupon.id}`} className="block text-center text-primary font-bold underline">取得済みクーポンの状態を確認する</Link>}

              {/* Crucial Store Notice */}
              <div className="bg-surface-container p-space-sm rounded-lg text-label-caption text-on-surface-variant leading-relaxed">
                <div className="flex items-center gap-1 font-bold text-secondary mb-1">
                  <span className="material-symbols-outlined text-[14px]">info</span>
                  <span>店頭でのお買い物に関する重要なお知らせ</span>
                </div>
                ※クーポンを取得しても
                <strong>商品の予約・取り置きは行われません。</strong>
                お客様ご自身で商品をカゴに入れ、お会計時にレジでクーポン番号をご提示ください。店頭在庫は変動するため品切れの際はご容赦ください。
              </div>
            </div>

            {/* Aisle Guide Shortcut */}
            <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-md">
              <div className="flex items-center justify-between mb-space-xs">
                <span className="font-headline-md text-body-md text-on-surface font-bold">
                  店内の売り場マップ順路ガイド
                </span>
                <button
                  type="button"
                  onClick={() => setBarcodeModalOpen(true)}
                  className="text-label-caption text-primary font-bold hover:underline cursor-pointer"
                >
                  クーポンの使い方
                </button>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-sm">
                カゴを持って店内をスムーズに回るための推奨順路です。
              </p>
              <div className="space-y-2 font-body-sm text-body-sm">
                {selectedForGuide.map((ingredient, index) => (
                  <div key={ingredient.id} className="flex items-center gap-2 text-on-surface">
                    <span className="w-5 h-5 rounded-full bg-surface-container-highest text-center text-label-caption leading-5 font-bold shrink-0">{index + 1}</span>
                    <span><strong>{ingredient.aisleLabel || '店頭'}:</strong> {ingredient.name}をピックアップ</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* In-Store Barcode Bottom-Sheet Modal (Exact Stitch c05 modal) */}
      {barcodeModalOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity"
            onClick={() => setBarcodeModalOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 max-w-2xl mx-auto z-50 bg-surface-container-lowest rounded-t-2xl shadow-xl p-space-lg">
            <div className="flex items-center justify-between pb-space-sm mb-space-md">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">local_activity</span>
                </span>
                <div>
                  <h3 className="font-headline-md text-headline-md text-on-surface">
                    クーポンの使い方
                  </h3>
                  <p className="font-body-sm text-body-sm text-primary font-medium">
                    {recipe.title} {discountLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBarcodeModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface flex items-center justify-center cursor-pointer"
                aria-label="閉じる"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="bg-surface-container-low rounded-lg p-space-sm mb-space-md flex items-center justify-between text-body-sm font-body-sm">
              <span className="text-on-surface">
                有効店舗: <strong>{selectedStore.name}</strong>
              </span>
              <span className="bg-secondary text-on-secondary font-label-badge text-label-badge px-2 py-0.5 rounded">
                有効期限は取得後に表示
              </span>
            </div>

            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-inner flex flex-col items-center justify-center text-center">
              <div className="text-label-caption font-bold text-on-surface-variant mb-2 tracking-wide flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-primary">
                  brightness_high
                </span>
                取得したクーポン番号を店舗スタッフに提示してください
              </div>
              <span className="text-label-caption text-on-surface-variant mt-1">
                クーポン取得前のため、ここに利用可能な番号は表示されません。
              </span>
            </div>

            <div className="mt-space-md p-space-sm bg-surface-container-low rounded-lg text-body-sm font-body-sm text-on-surface-variant">
              <span className="font-bold text-on-surface block mb-1">レジ精算時の確認事項：</span>
              <ul className="list-disc list-inside space-y-0.5">
                {selectedForGuide.map((ingredient) => (
                  <li key={ingredient.id}>{ingredient.name}</li>
                ))}
              </ul>
              <span className="text-label-caption text-secondary block mt-1">
                ※購入商品とクーポン条件は店舗スタッフが確認します。
              </span>
            </div>

            <div className="mt-space-md flex gap-space-sm">
              <button
                type="button"
                onClick={() => setBarcodeModalOpen(false)}
                className="flex-1 bg-surface-container-high hover:bg-surface-variant text-on-surface font-body-md text-body-md font-medium py-3 rounded-xl transition-colors cursor-pointer"
              >
                閉じる
              </button>
              {existingCoupon ? <Link
                to={`/my-coupons/${existingCoupon.id}`}
                className="flex-1 bg-primary text-on-primary font-body-md text-body-md font-bold py-3 rounded-xl text-center shadow-sm hover:bg-primary-container transition-colors flex items-center justify-center gap-1"
              >取得済みクーポンを見る</Link> : <button
                type="button"
                disabled={!pricing.isSetComplete || customerLoading}
                onClick={() => {
                  setBarcodeModalOpen(false);
                  handleProceedToCouponConfirm();
                }}
                className="flex-1 bg-primary text-on-primary font-body-md text-body-md font-bold py-3 rounded-xl text-center shadow-sm hover:bg-primary-container transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed disabled:bg-outline-variant disabled:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">bookmark</span>
                <span>{customerLoading ? '条件を確認中…' : pricing.isSetComplete ? 'クーポン取得画面へ' : 'クーポン条件未達成'}</span>
              </button>}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
