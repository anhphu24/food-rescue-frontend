const customerPaths = new Set(['/', '/products', '/ai-recipes', '/coupon-confirm', '/mypage', '/my-coupons']);
const storePaths = new Set(['/store', '/store/products', '/store/products/new', '/store/lots', '/store/coupons', '/store/register', '/store/settings']);

/** Only resume a known application route allowed for the newly signed-in role. */
export function signedInDestination(role: string | undefined, state: unknown): string {
  const target = state && typeof state === 'object' && 'returnTo' in state ? state.returnTo : null;
  if (role === 'shop') return typeof target === 'string' && storePaths.has(target) ? target : '/store';
  if (role !== 'customer') return '/';
  if (typeof target === 'string' && (customerPaths.has(target)
      || /^\/(products|recipe-set)\/\d+$/.test(target)
      || /^\/my-coupons\/[A-Za-z0-9_-]+$/.test(target))) return target;
  return '/mypage';
}
