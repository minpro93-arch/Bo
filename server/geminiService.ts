import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type {
  BookItem,
  ReadingTasteProfile,
  RecommendedBook,
  TasteAnalysisSummary,
  TasteTypeResult,
} from '../src/types.ts';

export const GEMINI_MODEL = 'gemini-4-hydrogen';

export type GeminiErrorCode =
  | 'MISSING_API_KEY'
  | 'API_KEY_INVALID'
  | 'BILLING_REQUIRED'
  | 'PERMISSION_DENIED'
  | 'QUOTA_EXCEEDED'
  | 'MODEL_NOT_FOUND'
  | 'SERVICE_UNAVAILABLE'
  | 'GEMINI_API_ERROR';

export class GeminiServiceError extends Error {
  readonly code: GeminiErrorCode;
  readonly httpStatus: number;
  readonly upstreamStatus?: string;
  readonly upstreamMessage?: string;

  constructor(params: {
    code: GeminiErrorCode;
    httpStatus: number;
    message: string;
    upstreamStatus?: string;
    upstreamMessage?: string;
  }) {
    super(params.message);
    this.name = 'GeminiServiceError';
    this.code = params.code;
    this.httpStatus = params.httpStatus;
    this.upstreamStatus = params.upstreamStatus;
    this.upstreamMessage = params.upstreamMessage;
  }
}

function resolveGeminiApiKey(): {
  apiKey: string;
  sourceEnvName: string | null;
  matchedEnvNames: string[];
} {
  const matchedEnvNames = Object.keys(process.env).filter((name) => {
    const lower = name.toLowerCase();
    return (
      (lower === 'my_gemini_api_key' || lower === 'gemini_api_key') &&
      Boolean(process.env[name]?.trim())
    );
  });

  const orderedCandidates: Array<{ name: string; value: string }> = [];
  const pushIfPresent = (name: string) => {
    const val = process.env[name]?.trim();
    if (val && !orderedCandidates.some((c) => c.name === name)) {
      orderedCandidates.push({ name, value: val });
    }
  };

  pushIfPresent('MY_GEMINI_API_KEY');
  pushIfPresent('Gemini_api_key');
  pushIfPresent('GEMINI_API_KEY');
  for (const name of matchedEnvNames) {
    pushIfPresent(name);
  }

  const aizaCandidate = orderedCandidates.find((c) => c.value.startsWith('AIza'));
  if (aizaCandidate) {
    return {
      apiKey: aizaCandidate.value,
      sourceEnvName: aizaCandidate.name,
      matchedEnvNames,
    };
  }

  if (orderedCandidates.length > 0) {
    return {
      apiKey: orderedCandidates[0].value,
      sourceEnvName: orderedCandidates[0].name,
      matchedEnvNames,
    };
  }

  return { apiKey: '', sourceEnvName: null, matchedEnvNames };
}

function getGeminiClient(): GoogleGenAI {
  const { apiKey } = resolveGeminiApiKey();
  if (!apiKey) {
    throw new GeminiServiceError({
      code: 'MISSING_API_KEY',
      httpStatus: 503,
      message:
        '[API 키 미등록 · MISSING_API_KEY] 서버 환경 변수(GEMINI_API_KEY / MY_GEMINI_API_KEY / Gemini_api_key)를 찾을 수 없습니다. AI Studio Settings > Secrets에 GEMINI_API_KEY 또는 MY_GEMINI_API_KEY를 등록해 주세요.',
    });
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractUpstreamError(err: unknown): {
  code?: number;
  status?: string;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err || '알 수 없는 오류');
  const jsonStart = raw.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart));
      const inner = parsed?.error ?? parsed;
      if (inner && typeof inner === 'object') {
        return {
          code: typeof inner.code === 'number' ? inner.code : undefined,
          status: typeof inner.status === 'string' ? inner.status : undefined,
          message: typeof inner.message === 'string' ? inner.message : raw,
        };
      }
    } catch {
      // fall through to raw message
    }
  }
  const errObj = err as { status?: number | string; code?: number } | undefined;
  return {
    code: typeof errObj?.code === 'number' ? errObj.code : undefined,
    status: typeof errObj?.status === 'string' ? errObj.status : undefined,
    message: raw,
  };
}

export function formatGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) {
    return err;
  }

  const upstream = extractUpstreamError(err);
  const combined = `${upstream.status || ''} ${upstream.message}`.toLowerCase();
  const sourceLabel = resolveGeminiApiKey().sourceEnvName || 'GEMINI_API_KEY';

  if (
    combined.includes('api_key_invalid') ||
    combined.includes('api key not valid') ||
    combined.includes('api key expired')
  ) {
    return new GeminiServiceError({
      code: 'API_KEY_INVALID',
      httpStatus: 400,
      upstreamStatus: upstream.status || 'INVALID_ARGUMENT',
      upstreamMessage: upstream.message,
      message: `[API 키 오류 · ${upstream.code || 400} ${upstream.status || 'API_KEY_INVALID'}] 등록된 ${sourceLabel}가 유효하지 않거나 만료되었습니다. Settings > Secrets에서 API 키를 확인해 주세요. (원본 오류: ${upstream.message})`,
    });
  }

  if (
    combined.includes('resource_exhausted') ||
    upstream.code === 429 ||
    combined.includes('quota') ||
    combined.includes('rate limit')
  ) {
    return new GeminiServiceError({
      code: 'QUOTA_EXCEEDED',
      httpStatus: 429,
      upstreamStatus: upstream.status || 'RESOURCE_EXHAUSTED',
      upstreamMessage: upstream.message,
      message: `[무료 사용 한도 초과 · ${upstream.code || 429} ${upstream.status || 'RESOURCE_EXHAUSTED'}] Gemini API 호출 한도 또는 분당 요청량을 초과했습니다. 잠시 후 다시 시도하거나 할당량/결제 설정을 확인해 주세요. (원본 오류: ${upstream.message})`,
    });
  }

  if (
    upstream.code === 403 ||
    combined.includes('permission_denied') ||
    combined.includes('free tier is not available') ||
    combined.includes('billing')
  ) {
    const isBillingOrFreeTier =
      combined.includes('free tier') || combined.includes('billing');
    return new GeminiServiceError({
      code: isBillingOrFreeTier ? 'BILLING_REQUIRED' : 'PERMISSION_DENIED',
      httpStatus: 403,
      upstreamStatus: upstream.status || 'PERMISSION_DENIED',
      upstreamMessage: upstream.message,
      message: isBillingOrFreeTier
        ? `[무료 티어 사용 불가 · ${upstream.code || 403} ${upstream.status || 'PERMISSION_DENIED'}] ${sourceLabel} 인증은 확인되었으나, 현재 Google Cloud 프로젝트에서 Gemini API 무료 티어를 사용할 수 없습니다. 학교/기업 Google Workspace 계정 제한, Google 계정 연령 인증 미완료, 또는 프로젝트 정책 제한인지 확인하거나 개인(@gmail.com) Google AI Studio 프로젝트의 API 키를 사용해 주세요. (원본 오류: ${upstream.message})`
        : `[API 권한 오류 · ${upstream.code || 403} ${upstream.status || 'PERMISSION_DENIED'}] ${sourceLabel}의 Gemini API 호출 권한이 거부되었습니다. Settings > Secrets의 API 키 권한을 확인해 주세요. (원본 오류: ${upstream.message})`,
    });
  }

  if (upstream.code === 404 || combined.includes('not_found')) {
    return new GeminiServiceError({
      code: 'MODEL_NOT_FOUND',
      httpStatus: 404,
      upstreamStatus: upstream.status || 'NOT_FOUND',
      upstreamMessage: upstream.message,
      message: `[모델 호출 오류 · ${upstream.code || 404} ${upstream.status || 'NOT_FOUND'}] 요청한 Gemini 모델(${GEMINI_MODEL}) 또는 API 버전을 찾을 수 없습니다. (원본 오류: ${upstream.message})`,
    });
  }

  if (
    upstream.code === 503 ||
    combined.includes('unavailable') ||
    combined.includes('high demand') ||
    combined.includes('overloaded')
  ) {
    return new GeminiServiceError({
      code: 'SERVICE_UNAVAILABLE',
      httpStatus: 503,
      upstreamStatus: upstream.status || 'UNAVAILABLE',
      upstreamMessage: upstream.message,
      message: `[일시적 모델 서버 혼잡 · ${upstream.code || 503} ${upstream.status || 'UNAVAILABLE'}] ${sourceLabel} 인증과 모델 설정은 정상이나, 현재 Google Gemini 모델 서버에 요청이 일시적으로 집중되고 있습니다. 잠시 후 다시 시도해 주세요. (원본 오류: ${upstream.message})`,
    });
  }

  return new GeminiServiceError({
    code: 'GEMINI_API_ERROR',
    httpStatus: upstream.code && upstream.code >= 400 && upstream.code < 600 ? upstream.code : 502,
    upstreamStatus: upstream.status,
    upstreamMessage: upstream.message,
    message: `[Gemini API 호출 실패 · ${upstream.code || 'ERROR'}${upstream.status ? ` ${upstream.status}` : ''}] ${upstream.message}`,
  });
}

export const GEMINI_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

async function callWithRetry<T>(
  fn: (model: string) => Promise<T>,
  maxRounds = 3
): Promise<T> {
  const modelsToTry = [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];
  let lastError: unknown;

  for (let round = 1; round <= maxRounds; round++) {
    for (const model of modelsToTry) {
      try {
        return await fn(model);
      } catch (err) {
        lastError = err;
        const formatted = formatGeminiError(err);
        const isTransient =
          formatted.code === 'SERVICE_UNAVAILABLE' ||
          formatted.httpStatus === 503 ||
          formatted.code === 'QUOTA_EXCEEDED' ||
          formatted.httpStatus === 429;
        if (!isTransient) {
          throw formatted;
        }
      }
    }

    if (round < maxRounds) {
      const delayMs = 1200 * round;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw formatGeminiError(lastError);
}

export async function analyzeTasteAndKeywords(
  profile: ReadingTasteProfile
): Promise<TasteAnalysisSummary> {
  const ai = getGeminiClient();

  const personalInfoLines: string[] = [];
  if (profile.ageGroup && profile.ageGroup !== '선택 안 함') {
    personalInfoLines.push(`연령대: ${profile.ageGroup}`);
  }
  if (profile.mbti) {
    personalInfoLines.push(`MBTI: ${profile.mbti}`);
  }
  if (profile.bloodType) {
    personalInfoLines.push(`혈액형: ${profile.bloodType}`);
  }

  const prompt = `당신은 한국어 도서 큐레이션 전문 AI 에디터입니다.
사용자의 독서 취향 선택 정보를 바탕으로 핵심 독서 성향과 도서 검색 키워드를 도출하세요.

[선택 정보]
- 선호 장르: ${profile.genres.join(', ') || '미지정'}
- 관심 키워드: ${profile.keywords.join(', ') || '미지정'}
- 독서 목적: ${profile.purpose || '선택 안 함 (장르와 키워드 중심 분석)'}
- 선호하는 책 분위기: ${profile.mood || '선택 안 함 (장르와 키워드 중심 분석)'}
- 선택적 개인정보: ${personalInfoLines.length > 0 ? personalInfoLines.join(' / ') : '입력 건너뜀 (개인정보 없이 장르와 키워드만으로 충분히 깊이 있게 분석하세요)'}

주의사항:
1. 연령대, MBTI, 혈액형이 비어 있더라도 분석의 깊이나 품질을 낮추지 말고, 장르·키워드·목적·분위기를 중심으로 정교하게 분석하세요.
2. searchKeywords는 실제 한국 도서 카탈로그에서 검색하기 좋은 한국어 핵심 키워드 4~6개를 생성하세요.
3. preliminaryTypeName은 감성적이고 품격 있는 한국어 독서 유형 이름(예: '사유하는 감성 탐험가형')으로 작성하세요.`;

  const response = await callWithRetry((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...(model === GEMINI_MODEL
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            preferredGenres: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '정제된 선호 장르 목록',
            },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '분석에 반영된 핵심 관심 키워드',
            },
            purpose: {
              type: Type.STRING,
              description: '도출된 핵심 독서 목적 요약 (1문장)',
            },
            mood: {
              type: Type.STRING,
              description: '선호하는 주제와 분위기 요약 (1문장)',
            },
            preliminaryTypeName: {
              type: Type.STRING,
              description: '도출된 독서 취향 유형 이름',
            },
            searchKeywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '도서 API 검색에 사용할 한국어 검색 키워드 4~6개',
            },
          },
          required: [
            'preferredGenres',
            'keywords',
            'purpose',
            'mood',
            'preliminaryTypeName',
            'searchKeywords',
          ],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as TasteAnalysisSummary;
  return {
    preferredGenres:
      parsed.preferredGenres?.length > 0 ? parsed.preferredGenres : profile.genres,
    keywords: parsed.keywords?.length > 0 ? parsed.keywords : profile.keywords,
    purpose: parsed.purpose || profile.purpose || '나만의 독서 균형과 새로운 관점 발견',
    mood: parsed.mood || profile.mood || '차분하고 몰입감 있는 문체',
    preliminaryTypeName: parsed.preliminaryTypeName || '균형 잡힌 사색가형',
    searchKeywords:
      parsed.searchKeywords?.length > 0
        ? parsed.searchKeywords
        : [...profile.genres, ...profile.keywords].slice(0, 5),
  };
}

export async function selectAndExplainRecommendations(
  profile: ReadingTasteProfile,
  analysis: TasteAnalysisSummary,
  candidates: BookItem[]
): Promise<{
  books: RecommendedBook[];
  tasteType: TasteTypeResult;
  shortageReason?: string;
}> {
  if (candidates.length === 0) {
    return {
      books: [],
      shortageReason:
        '선택하신 조건에 해당하는 실제 도서 검색 결과를 찾지 못했습니다. 장르나 키워드를 넓혀 다시 시도해 주세요.',
      tasteType: {
        typeName: analysis.preliminaryTypeName || '탐구하는 독서가형',
        tagline: '선택한 키워드를 중심으로 자신만의 독서 세계를 넓혀가는 유형',
        description: `${analysis.purpose}을(를) 중요하게 여기며 ${analysis.mood} 분위기의 책을 선호합니다.`,
        characteristics: ['주제 중심의 깊은 몰입', '취향에 맞춘 선별적 독서', '새로운 시각에 대한 열린 태도'],
        recommendedGenres: analysis.preferredGenres.slice(0, 4),
        recommendedKeywords: analysis.keywords.slice(0, 5),
        readingDirection: '관심 분야의 입문서와 깊이 있는 대표작을 번갈아 읽으며 독서 스펙트럼을 넓혀보세요.',
        matchingBooks: [],
      },
    };
  }

  const ai = getGeminiClient();

  const candidateBriefs = candidates.slice(0, 15).map((b) => ({
    id: b.id,
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    genres: b.genres.slice(0, 3),
    keywords: b.keywords.slice(0, 4),
    description: b.description.slice(0, 120),
  }));

  const targetCount = Math.min(5, candidates.length);

  const prompt = `당신은 Book Balance의 수석 북 큐레이터입니다.
아래 사용자 취향 분석과 [후보 도서 목록]을 비교하여 가장 잘 어울리는 도서 ${targetCount}권을 선정하고 추천 이유와 독서 취향 유형 결과를 작성하세요.

[엄격한 규칙]
- 반드시 아래 [후보 도서 목록]에 있는 "id"만 선택하세요. 목록에 없는 책 제목, 저자, 가격, 별점을 절대로 지어내지 마세요.
- selectedBooks 배열에는 정확히 ${targetCount}개의 서로 다른 후보 id를 넣으세요.
- matchingBookIds에는 후보 목록에서 취향 유형과 잘 맞는 도서 최대 3개의 id를 넣으세요.
- 개인정보(연령, MBTI, 혈액형)가 없더라도 장르, 키워드, 독서 목적, 분위기만을 근거로 풍부하고 설득력 있는 추천 이유를 작성하세요.
- 독서 취향 유형(tasteType)은 심리검사나 성격 진단이 아니라, 사용자의 선택 정보를 바탕으로 독서 선호 경향을 요약한 참고 프로필로 작성하세요.

[사용자 취향]
- 선호 장르: ${profile.genres.join(', ')}
- 관심 키워드: ${profile.keywords.join(', ') || '없음'}
- 독서 목적: ${analysis.purpose}
- 선호 분위기: ${analysis.mood}
- 선택적 정보: ${[profile.ageGroup !== '선택 안 함' ? profile.ageGroup : '', profile.mbti || '', profile.bloodType || ''].filter(Boolean).join(' · ') || '건너뜀'}

[후보 도서 목록]
${JSON.stringify(candidateBriefs, null, 2)}`;

  const response = await callWithRetry((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        ...(model === GEMINI_MODEL
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            selectedBooks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: '후보 도서 목록의 정확한 id' },
                  reason: { type: Type.STRING, description: '이 책을 추천하는 구체적인 이유 (2~3문장)' },
                  relevance: { type: Type.STRING, description: '사용자 취향(장르/키워드/목적/분위기)과의 연관성 설명 (1~2문장)' },
                  matchHighlight: { type: Type.STRING, description: '한 줄 핵심 추천 포인트 (15자~30자)' },
                },
                required: ['id', 'reason', 'relevance', 'matchHighlight'],
              },
            },
            tasteType: {
              type: Type.OBJECT,
              properties: {
                typeName: { type: Type.STRING, description: '독서 취향 유형 이름 (예: 감성 탐험가형, 지식 수집가형)' },
                tagline: { type: Type.STRING, description: '유형을 한 줄로 요약하는 문장' },
                description: { type: Type.STRING, description: '사용자 선택 정보에 기반한 상세 유형 설명 (3~4문장)' },
                characteristics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '선호하는 책의 특징 3~4가지',
                },
                recommendedGenres: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '추천 장르 3~4개',
                },
                recommendedKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '추천 키워드 4~6개',
                },
                readingDirection: { type: Type.STRING, description: '앞으로의 추천 독서 방향 (2~3문장)' },
                matchingBookIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '잘 맞는 도서 3권의 후보 id',
                },
              },
              required: [
                'typeName',
                'tagline',
                'description',
                'characteristics',
                'recommendedGenres',
                'recommendedKeywords',
                'readingDirection',
                'matchingBookIds',
              ],
            },
          },
          required: ['selectedBooks', 'tasteType'],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    selectedBooks?: Array<{
      id: string;
      reason: string;
      relevance: string;
      matchHighlight: string;
    }>;
    tasteType?: {
      typeName: string;
      tagline: string;
      description: string;
      characteristics: string[];
      recommendedGenres: string[];
      recommendedKeywords: string[];
      readingDirection: string;
      matchingBookIds: string[];
    };
  };

  const candidateMap = new Map(candidates.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const groundedBooks: RecommendedBook[] = [];

  for (const picked of parsed.selectedBooks ?? []) {
    const realBook = candidateMap.get(picked.id);
    if (realBook && !seen.has(realBook.id)) {
      seen.add(realBook.id);
      groundedBooks.push({
        ...realBook,
        reason: picked.reason,
        relevance: picked.relevance,
        matchHighlight: picked.matchHighlight,
      });
    }
    if (groundedBooks.length >= 5) break;
  }

  for (const fallback of candidates) {
    if (groundedBooks.length >= targetCount) break;
    if (!seen.has(fallback.id)) {
      seen.add(fallback.id);
      groundedBooks.push({
        ...fallback,
        reason: `선택하신 ${profile.genres.slice(0, 2).join('·')} 장르와 '${analysis.mood}' 분위기에 잘 어우러지는 도서입니다.`,
        relevance: `${fallback.keywords.slice(0, 3).join(', ')} 키워드가 사용자의 관심사와 맞닿아 있습니다.`,
        matchHighlight: `${fallback.genres[0] || '추천'} 분야의 검증된 인기작`,
      });
    }
  }

  const matchingBooks: BookItem[] = [];
  const matchingSeen = new Set<string>();
  for (const mid of parsed.tasteType?.matchingBookIds ?? []) {
    const b = candidateMap.get(mid);
    if (b && !matchingSeen.has(b.id)) {
      matchingSeen.add(b.id);
      matchingBooks.push(b);
    }
    if (matchingBooks.length >= 3) break;
  }
  for (const b of groundedBooks) {
    if (matchingBooks.length >= 3) break;
    if (!matchingSeen.has(b.id)) {
      matchingSeen.add(b.id);
      matchingBooks.push(b);
    }
  }

  const shortageReason =
    groundedBooks.length < 5
      ? `요청 조건에 부합하는 실제 검색 결과가 총 ${groundedBooks.length}권으로, 5권 미만만 확인되어 검색된 실존 도서만 표시했습니다.`
      : undefined;

  return {
    books: groundedBooks,
    shortageReason,
    tasteType: {
      typeName: parsed.tasteType?.typeName || analysis.preliminaryTypeName,
      tagline: parsed.tasteType?.tagline || `${analysis.purpose}에 맞춘 균형 잡힌 독서 여정`,
      description:
        parsed.tasteType?.description ||
        `선택하신 ${profile.genres.join(', ')} 분야와 관심 키워드를 바탕으로 깊이 있는 사유와 실용적 영감을 동시에 추구하는 독서 성향입니다.`,
      characteristics:
        parsed.tasteType?.characteristics?.slice(0, 4) || [
          '핵심 주제와 문맥을 중시하는 읽기',
          '취향과 목적에 맞는 선별적 큐레이션 선호',
          '여운과 통찰을 남기는 작품 선택',
        ],
      recommendedGenres:
        parsed.tasteType?.recommendedGenres?.slice(0, 4) || analysis.preferredGenres.slice(0, 4),
      recommendedKeywords:
        parsed.tasteType?.recommendedKeywords?.slice(0, 6) || analysis.keywords.slice(0, 5),
      readingDirection:
        parsed.tasteType?.readingDirection ||
        '익숙한 선호 장르의 대표작에서 출발해 인접 분야의 에세이나 인문서로 시야를 넓혀가는 구성을 권해드립니다.',
      matchingBooks,
    },
  };
}

export async function identifyBookFromCoverImage(
  base64Data: string,
  mimeType: string
): Promise<{
  title: string;
  author: string;
  isbn: string;
  searchQuery: string;
  summary: string;
}> {
  const ai = getGeminiClient();

  const response = await callWithRetry((model) =>
    ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: '이 이미지 속 책 표지 또는 바코드/ISBN 정보를 읽어 도서 제목, 저자, ISBN(보이는 경우), 검색 키워드, 간단한 시각적 설명을 JSON으로 추출하세요. 책이 보이지 않으면 title을 빈 문자열로 반환하세요.',
          },
        ],
      },
      config: {
        ...(model === GEMINI_MODEL
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
          : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: '인식된 도서 제목' },
            author: { type: Type.STRING, description: '인식된 저자명' },
            isbn: { type: Type.STRING, description: '인식된 ISBN 숫자(없으면 빈 문자열)' },
            searchQuery: { type: Type.STRING, description: '도서 검색에 사용할 핵심 검색어' },
            summary: { type: Type.STRING, description: '인식 결과 요약 설명' },
          },
          required: ['title', 'author', 'isbn', 'searchQuery', 'summary'],
        },
      },
    })
  );

  return JSON.parse((response.text ?? '{}').trim());
}

export async function diagnoseGeminiConnection(): Promise<{
  keyPresent: boolean;
  sourceEnvName: string | null;
  matchedEnvNames: string[];
  configuredModel: string;
  listedModels: string[];
  listError?: string;
  modelProbes: Array<{
    model: string;
    ok: boolean;
    errorCode?: GeminiErrorCode;
    httpStatus?: number;
    upstreamStatus?: string;
    upstreamMessage?: string;
  }>;
  envKeyProbes: Array<{
    envName: string;
    ok: boolean;
    errorCode?: GeminiErrorCode;
    httpStatus?: number;
    upstreamStatus?: string;
    upstreamMessage?: string;
  }>;
}> {
  const { apiKey, sourceEnvName, matchedEnvNames } = resolveGeminiApiKey();
  if (!apiKey) {
    return {
      keyPresent: false,
      sourceEnvName: null,
      matchedEnvNames,
      configuredModel: GEMINI_MODEL,
      listedModels: [],
      listError:
        'GEMINI_API_KEY / MY_GEMINI_API_KEY / Gemini_api_key가 서버 환경 변수에 등록되어 있지 않습니다.',
      modelProbes: [],
      envKeyProbes: [],
    };
  }

  const ai = getGeminiClient();
  const listedModels: string[] = [];
  let listError: string | undefined;

  try {
    const pager = await ai.models.list({ config: { pageSize: 50 } });
    for await (const m of pager) {
      if (m.name) {
        listedModels.push(m.name);
      }
      if (listedModels.length >= 40) break;
    }
  } catch (err) {
    const formatted = formatGeminiError(err);
    listError = `${formatted.code}: ${formatted.upstreamMessage || formatted.message}`;
  }

  const candidateModels = [GEMINI_MODEL, 'gemini-3.1-flash-lite'];
  const modelProbes = [];

  for (const modelName of candidateModels) {
    try {
      const res = await ai.models.generateContent({
        model: modelName,
        contents: 'OK만 출력하세요.',
      });
      modelProbes.push({
        model: modelName,
        ok: Boolean(res.text),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      modelProbes.push({
        model: modelName,
        ok: false,
        errorCode: formatted.code,
        httpStatus: formatted.httpStatus,
        upstreamStatus: formatted.upstreamStatus,
        upstreamMessage: formatted.upstreamMessage,
      });
    }
  }

  const envKeyProbes: Array<{
    envName: string;
    ok: boolean;
    modelUsed?: string;
    errorCode?: GeminiErrorCode;
    httpStatus?: number;
    upstreamStatus?: string;
    upstreamMessage?: string;
  }> = [];
  for (const envName of matchedEnvNames) {
    const keyVal = process.env[envName]?.trim();
    if (!keyVal) continue;
    const probeClient = new GoogleGenAI({
      apiKey: keyVal,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    let keyOk = false;
    let modelUsed: string | undefined;
    let lastFormatted: GeminiServiceError | null = null;
    for (const probeModel of [GEMINI_MODEL, GEMINI_FALLBACK_MODEL]) {
      try {
        const res = await probeClient.models.generateContent({
          model: probeModel,
          contents: 'OK만 출력하세요.',
        });
        if (res.text) {
          keyOk = true;
          modelUsed = probeModel;
          break;
        }
      } catch (err) {
        lastFormatted = formatGeminiError(err);
      }
    }
    if (keyOk) {
      envKeyProbes.push({
        envName,
        ok: true,
        modelUsed,
      });
    } else if (lastFormatted) {
      envKeyProbes.push({
        envName,
        ok: false,
        errorCode: lastFormatted.code,
        httpStatus: lastFormatted.httpStatus,
        upstreamStatus: lastFormatted.upstreamStatus,
        upstreamMessage: lastFormatted.upstreamMessage,
      });
    }
  }

  return {
    keyPresent: true,
    sourceEnvName,
    matchedEnvNames,
    configuredModel: GEMINI_MODEL,
    listedModels,
    listError,
    modelProbes,
    envKeyProbes,
  };
}
