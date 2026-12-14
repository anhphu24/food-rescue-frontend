import type { Branch, Coupon, CustomerProfile, Product, PublicLot, RecipeDetail, RecipePreview, RecipeSet, RecipeSummary, StaffLot } from './types';
import type { CustomerCoupon, ProductCategory, ProductMaster, Recipe, Store, StoreLot, UserProfile } from '../types';
import meatImage from '../data/meat.svg';
import fishImage from '../data/fish.svg';
import produceImage from '../data/produce.svg';
import preparedFoodImage from '../data/preparedFood.svg';
import dairyImage from '../data/dairy.svg';
import bakeryImage from '../data/bakery.svg';
import pantryImage from '../data/pantry.svg';
import { japanToday } from '../utils/japanDate';

const categories: ProductCategory[] = ['精肉', '鮮魚', '青果', '惣菜・弁当', '日配・乳製品', 'ベーカリー', '調味料・加工品'];
const category = (value: string): ProductCategory => {
  if (categories.includes(value as ProductCategory)) return value as ProductCategory;
  if (/野菜|果物|青果|きのこ/.test(value)) return '青果';
  if (/肉|精肉/.test(value)) return '精肉';
  if (/魚|鮮魚|海鮮/.test(value)) return '鮮魚';
  if (/パン|ベーカリー/.test(value)) return 'ベーカリー';
  if (/豆腐|乳|卵|日配/.test(value)) return '日配・乳製品';
  if (/惣菜|弁当/.test(value)) return '惣菜・弁当';
  return '調味料・加工品';
};
const price = (value: string | null | undefined) => Number(value || 0);
const dateLabel = (value: string) => value ? new Date(value).toLocaleDateString('ja-JP') : '';
export const productImageFallback = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="#e7eee3"/><circle cx="320" cy="205" r="62" fill="#9eb99d"/><path d="M248 316h144" stroke="#6e916e" stroke-width="16" stroke-linecap="round"/><text x="320" y="399" text-anchor="middle" font-size="26" fill="#476d49" font-family="sans-serif">Food Rescue</text></svg>')}`;
const categoryImages: Record<ProductCategory, string> = {
  '精肉': meatImage, '鮮魚': fishImage, '青果': produceImage,
  '惣菜・弁当': preparedFoodImage, '日配・乳製品': dairyImage,
  'ベーカリー': bakeryImage, '調味料・加工品': pantryImage,
};

export function productCategoryImage(value: string): string {
  if (categories.includes(value as ProductCategory) || /野菜|果物|きのこ|肉|魚|海鮮|パン|豆腐|乳|卵|惣菜|弁当|調味料|加工食品|麺/.test(value)) {
    return categoryImages[category(value)];
  }
  return productImageFallback;
}

export function branchToStore(branch: Branch): Store {
  return { id: String(branch.id), code: String(branch.id), name: branch.name, chainName: '', badge: '提携',
    address: branch.address, phone: branch.phone || '', hours: [branch.open_time, branch.close_time].filter(Boolean).join('〜'),
    openTime: branch.open_time || '', closeTime: branch.close_time || '', distanceKm: 0, walkMinutes: 0,
    rescueCount: 0, couponCount: 0, latitude: price(branch.latitude), longitude: price(branch.longitude),
    mapPinTop: '50%', mapPinLeft: '50%', posGateway: '', posIp: '' };
}

export function productToMaster(product: Product): ProductMaster {
  return { id: String(product.id), janCode: product.jan || '', name: product.name, spec: product.spec || '', origin: product.origin || '',
    category: category(product.category), categoryCode: 'processed', standardPriceExclTax: 0,
    standardPriceInclTax: 0, taxRate: 8, aiRole: 'sub', imageUrl: productCategoryImage(product.category), description: product.description,
    allergens: product.allergens, activeLotCount: 0, status: 'active' };
}

export function lotToDisplay(lot: PublicLot | StaffLot): StoreLot {
  const staff = 'quantity' in lot ? lot : null;
  const regular = price(lot.regular_price);
  const sale = price(lot.sale_price);
  return { id: String(lot.id), lotCode: staff?.lot_code || String(lot.id), storeId: String(lot.branch_id),
    productId: String(lot.product.id), productName: lot.product.name, janCode: lot.product.jan || '',
    category: category(lot.product.category), imageUrl: productCategoryImage(lot.product.category), shelfLocation: staff?.shelf_location || '',
    shelfShort: staff?.shelf_location || '', registeredAt: '', expiryDate: lot.expiry_date,
    expiryTime: staff?.expiry_time || '', expiryLabel: dateLabel(lot.expiry_date), remainingTimeLabel: '',
    isUrgentToday: lot.expiry_date === japanToday(), originalPrice: regular,
    discountPercent: regular ? Math.floor((regular - sale) * 100 / regular) : 0, discountedPrice: sale,
    stockQty: staff?.quantity || 0, stockUnit: staff?.product.stock_unit || '', stockBadge: '',
    campaignTag: '', aiRecipeTag: '', aiEnabled: staff?.recommendation_enabled || false,
    status: staff ? (staff.active ? 'active' : 'paused') : ('availability' in lot && lot.availability === 'CURRENTLY_LISTED' ? 'active' : 'sold_out'),
    co2ReductionKg: 0, isFeatured: Boolean(staff?.featured_rank) };
}

export function recipeToDisplay(detail: RecipeDetail, preview?: RecipePreview, saved = false): Recipe {
  const ingredients = detail.ingredients.map((ingredient) => {
    const available = preview?.ingredients.find((row) => row.product_id === ingredient.product_id)?.candidate_lots[0];
    return { id: String(ingredient.product_id), name: ingredient.product_name, spec: ingredient.quantity_label,
      group: (ingredient.ingredient_role === 'seasoning' ? 'seasoning' : ingredient.required ? 'main' : 'recommended') as 'main' | 'recommended' | 'seasoning',
      aisleLabel: '', originalPrice: price(available?.regular_price), price: price(available?.sale_price),
      isDiscounted: Boolean(available && price(available.sale_price) < price(available.regular_price)),
      stockStatus: available ? '掲載あり' : '取扱なし', janCode: available?.product.jan || '',
      imageUrl: available ? productCategoryImage(available.product.category) : productImageFallback,
      expiryDate: available?.expiry_date,
    };
  });
  return { id: String(detail.id), title: detail.title, subtitle: detail.subtitle || '',
    source: detail.source, originKind: detail.origin_kind, cuisine: detail.cuisine,
    referenceTitle: detail.reference_title, referenceUrl: detail.reference_url,
    mainProductId: String(detail.ingredients.find((item) => item.required)?.product_id || ''),
    mainIngredientName: detail.ingredients.find((item) => item.required)?.product_name || '',
    imageUrl: preview?.ingredients.flatMap((item) => item.candidate_lots)[0]
      ? productCategoryImage(preview.ingredients.flatMap((item) => item.candidate_lots)[0].product.category)
      : productImageFallback,
    cookTimeMinutes: detail.cook_minutes || 0, servings: detail.servings || 0, caloriesKcal: 0,
    difficulty: detail.difficulty || '', co2ReductionKg: 0, setDiscountYen: 0,
    categoryTag: (['時短', '節約', 'ボリューム', 'ヘルシー'].includes(detail.category_tag || '')
      ? detail.category_tag : '時短') as Recipe['categoryTag'], badgeLabel: '', ingredients,
    steps: detail.steps.map((step) => ({ stepNumber: step.step_number, title: step.title,
      description: step.description, durationMinutes: step.duration_minutes || 0 })), saved };
}

export function couponToDisplay(coupon: Coupon, recipeSet?: RecipeSet): CustomerCoupon {
  return { id: coupon.token, token: coupon.token, templateId: coupon.template_id, title: coupon.title, subtitle: coupon.terms,
    discountKind: coupon.discount_kind, discountValue: price(coupon.discount_value),
    storeId: String(coupon.branch_id), storeName: coupon.branch_name,
    discountAmountYen: coupon.discount_kind === 'yen' ? price(coupon.discount_value) : 0,
    minItemsRequired: 0, items: (recipeSet?.items || []).map((item) => ({
      name: item.product_name_snapshot, spec: item.spec_snapshot || '', category: 'セット選択商品',
      price: price(item.sale_price_snapshot), originalPrice: price(item.regular_price_snapshot),
      aisle: item.shelf_location_snapshot || '店頭', janCode: item.jan_snapshot || '',
      imageUrl: productImageFallback,
    })), status: coupon.status, acquiredAt: dateLabel(coupon.issued_at),
    validUntilLabel: dateLabel(coupon.expires_at), expiresAtIso: coupon.expires_at, imageUrl: productImageFallback, co2ReductionKg: 0 };
}

export function profileToDisplay(profile: CustomerProfile): UserProfile {
  return { name: [profile.family, profile.given].filter(Boolean).join(' ') || profile.email,
    email: profile.email, memberId: String(profile.id), rank: '', nextRankRemaining: 0,
    rescuedMealsCount: 0, co2SavedKg: 0, totalMoneySavedYen: 0, isLoggedIn: true,
    prioritizeNearbyByAddress: profile.prioritize_nearby, manualStoreSelected: false,
    address: { postalCode: profile.shopping_postal_code || '',
      prefecture: profile.shopping_prefecture || '', city: profile.shopping_city || '',
      street: profile.shopping_street || '', building: '', label: '', latitude: 0, longitude: 0 } };
}

export const recipeSummaryId = (recipe: RecipeSummary) => String(recipe.id);
