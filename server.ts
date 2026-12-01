import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  fetchBestsellers,
  searchBooksByQuery,
  searchBooksForRecommendation,
} from './server/yes24Service.ts';
import {
  analyzeTasteAndKeywords,
  diagnoseGeminiConnection,
  GEMINI_MODEL,
  GeminiServiceError,
  identifyBookFromCoverImage,
  selectAndExplainRecommendations,
} from './server/geminiService.ts';
import type { ReadingTasteProfile, TasteAnalysisSummary } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '6mb' }));

// Optional CORS allowlist when GitHub Pages frontend points to a separate API server
app.use((req, res, next) => {
  const allowedOriginEnv = process.env.ALLOWED_ORIGIN?.trim();
  const origin = req.headers.origin;
  if (allowedOriginEnv && origin) {
    const allowedList = allowedOriginEnv.split(',').map((o) => o.trim()).filter(Boolean);
    if (allowedList.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

app.get('/api/health', (_req, res) => {
  const yes24KeyRegistered = Boolean(process.env.YES24_API_KEY?.trim());
  const yes24BaseUrl = (
    process.env.YES24_API_BASE_URL?.trim() || 'https://apis.yes24.com/v1'
  ).replace(/\/+$/, '');
  const geminiConfigured = Object.keys(process.env).some((k) => {
    const lower = k.toLowerCase();
    return (
      (lower === 'gemini_api_key' || lower === 'my_gemini_api_key') &&
      Boolean(process.env[k]?.trim())
    );
  });
  res.json({
    ok: true,
    geminiConfigured,
    geminiModel: GEMINI_MODEL,
    yes24KeyRegistered,
    yes24BaseUrlConfigured: true,
    yes24BaseUrl,
    yes24Configured: yes24KeyRegistered,
  });
});

app.get('/api/gemini/diagnose', async (_req, res) => {
  try {
    const report = await diagnoseGeminiConnection();
    res.json(report);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gemini 연결 진단 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/bestsellers', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    const data = await fetchBestsellers(forceRefresh);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : '베스트셀러 조회 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/books/search', async (req, res) => {
  try {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    if (!query.trim()) {
      res.status(400).json({ error: '검색어를 입력해 주세요.' });
      return;
    }
    const result = await searchBooksByQuery(query);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : '도서 검색 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/recommend/step1-analyze', async (req, res) => {
  try {
    const profile = req.body?.preferences as ReadingTasteProfile | undefined;
    if (!profile || !Array.isArray(profile.genres) || profile.genres.length === 0) {
      res.status(400).json({ error: '최소 1개 이상의 선호 장르를 선택해 주세요.' });
      return;
    }
    const analysis = await analyzeTasteAndKeywords(profile);
    res.json({ analysis });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      res.status(err.httpStatus).json({
        error: err.message,
        errorCode: err.code,
        upstreamStatus: err.upstreamStatus,
        upstreamMessage: err.upstreamMessage,
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : 'Gemini AI 취향 분석 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/recommend/step2-match', async (req, res) => {
  try {
    const profile = req.body?.preferences as ReadingTasteProfile | undefined;
    const analysis = req.body?.analysis as TasteAnalysisSummary | undefined;
    const excludeIds = Array.isArray(req.body?.excludeIds)
      ? req.body.excludeIds.map(String)
      : [];

    if (!profile || !analysis) {
      res.status(400).json({ error: '취향 분석 정보가 누락되었습니다.' });
      return;
    }

    const searchRes = await searchBooksForRecommendation(
      analysis.searchKeywords,
      profile.genres,
      excludeIds
    );

    const recommendation = await selectAndExplainRecommendations(
      profile,
      analysis,
      searchRes.books
    );

    res.json({
      books: recommendation.books,
      tasteType: recommendation.tasteType,
      shortageReason: recommendation.shortageReason,
      isSampleCatalog: searchRes.isSampleCatalog,
      catalogNotice: searchRes.notice,
    });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      res.status(err.httpStatus).json({
        error: err.message,
        errorCode: err.code,
        upstreamStatus: err.upstreamStatus,
        upstreamMessage: err.upstreamMessage,
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : '맞춤형 도서 매칭 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/books/scan-cover', async (req, res) => {
  try {
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'image/jpeg';

    if (!imageBase64 || !mimeType.startsWith('image/')) {
      res.status(400).json({ error: '유효한 이미지 데이터를 전달해 주세요.' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const identified = await identifyBookFromCoverImage(cleanBase64, mimeType);
    const searchKey = identified.isbn || identified.searchQuery || identified.title;
    const searchRes = searchKey
      ? await searchBooksByQuery(searchKey)
      : { books: [], isSample: true };

    res.json({
      identified,
      matchedBooks: searchRes.books,
      isSample: searchRes.isSample,
    });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      res.status(err.httpStatus).json({
        error: err.message,
        errorCode: err.code,
        upstreamStatus: err.upstreamStatus,
        upstreamMessage: err.upstreamMessage,
      });
      return;
    }
    const message =
      err instanceof Error ? err.message : '카메라 도서 인식 중 오류가 발생했습니다.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Book Balance server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
