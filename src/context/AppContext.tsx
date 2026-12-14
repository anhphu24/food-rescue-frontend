import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api/services';
import { ApiError } from '../api/client';
import { collectPages, mapInBatches } from '../api/pagination';
import { selectUnissuedTemplate } from '../utils/couponOwnership';
import type { CouponTemplate, Session } from '../api/types';
import { branchToStore, couponToDisplay, lotToDisplay, productToMaster, profileToDisplay, recipeToDisplay } from '../api/adapters';
import type {
  CustomerCoupon,
  ProductMaster,
  ProductCategory,
  Recipe,
  Store,
  StoreLot,
  UserAddress,
  UserProfile,
} from '../types';
import type { ProductSortKey } from '../utils/foodRescueLogic';

export interface CustomerSearchDraft {
  query: string;
  category: ProductCategory | 'すべて';
  sortBy: ProductSortKey;
  rescueOnly: boolean;
}

export type RecipeFilterTab = 'recommended' | 'quick' | 'saving' | 'healthy';

type AcquisitionRequest = { template_id: number; branch_id: number; recipe_id: number; items: Array<{ lot_id: number; quantity: number }> };

const EMPTY_SEARCH_DRAFT: CustomerSearchDraft = {
  query: '', category: 'すべて', sortBy: 'discount_desc', rescueOnly: false,
};
const EMPTY_STORE: Store = { id: '', code: '', name: '', chainName: '', badge: '提携', address: '',
  phone: '', hours: '', openTime: '', closeTime: '', distanceKm: 0, walkMinutes: 0,
  rescueCount: 0, couponCount: 0, latitude: 0, longitude: 0, mapPinTop: '50%', mapPinLeft: '50%',
  posGateway: '', posIp: '' };
const EMPTY_USER: UserProfile = { name: '', email: '', memberId: '', rank: '', nextRankRemaining: 0,
  rescuedMealsCount: 0, co2SavedKg: 0, totalMoneySavedYen: 0, prioritizeNearbyByAddress: false,
  manualStoreSelected: false, isLoggedIn: false,
  address: { postalCode: '', prefecture: '', city: '', street: '', building: '', label: '', latitude: 0, longitude: 0 } };

interface AppContextValue {
  session: Session | null;
  authReady: boolean;
  apiError: string | null;
  customerLoading: boolean;
  refreshSession: () => Promise<Session | null>;
  login: (identifier: string, password: string) => Promise<Session>;
  register: (email: string, password: string, profile: { family?: string; given?: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshCustomerData: () => Promise<void>;
  searchDraft: CustomerSearchDraft;
  setSearchDraft: React.Dispatch<React.SetStateAction<CustomerSearchDraft>>;
  applySearchRouteParams: (locationKey: string, query: string | null, category: string | null) => void;
  recipeFilterTab: RecipeFilterTab;
  setRecipeFilterTab: React.Dispatch<React.SetStateAction<RecipeFilterTab>>;
  recipeIngredientSelections: Record<string, string[]>;
  setRecipeIngredientSelection: (recipeId: string, ingredientIds: string[]) => void;
  saveCustomerScroll: (locationKey: string, scrollY: number) => void;
  getCustomerScroll: (locationKey: string) => number | undefined;
  stores: Store[];
  selectedStoreId: string;
  selectedStore: Store;
  selectStore: (storeId: string, manual?: boolean) => void;
  updateStoreInfo: (storeId: string, patch: Partial<Store>) => void;

  productMasters: ProductMaster[];

  storeLots: StoreLot[];
  activeStoreLots: StoreLot[];

  recipes: Recipe[];
  toggleSaveRecipe: (recipeId: string) => void;

  coupons: CustomerCoupon[];
  couponTemplates: CouponTemplate[];
  issueRecipeCoupon: (recipeId: string, selectedProductIds: string[], templateId: number) => Promise<CustomerCoupon>;
  pendingCouponSelection: { recipeId: string; selectedIngredientIds: string[] } | null;
  setPendingCouponSelection: (
    selection: { recipeId: string; selectedIngredientIds: string[] } | null
  ) => void;
  user: UserProfile;
  updateUserAddress: (address: UserAddress) => Promise<void>;
  togglePrioritizeNearby: (enabled: boolean) => Promise<void>;

  storeModalOpen: boolean;
  setStoreModalOpen: (open: boolean) => void;
}

const STORAGE_KEY = 'food_rescue_selected_branch_v2';

const AppContext = createContext<AppContextValue | null>(null);

interface PersistedState {
  selectedStoreId: string;
  staffStoreId: string;
  stores: Store[];
  productMasters: ProductMaster[];
  storeLots: StoreLot[];
  recipes: Recipe[];
  coupons: CustomerCoupon[];
  user: UserProfile;
}

function loadInitialState(): PersistedState {
  let selectedStoreId = '';
  try { selectedStoreId = localStorage.getItem(STORAGE_KEY) || ''; } catch { /* storage unavailable */ }
  return {
    selectedStoreId,
    staffStoreId: '',
    stores: [], productMasters: [], storeLots: [], recipes: [], coupons: [],
    user: EMPTY_USER,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const isStaffPortal = location.pathname.startsWith('/store');
  const initial = useMemo(() => loadInitialState(), []);
  const [customerStoreId, setCustomerStoreId] = useState<string>(initial.selectedStoreId);
  const [staffStoreId, setStaffStoreId] = useState<string>(initial.staffStoreId);
  const selectedStoreId = isStaffPortal ? staffStoreId : customerStoreId;
  const [stores, setStores] = useState<Store[]>(initial.stores);
  const [productMasters, setProductMasters] = useState<ProductMaster[]>(initial.productMasters);
  const [storeLots, setStoreLots] = useState<StoreLot[]>(initial.storeLots);
  const [recipes, setRecipes] = useState<Recipe[]>(initial.recipes);
  const [coupons, setCoupons] = useState<CustomerCoupon[]>(initial.coupons);
  const [couponTemplates, setCouponTemplates] = useState<CouponTemplate[]>([]);
  const [user, setUser] = useState<UserProfile>(initial.user);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const customerRequest = useRef(0);
  const pendingAcquisition = useRef<{ key: string; body: AcquisitionRequest } | null>(null);
  const authRequest = useRef(0);
  const identity = useRef<number | null>(null);
  const [storeModalOpen, setStoreModalOpen] = useState(false);
  const [pendingCouponSelection, setPendingCouponSelection] = useState<{
    recipeId: string;
    selectedIngredientIds: string[];
  } | null>(null);
  const [searchDraft, setSearchDraft] = useState<CustomerSearchDraft>(EMPTY_SEARCH_DRAFT);
  const [recipeFilterTab, setRecipeFilterTab] = useState<RecipeFilterTab>('recommended');
  const [recipeIngredientSelections, setRecipeIngredientSelections] = useState<Record<string, string[]>>({});
  const lastAppliedSearchLocation = useRef<string | null>(null);
  const customerScrollPositions = useRef(new Map<string, number>());

  const saveCustomerScroll = useCallback((locationKey: string, scrollY: number) => {
    customerScrollPositions.current.set(locationKey, scrollY);
    if (customerScrollPositions.current.size > 30) {
      const oldestKey = customerScrollPositions.current.keys().next().value;
      if (oldestKey) customerScrollPositions.current.delete(oldestKey);
    }
  }, []);
  const getCustomerScroll = useCallback((locationKey: string) => customerScrollPositions.current.get(locationKey), []);

  const clearCustomerDrafts = () => {
    pendingAcquisition.current = null;
    setSearchDraft(EMPTY_SEARCH_DRAFT);
    setRecipeFilterTab('recommended');
    setRecipeIngredientSelections({});
    setPendingCouponSelection(null);
    lastAppliedSearchLocation.current = null;
    customerScrollPositions.current.clear();
  };

  const applySearchRouteParams = useCallback((locationKey: string, query: string | null, category: string | null) => {
    if (lastAppliedSearchLocation.current === locationKey) return;
    lastAppliedSearchLocation.current = locationKey;
    if (query !== null || category !== null) {
      setSearchDraft((previous) => ({
        ...previous,
        ...(query !== null ? { query } : {}),
        ...(category !== null ? { category: category as CustomerSearchDraft['category'] } : {}),
      }));
    }
  }, []);

  const setRecipeIngredientSelection = (recipeId: string, ingredientIds: string[]) => {
    setRecipeIngredientSelections((previous) => ({ ...previous, [recipeId]: ingredientIds }));
  };

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, customerStoreId); } catch { /* storage unavailable */ } }, [customerStoreId]);

  const refreshSession = useCallback(async (): Promise<Session | null> => {
    const requestId = ++authRequest.current;
    try {
      const current = await api.auth.me();
      if (requestId !== authRequest.current) return null;
      if (identity.current !== current.user.id) {
        clearCustomerDrafts();
        customerRequest.current += 1;
        setCoupons([]);
        setRecipes((previous) => previous.map((recipe) => ({ ...recipe, saved: false })));
      }
      identity.current = current.user.id;
      setSession(current);
      setUser({ ...EMPTY_USER, isLoggedIn: true, email: current.user.email });
      setApiError(null);
      return current;
    } catch (error) {
      if (requestId !== authRequest.current) return null;
      identity.current = null;
      customerRequest.current += 1;
      setCustomerLoading(false);
      clearCustomerDrafts();
      setSession(null);
      setUser(EMPTY_USER);
      setCoupons([]);
      setRecipes((previous) => previous.map((recipe) => ({ ...recipe, saved: false })));
      if (error instanceof ApiError && error.status === 401) setApiError(null);
      else setApiError(error instanceof Error ? error.message : 'セッションを確認できません。');
      return null;
    } finally { setAuthReady(true); }
  }, []);

  useEffect(() => { void refreshSession(); }, [refreshSession]);

  const login = useCallback(async (identifier: string, password: string) => {
    const requestId = ++authRequest.current;
    const current = await api.auth.login(identifier, password);
    if (requestId !== authRequest.current) return current;
    clearCustomerDrafts();
    customerRequest.current += 1;
    identity.current = current.user.id;
    setCoupons([]);
    setRecipes((previous) => previous.map((recipe) => ({ ...recipe, saved: false })));
    setSession(current);
    setUser({ ...EMPTY_USER, isLoggedIn: true, email: current.user.email });
    setApiError(null);
    return current;
  }, []);

  const register = useCallback(async (email: string, password: string, profile: { family?: string; given?: string }) => {
    await api.auth.register(email, password, profile);
    await login(email, password);
  }, [login]);

  const logout = useCallback(async () => {
    const requestId = ++authRequest.current;
    await api.auth.logout();
    if (requestId !== authRequest.current) return;
    clearCustomerDrafts();
    customerRequest.current += 1;
    identity.current = null;
    setCustomerLoading(false);
    setSession(null);
    setCoupons([]);
    setRecipes((previous) => previous.map((recipe) => ({ ...recipe, saved: false })));
    setUser(EMPTY_USER);
  }, []);

  useEffect(() => {
    let live = true;
    collectPages((page) => api.branches.list({ page, page_size: 100 })).then((branches) => {
      if (!live) return;
      const items = branches.map(branchToStore);
      setStores(items);
      setCustomerStoreId((previous) => items.some((item) => item.id === previous) ? previous : (items[0]?.id || ''));
      setStaffStoreId((previous) => items.some((item) => item.id === previous) ? previous : (items[0]?.id || ''));
    }).catch((error) => { if (live) setApiError(error instanceof Error ? error.message : '店舗を取得できません。'); });
    return () => { live = false; };
  }, []);

  const refreshCustomerData = useCallback(async () => {
    if (!selectedStoreId) return;
    const requestId = ++customerRequest.current;
    setCustomerLoading(true);
    try {
      const [lots, summaries, templates] = await Promise.all([
        collectPages((page) => api.lots.publicList(selectedStoreId, { page, page_size: 100 })),
        collectPages((page) => api.recipes.list(selectedStoreId, { page, page_size: 100 })),
        collectPages((page) => api.coupons.templates(selectedStoreId, page)),
      ]);
      if (requestId !== customerRequest.current) return;
      setCouponTemplates(templates);
      setStoreLots(lots.map(lotToDisplay));
      setProductMasters(lots.map((lot) => productToMaster(lot.product)));
      const savedIds = session?.profile?.role === 'customer'
        ? new Set((await collectPages((page) => api.recipes.saved(page))).map((item) => item.recipe.id)) : new Set<number>();
      const details = await mapInBatches(summaries, async (summary) => {
        const [detail, preview] = await Promise.all([api.recipes.detail(summary.id),
          api.recipes.preview(selectedStoreId, summary.id).catch(() => undefined)]);
        const displayed = recipeToDisplay(detail, preview, savedIds.has(summary.id));
        const template = templates.find((item) => item.recipe_id === detail.id && item.discount_kind === 'yen');
        displayed.setDiscountYen = template ? Number(template.discount_value) : 0;
        return displayed;
      });
      if (requestId !== customerRequest.current) return;
      setRecipes(details);
      if (session?.profile?.role === 'customer') {
        const [ownedCoupons, profile] = await Promise.all([
          collectPages((page) => api.coupons.mine({ page, page_size: 100 })), api.auth.profile(),
        ]);
        if (requestId !== customerRequest.current) return;
        const shown = await mapInBatches(ownedCoupons, async (coupon) => {
          const recipeSet = coupon.recipe_set_id
            ? await api.recipes.set(coupon.recipe_set_id).catch(() => undefined) : undefined;
          return couponToDisplay(coupon, recipeSet);
        });
        if (requestId !== customerRequest.current) return;
        setCoupons(shown);
        setUser(profileToDisplay(profile));
      } else { setCoupons([]); }
      setApiError(null);
    } catch (error) { if (requestId === customerRequest.current) setApiError(error instanceof Error ? error.message : 'データを取得できません。'); }
    finally { if (requestId === customerRequest.current) setCustomerLoading(false); }
  }, [selectedStoreId, session]);

  useEffect(() => {
    if (!isStaffPortal) void refreshCustomerData();
  }, [isStaffPortal, location.pathname, refreshCustomerData]);

  useEffect(() => {
    if (isStaffPortal) return;
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refreshCustomerData();
    };
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => document.removeEventListener('visibilitychange', refreshWhenVisible);
  }, [isStaffPortal, refreshCustomerData]);

  const selectedStore = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) || stores[0] || EMPTY_STORE,
    [stores, selectedStoreId]
  );

  const activeStoreLots = useMemo(
    () => storeLots.filter((l) => l.storeId === selectedStoreId),
    [storeLots, selectedStoreId]
  );

  const selectStore = (storeId: string, manual = true) => {
    if (!isStaffPortal && storeId !== customerStoreId) clearCustomerDrafts();
    if (isStaffPortal) {
      setStaffStoreId(storeId);
    } else {
      setCustomerStoreId(storeId);
    }
    if (manual && !isStaffPortal) {
      setUser((prev) => ({ ...prev, manualStoreSelected: true }));
    }
  };

  const updateStoreInfo = (storeId: string, patch: Partial<Store>) => {
    setStores((prev) => prev.map((s) => (s.id === storeId ? { ...s, ...patch } : s)));
  };

  const toggleSaveRecipe = (recipeId: string) => {
    if (!session || session.profile?.role !== 'customer') { setApiError('レシピを保存するにはログインしてください。'); return; }
    const recipe = recipes.find((item) => item.id === recipeId);
    if (!recipe) return;
    const call = recipe.saved ? api.recipes.unsave(Number(recipeId)) : api.recipes.save(Number(recipeId));
    void call.then(() => setRecipes((previous) => previous.map((item) => item.id === recipeId ? { ...item, saved: !item.saved } : item)))
      .catch((error) => setApiError(error instanceof Error ? error.message : 'レシピを保存できません。'));
  };

  const issueRecipeCoupon = async (recipeId: string, selectedProductIds: string[], templateId: number): Promise<CustomerCoupon> => {
    if (!session || session.profile?.role !== 'customer') throw new Error('クーポンを取得するにはログインしてください。');
    if (!selectedStoreId) throw new Error('店舗を選択してください。');
    const retryKey = JSON.stringify([session.user.id, selectedStoreId, recipeId, templateId, [...selectedProductIds].sort()]);
    let body = pendingAcquisition.current?.key === retryKey ? pendingAcquisition.current.body : null;
    if (!body) {
      const [preview, templates, ownedCoupons] = await Promise.all([
        api.recipes.preview(selectedStoreId, recipeId),
        collectPages((page) => api.coupons.templates(selectedStoreId, page)),
        collectPages((page) => api.coupons.mine({ page, page_size: 100 })),
      ]);
      const selected = new Set([...selectedProductIds.map(Number),
        ...preview.ingredients.filter((ingredient) => ingredient.required).map((ingredient) => ingredient.product_id)]);
      const { template } = selectUnissuedTemplate(templates, (item) => item.id === templateId && item.recipe_id === Number(recipeId)
        && item.target_products.every((target) => !target.required || selected.has(target.product_id))
        && preview.ingredients.filter((ingredient) => selected.has(ingredient.product_id))
          .reduce((total, ingredient) => total + (item.target_products.find((target) => target.product_id === ingredient.product_id)?.required_quantity || 1), 0)
          >= (item.min_required_items ?? 0), ownedCoupons.map((coupon) => couponToDisplay(coupon)));
      if (!template) throw new Error('選択した食材に適用できるクーポンはありません。');
      const items = preview.ingredients.filter((ingredient) => selected.has(ingredient.product_id)).map((ingredient) => {
        const lot = ingredient.candidate_lots[0];
        if (!lot) throw new Error(`${ingredient.product_id} の食材は現在購入できません。`);
        const rule = template.target_products.find((target) => target.product_id === ingredient.product_id);
        return { lot_id: lot.id, quantity: rule?.required_quantity || 1 };
      });
      body = { template_id: template.id, branch_id: Number(selectedStoreId), recipe_id: Number(recipeId), items };
      pendingAcquisition.current = { key: retryKey, body };
    }
    let acquired;
    try { acquired = await api.coupons.acquire(body); }
    catch (error) {
      if (!(error instanceof ApiError && error.status === 0)) pendingAcquisition.current = null;
      throw error;
    }
    pendingAcquisition.current = null;
    if (identity.current !== session.user.id) throw new Error('アカウントが変更されました。現在のアカウントで再確認してください。');
    const displayed = couponToDisplay(acquired.coupon, acquired.recipe_set);
    setCoupons((previous) => previous.some((coupon) => coupon.id === displayed.id) ? previous : [displayed, ...previous]);
    return displayed;
  };

  const updateUserAddress = async (address: UserAddress) => {
    const profile = await api.auth.updateProfile({ shopping_postal_code: address.postalCode,
      shopping_prefecture: address.prefecture, shopping_city: address.city, shopping_street: address.street });
    setUser(profileToDisplay(profile));
  };

  const togglePrioritizeNearby = async (enabled: boolean) => {
    const profile = await api.auth.updateProfile({ prioritize_nearby: enabled });
    setUser(profileToDisplay(profile));
  };

  return (
    <AppContext.Provider
      value={{
        session,
        authReady,
        apiError,
        customerLoading,
        refreshSession,
        login,
        register,
        logout,
        refreshCustomerData,
        searchDraft,
        setSearchDraft,
        applySearchRouteParams,
        recipeFilterTab,
        setRecipeFilterTab,
        recipeIngredientSelections,
        setRecipeIngredientSelection,
        saveCustomerScroll,
        getCustomerScroll,
        stores,
        selectedStoreId,
        selectedStore,
        selectStore,
        updateStoreInfo,
        productMasters,
        storeLots,
        activeStoreLots,
        recipes,
        toggleSaveRecipe,
        coupons,
        couponTemplates,
        issueRecipeCoupon,
        pendingCouponSelection,
        setPendingCouponSelection,
        user,
        updateUserAddress,
        togglePrioritizeNearby,
        storeModalOpen,
        setStoreModalOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
