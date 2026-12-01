import { CheckCircle2, Loader2, RotateCcw, ArrowLeft } from 'lucide-react';
import type { ReadingTasteProfile, TasteAnalysisSummary } from '../types.ts';

export type AnalysisStage =
  | 'preparing'
  | 'analyzing_taste'
  | 'searching_books'
  | 'matching_books'
  | 'completed'
  | 'error';

interface AnalyzingPageProps {
  stage: AnalysisStage;
  preferences: ReadingTasteProfile;
  analysisPreview: TasteAnalysisSummary | null;
  error: string;
  onRetry: () => void;
  onBack: () => void;
}

const STEPS: Array<{ id: AnalysisStage; label: string; detail: string }> = [
  {
    id: 'analyzing_taste',
    label: '선호 장르 및 관심 키워드 구조화',
    detail: '선택하신 독서 분야와 목적·분위기를 바탕으로 Gemini AI가 핵심 취향 프로필을 분석합니다.',
  },
  {
    id: 'searching_books',
    label: '추천 도서 검색 키워드 도출 및 도서 조회',
    detail: '도출된 검색 키워드로 실제 판매 도서 카탈로그(YES24 API)에서 후보 도서를 조회합니다.',
  },
  {
    id: 'matching_books',
    label: '개인 맞춤형 도서 5권 선정 및 추천 이유 생성',
    detail: '실제 조회된 도서 목록 내에서만 취향 연관성이 높은 5권과 독서 취향 유형을 정리합니다.',
  },
];

export function AnalyzingPage({
  stage,
  preferences,
  analysisPreview,
  error,
  onRetry,
  onBack,
}: AnalyzingPageProps) {
  const stageOrder: AnalysisStage[] = [
    'preparing',
    'analyzing_taste',
    'searching_books',
    'matching_books',
    'completed',
  ];
  const currentIdx = stageOrder.indexOf(stage);

  return (
    <div className="mx-auto max-w-3xl space-y-8 py-4">
      <div className="space-y-2 text-center">
        <p className="text-xs font-medium text-[#4A6352]">Gemini AI 독서 취향 분석</p>
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#3A2E26]">
          {stage === 'error'
            ? '분석 과정에서 문제가 발생했습니다'
            : '당신의 독서 균형을 분석하고 있습니다'}
        </h1>
        <p className="text-sm text-[#6E5D52]">
          단순한 대기 화면이 아닌, 실제 AI 취향 분석과 도서 데이터 대조 단계를 실시간으로 진행합니다.
        </p>
      </div>

      {/* Live Stepper */}
      <div className="space-y-3 rounded-2xl border border-[#3A2E26]/12 bg-[#FFFDF9] p-6 sm:p-8">
        {STEPS.map((step, index) => {
          const stepIdx = stageOrder.indexOf(step.id);
          const isDone = currentIdx > stepIdx || stage === 'completed';
          const isCurrent = stage === step.id;

          return (
            <div
              key={step.id}
              className={`flex items-start gap-4 rounded-xl border p-4 transition-colors ${
                isCurrent
                  ? 'border-[#4A6352]/40 bg-[#EEF2EE]/70'
                  : isDone
                    ? 'border-[#3A2E26]/10 bg-[#FBF8F3]'
                    : 'border-[#3A2E26]/8 bg-[#FFFDF9] opacity-60'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-[#4A6352]" />
                ) : isCurrent ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#4A6352]" />
                ) : (
                  <div className="h-5 w-5 rounded-full border-2 border-[#3A2E26]/25" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#3A2E26]">
                  0{index + 1}. {step.label}
                </p>
                <p className="text-xs leading-relaxed text-[#6E5D52]">{step.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Extracted Analysis Items */}
      <div className="rounded-2xl border border-[#3A2E26]/12 bg-[#F4EFE6]/70 p-6 space-y-4">
        <h2 className="font-serif-display text-base font-semibold text-[#3A2E26]">
          분석에 반영 중인 항목
        </h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs sm:text-sm">
          <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-3.5">
            <dt className="text-xs text-[#6E5D52]">선호 장르</dt>
            <dd className="mt-1 font-medium text-[#3A2E26]">
              {(analysisPreview?.preferredGenres || preferences.genres).join(', ') || '미지정'}
            </dd>
          </div>
          <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-3.5">
            <dt className="text-xs text-[#6E5D52]">관심 키워드</dt>
            <dd className="mt-1 font-medium text-[#3A2E26]">
              {(analysisPreview?.keywords || preferences.keywords).join(', ') || '장르 중심 분석'}
            </dd>
          </div>
          <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-3.5">
            <dt className="text-xs text-[#6E5D52]">독서 목적</dt>
            <dd className="mt-1 font-medium text-[#3A2E26]">
              {analysisPreview?.purpose || preferences.purpose || 'AI가 장르 기반 추론 중'}
            </dd>
          </div>
          <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-3.5">
            <dt className="text-xs text-[#6E5D52]">선호 주제와 분위기</dt>
            <dd className="mt-1 font-medium text-[#3A2E26]">
              {analysisPreview?.mood || preferences.mood || 'AI가 키워드 기반 추론 중'}
            </dd>
          </div>
          <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-3.5">
            <dt className="text-xs text-[#6E5D52]">독서 취향 유형</dt>
            <dd className="mt-1 font-semibold text-[#4A6352]">
              {analysisPreview?.preliminaryTypeName || '분석 중...'}
            </dd>
          </div>
          <div className="rounded-xl border border-[#3A2E26]/10 bg-[#FFFDF9] p-3.5">
            <dt className="text-xs text-[#6E5D52]">도출된 도서 검색 키워드</dt>
            <dd className="mt-1 font-medium text-[#3A2E26]">
              {analysisPreview?.searchKeywords?.join(', ') || '생성 중...'}
            </dd>
          </div>
        </dl>
      </div>

      {stage === 'error' && (
        <div className="space-y-4 rounded-2xl border border-red-800/25 bg-red-50/85 p-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-red-800">오류 원인 확인</p>
            <p className="text-sm font-medium leading-relaxed text-red-950">{error}</p>
          </div>
          <p className="text-xs leading-relaxed text-red-900/80">
            서버 환경(Settings &gt; Secrets)의 GEMINI_API_KEY(또는 MY_GEMINI_API_KEY / Gemini_api_key) 등록 여부, 키 유효성(400), 분당/일일 한도 초과(429), 또는 403 프로젝트 제한(학교·기업 Google Workspace 제한, Google 계정 연령 인증 미완료, 프로젝트 무료 티어 비활성 등)을 확인해 주세요.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-[#4A6352] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#3A5041] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              다시 분석하기
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-lg border border-[#3A2E26]/20 bg-[#FFFDF9] px-5 py-2.5 text-sm font-medium text-[#3A2E26] hover:bg-[#F4EFE6] cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              이전 단계로
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
