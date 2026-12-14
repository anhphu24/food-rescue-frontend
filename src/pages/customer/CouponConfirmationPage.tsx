import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { calculateRecipeSetPricing } from '../../utils/foodRescueLogic';
import { productImageFallback } from '../../api/adapters';
import { selectUnissuedTemplate } from '../../utils/couponOwnership';


export const CouponConfirmationPage: React.FC = () => {
  const { selectedStore, recipes, couponTemplates, coupons, pendingCouponSelection, issueRecipeCoupon, apiError, customerLoading } = useApp();
  const [claiming, setClaiming] = useState(false);
  const [claimedCouponId, setClaimedCouponId] = useState<string | null>(null);
  const [claimError, setClaimError] = useState('');
  const claimTemplateId = useRef<number | null>(null);
  const selectionKey = JSON.stringify([selectedStore.id, pendingCouponSelection]);

  useEffect(() => {
    claimTemplateId.current = null;
    setClaimedCouponId(null);
    setClaimError('');
  }, [selectionKey]);

  const recipe = recipes.find((r) => r.id === pendingCouponSelection?.recipeId);
  if (!recipe) return <div className="max-w-6xl mx-auto p-space-lg" role="status">{customerLoading ? 'レシピを読み込み中…' : apiError || 'レシピセットが見つかりません。'} <Link to="/ai-recipes">レシピを探す</Link></div>;
  const selectedIngredients = recipe.ingredients.filter((ingredient) => ingredient.group === 'main'
    || pendingCouponSelection?.selectedIngredientIds.includes(ingredient.id));
  const claimedCoupon = coupons.find((coupon) => coupon.id === claimedCouponId);
  const selectedProducts = new Set([...(pendingCouponSelection?.selectedIngredientIds || []),
    ...recipe.ingredients.filter((ingredient) => ingredient.group === 'main').map((ingredient) => ingredient.id)].map(Number));
  const { template, existingCoupon } = selectUnissuedTemplate(couponTemplates, (item) => item.recipe_id === Number(recipe.id)
    && item.target_products.every((target) => !target.required || selectedProducts.has(target.product_id))
    && recipe.ingredients.filter((ingredient) => selectedProducts.has(Number(ingredient.id)))
      .reduce((total, ingredient) => total + (item.target_products.find((target) => target.product_id === Number(ingredient.id))?.required_quantity || 1), 0)
      >= (item.min_required_items ?? 0), coupons);
  const discountLabel = template ? `${template.discount_kind === 'yen' ? '¥' : ''}${Number(template.discount_value).toLocaleString('ja-JP')}${template.discount_kind === 'percent' ? '%' : '引き'}` : 'クーポン条件を確認';
  const pricing = calculateRecipeSetPricing(
    recipe.ingredients,
    pendingCouponSelection?.selectedIngredientIds || [],
    0,
  );
  const selectionValid = Boolean(pendingCouponSelection && recipe.id === pendingCouponSelection.recipeId && template);

  const handleClaim = async () => {
    if (claiming || claimedCouponId || existingCoupon || customerLoading || !selectionValid || !pendingCouponSelection || !template) return;
    claimTemplateId.current ??= template.id;
    setClaiming(true);
    setClaimError('');
    try {
      const created = await issueRecipeCoupon(recipe.id, pendingCouponSelection.selectedIngredientIds, claimTemplateId.current);
      setClaimedCouponId(created.id);
    } catch (error) { setClaimError(error instanceof Error ? error.message : 'クーポンを取得できません。'); }
    finally { setClaiming(false); }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-margin-mobile lg:px-margin py-space-md">
      {/* Top Navigation & Branch Status */}
      <div className="flex flex-wrap items-center justify-between gap-space-sm mb-space-md">
        <Link
          to={`/recipe-set/${recipe.id}`}
          className="inline-flex items-center gap-space-xs text-on-surface-variant hover:text-primary transition-colors font-body-sm text-body-sm"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>レシピセット詳細へ戻る</span>
        </Link>
        <div className="inline-flex items-center gap-space-xs px-space-sm py-1 rounded-full bg-surface-container-high text-on-surface">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="font-body-sm text-body-sm font-medium">
            {selectedStore.name} の掲載商品
          </span>
          <span className="text-label-caption text-on-surface-variant font-label-caption">
            店頭でご確認ください
          </span>
        </div>
      </div>

      {/* Stepper Tracker */}
      <div className="w-full bg-surface-container-lowest rounded-xl p-space-md mb-space-lg shadow-sm">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-space-sm relative">
          <div className="flex items-center gap-space-xs">
            <div className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-label-numeric-md text-label-numeric-md">
              <span className="material-symbols-outlined text-[18px]">check</span>
            </div>
            <div className="min-w-0">
              <p className="font-label-caption text-label-caption text-primary">STEP 1 完了</p>
              <p className="font-body-sm text-body-sm text-on-surface font-medium truncate">
                食材選択
              </p>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <div className="w-7 h-7 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-label-numeric-md text-label-numeric-md">
              <span className="material-symbols-outlined text-[18px]">check</span>
            </div>
            <div className="min-w-0">
              <p className="font-label-caption text-label-caption text-primary">STEP 2 完了</p>
              <p className="font-body-sm text-body-sm text-on-surface font-medium truncate">
                レシピ決定
              </p>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <div className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-numeric-md text-label-numeric-md shadow-sm">
              <span>3</span>
            </div>
            <div className="min-w-0">
              <p className="font-label-caption text-label-caption text-secondary font-bold">
                STEP 3 現在地
              </p>
              <p className="font-headline-md text-body-md text-on-surface truncate">クーポン確認</p>
            </div>
          </div>
          <div className="flex items-center gap-space-xs opacity-60">
            <div className="w-7 h-7 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-label-numeric-md text-label-numeric-md">
              <span>4</span>
            </div>
            <div className="min-w-0">
              <p className="font-label-caption text-label-caption text-on-surface-variant">
                STEP 4 次のステップ
              </p>
              <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                店頭レジでお会計
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Header Intro */}
      <div className="mb-space-lg">
        <div className="inline-flex items-center gap-space-xs px-space-sm py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed mb-space-xs">
          <span className="material-symbols-outlined text-[16px] text-secondary">eco</span>
          <span className="font-label-badge text-label-badge font-bold">
            食品ロス救済セット割
          </span>
        </div>
        <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
          レシピセット割引クーポンの取得確認
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant mt-space-xs">
          対象食材を選び、レジで店舗スタッフにクーポンを提示してください。
          <strong className="text-secondary font-bold">{discountLabel}</strong>の条件を確認できます。
        </p>
      </div>

      {/* Main Content Layout: Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-space-md">
          {/* Physical Ticket Style Coupon Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-md overflow-hidden relative">
            <div className="h-2 bg-gradient-to-r from-primary via-tertiary to-secondary-container" />
            <div className="p-space-lg">
              <div className="flex items-start justify-between gap-space-sm mb-space-sm flex-wrap">
                <span className="px-space-sm py-1 rounded-md bg-secondary text-on-secondary font-label-badge text-label-badge font-bold inline-flex items-center gap-space-xs">
                  <span className="material-symbols-outlined text-[14px]">confirmation_number</span>
                  <span>店頭で購入内容を確認</span>
                </span>
                <span className="px-space-sm py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-caption text-label-caption font-bold">
                  食品ロス削減にご協力ください
                </span>
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface leading-tight mb-space-xs">
                {recipe.title} セット割引きクーポン
              </h2>

              <div className="my-space-md p-space-md rounded-xl bg-gradient-to-br from-surface-container-low to-surface-container flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-label-caption text-label-caption text-on-surface-variant">
                    お会計時レジ提示で
                  </span>
                  <span className="font-headline-md text-headline-md text-secondary">
                    合計金額から割引
                  </span>
                </div>
                <div className="flex items-baseline text-secondary">
                  <span className="font-label-numeric-lg text-[40px] leading-none font-bold tracking-tight">
                    {discountLabel}
                  </span>
                  <span className="font-label-badge text-label-badge ml-1 text-on-secondary-container font-bold">
                    （条件はレジで確認）
                  </span>
                </div>
              </div>

              <div className="space-y-space-xs text-body-sm font-body-sm bg-surface-container-lowest rounded-lg">
                <div className="flex items-center gap-space-sm text-on-surface-variant flex-wrap">
                  <span className="material-symbols-outlined text-[18px] text-primary">store</span>
                  <span className="text-on-surface font-medium">対象店舗:</span>
                  <span className="font-bold text-on-surface">{selectedStore.name} 限定</span>
                </div>
                <div className="flex items-center gap-space-sm text-on-surface-variant flex-wrap">
                  <span className="material-symbols-outlined text-[18px] text-secondary">
                    schedule
                  </span>
                  <span className="text-on-surface font-medium">有効期限:</span>
                  <span className="font-bold text-secondary">{claimedCoupon?.validUntilLabel || (template?.valid_until ? new Date(template.valid_until).toLocaleDateString('ja-JP') : '取得後に表示')}</span>
                </div>
                <div className="flex items-center gap-space-sm text-on-surface-variant flex-wrap">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    receipt_long
                  </span>
                  <span className="text-on-surface font-medium">提示方法:</span>
                  <span>会計時にマイクーポン内の番号を店舗スタッフに提示</span>
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-between px-space-md bg-surface-container-low py-space-xs">
              <span className="text-label-caption font-label-caption text-on-surface-variant tracking-widest uppercase">
                FOOD RESCUE VERIFIED SET COUPON
              </span>
              <span className="font-label-numeric-md text-label-caption text-on-surface-variant">
                ID: {claimedCouponId || '取得後に表示'}
              </span>
            </div>
          </div>

          {/* Target Products Checklist */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
            <div className="flex items-center justify-between mb-space-sm">
              <div className="flex items-center gap-space-xs">
                <span className="material-symbols-outlined text-primary text-[20px]">
                  shopping_basket
                </span>
                <h3 className="font-headline-md text-headline-md text-on-surface">
                  対象食材チェックリスト
                </h3>
              </div>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                店内でご自身でカゴへ投入
              </span>
            </div>

            <div className="space-y-space-sm">
              {selectedIngredients.map((ingredient) => (
                <div key={ingredient.id} className="flex items-center gap-space-md p-space-sm rounded-lg bg-surface-container-low/60 hover:bg-surface-container-low transition-colors">
                  <img alt={ingredient.name} className="w-16 h-16 rounded-lg object-cover flex-shrink-0" src={ingredient.imageUrl || productImageFallback} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-space-xs mb-0.5">
                      {ingredient.isDiscounted && <span className="px-space-xs py-0.5 rounded bg-error text-on-error font-label-badge text-label-caption font-bold">見切り品</span>}
                      <span className="px-space-xs py-0.5 rounded bg-surface-container text-on-surface font-label-caption text-label-caption">{ingredient.aisleLabel || '店頭'}</span>
                    </div>
                    <p className="font-body-md text-body-md font-bold text-on-surface truncate">{ingredient.name}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {ingredient.expiryDate ? '期限: ' + new Date(ingredient.expiryDate).toLocaleDateString('ja-JP') + ' / ' : ''}店頭在庫をご確認ください
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    {ingredient.originalPrice > ingredient.price && <span className="block line-through text-outline font-label-numeric-md text-body-sm">¥{ingredient.originalPrice.toLocaleString()}</span>}
                    <span className="font-label-numeric-md text-label-numeric-md text-on-surface font-bold">¥{ingredient.price.toLocaleString()}</span>
                    <span className="text-label-caption text-on-surface-variant font-label-caption block">税込</span>
                  </div>
                </div>
              ))}
            </div>
            {/* Price Calculation Summary */}
            <div className="mt-space-md pt-space-sm bg-surface-container-low/30 rounded-lg p-space-sm space-y-space-xs">
              <div className="flex justify-between items-center text-body-sm font-body-sm text-on-surface-variant">
                <span>選択食材の通常価格合計</span>
                <span className="line-through">¥{pricing.regularTotal.toLocaleString()} (税込)</span>
              </div>
              <div className="flex justify-between items-center text-body-sm font-body-sm text-on-surface">
                <span>見切り・特価適用後 合計</span>
                <span className="font-label-numeric-md font-bold">¥{pricing.shelfDiscountTotal.toLocaleString()} (税込)</span>
              </div>
              <div className="flex justify-between items-center text-body-sm font-body-sm text-secondary font-medium">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">local_offer</span>
                  <span>レシピセットまとめ買い割引</span>
                </span>
                <span className="font-label-numeric-md font-bold">{discountLabel}</span>
              </div>
              <div className="h-px bg-outline-variant/40 my-space-xs" />
              <div className="flex justify-between items-baseline pt-space-xs">
                <div>
                  <span className="font-headline-md text-headline-md text-on-surface">
                    店頭表示価格の合計
                  </span>
                  <span className="text-label-caption text-on-surface-variant block">
                    ※割引金額は購入商品を店舗スタッフが確認して確定します
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-headline-xl text-headline-xl text-primary font-bold">
                    ¥{pricing.finalTotal.toLocaleString()}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant ml-1 font-normal">
                    （税込・クーポン適用前）
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-space-md">
          {/* Critical Notice Card */}
          <div className="bg-surface-container-highest rounded-xl p-space-md shadow-sm">
            <div className="flex items-start gap-space-sm mb-space-sm">
              <span className="material-symbols-outlined text-secondary text-[24px] flex-shrink-0">
                warning
              </span>
              <div>
                <h3 className="font-headline-md text-body-lg font-bold text-on-secondary-container">
                  【重要】本サービスはお取り置き・商品確保サービスではありません
                </h3>
                <p className="font-label-caption text-label-caption text-on-surface-variant mt-0.5">
                  店頭の食品ロス低減のためのセルフお買い物支援システムです
                </p>
              </div>
            </div>
            <div className="space-y-space-xs text-body-sm font-body-sm text-on-surface">
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[16px] flex-shrink-0 mt-0.5">
                  check_circle
                </span>
                <p>
                  <strong>クーポンの取得では、商品の在庫は確保・予約されません。</strong>
                </p>
              </div>
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[16px] flex-shrink-0 mt-0.5">
                  check_circle
                </span>
                <p>
                  店内の売り場でご自身で商品をカゴに入れ、通常のお会計時にレジでクーポン番号を提示してください。
                </p>
              </div>
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[16px] flex-shrink-0 mt-0.5">
                  check_circle
                </span>
                <p>
                  実店舗の在庫状況は流動的なため、
                  <strong>売り場への移動中に売り切れとなる場合がございます</strong>
                  。あらかじめご了承ください。
                </p>
              </div>
              <div className="flex items-start gap-space-xs">
                <span className="material-symbols-outlined text-secondary text-[16px] flex-shrink-0 mt-0.5">
                  check_circle
                </span>
                <p>
                  対象商品と必要数量はクーポン条件に従い、店舗スタッフがレジで購入内容を確認します。
                </p>
              </div>
            </div>

            <div className="mt-space-md p-space-sm bg-surface-container-lowest rounded-lg">
              <p className="font-label-badge text-label-badge text-on-surface-variant mb-space-xs">
                店舗でのお買い物ステップ
              </p>
              <div className="grid grid-cols-3 gap-space-xs text-center">
                <div className="p-space-xs rounded bg-surface-container-low">
                  <span className="material-symbols-outlined text-primary text-[20px] block mx-auto">
                    touch_app
                  </span>
                  <span className="font-label-caption text-label-caption block font-bold mt-1">
                    1. クーポン保存
                  </span>
                </div>
                <div className="p-space-xs rounded bg-surface-container-low">
                  <span className="material-symbols-outlined text-primary text-[20px] block mx-auto">
                    shopping_cart
                  </span>
                  <span className="font-label-caption text-label-caption block font-bold mt-1">
                    2. 売り場で選ぶ
                  </span>
                </div>
                <div className="p-space-xs rounded bg-surface-container-low">
                  <span className="material-symbols-outlined text-secondary text-[20px] block mx-auto">
                    qr_code_scanner
                  </span>
                  <span className="font-label-caption text-label-caption block font-bold mt-1">
                    3. レジで提示
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recipe Cooking Reference Quick Card */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
            <div className="flex items-center gap-space-sm">
              <span className="material-symbols-outlined text-tertiary text-[22px]">restaurant</span>
              <div>
                <p className="font-headline-md text-body-md text-on-surface">
                  調理の目安: {recipe.title}
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  調理時間 {recipe.cookTimeMinutes}分 / {recipe.servings}人前 / 難易度 {recipe.difficulty}
                </p>
              </div>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-space-xs">
              クーポン取得完了後、いつでも「AIレシピ」タブから詳しい作り方手順と火加減のコツを確認できます。
            </p>
          </div>

          {/* Primary Action Area */}
          <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-md flex flex-col gap-space-sm">
            {claimError && <p role="alert" className="text-error">{claimError}</p>}
            {existingCoupon && !claimedCouponId && <div role="status" className="p-space-sm rounded-lg bg-surface-container-low text-on-surface-variant font-body-sm">このクーポンは取得済みです。<Link to={`/my-coupons/${existingCoupon.id}`} className="text-primary font-bold underline">マイクーポンで状態を確認する</Link></div>}
            {!selectionValid && !claimedCouponId && (
              <p role="status" className="p-space-sm rounded-lg bg-surface-container-low text-on-surface-variant font-body-sm text-body-sm">
                クーポンを取得するには、レシピセット詳細で対象食材を選んでください。
              </p>
            )}
            {!claimedCouponId ? (
              <button
                type="button"
                onClick={handleClaim}
                disabled={claiming || !selectionValid || Boolean(existingCoupon) || customerLoading}
                className={`w-full py-space-md px-space-lg rounded-xl bg-secondary-container hover:bg-secondary text-on-secondary font-headline-md text-body-lg font-bold flex items-center justify-center gap-space-xs shadow-md transition-all active:scale-[0.99] cursor-pointer ${
                  claiming || !selectionValid || existingCoupon || customerLoading ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[24px] ${
                    claiming ? 'animate-spin' : ''
                  }`}
                >
                  {claiming ? 'progress_activity' : 'bookmark_add'}
                </span>
                <span>
                  {claiming ? '処理中...' : existingCoupon ? '取得済みクーポンを確認してください' : !selectionValid ? 'レシピセットで対象食材を選択してください' : 'このクーポンを取得してマイクーポンへ保存する'}
                </span>
              </button>
            ) : (
              <div className="p-space-md rounded-xl bg-primary-container text-on-primary-container animate-fadeIn">
                <div className="flex items-center gap-space-xs mb-1">
                  <span className="material-symbols-outlined text-[22px]">check_circle</span>
                  <span className="font-headline-md text-body-md font-bold">
                    クーポンをマイクーポンに保存しました！
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-primary-container/90 mb-space-sm">
                  {selectedStore.name}のレジで「マイクーポン」の番号をご提示ください。
                </p>
                <div className="flex gap-space-xs">
                  <Link
                    to={`/my-coupons/${claimedCouponId}`}
                    className="flex-1 text-center py-2 px-space-sm rounded-lg bg-surface-container-lowest text-primary font-body-sm text-body-sm font-bold shadow-sm hover:bg-surface-container-low transition-colors"
                  >
                    マイクーポンを開く
                  </Link>
                  <Link
                    to={`/recipe-set/${recipe.id}`}
                    className="flex-1 text-center py-2 px-space-sm rounded-lg bg-primary-fixed text-on-primary-fixed font-body-sm text-body-sm font-bold hover:bg-primary-fixed-dim transition-colors"
                  >
                    レシピ詳細を見る
                  </Link>
                </div>
              </div>
            )}

            <div className="text-center pt-space-xs">
              <Link
                to={`/recipe-set/${recipe.id}`}
                className="inline-flex items-center gap-1 text-on-surface-variant hover:text-primary font-body-sm text-body-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
                <span>レシピ詳細に戻って食材を変更する</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Trust Footnote */}
      <div className="mt-space-lg py-space-sm px-space-md bg-surface-container-low/50 rounded-lg flex flex-wrap items-center justify-between gap-2 text-label-caption text-on-surface-variant">
        <span>
          ※クーポンの重複取得・転売は固くお断りいたします。1回のお会計につき1回のみ有効です。
        </span>
        <span className="font-label-numeric-md">Food Rescue</span>
      </div>
    </div>
  );
};
