import { ArrowLeft, ArrowRight, Compass, ExternalLink, Info } from 'lucide-react';
import { assetUrl } from '../lib/api.ts';
import type { BookItem, PageId, RecommendationSession, TasteTypeResult } from '../types.ts';
import { BookCoverCard } from '../components/BookCoverCard.tsx';

interface TasteTypePageProps {
  tasteType: TasteTypeResult | null;
  session?: RecommendationSession | null;
  history?: RecommendationSession[];
  isCloudSynced?: boolean;
  onSelectBook: (book: BookItem) => void;
  onNavigate: (page: PageId) => void;
}

export function TasteTypePage({
  tasteType,
  session = null,
  history = [],
  isCloudSynced = false,
  onSelectBook,
  onNavigate,
}: TasteTypePageProps) {
  if (!tasteType) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-10 text-center space-y-4">
        <h1 className="font-serif-display text-2xl font-bold text-[#3A2E26]">
          아직 분석된 독서 취향 유형이 없습니다
        </h1>
        <p className="text-sm text-[#6E5D52]">
          맞춤 추천 분석을 완료하면 선택한 장르와 키워드를 바탕으로 독서 취향을 요약한 참고 유형을 생성해 드립니다.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('genres')}
          className="rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
        >
          취향 분석 시작하기
        </button>
      </div>
    );
  }

  const previousSession =
    history.find((item) => item.id !== session?.id) ||
    (history.length >= 2 ? history[1] : null);

  const selectedGenres = session?.preferences.genres || [];
  const selectedKeywords = session?.preferences.keywords || [];
  const skippedPersonal = Boolean(
    session?.preferences.skippedPersonalInfo ||
      (!session?.preferences.mbti &&
        !session?.preferences.bloodType &&
        (!session?.preferences.ageGroup || session?.preferences.ageGroup === '선택 안 함'))
  );

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('recommendations')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6E5D52] hover:text-[#3A2E26] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          추천 도서 5권으로 돌아가기
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4A6352] hover:underline cursor-pointer"
        >
          추천 기록 및 통계 보기
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Reference-only Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-[#3A2E26]/12 bg-[#F4EFE6]/80 px-4 py-3 text-xs sm:text-sm text-[#3A2E26]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6352]" />
        <div className="space-y-0.5">
          <p className="font-medium text-[#3A2E26]">
            독서 취향 참고 안내 (심리검사·성격 진단 아님)
          </p>
          <p className="text-xs leading-relaxed text-[#6E5D52]">
            이 유형 결과는 의학적·심리학적 성격 진단이 아니라, 선택하신 장르·키워드·독서 목적을 한눈에 요약해 책 탐색을 돕는 참고 정보입니다.{' '}
            <span className="font-medium text-[#4A6352]">
              {isCloudSynced
                ? '분석 결과는 로그인 계정의 Cloud Firestore에 자동 저장되어 이전 결과와 비교할 수 있습니다.'
                : '로그인 후에는 분석 결과가 Cloud Firestore에 저장되어 이전 결과와 비교할 수 있습니다.'}
            </span>
          </p>
        </div>
      </div>

      {/* Hero Type Card */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-10 md:grid-cols-12 md:items-stretch">
        <div className="md:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6352]">
              <Compass className="h-4 w-4" />
              나의 독서 취향 요약 유형
            </p>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#3A2E26]">
              {tasteType.typeName}
            </h1>
            <p className="text-base font-medium text-[#4A6352]">{tasteType.tagline}</p>
            <p className="text-sm sm:text-base leading-relaxed text-[#3A2E26]/90">
              {tasteType.description}
            </p>
          </div>

          <div className="space-y-4 border-t border-[#3A2E26]/10 pt-5">
            {session && (
              <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FBF8F3] p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-[#3A2E26]">유형 도출에 반영된 선택 정보</p>
                <p className="text-[#6E5D52]">
                  선택 장르:{' '}
                  <span className="font-medium text-[#3A2E26]">
                    {selectedGenres.join(', ') || '미지정'}
                  </span>
                  {selectedKeywords.length > 0 && (
                    <>
                      {' · '}선택 키워드:{' '}
                      <span className="font-medium text-[#3A2E26]">
                        {selectedKeywords.join(', ')}
                      </span>
                    </>
                  )}
                </p>
                <p className="text-[#6E5D52]">
                  개인 취향 정보:{' '}
                  <span className="font-medium text-[#3A2E26]">
                    {skippedPersonal
                      ? '미선택 (장르·키워드 중심 분석)'
                      : [
                          session.preferences.ageGroup !== '선택 안 함'
                            ? session.preferences.ageGroup
                            : '',
                          session.preferences.mbti,
                          session.preferences.bloodType,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                  </span>
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[#6E5D52]">유형 맞춤 추천 장르</p>
                <p className="mt-1 text-sm font-semibold text-[#3A2E26]">
                  {tasteType.recommendedGenres.join(' · ')}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-[#6E5D52]">유형 맞춤 추천 키워드</p>
                <p className="mt-1 text-sm font-semibold text-[#3A2E26]">
                  {tasteType.recommendedKeywords.join(' · ')}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 overflow-hidden rounded-xl border border-[#3A2E26]/12 bg-[#F4EFE6]">
          <img
            src={assetUrl('src/assets/images/taste_portrait_still_life_1796109163719.jpg')}
            alt="독서 취향 유형을 상징하는 양장본과 유칼립투스, 황동 책갈피 정물"
            referrerPolicy="no-referrer"
            className="h-full min-h-[220px] w-full object-cover"
          />
        </div>
      </section>

      {/* Characteristics & Reading Direction */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8 space-y-4">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
            선호하는 책의 특징
          </h2>
          <ul className="space-y-3 text-sm text-[#3A2E26]">
            {tasteType.characteristics.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 border-b border-[#3A2E26]/8 pb-2.5 last:border-0">
                <span className="font-tabular text-xs font-semibold text-[#4A6352] pt-0.5">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#F4EFE6]/70 p-6 sm:p-8 space-y-4">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
            추천 독서 방향
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#3A2E26]/90">
            {tasteType.readingDirection}
          </p>
        </div>
      </section>

      {/* Previous Analysis Comparison Preview */}
      {previousSession && (
        <section className="rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3A2E26]/10 pb-3">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
                이전 취향 분석과 비교
              </h2>
              <p className="text-xs text-[#6E5D52]">
                새로 진행한 취향 분석 결과와 직전에 기록된 취향 유형을 바로 비교합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-[#4A6352] hover:underline cursor-pointer"
            >
              전체 비교표 보기
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FBF8F3] p-4 space-y-1.5">
              <p className="font-tabular text-xs text-[#6E5D52]">
                이전 분석 · {new Date(previousSession.createdAt).toLocaleDateString('ko-KR')}
              </p>
              <p className="font-serif-display text-base font-bold text-[#3A2E26]">
                {previousSession.tasteType.typeName}
              </p>
              <p className="text-xs text-[#6E5D52]">
                장르: {previousSession.preferences.genres.join(', ') || '미지정'}
                {previousSession.preferences.keywords.length > 0 &&
                  ` · 키워드: ${previousSession.preferences.keywords.join(', ')}`}
              </p>
            </div>

            <div className="rounded-xl border border-[#4A6352]/30 bg-[#EEF2EE]/50 p-4 space-y-1.5">
              <p className="font-tabular text-xs text-[#4A6352]">
                현재 분석 ·{' '}
                {session
                  ? new Date(session.createdAt).toLocaleDateString('ko-KR')
                  : '방금 완료'}
              </p>
              <p className="font-serif-display text-base font-bold text-[#3A2E26]">
                {tasteType.typeName}
              </p>
              <p className="text-xs text-[#6E5D52]">
                장르: {selectedGenres.join(', ') || tasteType.recommendedGenres.join(', ')}
                {selectedKeywords.length > 0 && ` · 키워드: ${selectedKeywords.join(', ')}`}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3 Matching Books */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#3A2E26]/12 pb-3">
          <div>
            <h2 className="font-serif-display text-xl font-bold text-[#3A2E26]">
              이 유형과 가장 잘 맞는 도서 3권
            </h2>
            <p className="mt-1 text-xs text-[#6E5D52]">
              {session?.isSampleCatalog
                ? '샘플 카탈로그 기준 도서 정보입니다.'
                : 'YES24 실시간 도서 API에서 조회된 실제 도서 중 3권을 선별했습니다.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {tasteType.matchingBooks.slice(0, 3).map((book) => (
            <div
              key={book.id}
              className="group flex flex-col justify-between rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-5 hover:border-[#4A6352]/40 transition-all"
            >
              <button
                type="button"
                onClick={() => onSelectBook(book)}
                className="flex flex-col text-left cursor-pointer"
              >
                <div className="mx-auto w-36">
                  <BookCoverCard book={book} />
                </div>
                <h3 className="mt-4 font-serif-display text-base font-bold text-[#3A2E26] group-hover:text-[#4A6352]">
                  {book.title}
                </h3>
                <p className="mt-1 text-xs text-[#6E5D52]">
                  {book.author} · {book.publisher}
                </p>
                <p className="mt-1 font-tabular text-xs text-[#3A2E26]">
                  {book.price > 0 ? `${book.price.toLocaleString('ko-KR')}원` : '가격 미제공'} ·{' '}
                  {book.pubDate}
                </p>
              </button>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#3A2E26]/10 pt-3">
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="text-xs font-medium text-[#4A6352] hover:underline cursor-pointer"
                >
                  상세 정보 보기
                </button>
                <a
                  href={book.yes24Url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6E5D52] hover:text-[#3A2E26]"
                >
                  YES24
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

