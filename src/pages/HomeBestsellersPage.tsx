import { useState } from 'react';
import {
  RefreshCw,
  Camera,
  ArrowRight,
  Search,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { assetUrl, searchBooks } from '../lib/api.ts';
import type { BestsellersResponse, BookItem, BookSearchResponse, PageId } from '../types.ts';
import { BookCoverCard } from '../components/BookCoverCard.tsx';

interface HomeBestsellersPageProps {
  bestsellers: BestsellersResponse | null;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onSelectBook: (book: BookItem) => void;
  onNavigate: (page: PageId) => void;
  onOpenCamera: () => void;
}

export function HomeBestsellersPage({
  bestsellers,
  loading,
  error,
  onRefresh,
  onSelectBook,
  onNavigate,
  onOpenCamera,
}: HomeBestsellersPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BookItem[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [searchMeta, setSearchMeta] = useState<Omit<BookSearchResponse, 'books'> | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setSearchMeta(null);
      return;
    }
    setSearching(true);
    setSearchError('');
    try {
      const res = await searchBooks(q);
      setSearchResults(res.books);
      setSearchMeta({
        fetchedAt: res.fetchedAt,
        isSample: res.isSample,
        dataSource: res.dataSource,
        yes24KeyRegistered: res.yes24KeyRegistered,
        yes24BaseUrlConfigured: res.yes24BaseUrlConfigured,
        notice: res.notice,
        apiError: res.apiError,
      });
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : '검색 중 오류가 발생했습니다.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-16">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-7 sm:p-10">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wide text-[#4A6352]">
              Book Balance · 개인 맞춤형 독서 큐레이션
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold leading-tight text-[#3A2E26]">
              오늘의 마음에 균형을 더하는 다섯 권의 책
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#6E5D52]">
              선호하는 장르와 관심 키워드, 지금 원하는 책의 분위기를 알려주세요. Gemini AI가 당신의 독서 취향을 분석하고 실제 판매 도서 데이터와 대조해 꼭 맞는 5권과 추천 이유를 제안합니다.
            </p>
          </div>

          <div className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('genres')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-6 py-3 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] transition-colors cursor-pointer whitespace-nowrap"
              >
                추천 도서 받기
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenCamera}
                className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-4 py-3 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="h-4 w-4 text-[#4A6352]" />
                책 표지 스캔
              </button>
            </div>

            <form onSubmit={handleSearch} className="flex items-center gap-2 pt-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5D52]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="도서 제목, 저자, ISBN 검색"
                  className="w-full rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] py-2.5 pl-9 pr-3 text-sm text-[#3A2E26] placeholder:text-[#6E5D52]/70 focus:border-[#4A6352] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-4 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {searching ? '검색 중' : '검색'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-[#3A2E26]/12 bg-[#F4EFE6]">
          <img
            src={assetUrl('src/assets/images/hero_reading_atelier_1796109162606.jpg')}
            alt="따뜻한 햇살이 드는 서재 책상 위 하드커버 도서와 노트, 세이지 그린 찻잔"
            referrerPolicy="no-referrer"
            className="h-full min-h-[260px] w-full object-cover"
          />
        </div>
      </section>

      {/* Search Results Section (only when user searches) */}
      {searchResults !== null && (
        <section className="space-y-4 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3A2E26]/10 pb-3">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
                ‘{searchQuery}’ 검색 결과 ({searchResults.length}권)
              </h2>
              <p className="mt-0.5 text-xs text-[#6E5D52]">
                {searchMeta?.fetchedAt && (
                  <>
                    조회 시각 <span className="font-tabular">{searchMeta.fetchedAt}</span>
                    <span aria-hidden="true"> · </span>
                  </>
                )}
                <span
                  className={
                    searchMeta?.isSample === false
                      ? 'font-semibold text-[#4A6352]'
                      : 'font-semibold text-[#8A5A2B]'
                  }
                >
                  {searchMeta?.isSample === false
                    ? '실시간 YES24 API 검색 결과'
                    : '샘플 도서 카탈로그 검색 결과 (YES24 API 미연결)'}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchResults(null);
                setSearchMeta(null);
                setSearchQuery('');
              }}
              className="text-xs font-medium text-[#4A6352] hover:underline cursor-pointer"
            >
              검색 닫기
            </button>
          </div>

          {(searchError || searchMeta?.apiError) && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-800/25 bg-red-50/90 px-4 py-3 text-xs sm:text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
              <div>
                <span className="font-semibold">YES24 검색 API 오류: </span>
                <span>{searchError || searchMeta?.apiError}</span>
              </div>
            </div>
          )}

          {searchMeta?.isSample && !searchMeta?.apiError && searchMeta.notice && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#8A5A2B]/25 bg-[#F4EFE6] px-4 py-3 text-xs text-[#3A2E26]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8A5A2B]" />
              <span>{searchMeta.notice}</span>
            </div>
          )}

          {searchResults.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#6E5D52]">
              일치하는 도서를 찾지 못했습니다. 다른 제목이나 저자명으로 검색해 보세요.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {searchResults.map((book) => (
                <article
                  key={book.id}
                  className="group flex flex-col justify-between rounded-xl border border-[#3A2E26]/12 bg-[#FBF8F3] p-4 hover:-translate-y-0.5 hover:border-[#4A6352]/40 transition-all"
                >
                  <div>
                    <div className="mb-2.5 flex items-center justify-between text-[11px]">
                      <span
                        className={
                          book.isSample === false
                            ? 'font-semibold text-[#4A6352]'
                            : 'font-semibold text-[#8A5A2B]'
                        }
                      >
                        {book.isSample === false ? 'YES24 실시간' : '샘플 데이터'}
                      </span>
                      <span className="text-[#6E5D52] truncate">{book.genres[0] || '도서'}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="block w-full text-left cursor-pointer"
                    >
                      <BookCoverCard book={book} />
                    </button>

                    <h3 className="mt-3 text-sm font-semibold text-[#3A2E26] line-clamp-1 group-hover:text-[#4A6352]">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left cursor-pointer"
                      >
                        {book.title}
                      </button>
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6E5D52] truncate">
                      {book.author} · {book.publisher}
                    </p>

                    <div className="mt-2 space-y-0.5 text-[11px] text-[#6E5D52] font-tabular">
                      <p>
                        평점{' '}
                        <span className="font-semibold text-[#4A6352]">
                          {book.rating > 0 ? book.rating.toFixed(1) : '-'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        출간 {book.pubDate}
                      </p>
                      <p className="truncate">ISBN {book.isbn}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#3A2E26]/10 pt-2.5">
                    <span className="font-tabular text-sm font-semibold text-[#3A2E26]">
                      {book.price > 0 ? `${book.price.toLocaleString('ko-KR')}원` : '가격 미제공'}
                    </span>
                    <div className="flex items-center gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="font-medium text-[#4A6352] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        상세 보기
                      </button>
                      <a
                        href={book.yes24Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-[#6E5D52] hover:text-[#3A2E26] whitespace-nowrap"
                      >
                        YES24
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Bestseller Section */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#3A2E26]/12 pb-4">
          <div>
            <h2 className="font-serif-display text-2xl font-bold text-[#3A2E26]">
              국내도서 실시간 베스트셀러 순위
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#6E5D52]">
              {bestsellers?.fetchedAt ? (
                <>
                  기준 시각 <span className="font-tabular">{bestsellers.fetchedAt}</span>
                  <span aria-hidden="true"> · </span>
                  <span
                    className={
                      bestsellers.isSample
                        ? 'font-semibold text-[#8A5A2B]'
                        : 'font-semibold text-[#4A6352]'
                    }
                  >
                    {bestsellers.isSample
                      ? '샘플 도서 데이터 (YES24 API 미연결)'
                      : 'YES24 실시간 API 연동'}
                  </span>
                </>
              ) : (
                '베스트셀러 정보를 불러오는 중입니다.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-4 py-2 text-xs sm:text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            베스트셀러 새로고침
          </button>
        </div>

        {(error || bestsellers?.apiError) && (
          <div className="flex items-start gap-3 rounded-xl border border-red-800/25 bg-red-50/90 p-4 text-xs sm:text-sm text-red-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <div className="space-y-1">
              <p className="font-semibold">YES24 API 호출 오류</p>
              <p>{error || bestsellers?.apiError}</p>
            </div>
          </div>
        )}

        {bestsellers?.isSample && (
          <div className="flex items-start gap-3 rounded-xl border border-[#8A5A2B]/25 bg-[#F4EFE6] px-4 py-3.5 text-xs sm:text-sm text-[#3A2E26]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8A5A2B]" />
            <div className="space-y-1">
              <p>
                <span className="font-semibold text-[#8A5A2B]">샘플 데이터 안내: </span>
                <span className="text-[#6E5D52]">
                  {bestsellers.notice ||
                    'YES24 Developers API가 연결되지 않아 샘플 도서 순위를 표시하고 있습니다. API 연결 시 실시간 순위로 전환됩니다.'}
                </span>
              </p>
              <p className="text-[11px] text-[#6E5D52] font-tabular">
                서버 Secret 상태: YES24_API_KEY {bestsellers.yes24KeyRegistered ? '등록됨' : '미등록'}
                <span aria-hidden="true"> · </span>
                API 엔드포인트: https://apis.yes24.com/v1
              </p>
            </div>
          </div>
        )}

        {loading && !bestsellers ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-3 rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-4 animate-pulse">
                <div className="aspect-[3/4] rounded-lg bg-[#F4EFE6]" />
                <div className="h-4 w-3/4 rounded bg-[#F4EFE6]" />
                <div className="h-3 w-1/2 rounded bg-[#F4EFE6]" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {(bestsellers?.books || []).map((book, idx) => (
              <article
                key={book.id}
                className="group flex flex-col justify-between rounded-xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-4 hover:-translate-y-0.5 hover:shadow-sm transition-all"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[#6E5D52]">
                    <span className="font-tabular font-semibold text-[#4A6352]">
                      {String(book.rank ?? idx + 1).padStart(2, '0')}위
                    </span>
                    <span
                      className={
                        book.isSample === false
                          ? 'text-[11px] font-semibold text-[#4A6352] truncate'
                          : 'text-[11px] font-semibold text-[#8A5A2B] truncate'
                      }
                    >
                      {book.isSample === false ? 'YES24 실시간' : '샘플 데이터'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectBook(book)}
                    className="block w-full text-left cursor-pointer"
                  >
                    <BookCoverCard book={book} />
                  </button>

                  <h3 className="mt-3.5 text-base font-semibold leading-snug text-[#3A2E26] line-clamp-2 group-hover:text-[#4A6352]">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="text-left cursor-pointer"
                    >
                      {book.title}
                    </button>
                  </h3>

                  <p className="mt-1 text-xs text-[#6E5D52] truncate">
                    {book.author} · {book.publisher}
                  </p>

                  <div className="mt-2 space-y-0.5 text-[11px] text-[#6E5D52] font-tabular">
                    <p>
                      평점{' '}
                      <span className="font-semibold text-[#4A6352]">
                        {book.rating > 0 ? book.rating.toFixed(1) : '-'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      출간 {book.pubDate}
                    </p>
                    <p className="truncate">ISBN {book.isbn}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#3A2E26]/10 pt-3">
                  <span className="font-tabular text-sm font-semibold text-[#3A2E26]">
                    {book.price > 0 ? `${book.price.toLocaleString('ko-KR')}원` : '가격 미제공'}
                  </span>
                  <div className="flex items-center gap-2.5 text-xs">
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="font-medium text-[#4A6352] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      상세 보기
                    </button>
                    <a
                      href={book.yes24Url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium text-[#6E5D52] hover:text-[#3A2E26] whitespace-nowrap"
                      title="YES24 상품 페이지 열기"
                    >
                      YES24
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
