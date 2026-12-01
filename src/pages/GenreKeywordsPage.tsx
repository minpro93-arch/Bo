import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react';
import { BOOK_GENRES, type ReadingTasteProfile } from '../types.ts';

interface GenreKeywordsPageProps {
  preferences: ReadingTasteProfile;
  onChange: (next: ReadingTasteProfile) => void;
  onNext: () => void;
  onBack: () => void;
}

const SUGGESTED_KEYWORDS = [
  '위로',
  '성장',
  '깊은 사유',
  '일상',
  '인간관계',
  '뇌과학',
  '재테크',
  '고전',
  '감성',
  '치유',
  '집중력',
  '상상력',
  '습관',
  '역사적 통찰',
];

export function GenreKeywordsPage({
  preferences,
  onChange,
  onNext,
  onBack,
}: GenreKeywordsPageProps) {
  const [keywordInput, setKeywordInput] = useState('');
  const [limitNotice, setLimitNotice] = useState('');

  const selectedGenres = preferences.genres;
  const selectedKeywords = preferences.keywords;

  const toggleGenre = (genre: string) => {
    setLimitNotice('');
    if (selectedGenres.includes(genre)) {
      onChange({
        ...preferences,
        genres: selectedGenres.filter((g) => g !== genre),
      });
      return;
    }
    if (selectedGenres.length >= 10) {
      setLimitNotice('선호 장르는 최대 10개까지 선택할 수 있습니다.');
      return;
    }
    onChange({
      ...preferences,
      genres: [...selectedGenres, genre],
    });
  };

  const addKeyword = (kw: string) => {
    const clean = kw.trim();
    if (!clean) return;
    if (selectedKeywords.includes(clean)) return;
    if (selectedKeywords.length >= 10) {
      setLimitNotice('관심 키워드는 최대 10개까지 추가할 수 있습니다.');
      return;
    }
    setLimitNotice('');
    onChange({
      ...preferences,
      keywords: [...selectedKeywords, clean],
    });
    setKeywordInput('');
  };

  const removeKeyword = (kw: string) => {
    onChange({
      ...preferences,
      keywords: selectedKeywords.filter((k) => k !== kw),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="space-y-3 border-b border-[#3A2E26]/12 pb-6">
        <p className="text-xs font-medium text-[#4A6352]">01단계 · 관심 분야 탐색</p>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
          좋아하는 독서 장르와 관심 키워드를 골라주세요
        </h1>
        <p className="text-sm text-[#6E5D52]">
          선호 장르는 최대 10개까지 복수 선택할 수 있습니다. 선택한 조합을 바탕으로 독서 성향과 맞춤 도서를 탐색합니다.
        </p>
      </div>

      {/* Genre Multi-select */}
      <section className="space-y-4 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
            선호 장르 선택
          </h2>
          <span className="font-tabular text-sm font-semibold text-[#4A6352]">
            {selectedGenres.length} / 10 선택됨
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {BOOK_GENRES.map((genre) => {
            const isSelected = selectedGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                aria-pressed={isSelected}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#4A6352] bg-[#4A6352] text-[#FFFDF9] shadow-xs'
                    : 'border-[#3A2E26]/15 bg-[#FBF8F3] text-[#3A2E26] hover:border-[#4A6352]/50 hover:bg-[#F4EFE6]'
                }`}
              >
                <span className="truncate">{genre}</span>
                {isSelected && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        {limitNotice && (
          <p className="text-xs font-medium text-amber-800">{limitNotice}</p>
        )}
      </section>

      {/* Interest Keywords */}
      <section className="space-y-4 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
              관심 키워드 (선택 사항)
            </h2>
            <p className="mt-0.5 text-xs text-[#6E5D52]">
              지금 끌리는 주제나 감정을 추가하면 추천 정확도가 높아집니다.
            </p>
          </div>
          <span className="font-tabular text-xs font-medium text-[#6E5D52]">
            {selectedKeywords.length} / 10
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addKeyword(keywordInput);
              }
            }}
            placeholder="직접 키워드 입력 (예: 마음챙김, 추리, 스타트업)"
            className="flex-1 rounded-lg border border-[#3A2E26]/15 bg-[#FBF8F3] px-3.5 py-2.5 text-sm text-[#3A2E26] placeholder:text-[#6E5D52]/70 focus:border-[#4A6352] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => addKeyword(keywordInput)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A2E26]/20 bg-[#FBF8F3] px-4 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            추가
          </button>
        </div>

        {selectedKeywords.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {selectedKeywords.map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => removeKeyword(kw)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#4A6352] bg-[#EEF2EE] px-3 py-1.5 text-xs font-medium text-[#3A5041] hover:bg-[#E0E8E0] cursor-pointer"
              >
                <span>{kw}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        )}

        <div className="pt-2">
          <p className="mb-2 text-xs text-[#6E5D52]">추천 키워드 바로 담기</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_KEYWORDS.map((kw) => {
              const active = selectedKeywords.includes(kw);
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => (active ? removeKeyword(kw) : addKeyword(kw))}
                  className={`rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-[#4A6352] bg-[#4A6352] text-[#FFFDF9]'
                      : 'border-[#3A2E26]/15 bg-[#FBF8F3] text-[#6E5D52] hover:border-[#4A6352]/40 hover:text-[#3A2E26]'
                  }`}
                >
                  {kw}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step Controls */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-5 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          메인으로
        </button>

        <button
          type="button"
          disabled={selectedGenres.length === 0}
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        >
          다음 단계로 이동
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
