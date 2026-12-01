import { useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  RefreshCw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Star,
  AlertCircle,
  Compass,
} from 'lucide-react';
import type { BookItem, PageId, RecommendationSession } from '../types.ts';
import { BookCoverCard } from '../components/BookCoverCard.tsx';

interface RecommendationsPageProps {
  session: RecommendationSession | null;
  onSelectBook: (book: BookItem, reason?: string) => void;
  onToggleWishlist: (book: BookItem) => void;
  isWishlisted: (bookId: string) => boolean;
  onRefreshSamePrefs: () => void;
  onRecommendOtherBooks: () => void;
  onRateSession: (sessionId: string, satisfaction: number, fitRating: number) => void;
  onRateBook?: (sessionId: string, bookId: string, rating: number) => void;
  onNavigate: (page: PageId) => void;
}

export function RecommendationsPage({
  session,
  onSelectBook,
  onToggleWishlist,
  isWishlisted,
  onRefreshSamePrefs,
  onRecommendOtherBooks,
  onRateSession,
  onRateBook,
  onNavigate,
}: RecommendationsPageProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-10 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold text-[#3A2E26]">
          아직 생성된 추천 결과가 없습니다
        </h1>
        <p className="text-sm text-[#6E5D52]">
          선호 장르와 관심 키워드를 선택하면 Gemini AI가 실제 도서 데이터에서 5권의 맞춤 도서를 선정해 드립니다.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('genres')}
          className="rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
        >
          추천 도서 받기 시작
        </button>
      </div>
    );
  }

  const satisfaction = session.satisfaction ?? 0;
  const fitRating = session.fitRating ?? 0;

  return (
    <div className="space-y-10">
      {/* Header Summary */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-[#3A2E26]/12 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#4A6352]">
            {session.tasteType.typeName} · 맞춤 추천 결과
            <span aria-hidden="true"> · </span>
            <span className={session.isSampleCatalog ? 'text-[#8A5A2B]' : 'text-[#4A6352]'}>
              {session.isSampleCatalog ? '샘플 카탈로그 기준' : 'YES24 실시간 API 기준'}
            </span>
          </p>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
            당신을 위한 개인 맞춤형 추천 도서 {session.books.length}권
          </h1>
          <p className="text-sm text-[#6E5D52]">
            선택 장르: {session.preferences.genres.join(', ')}
            {session.preferences.keywords.length > 0 && (
              <> · 키워드: {session.preferences.keywords.join(', ')}</>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('taste-type')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#4A6352]/40 bg-[#EEF2EE] px-4 py-2 text-xs sm:text-sm font-semibold text-[#3A5041] hover:bg-[#E1EAE1] cursor-pointer whitespace-nowrap"
          >
            <Compass className="h-4 w-4" />
            독서 취향 유형 보기
          </button>
          <button
            type="button"
            onClick={onRecommendOtherBooks}
            className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-4 py-2 text-xs sm:text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4 text-[#4A6352]" />
            다른 책 추천받기
          </button>
          <button
            type="button"
            onClick={onRefreshSamePrefs}
            className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-4 py-2 text-xs sm:text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" />
            추천 결과 새로고침
          </button>
        </div>
      </section>

      {/* Catalog / Shortage Notice */}
      {(session.isSampleCatalog || session.shortageReason) && (
        <div className="flex items-start gap-3 rounded-xl border border-[#3A2E26]/15 bg-[#F4EFE6] px-4 py-3.5 text-xs sm:text-sm text-[#3A2E26]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6352]" />
          <div className="space-y-1">
            {session.isSampleCatalog && (
              <p className="text-[#6E5D52]">
                {session.catalogNotice ||
                  'YES24 API 미연결 상태이므로 검증된 샘플 도서 카탈로그에 실제 존재하는 도서만 선별해 추천했습니다.'}
              </p>
            )}
            {session.shortageReason && (
              <p className="font-medium text-amber-900">{session.shortageReason}</p>
            )}
          </div>
        </div>
      )}

      {/* 5 Recommended Books */}
      <div className="space-y-6">
        {session.books.map((book, index) => {
          const saved = isWishlisted(book.id);
          const isExpanded = expandedId === book.id;

          return (
            <article
              key={book.id}
              className="grid grid-cols-1 gap-6 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-5 sm:p-7 md:grid-cols-12"
            >
              <div className="md:col-span-3 lg:col-span-2">
                <button
                  type="button"
                  onClick={() => onSelectBook(book, book.reason)}
                  className="block w-full max-w-[170px] mx-auto cursor-pointer"
                >
                  <BookCoverCard book={book} size="md" />
                </button>
              </div>

              <div className="md:col-span-9 lg:col-span-10 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5D52]">
                      <span className="font-tabular font-semibold text-[#4A6352]">
                        추천 0{index + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{book.genres.join(' / ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-tabular">
                        평점 {book.rating > 0 ? book.rating.toFixed(1) : '미제공'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-tabular">출간 {book.pubDate}</span>
                    </div>

                    <span className="font-tabular text-base font-bold text-[#3A2E26]">
                      {book.price > 0 ? `${book.price.toLocaleString('ko-KR')}원` : '가격 미제공'}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-serif-display text-xl font-bold text-[#3A2E26]">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book, book.reason)}
                        className="text-left hover:text-[#4A6352] transition-colors cursor-pointer"
                      >
                        {book.title}
                      </button>
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#6E5D52]">
                      {book.author} 지음 · {book.publisher}
                    </p>
                  </div>

                  <p className="text-sm font-medium text-[#4A6352]">{book.matchHighlight}</p>

                  <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FBF8F3] p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#3A2E26]">추천 이유</p>
                    <p className="text-sm leading-relaxed text-[#3A2E26]/90">{book.reason}</p>

                    {isExpanded && (
                      <div className="mt-3 border-t border-[#3A2E26]/10 pt-3 space-y-2">
                        <p className="text-xs font-semibold text-[#4A6352]">
                          사용자 취향과의 연관성
                        </p>
                        <p className="text-xs sm:text-sm leading-relaxed text-[#6E5D52]">
                          {book.relevance}
                        </p>
                        <p className="text-xs leading-relaxed text-[#6E5D52]">
                          책 소개: {book.description}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : book.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#6E5D52] hover:text-[#3A2E26] cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          추천 이유 접기
                          <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          추천 이유 자세히 보기
                          <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>

                    {onRateBook && (
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-[#6E5D52]">이 도서 만족도</span>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((score) => {
                            const currentBookScore = session.bookRatings?.[book.id] || 0;
                            return (
                              <button
                                key={score}
                                type="button"
                                onClick={() => onRateBook(session.id, book.id, score)}
                                aria-label={`${book.title} 만족도 ${score}점`}
                                className="p-0.5 cursor-pointer"
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    score <= currentBookScore
                                      ? 'fill-[#947447] text-[#947447]'
                                      : 'text-[#3A2E26]/20'
                                  }`}
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(book)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        saved
                          ? 'border-[#4A6352] bg-[#EEF2EE] text-[#3A5041]'
                          : 'border-[#3A2E26]/20 bg-[#FFFDF9] text-[#3A2E26] hover:bg-[#F4EFE6]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`} />
                      {saved ? '나의 서재에 저장됨' : '찜하기'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectBook(book, book.reason)}
                      className="rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-3.5 py-2 text-xs font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
                    >
                      상세 정보 보기
                    </button>

                    <a
                      href={book.yes24Url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A6352] px-4 py-2 text-xs font-semibold text-[#FFFDF9] hover:bg-[#3A5041] transition-colors"
                    >
                      YES24 구매 페이지
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Satisfaction & Fit Feedback for Page 9 Stats */}
      <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#F4EFE6]/70 p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              이번 추천 결과는 어떠셨나요?
            </h2>
            <p className="mt-1 text-xs text-[#6E5D52]">
              평가를 남기시면 ‘추천 기록 및 분석 통계’ 페이지에 저장되어 취향 변화 추이를 확인할 수 있습니다.
            </p>
          </div>

          <div className="flex flex-wrap gap-6">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#3A2E26]">추천 만족도</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => onRateSession(session.id, score, fitRating || score)}
                    aria-label={`추천 만족도 ${score}점`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        score <= satisfaction
                          ? 'fill-[#947447] text-[#947447]'
                          : 'text-[#3A2E26]/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#3A2E26]">취향 적합도</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    onClick={() => onRateSession(session.id, satisfaction || score, score)}
                    aria-label={`취향 적합도 ${score}점`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        score <= fitRating
                          ? 'fill-[#4A6352] text-[#4A6352]'
                          : 'text-[#3A2E26]/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
