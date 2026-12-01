import type {
  BestsellersResponse,
  BookItem,
  BookSearchResponse,
  ReadingTasteProfile,
  RecommendedBook,
  TasteAnalysisSummary,
  TasteTypeResult,
} from '../types.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function assetUrl(relativePath: string): string {
  const cleanRelative = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  if (base === './' || base === '.') {
    return `./${cleanRelative}`;
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${cleanRelative}`;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new Error(
      '서버와 통신할 수 없습니다. GitHub Pages 정적 배포 환경이라면 별도 API 서버 주소(VITE_API_BASE_URL)를 연결해 주세요.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'API 서버 응답 형식이 올바르지 않습니다. 정적 호스팅 환경에서는 별도 백엔드 서버 연결이 필요합니다.'
    );
  }

  const data = await response.json();
  if (!response.ok) {
    const err = new Error(
      data?.error || `요청 처리 중 오류가 발생했습니다. (${response.status})`
    ) as Error & {
      errorCode?: string;
      httpStatus?: number;
      upstreamStatus?: string;
    };
    err.errorCode = typeof data?.errorCode === 'string' ? data.errorCode : undefined;
    err.httpStatus = response.status;
    err.upstreamStatus =
      typeof data?.upstreamStatus === 'string' ? data.upstreamStatus : undefined;
    throw err;
  }
  return data as T;
}

export async function checkBackendHealth(): Promise<{
  ok: boolean;
  geminiConfigured: boolean;
  geminiModel?: string;
  yes24KeyRegistered?: boolean;
  yes24BaseUrlConfigured?: boolean;
  yes24BaseUrl?: string;
  yes24Configured: boolean;
}> {
  return apiFetch('/api/health');
}

export async function fetchBestsellers(refresh = false): Promise<BestsellersResponse> {
  const query = refresh ? '?refresh=true' : '';
  return apiFetch<BestsellersResponse>(`/api/bestsellers${query}`);
}

export async function searchBooks(query: string): Promise<BookSearchResponse> {
  return apiFetch<BookSearchResponse>(`/api/books/search?q=${encodeURIComponent(query)}`);
}

export async function analyzeTasteStep1(
  preferences: ReadingTasteProfile
): Promise<{ analysis: TasteAnalysisSummary }> {
  return apiFetch('/api/recommend/step1-analyze', {
    method: 'POST',
    body: JSON.stringify({ preferences }),
  });
}

export async function matchRecommendationsStep2(
  preferences: ReadingTasteProfile,
  analysis: TasteAnalysisSummary,
  excludeIds: string[] = []
): Promise<{
  books: RecommendedBook[];
  tasteType: TasteTypeResult;
  shortageReason?: string;
  isSampleCatalog: boolean;
  catalogNotice?: string;
}> {
  return apiFetch('/api/recommend/step2-match', {
    method: 'POST',
    body: JSON.stringify({ preferences, analysis, excludeIds }),
  });
}

export async function scanBookCover(
  imageBase64: string,
  mimeType: string
): Promise<{
  identified: {
    title: string;
    author: string;
    isbn: string;
    searchQuery: string;
    summary: string;
  };
  matchedBooks: BookItem[];
  isSample: boolean;
}> {
  return apiFetch('/api/books/scan-cover', {
    method: 'POST',
    body: JSON.stringify({ imageBase64, mimeType }),
  });
}
