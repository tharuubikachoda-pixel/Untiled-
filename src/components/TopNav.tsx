import { Sparkles } from 'lucide-react';

interface TopNavProps {
  activeView: 'create' | 'wish';
  mobileCreateTab?: 'form' | 'preview';
  onNavigate: (view: 'create') => void;
  onJumpToPreview?: () => void;
}

export function TopNav({
  activeView,
  mobileCreateTab = 'form',
  onNavigate,
  onJumpToPreview,
}: TopNavProps) {
  const showWebCreatorBadge = activeView === 'create' && mobileCreateTab === 'form';

  return (
    <header className="sticky top-0 z-30 bg-[#FFF5F8]/92 backdrop-blur-md border-b border-[#FBCFE8]">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: WishCraft wordmark + first-page-only pink 'Web Creator Peley' side badge */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('create');
            }}
            className="font-hand text-xl sm:text-3xl font-bold tracking-tight text-[#9D174D] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] rounded"
          >
            WishCraft
          </a>

          {showWebCreatorBadge && (
            <span
              data-testid="web-creator-badge"
              className="inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 sm:py-1 rounded-xl bg-gradient-to-r from-[#FDF2F8] via-[#FBCFE8] to-[#F9A8D4]/75 border border-[#F472B6] text-[#9D174D] text-[10px] sm:text-xs font-bold whitespace-nowrap shrink-0 shadow-xs"
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#DB2777] shrink-0" />
              <span>Web Creator Peley</span>
            </span>
          )}
        </div>

        {/* Zone 2: Clean single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#6B3750]"
        >
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
              activeView === 'create'
                ? 'text-[#9D174D] border-[#EC4899]'
                : 'border-transparent hover:text-[#9D174D]'
            }`}
          >
            Create Wish
          </button>
          {activeView === 'create' && onJumpToPreview && (
            <button
              type="button"
              onClick={onJumpToPreview}
              className="whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 border-transparent hover:text-[#9D174D]"
            >
              Live Preview
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          {activeView === 'create' && onJumpToPreview ? (
            <button
              type="button"
              onClick={onJumpToPreview}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold bg-[#EC4899] text-white rounded-lg hover:bg-[#DB2777] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
            >
              <span className="lg:hidden">
                {mobileCreateTab === 'preview' ? 'Edit Form' : 'Live Preview'}
              </span>
              <span className="hidden lg:inline">Live Preview</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold bg-[#EC4899] text-white rounded-lg hover:bg-[#DB2777] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9D174D]"
            >
              Create a Wish
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
