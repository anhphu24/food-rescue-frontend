import { queryString, requestApi } from './client';
import type { Branch, Campaign, Coupon, CouponAcquisition, CouponTemplate, CouponVerification, CustomerProfile, Dashboard, Membership, Page, PublicLot, RecipeDetail, RecipeDiscovery, RecipePreview, RecipeRecommendation, RecipeSet, RecipeSummary, Redemption, SavedRecipe, Session, StaffLot, StaffProduct } from './types';

const branch = (id: number | string) => `/branches/${encodeURIComponent(String(id))}`;

export const api = {
  auth: {
    login: (identifier: string, password: string) => requestApi<Session>('/auth/login', { method: 'POST', body: { identifier, password } }),
    register: (email: string, password: string, profile?: { family?: string; given?: string; family_kana?: string; given_kana?: string }) => requestApi<CustomerProfile>('/auth/register', { method: 'POST', body: { email, password, ...(profile ? { profile } : {}) } }),
    logout: () => requestApi<void>('/auth/logout', { method: 'POST' }),
    me: () => requestApi<Session>('/auth/me'),
    profile: () => requestApi<CustomerProfile>('/me/profile'),
    updateProfile: (patch: Partial<Pick<CustomerProfile, 'family' | 'given' | 'family_kana' | 'given_kana' | 'email' | 'shopping_postal_code' | 'shopping_prefecture' | 'shopping_city' | 'shopping_street' | 'prioritize_nearby'>>) => requestApi<CustomerProfile>('/me/profile', { method: 'PATCH', body: patch }),
  },
  branches: {
    list: (params: { search?: string; page?: number; page_size?: number } = {}) => requestApi<Page<Branch>>(`/branches${queryString(params)}`),
    detail: (id: number | string) => requestApi<Branch>(branch(id)),
    update: (id: number | string, patch: { name?: string; address?: string }) => requestApi<Branch>(branch(id), { method: 'PATCH', body: patch }),
    memberships: (id: number | string, page = 1) => requestApi<Page<Membership>>(`${branch(id)}/memberships${queryString({ page })}`),
    addMembership: (id: number | string, body: { user_id: number; scope: 'branch' | 'chain'; permission_role: 'manager' | 'editor' | 'staff' }) => requestApi<Membership>(`${branch(id)}/memberships`, { method: 'POST', body }),
    dashboard: (id: number | string) => requestApi<Dashboard>(`${branch(id)}/dashboard`),
  },
  lots: {
    publicList: (id: number | string, params: { q?: string; category?: string; page?: number; page_size?: number } = {}) => requestApi<Page<PublicLot>>(`${branch(id)}/lots${queryString(params)}`),
    publicDetail: (id: number | string, lotId: number | string) => requestApi<PublicLot>(`${branch(id)}/lots/${encodeURIComponent(String(lotId))}`),
    staffList: (id: number | string, params: { q?: string; active?: boolean; page?: number; page_size?: number } = {}) => requestApi<Page<StaffLot>>(`${branch(id)}/inventory/lots${queryString(params)}`),
    staffDetail: (id: number | string, lotId: number | string) => requestApi<StaffLot>(`${branch(id)}/inventory/lots/${encodeURIComponent(String(lotId))}`),
    create: (id: number | string, body: Record<string, unknown>) => requestApi<StaffLot>(`${branch(id)}/inventory/lots`, { method: 'POST', body }),
    update: (id: number | string, lotId: number | string, body: Record<string, unknown>) => requestApi<StaffLot>(`${branch(id)}/inventory/lots/${encodeURIComponent(String(lotId))}`, { method: 'PATCH', body }),
  },
  products: {
    list: (id: number | string, params: { q?: string; jan?: string; page?: number; page_size?: number } = {}) => requestApi<Page<StaffProduct>>(`${branch(id)}/products${queryString(params)}`),
    create: (id: number | string, body: Record<string, unknown>) => requestApi<StaffProduct>(`${branch(id)}/products`, { method: 'POST', body }),
  },
  recipes: {
    list: (id: number | string, params: { q?: string; source?: 'ai' | 'editorial'; page?: number; page_size?: number } = {}) => requestApi<Page<RecipeSummary>>(`${branch(id)}/recipes${queryString(params)}`),
    recommend: (id: number | string, productIds: number[] = []) => requestApi<RecipeRecommendation>(`${branch(id)}/recipes/ai/recommendations`, { method: 'POST', body: { product_ids: productIds } }),
    discover: (id: number | string, productIds: number[] = []) => requestApi<RecipeDiscovery>(
      `${branch(id)}/recipes/discoveries${productIds.length ? `?product_ids=${productIds.join(',')}` : ''}`),
    detail: (id: number | string) => requestApi<RecipeDetail>(`/recipes/${encodeURIComponent(String(id))}`),
    preview: (branchId: number | string, recipeId: number | string) => requestApi<RecipePreview>(`${branch(branchId)}/recipes/${encodeURIComponent(String(recipeId))}/preview`),
    saved: (page = 1) => requestApi<Page<SavedRecipe>>(`/me/saved-recipes${queryString({ page })}`),
    save: (recipeId: number) => requestApi<SavedRecipe>('/me/saved-recipes', { method: 'POST', body: { recipe_id: recipeId } }),
    unsave: (recipeId: number) => requestApi<void>(`/me/saved-recipes/${recipeId}`, { method: 'DELETE' }),
    createSet: (body: { branch_id: number; recipe_id: number; items: Array<{ lot_id: number; quantity: number }> }) => requestApi<RecipeSet>('/me/recipe-sets', { method: 'POST', body }),
    set: (id: number) => requestApi<RecipeSet>(`/me/recipe-sets/${id}`),
  },
  coupons: {
    templates: (id: number | string, page = 1) => requestApi<Page<CouponTemplate>>(`${branch(id)}/coupon-templates${queryString({ page })}`),
    managed: (id: number | string, params: { active?: boolean; page?: number } = {}) => requestApi<Page<Campaign>>(`${branch(id)}/coupon-templates/manage${queryString(params)}`),
    createCampaign: (id: number | string, body: Record<string, unknown>) => requestApi<Campaign>(`${branch(id)}/coupon-templates`, { method: 'POST', body }),
    updateCampaign: (id: number | string, campaignId: number, body: Record<string, unknown>) => requestApi<Campaign>(`${branch(id)}/coupon-templates/${campaignId}`, { method: 'PATCH', body }),
    mine: (params: { status?: Coupon['status']; page?: number; page_size?: number } = {}) => requestApi<Page<Coupon>>(`/me/coupons${queryString(params)}`),
    detail: (token: string) => requestApi<Coupon>(`/me/coupons/${encodeURIComponent(token)}`),
    issue: (templateId: number, recipeSetId: number) => requestApi<Coupon>('/me/coupons', { method: 'POST', body: { template_id: templateId, recipe_set_id: recipeSetId } }),
    acquire: (body: { template_id: number; branch_id: number; recipe_id: number; items: Array<{ lot_id: number; quantity: number }> }) => requestApi<CouponAcquisition>('/me/coupon-acquisitions', { method: 'POST', body }),
    verify: (branchId: number | string, token: string) => requestApi<CouponVerification>(`${branch(branchId)}/coupons/verify`, { method: 'POST', body: { token } }),
    redeem: (branchId: number | string, token: string, body: { request_key: string; applied_discount_amount: string; verified_at: string; items: Array<{ recipe_set_item_id: number; verified_quantity: number; confirmed_unit_price: string }> }) => requestApi<Redemption>(`${branch(branchId)}/coupons/${encodeURIComponent(token)}/redemptions`, { method: 'POST', body }),
  },
};

export type { Branch, Campaign, Coupon, CouponTemplate, CouponVerification, CustomerProfile, Dashboard, Membership, Page, PublicLot, RecipeDetail, RecipePreview, RecipeSet, RecipeSummary, Redemption, SavedRecipe, Session, StaffLot, StaffProduct };
