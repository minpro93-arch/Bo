import type { PageId } from '../types.ts';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-20 border-t border-[#3A2E26]/12 bg-[#F4EFE6]/70">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-serif-display text-base font-semibold text-[#3A2E26]">
            Book Balance (북밸런스)
          </p>
          <p className="text-xs text-[#6E5D52]">
            취향 분석 기반 개인 맞춤형 도서 큐레이션 · 도서 구매 및 결제는 YES24 공식 페이지에서 진행됩니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#6E5D52]">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="hover:text-[#3A2E26] transition-colors cursor-pointer whitespace-nowrap"
          >
            실시간 베스트셀러
          </button>
          <button
            type="button"
            onClick={() => onNavigate('genres')}
            className="hover:text-[#3A2E26] transition-colors cursor-pointer whitespace-nowrap"
          >
            맞춤 추천 시작
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="hover:text-[#3A2E26] transition-colors cursor-pointer whitespace-nowrap"
          >
            나의 서재
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="hover:text-[#3A2E26] transition-colors cursor-pointer whitespace-nowrap"
          >
            계정 및 데이터 관리
          </button>
        </div>
      </div>
    </footer>
  );
}
