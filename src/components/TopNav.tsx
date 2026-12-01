import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PageId } from '../types.ts';

interface TopNavProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  wishlistCount: number;
}

export function TopNav({ currentPage, onNavigate, wishlistCount }: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: '베스트셀러' },
    { id: 'library', label: wishlistCount > 0 ? `나의 서재 (${wishlistCount})` : '나의 서재' },
    { id: 'history', label: '추천 기록' },
    { id: 'settings', label: '회원·설정' },
  ];

  const handleLinkClick = (page: PageId) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#3A2E26]/12 bg-[#FBF8F3]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="font-serif-display text-lg sm:text-xl font-bold tracking-tight text-[#3A2E26] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#4A6352] transition-colors"
        >
          Book Balance
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6E5D52]" aria-label="주 메뉴">
          {navItems.map((item) => {
            const active =
              currentPage === item.id ||
              (item.id === 'home' && currentPage === 'book-detail');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#4A6352] text-[#3A2E26] font-semibold'
                    : 'border-transparent hover:text-[#3A2E26] hover:border-[#3A2E26]/25'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('genres')}
            className="rounded-lg bg-[#4A6352] px-4 py-2 text-xs sm:text-sm font-medium text-[#FFFDF9] hover:bg-[#3A5041] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            추천 도서 받기
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#3A2E26]/15 text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-[#3A2E26]/10 bg-[#FFFDF9] px-4 py-3 flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className={`w-full text-left rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                currentPage === item.id
                  ? 'bg-[#EEF2EE] text-[#3A5041] font-semibold'
                  : 'text-[#3A2E26] hover:bg-[#F4EFE6]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
