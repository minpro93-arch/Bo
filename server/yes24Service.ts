import { SAMPLE_BOOK_CATALOG } from './bookCatalog.ts';
import type { BestsellersResponse, BookItem, BookSearchResponse } from '../src/types.ts';

const DEFAULT_YES24_API_BASE_URL = 'https://apis.yes24.com/v1';

interface CachedBestsellers {
  data: BestsellersResponse;
  expiresAt: number;
}

interface Yes24CallResult {
  books: BookItem[] | null;
  yes24KeyRegistered: boolean;
  yes24BaseUrlConfigured: boolean;
  apiBaseUrl: string;
  apiTimestamp?: string;
  apiError?: string;
}

let bestsellersCache: CachedBestsellers | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function getYes24BaseUrl(): string {
  const custom = process.env.YES24_API_BASE_URL?.trim();
  return (custom || DEFAULT_YES24_API_BASE_URL).replace(/\/+$/, '');
}

function formatKoreaTimestamp(dateInput?: string | Date): string {
  const date =
    dateInput instanceof Date
      ? dateInput
      : dateInput
        ? new Date(dateInput)
        : new Date();
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  return safeDate.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function parseToc(rawToc: unknown): string[] {
  if (Array.isArray(rawToc)) {
    const cleaned = rawToc.map((line) => String(line).trim()).filter(Boolean);
    if (cleaned.length > 0) return cleaned.slice(0, 12);
  }
  if (typeof rawToc === 'string' && rawToc.trim()) {
    const lines = rawToc
      .split(/\r?\n|<br\s*\/?>/i)
      .map((line) => line.replace(/<[^>]+>/g, '').trim())
      .filter(Boolean);
    if (lines.length > 0) return lines.slice(0, 12);
  }
  return ['도서 상세 목차는 YES24 상품 페이지에서 확인하실 수 있습니다.'];
}

function normalizeYes24Items(rawItems: any[], fetchedAt: string): BookItem[] {
  return rawItems.slice(0, 20).map((item, idx) => {
    const itemId = String(item.itemId || item.goodsNo || item.id || '').trim();
    const title = String(item.title || item.goodsNm || item.bookName || '제목 정보 없음').trim();
    const author = String(item.author || item.authNm || item.writer || '저자 정보 없음').trim();
    const publisher = String(item.publisher || item.pubNm || '출판사 정보 없음').trim();
    const isbn = String(
      item.isbn13 || item.isbn || item.isbn10 || (itemId ? `yes24-${itemId}` : `yes24-${idx + 1}`)
    ).trim();
    const price = Number(item.salePrice ?? item.price ?? item.salePrc ?? item.shopPrice ?? 0);
    const originalPrice = Number(
      item.shopPrice ?? item.listPrice ?? item.originalPrice ?? item.prce ?? price
    );
    const ratingRaw = Number(item.rating ?? item.reviewPoint ?? item.reviewScore ?? 0);
    const rating = Number.isFinite(ratingRaw) && ratingRaw > 0 ? Math.min(10, Math.max(0, ratingRaw)) : 0;
    const coverUrl =
      String(item.cover || item.coverUrl || item.imgUrl || item.imageUrl || '').trim() ||
      (/^\d+$/.test(itemId) ? `https://image.yes24.com/goods/${itemId}/L` : '');
    const yes24Url =
      String(item.link || item.yes24Url || item.goodsUrl || '').trim() ||
      (itemId
        ? `https://www.yes24.com/Product/Goods/${encodeURIComponent(itemId)}`
        : `https://www.yes24.com/Product/Search?domain=BOOK&query=${encodeURIComponent(title)}`);

    const contentDetail =
      item.contentDetail && typeof item.contentDetail === 'object' ? item.contentDetail : {};
    const rawDescription =
      contentDetail.bookIntroduction ||
      contentDetail.introduction ||
      item.description ||
      item.intro ||
      `${title} — ${author} 저 (${publisher})`;
    const cleanDescription = String(rawDescription).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    const rawPubDate = String(item.publishDate || item.pubDate || item.issueDate || '').trim();
    const formattedPubDate = /^\d{8}$/.test(rawPubDate)
      ? `${rawPubDate.slice(0, 4)}-${rawPubDate.slice(4, 6)}-${rawPubDate.slice(6, 8)}`
      : rawPubDate.slice(0, 10);
    const pubDate = formattedPubDate || '출간일 정보 없음';

    const categoryLabel = String(
      item.goodsSortNm || item.categoryName || item.goodsType || item.genre || '국내도서'
    ).trim();

    return {
      id: itemId ? `yes24-${itemId}` : `yes24-${idx + 1}`,
      isbn,
      title,
      author,
      publisher,
      price: Number.isFinite(price) && price > 0 ? price : 0,
      originalPrice: Number.isFinite(originalPrice) && originalPrice > 0 ? originalPrice : price,
      rating,
      pubDate,
      coverUrl,
      coverTone: (['sage', 'walnut', 'cream', 'ochre', 'slate', 'moss'] as const)[idx % 6],
      description: cleanDescription,
      toc: parseToc(contentDetail.tableOfContents || item.toc),
      yes24Url,
      genres: Array.isArray(item.genres)
        ? item.genres.map(String)
        : [categoryLabel].filter(Boolean),
      keywords: Array.isArray(item.keywords) ? item.keywords.map(String) : [title, author],
      moodTags: ['실시간 도서'],
      rank: Number(item.sortOrder || item.rank || idx + 1),
      rankUpdatedAt: fetchedAt,
      isSample: false,
    };
  });
}

async function fetchYes24Endpoint(url: string, apiKey: string, signal: AbortSignal): Promise<{
  ok: boolean;
  status: number;
  json: any;
  errorMessage?: string;
}> {
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'X-Api-Key': apiKey,
      Accept: 'application/json',
    },
    signal,
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok || json?.success === false) {
    const codePart = json?.errorCode ? ` · ${json.errorCode}` : '';
    const detailPart = json?.message ? `: ${json.message}` : '';
    return {
      ok: false,
      status: res.status,
      json,
      errorMessage: `YES24 API 호출 실패 (HTTP ${res.status}${codePart})${detailPart}`,
    };
  }

  return { ok: true, status: res.status, json };
}

async function callYes24DevelopersApi(
  endpointType: 'bestseller' | 'search',
  query?: string
): Promise<Yes24CallResult> {
  const apiKey = process.env.YES24_API_KEY?.trim();
  const baseUrl = getYes24BaseUrl();
  const yes24KeyRegistered = Boolean(apiKey);
  const yes24BaseUrlConfigured = true;

  if (!apiKey) {
    return {
      books: null,
      yes24KeyRegistered: false,
      yes24BaseUrlConfigured,
      apiBaseUrl: baseUrl,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    let targetUrls: string[] = [];

    if (endpointType === 'bestseller') {
      const realtimeUrl = new URL(`${baseUrl}/category/bestsellerRealtime`);
      realtimeUrl.searchParams.set('categoryId', '001');
      realtimeUrl.searchParams.set('page', '1');
      realtimeUrl.searchParams.set('pageSize', '10');
      realtimeUrl.searchParams.set('detail', 'Y');

      const generalUrl = new URL(`${baseUrl}/category/bestseller`);
      generalUrl.searchParams.set('categoryId', '001');
      generalUrl.searchParams.set('page', '1');
      generalUrl.searchParams.set('pageSize', '10');
      generalUrl.searchParams.set('detail', 'Y');

      targetUrls = [realtimeUrl.toString(), generalUrl.toString()];
    } else {
      const searchUrl = new URL(`${baseUrl}/goods/itemList`);
      searchUrl.searchParams.set('query', query || '');
      searchUrl.searchParams.set('category', 'BOOK');
      searchUrl.searchParams.set('page', '1');
      searchUrl.searchParams.set('pageSize', '20');
      searchUrl.searchParams.set('detail', 'Y');
      targetUrls = [searchUrl.toString()];
    }

    let lastError = '';
    for (let i = 0; i < targetUrls.length; i += 1) {
      const result = await fetchYes24Endpoint(targetUrls[i], apiKey, controller.signal);
      if (!result.ok) {
        lastError = result.errorMessage || `YES24 API 호출 실패 (HTTP ${result.status})`;
        // If bestsellerRealtime returns 404/400, try /category/bestseller next; if 401/403 auth failure, stop immediately
        if (result.status === 401 || result.status === 403 || i === targetUrls.length - 1) {
          console.warn(`[YES24 API] ${lastError}`);
          return {
            books: null,
            yes24KeyRegistered: true,
            yes24BaseUrlConfigured,
            apiBaseUrl: baseUrl,
            apiError: lastError,
          };
        }
        continue;
      }

      const json = result.json;
      const rawList = Array.isArray(json?.data?.items)
        ? json.data.items
        : Array.isArray(json?.items)
          ? json.items
          : Array.isArray(json?.books)
            ? json.books
            : Array.isArray(json?.data)
              ? json.data
              : Array.isArray(json)
                ? json
                : null;

      if (!rawList || rawList.length === 0) {
        return {
          books: null,
          yes24KeyRegistered: true,
          yes24BaseUrlConfigured,
          apiBaseUrl: baseUrl,
          apiError: `YES24 API 응답(${endpointType})에 도서 목록이 비어 있습니다.`,
        };
      }

      const apiTimestamp = formatKoreaTimestamp(json?.data?.meta?.pubDate);
      return {
        books: normalizeYes24Items(rawList, apiTimestamp),
        yes24KeyRegistered: true,
        yes24BaseUrlConfigured,
        apiBaseUrl: baseUrl,
        apiTimestamp,
      };
    }

    return {
      books: null,
      yes24KeyRegistered: true,
      yes24BaseUrlConfigured,
      apiBaseUrl: baseUrl,
      apiError: lastError || 'YES24 API 호출에 실패했습니다.',
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    const apiError = isAbort
      ? `YES24 API 응답 시간 초과 (8초 · ${endpointType})`
      : `YES24 API 연결 오류 (${err instanceof Error ? err.message : '알 수 없는 오류'})`;
    console.warn('[YES24 API] Connection failed, falling back to sample catalog:', apiError);
    return {
      books: null,
      yes24KeyRegistered: true,
      yes24BaseUrlConfigured,
      apiBaseUrl: baseUrl,
      apiError,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchBestsellers(forceRefresh = false): Promise<BestsellersResponse> {
  const now = Date.now();
  if (!forceRefresh && bestsellersCache && bestsellersCache.expiresAt > now) {
    return bestsellersCache.data;
  }

  const liveResult = await callYes24DevelopersApi('bestseller');
  const fetchedAt = liveResult.apiTimestamp || formatKoreaTimestamp();

  if (liveResult.books && liveResult.books.length > 0) {
    const response: BestsellersResponse = {
      books: liveResult.books.slice(0, 10),
      fetchedAt,
      isSample: false,
      dataSource: 'yes24',
      yes24KeyRegistered: liveResult.yes24KeyRegistered,
      yes24BaseUrlConfigured: liveResult.yes24BaseUrlConfigured,
    };
    bestsellersCache = { data: response, expiresAt: now + CACHE_TTL_MS };
    return response;
  }

  const sampleBestsellers = SAMPLE_BOOK_CATALOG.filter((b) => typeof b.rank === 'number')
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
    .slice(0, 10)
    .map((book) => ({
      ...book,
      rankUpdatedAt: fetchedAt,
      isSample: true,
    }));

  const notice = !liveResult.yes24KeyRegistered
    ? `서버 Secret에 YES24_API_KEY가 등록되어 있지 않아 샘플 베스트셀러 데이터를 표시하고 있습니다. AI Studio Settings > Secrets에 YES24_API_KEY를 등록하면 YES24 공식 Open API(${liveResult.apiBaseUrl})로 실시간 전환됩니다.`
    : `YES24 공식 Open API(${liveResult.apiBaseUrl}) 호출에 실패하여 샘플 베스트셀러 데이터로 대체 표시 중입니다.`;

  const fallbackResponse: BestsellersResponse = {
    books: sampleBestsellers,
    fetchedAt,
    isSample: true,
    dataSource: 'sample',
    yes24KeyRegistered: liveResult.yes24KeyRegistered,
    yes24BaseUrlConfigured: liveResult.yes24BaseUrlConfigured,
    notice,
    apiError: liveResult.apiError,
  };

  if (!liveResult.apiError) {
    bestsellersCache = { data: fallbackResponse, expiresAt: now + 60 * 1000 };
  }
  return fallbackResponse;
}

export async function searchBooksForRecommendation(
  searchKeywords: string[],
  genres: string[],
  excludeIds: string[] = []
): Promise<{
  books: BookItem[];
  isSampleCatalog: boolean;
  notice?: string;
}> {
  const excludeSet = new Set(excludeIds);
  const queries = Array.from(
    new Set([
      ...searchKeywords.slice(0, 3).map((k) => k.trim()),
      ...genres.slice(0, 2).map((g) => g.trim()),
    ])
  ).filter(Boolean);

  if (process.env.YES24_API_KEY?.trim() && queries.length > 0) {
    const merged = new Map<string, BookItem>();
    let hadApiError = false;
    let lastApiError = '';

    for (const q of queries.slice(0, 5)) {
      const liveRes = await callYes24DevelopersApi('search', q);
      if (liveRes.apiError && !liveRes.apiError.includes('비어 있습니다')) {
        hadApiError = true;
        lastApiError = liveRes.apiError;
      }
      if (liveRes.books && liveRes.books.length > 0) {
        for (const book of liveRes.books) {
          if (!excludeSet.has(book.id) && !merged.has(book.id)) {
            merged.set(book.id, book);
          }
        }
      }
      if (merged.size >= 12) break;
    }

    if (merged.size > 0) {
      return {
        books: Array.from(merged.values()).slice(0, 16),
        isSampleCatalog: false,
      };
    }

    if (!hadApiError) {
      return {
        books: [],
        isSampleCatalog: false,
        notice: 'YES24 실시간 도서 검색에서 요청 조건에 일치하는 도서를 찾지 못했습니다.',
      };
    }

    // Only if live API actually failed with an error, fall back to sample catalog with explicit notice
    return {
      books: SAMPLE_BOOK_CATALOG.filter((b) => !excludeSet.has(b.id))
        .slice(0, 10)
        .map((b) => ({ ...b, isSample: true })),
      isSampleCatalog: true,
      notice: `${lastApiError} — 일시적으로 샘플 도서 카탈로그에서 추천 후보를 조회했습니다.`,
    };
  }

  const lowerTokens = [...searchKeywords, ...genres]
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const scored = SAMPLE_BOOK_CATALOG.filter((b) => !excludeSet.has(b.id)).map((book) => {
    let score = 0;
    const genreSet = new Set(book.genres.map((g) => g.toLowerCase()));
    const haystack = [
      book.title,
      book.author,
      book.description,
      ...book.genres,
      ...book.keywords,
      ...book.moodTags,
    ]
      .join(' ')
      .toLowerCase();

    for (const g of genres) {
      if (genreSet.has(g.toLowerCase())) {
        score += 5;
      }
    }
    for (const token of lowerTokens) {
      if (haystack.includes(token)) {
        score += 2;
      }
    }
    return { book, score };
  });

  scored.sort((a, b) => b.score - a.score || b.book.rating - a.book.rating);

  const positiveMatches = scored.filter((item) => item.score > 0).map((item) => item.book);
  const candidates =
    positiveMatches.length >= 5
      ? positiveMatches.slice(0, 14)
      : scored.slice(0, 12).map((item) => item.book);

  return {
    books: candidates.map((b) => ({ ...b, isSample: true })),
    isSampleCatalog: true,
    notice:
      'YES24 Developers API가 연결되지 않아 검증된 샘플 도서 카탈로그 내에서 실제 존재하는 도서만을 대조해 추천했습니다.',
  };
}

export async function searchBooksByQuery(query: string): Promise<BookSearchResponse> {
  const q = query.trim();
  const fetchedAtDefault = formatKoreaTimestamp();
  const yes24KeyRegistered = Boolean(process.env.YES24_API_KEY?.trim());

  if (!q) {
    return {
      books: [],
      fetchedAt: fetchedAtDefault,
      isSample: true,
      dataSource: 'sample',
      yes24KeyRegistered,
      yes24BaseUrlConfigured: true,
    };
  }

  const liveRes = await callYes24DevelopersApi('search', q);
  const fetchedAt = liveRes.apiTimestamp || fetchedAtDefault;
  if (liveRes.books && liveRes.books.length > 0) {
    return {
      books: liveRes.books,
      fetchedAt,
      isSample: false,
      dataSource: 'yes24',
      yes24KeyRegistered: liveRes.yes24KeyRegistered,
      yes24BaseUrlConfigured: liveRes.yes24BaseUrlConfigured,
    };
  }

  const lower = q.toLowerCase();
  const matched = SAMPLE_BOOK_CATALOG.filter((b) => {
    const target = `${b.title} ${b.author} ${b.isbn} ${b.publisher} ${b.genres.join(' ')} ${b.keywords.join(' ')}`.toLowerCase();
    return target.includes(lower);
  });

  const notice = !liveRes.yes24KeyRegistered
    ? `YES24_API_KEY 미등록 상태로 샘플 도서 카탈로그에서 검색했습니다. (${liveRes.apiBaseUrl})`
    : `YES24 실시간 검색 API(${liveRes.apiBaseUrl}) 호출 실패로 샘플 도서 카탈로그 검색 결과를 표시합니다.`;

  return {
    books: matched.map((b) => ({ ...b, isSample: true })),
    fetchedAt,
    isSample: true,
    dataSource: 'sample',
    yes24KeyRegistered: liveRes.yes24KeyRegistered,
    yes24BaseUrlConfigured: liveRes.yes24BaseUrlConfigured,
    notice,
    apiError: liveRes.apiError,
  };
}
