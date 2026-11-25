import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function preservesCustomerScroll(pathname: string) {
  return pathname === '/products' || pathname === '/ai-recipes' || pathname.startsWith('/recipe-set/');
}

export function PageScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { getCustomerScroll } = useApp();

  useLayoutEffect(() => {
    const previousY = navigationType === 'POP' && preservesCustomerScroll(location.pathname)
      ? getCustomerScroll(location.key)
      : undefined;
    window.scrollTo(0, previousY ?? 0);
  }, [getCustomerScroll, location.key, location.pathname, navigationType]);

  return null;
}
