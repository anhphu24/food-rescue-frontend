import React, { useLayoutEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { CustomerLayout } from './layouts/CustomerLayout';
import { StoreLayout } from './layouts/StoreLayout';
import { SCREEN_MAP, type ScreenId } from './data/screens';
import { preservesCustomerScroll } from './components/PageScrollRestoration';

const HomePage = React.lazy(() => import('./pages/customer/HomePage').then(({ HomePage }) => ({ default: HomePage })));
const ProductSearchPage = React.lazy(() => import('./pages/customer/ProductSearchPage').then(({ ProductSearchPage }) => ({ default: ProductSearchPage })));
const ProductDetailPage = React.lazy(() => import('./pages/customer/ProductDetailPage').then(({ ProductDetailPage }) => ({ default: ProductDetailPage })));
const AIRecipePage = React.lazy(() => import('./pages/customer/AIRecipePage').then(({ AIRecipePage }) => ({ default: AIRecipePage })));
const RecipeSetDetailPage = React.lazy(() => import('./pages/customer/RecipeSetDetailPage').then(({ RecipeSetDetailPage }) => ({ default: RecipeSetDetailPage })));
const CouponConfirmationPage = React.lazy(() => import('./pages/customer/CouponConfirmationPage').then(({ CouponConfirmationPage }) => ({ default: CouponConfirmationPage })));
const MyCouponsPage = React.lazy(() => import('./pages/customer/MyCouponsPage').then(({ MyCouponsPage }) => ({ default: MyCouponsPage })));
const CouponBarcodePage = React.lazy(() => import('./pages/customer/CouponBarcodePage').then(({ CouponBarcodePage }) => ({ default: CouponBarcodePage })));
const CustomerProfilePage = React.lazy(() => import('./pages/customer/CustomerProfilePage').then(({ CustomerProfilePage }) => ({ default: CustomerProfilePage })));
const AccountAccessPage = React.lazy(() => import('./pages/customer/AccountAccessPage').then(({ AccountAccessPage }) => ({ default: AccountAccessPage })));

const StoreDashboardPage = React.lazy(() => import('./pages/store/StoreDashboardPage').then(({ StoreDashboardPage }) => ({ default: StoreDashboardPage })));
const ProductMasterPage = React.lazy(() => import('./pages/store/ProductMasterPage').then(({ ProductMasterPage }) => ({ default: ProductMasterPage })));
const ProductRegistrationPage = React.lazy(() => import('./pages/store/ProductRegistrationPage').then(({ ProductRegistrationPage }) => ({ default: ProductRegistrationPage })));
const LotInventoryPage = React.lazy(() => import('./pages/store/LotInventoryPage').then(({ LotInventoryPage }) => ({ default: LotInventoryPage })));
const CouponManagementPage = React.lazy(() => import('./pages/store/CouponManagementPage').then(({ CouponManagementPage }) => ({ default: CouponManagementPage })));
const RegisterVerificationPage = React.lazy(() => import('./pages/store/RegisterVerificationPage').then(({ RegisterVerificationPage }) => ({ default: RegisterVerificationPage })));
const StoreSettingsPage = React.lazy(() => import('./pages/store/StoreSettingsPage').then(({ StoreSettingsPage }) => ({ default: StoreSettingsPage })));

const legacyRoutes: Record<ScreenId | 'c04_ai' | 's02_b' | 's02b', string> = {
  c01: '/', c02: '/products', c03: '/products/lot-01', c04: '/ai-recipes',
  c05: '/recipe-set/recipe-gyudon', c06: '/coupon-confirm',
  c07: '/my-coupons', c08: '/my-coupons/cp-active-1', c09: '/mypage', c10: '/auth',
  s01: '/store', s02: '/store/products', 's02-b': '/store/products/new',
  s03: '/store/lots', s04: '/store/coupons', s05: '/store/register', s06: '/store/settings',
  c04_ai: '/ai-recipes', s02_b: '/store/products/new', s02b: '/store/products/new',
};

function screenForPath(pathname: string): ScreenId {
  if (pathname === '/') return 'c01';
  if (pathname === '/products') return 'c02';
  if (pathname.startsWith('/products/')) return 'c03';
  if (pathname === '/ai-recipes') return 'c04';
  if (pathname.startsWith('/recipe-set/')) return 'c05';
  if (pathname === '/coupon-confirm') return 'c06';
  if (pathname === '/my-coupons') return 'c07';
  if (pathname.startsWith('/my-coupons/')) return 'c08';
  if (pathname === '/mypage') return 'c09';
  if (pathname === '/auth') return 'c10';
  if (pathname === '/store') return 's01';
  if (pathname === '/store/products/new') return 's02-b';
  if (pathname === '/store/products') return 's02';
  if (pathname === '/store/lots') return 's03';
  if (pathname === '/store/coupons') return 's04';
  if (pathname === '/store/register') return 's05';
  if (pathname === '/store/settings') return 's06';
  return 'c01';
}

const RouteEffects: React.FC = () => {
  const { pathname, key } = useLocation();
  const { saveCustomerScroll } = useApp();
  useLayoutEffect(() => {
    document.title = SCREEN_MAP[screenForPath(pathname)].pageTitle;
    return () => {
      if (preservesCustomerScroll(pathname)) saveCustomerScroll(key, window.scrollY);
    };
  }, [key, pathname, saveCustomerScroll]);
  return null;
};

export default function App() {
  return (
    <AppProvider>
      <RouteEffects />
      <Routes>
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductSearchPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/ai-recipes" element={<AIRecipePage />} />
          <Route path="/recipe-set/:id" element={<RecipeSetDetailPage />} />
          <Route path="/coupon-confirm" element={<CouponConfirmationPage />} />
          <Route path="/my-coupons" element={<MyCouponsPage />} />
          <Route path="/my-coupons/:id" element={<CouponBarcodePage />} />
          <Route path="/mypage" element={<CustomerProfilePage />} />
          <Route path="/auth" element={<AccountAccessPage />} />
        </Route>
        <Route path="/store" element={<StoreLayout />}>
          <Route index element={<StoreDashboardPage />} />
          <Route path="products" element={<ProductMasterPage />} />
          <Route path="products/new" element={<ProductRegistrationPage />} />
          <Route path="lots" element={<LotInventoryPage />} />
          <Route path="coupons" element={<CouponManagementPage />} />
          <Route path="register" element={<RegisterVerificationPage />} />
          <Route path="settings" element={<StoreSettingsPage />} />
        </Route>
        {Object.entries(legacyRoutes).map(([path, target]) => (
          <Route key={path} path={`/${path}`} element={<Navigate to={target} replace />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}
