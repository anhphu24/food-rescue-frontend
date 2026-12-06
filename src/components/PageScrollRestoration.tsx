import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export function preservesCustomerScroll(pathname: string) {
  return pathname === '/products' || pathname === '/ai-recipes' || pathname.startsWith('/recipe-set/');
}

export function PageScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { getCustomerScroll } = useApp();

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  useLayoutEffect(() => {
    const previousY = navigationType === 'POP' && preservesCustomerScroll(location.pathname)
      ? getCustomerScroll(location.key)
      : undefined;
    const targetY = previousY ?? 0;
    window.scrollTo(0, targetY);
    const frame = window.requestAnimationFrame(() => window.scrollTo(0, targetY));
    return () => window.cancelAnimationFrame(frame);
  }, [getCustomerScroll, location.key, location.pathname, navigationType]);

  return null;
}
