import { ArrowLeft, Bookmark, ExternalLink, Info } from 'lucide-react';
import type { BookItem } from '../types.ts';
import { BookCoverCard } from '../components/BookCoverCard.tsx';

interface BookDetailPageProps {
  book: BookItem | null;
  recommendationReason?: string;
  isWishlisted: boolean;
  onToggleWishlist: (book: BookItem) => void;
  onBack: () => void;
}

export function BookDetailPage({
  book,
  recommendationReason,
  isWishlisted,
  onToggleWishlist,
  onBack,
}: BookDetailPageProps) {
  if (!book) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-10 text-center space-y-4">
        <h1 className="font-serif-display text-xl font-bold text-[#3A2E26]">
          선택된 도서 정보가 없습니다
        </h1>
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg bg-[#4A6352] px-5 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
        >
          이전 화면으로 돌아가기
        </button>
      </div>
    );
  }

  const discountRate =
    book.originalPrice > book.price
      ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#6E5D52] hover:text-[#3A2E26] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        이전으로 돌아가기
      </button>

      {/* Main Contiguous Detail + Purchase Module */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <div className="mx-auto max-w-[260px]">
            <BookCoverCard book={book} size="lg" />
          </div>
        </div>

        <div className="md:col-span-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5D52]">
              <span>{book.genres.join(' / ')}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">출간 {book.pubDate}</span>
              <span aria-hidden="true">·</span>
              <span className="font-tabular">ISBN {book.isbn}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  book.isSample === false
                    ? 'font-semibold text-[#4A6352]'
                    : 'font-semibold text-[#8A5A2B]'
                }
              >
                {book.isSample === false ? 'YES24 실시간 API 데이터' : '샘플 도서 데이터'}
              </span>
            </div>

            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
              {book.title}
            </h1>

            <p className="text-sm sm:text-base text-[#6E5D52]">
              {book.author} 지음 · {book.publisher}
            </p>

            {/* Pricing & Rating Table */}
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#3A2E26]/10 bg-[#FBF8F3] p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#6E5D52]">정가</p>
                <p
                  className={`mt-1 font-tabular text-sm text-[#6E5D52] ${
                    book.originalPrice > 0 ? 'line-through' : ''
                  }`}
                >
                  {book.originalPrice > 0
                    ? `${book.originalPrice.toLocaleString('ko-KR')}원`
                    : '가격 미제공'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5D52]">판매가</p>
                <p className="mt-1 font-tabular text-lg font-bold text-[#3A2E26]">
                  {book.price > 0 ? `${book.price.toLocaleString('ko-KR')}원` : '가격 미제공'}
                  {discountRate > 0 && book.price > 0 && (
                    <span className="ml-1.5 text-xs font-medium text-[#4A6352]">
                      ({discountRate}% 할인)
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E5D52]">독자 평점</p>
                <p className="mt-1 font-tabular text-lg font-bold text-[#4A6352]">
                  {book.rating > 0 ? (
                    <>
                      {book.rating.toFixed(1)} <span className="text-xs font-normal text-[#6E5D52]">/ 10</span>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-[#6E5D52]">API 미제공</span>
                  )}
                </p>
              </div>
            </div>

            {recommendationReason && (
              <div className="rounded-xl border border-[#4A6352]/25 bg-[#EEF2EE]/70 p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#3A5041]">AI 맞춤 추천 이유</p>
                <p className="text-sm leading-relaxed text-[#3A2E26]">{recommendationReason}</p>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-[#3A2E26]/10 pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={book.yes24Url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-6 py-3 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] transition-colors"
              >
                YES24 상품 페이지로 이동
                <ExternalLink className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={() => onToggleWishlist(book)}
                className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-medium transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'border-[#4A6352] bg-[#EEF2EE] text-[#3A5041]'
                    : 'border-[#3A2E26]/20 bg-[#FBF8F3] text-[#3A2E26] hover:bg-[#F4EFE6]'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                {isWishlisted ? '나의 서재에 저장됨' : '나의 서재에 찜하기'}
              </button>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-[#6E5D52]">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#4A6352]" />
              {book.isSample === false
                ? '실시간 YES24 API로 조회된 상품 페이지로 이동합니다.'
                : '현재 샘플 도서 데이터이며, 클릭 시 YES24 공식 사이트의 해당 도서 검색 페이지로 연결됩니다.'}
            </p>
          </div>
        </div>
      </section>

      {/* Book Description & Table of Contents */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-7 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-3">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">책 소개</h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#3A2E26]/90">
            {book.description}
          </p>
          {book.keywords.length > 0 && (
            <p className="pt-2 text-xs text-[#6E5D52]">
              관련 주제: {book.keywords.join(' · ')}
            </p>
          )}
        </div>

        <div className="md:col-span-5 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-3">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">목차</h2>
          <ol className="space-y-2 text-sm text-[#6E5D52]">
            {book.toc.map((chapter, idx) => (
              <li key={idx} className="flex items-start gap-2.5 border-b border-[#3A2E26]/8 pb-2 last:border-0">
                <span className="font-tabular text-xs font-semibold text-[#4A6352] pt-0.5">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-[#3A2E26]">{chapter}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
