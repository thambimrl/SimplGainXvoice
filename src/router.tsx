import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

/** Tiny history-API router (no dependency). Every view now has its own shareable URL. */
export const ROUTES = {
  home: '/',
  askPay: '/ask-before-you-pay',
  why: '/why-simplgainx',
  advisor: '/advisor',
  wallet: '/wallet',
  learn: '/learn',
  cards: '/cards',
  howWeRank: '/how-we-rank',
  howItWorks: '/how-it-works',
  about: '/about',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  grievance: '/grievance',
  admin: '/admin',
} as const;

export function cardPath(cardId: string): string {
  return `/cards/${cardId.replace(/_/g, '-')}`;
}
export function cardIdFromSlug(slug: string): string {
  return slug.replace(/-/g, '_');
}

function currentPath(): string {
  if (typeof window === 'undefined') return '/';
  const p = window.location.pathname.replace(/\/+$/, '');
  return p === '' ? '/' : p;
}

export function navigate(to: string) {
  if (typeof window === 'undefined') return;
  const [pathPart, hash] = to.split('#');
  const target = pathPart || currentPath();
  if (target + window.location.search !== window.location.pathname + window.location.search || !hash) {
    window.history.pushState({}, '', to);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
  if (hash) {
    window.setTimeout(() => {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  } else {
    window.scrollTo({ top: 0 });
  }
}

export function usePath(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return path;
}

export function Link({
  to,
  children,
  onClick,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} onClick={handle} {...rest}>
      {children}
    </a>
  );
}
