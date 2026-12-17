/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { CreatorStudio } from './components/CreatorStudio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SharedWishView } from './components/SharedWishView';
import { TopNav } from './components/TopNav';
import { parseRouteFromSearch } from './utils/birthday';

export default function App() {
  const [route, setRoute] = useState(() =>
    parseRouteFromSearch(window.location.search, window.location.pathname)
  );
  const [mobileCreateTab, setMobileCreateTab] = useState<'form' | 'preview'>('form');

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRouteFromSearch(window.location.search, window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (target: 'create' | 'wish', wishId?: string) => {
    let nextUrl = '/';
    if (target === 'wish' && wishId) {
      nextUrl = `/?wish=${encodeURIComponent(wishId)}`;
    }
    window.history.pushState({}, '', nextUrl);
    setRoute(parseRouteFromSearch(window.location.search, window.location.pathname));
    if (target === 'create') {
      setMobileCreateTab('form');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToPreview = () => {
    if (window.innerWidth < 1024) {
      setMobileCreateTab((prev) => (prev === 'preview' ? 'form' : 'preview'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.querySelector('[data-testid="wish-experience"]');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-gingham-pink text-[#3B1F2B]">
        <TopNav
          activeView={route.view}
          mobileCreateTab={mobileCreateTab}
          onNavigate={(view) => navigateTo(view)}
          onJumpToPreview={route.view === 'create' ? handleJumpToPreview : undefined}
        />

        <div className="flex-1">
          {route.view === 'wish' && route.wishId ? (
            <SharedWishView
              wishId={route.wishId}
              onCreateNew={() => navigateTo('create')}
            />
          ) : (
            <CreatorStudio
              mobileTab={mobileCreateTab}
              onMobileTabChange={setMobileCreateTab}
              onOpenWish={(wishId) => navigateTo('wish', wishId)}
            />
          )}
        </div>

        <footer className="border-t border-[#FBCFE8] bg-[#FFF5F8]/80 py-3.5 px-4 sm:px-6 mt-4 sm:mt-8">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4 text-xs text-[#6B3750]">
            <span>WishCraft · Birthday Surprises</span>
            <button
              type="button"
              onClick={() => navigateTo('create')}
              className="hover:text-[#9D174D] font-semibold transition-colors cursor-pointer"
            >
              Create Wish
            </button>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
