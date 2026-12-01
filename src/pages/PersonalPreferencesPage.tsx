import { useRef } from 'react';
import { ArrowLeft, ArrowRight, ChevronUp, ChevronDown, SkipForward } from 'lucide-react';
import {
  AGE_GROUPS,
  BLOOD_TYPES,
  MBTI_TYPES,
  type ReadingTasteProfile,
} from '../types.ts';

interface PersonalPreferencesPageProps {
  preferences: ReadingTasteProfile;
  onChange: (next: ReadingTasteProfile) => void;
  onAnalyze: (skippedPersonal: boolean) => void;
  onBack: () => void;
}

const PURPOSES = [
  '지친 마음에 위로 얻기',
  '새로운 지식과 시야 확장',
  '직무·커리어 역량 강화',
  '깊은 몰입과 서사의 즐거움',
  '나 자신을 이해하고 성찰하기',
];

const MOODS = [
  '따뜻하고 잔잔한',
  '논리적이고 명쾌한',
  '서정적이고 여운이 남는',
  '몰입감 넘치고 속도감 있는',
  '유쾌하고 위트 있는',
];

export function PersonalPreferencesPage({
  preferences,
  onChange,
  onAnalyze,
  onBack,
}: PersonalPreferencesPageProps) {
  const dialRef = useRef<HTMLDivElement | null>(null);

  const currentAgeIndex = Math.max(
    0,
    AGE_GROUPS.indexOf((preferences.ageGroup as (typeof AGE_GROUPS)[number]) || '선택 안 함')
  );

  const stepAge = (delta: number) => {
    const nextIdx = Math.min(AGE_GROUPS.length - 1, Math.max(0, currentAgeIndex + delta));
    const nextAge = AGE_GROUPS[nextIdx];
    onChange({ ...preferences, ageGroup: nextAge });
    const el = dialRef.current?.children[nextIdx] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSkipPersonal = () => {
    onChange({
      ...preferences,
      ageGroup: '선택 안 함',
      mbti: '',
      bloodType: '',
      skippedPersonalInfo: true,
    });
    onAnalyze(true);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#3A2E26]/12 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#4A6352]">02단계 · 선택적 개인 취향</p>
          <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
            독서 목적과 세부 취향을 알려주세요
          </h1>
          <p className="text-sm text-[#6E5D52]">
            연령대·MBTI·혈액형은 선택 사항입니다. 입력하지 않고 건너뛰어도 선택한 장르와 키워드를 중심으로 동일한 품질의 추천을 제공합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSkipPersonal}
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg border border-[#4A6352]/40 bg-[#EEF2EE] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#3A5041] hover:bg-[#E1EAE1] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SkipForward className="h-4 w-4" />
          개인정보 건너뛰기
        </button>
      </div>

      {/* Reading Purpose & Mood */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
            독서 목적
          </h2>
          <div className="flex flex-col gap-2">
            {PURPOSES.map((p) => {
              const active = preferences.purpose === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChange({ ...preferences, purpose: active ? '' : p })}
                  className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? 'border-[#4A6352] bg-[#4A6352] text-[#FFFDF9] font-medium'
                      : 'border-[#3A2E26]/12 bg-[#FBF8F3] text-[#3A2E26] hover:bg-[#F4EFE6]'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
            선호하는 책의 분위기
          </h2>
          <div className="flex flex-col gap-2">
            {MOODS.map((m) => {
              const active = preferences.mood === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChange({ ...preferences, mood: active ? '' : m })}
                  className={`rounded-xl border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    active
                      ? 'border-[#4A6352] bg-[#4A6352] text-[#FFFDF9] font-medium'
                      : 'border-[#3A2E26]/12 bg-[#FBF8F3] text-[#3A2E26] hover:bg-[#F4EFE6]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Optional Age Dial + Blood Type + MBTI */}
      <section className="space-y-8 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8">
        <div className="border-b border-[#3A2E26]/10 pb-3">
          <h2 className="font-serif-display text-lg font-semibold text-[#3A2E26]">
            개인 정보 추가 입력 (선택 사항)
          </h2>
          <p className="mt-1 text-xs text-[#6E5D52]">
            원하지 않는 항목은 비워 두시거나 상단의 ‘개인정보 건너뛰기’ 버튼을 눌러 바로 다음 단계로 넘어가실 수 있습니다.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Scroll Wheel Age Dial */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#3A2E26]">연령대 (스크롤 휠)</span>
              <span className="font-tabular text-xs font-medium text-[#4A6352]">
                {preferences.ageGroup || '선택 안 함'}
              </span>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#3A2E26]/15 bg-[#FBF8F3] p-3">
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => stepAge(-1)}
                  aria-label="이전 연령대"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3A2E26]/15 bg-[#FFFDF9] text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepAge(1)}
                  aria-label="다음 연령대"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#3A2E26]/15 bg-[#FFFDF9] text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              <div
                ref={dialRef}
                className="dial-scroll h-36 flex-1 overflow-y-auto snap-y snap-mandatory space-y-1 pr-1"
                role="listbox"
                aria-label="연령대 선택 휠"
              >
                {AGE_GROUPS.map((age) => {
                  const active = (preferences.ageGroup || '선택 안 함') === age;
                  return (
                    <button
                      key={age}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => onChange({ ...preferences, ageGroup: age })}
                      className={`w-full snap-center rounded-lg px-3 py-2 text-center text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#4A6352] font-semibold text-[#FFFDF9]'
                          : 'text-[#6E5D52] hover:bg-[#F4EFE6] hover:text-[#3A2E26]'
                      }`}
                    >
                      {age}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Blood Type */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#3A2E26]">혈액형</span>
              <span className="text-xs text-[#6E5D52]">{preferences.bloodType || '선택 안 함'}</span>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {BLOOD_TYPES.map((blood) => {
                const active = preferences.bloodType === blood;
                return (
                  <button
                    key={blood}
                    type="button"
                    onClick={() =>
                      onChange({ ...preferences, bloodType: active ? '' : blood })
                    }
                    className={`rounded-xl border py-3 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[#4A6352] bg-[#4A6352] text-[#FFFDF9]'
                        : 'border-[#3A2E26]/15 bg-[#FBF8F3] text-[#3A2E26] hover:bg-[#F4EFE6]'
                    }`}
                  >
                    {blood}
                  </button>
                );
              })}
            </div>

            {/* MBTI */}
            <div className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#3A2E26]">MBTI (16가지 유형)</span>
                <span className="font-tabular text-xs text-[#6E5D52]">
                  {preferences.mbti || '선택 안 함'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {MBTI_TYPES.map((mbti) => {
                  const active = preferences.mbti === mbti;
                  return (
                    <button
                      key={mbti}
                      type="button"
                      onClick={() =>
                        onChange({ ...preferences, mbti: active ? '' : mbti })
                      }
                      className={`font-tabular rounded-lg border py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#4A6352] bg-[#4A6352] text-[#FFFDF9]'
                          : 'border-[#3A2E26]/15 bg-[#FBF8F3] text-[#3A2E26] hover:bg-[#F4EFE6]'
                      }`}
                    >
                      {mbti}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-5 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          이전 단계
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSkipPersonal}
            className="rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-5 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
          >
            건너뛰고 분석하기
          </button>
          <button
            type="button"
            onClick={() => onAnalyze(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
          >
            AI 독서 취향 분석 시작
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
