import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { RECIPES_DB } from './recipes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_HTML_PATH = path.resolve(__dirname, '../public/index.html');
const CATALOG_PATH = path.resolve(__dirname, '../data/catalog.json');

interface CatalogEntry {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  category: string;
  totalMinutes: number;
  hasFullRecipe?: boolean;
}

let CATALOG_CACHE: CatalogEntry[] = [];
try {
  if (fs.existsSync(CATALOG_PATH)) {
    CATALOG_CACHE = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf-8'));
    console.log(`[카탈로그 로드] 총 ${CATALOG_CACHE.length}개 요리 준비 완료`);
  }
} catch {
  CATALOG_CACHE = [];
}

/**
 * 엄마의 요리 — LiveKit 세션 토큰 발급 & 요리 토큰(수익화) 관리 서버
 * - iPhone 앱은 Gemini API 키를 갖지 않고, 이 서버에서 1회용 LiveKit Room 토큰만 받아 입장합니다.
 * - 추후 Supabase(유저 잔액 DB) + Apple IAP 결제 영수증 검증과 바로 연결되는 구조입니다.
 */

const PORT = Number(process.env.PORT || 8787);
const LIVEKIT_URL = process.env.LIVEKIT_URL || '';
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY || '';
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET || '';

// MVP 메모리 기반 유저 요리 토큰 잔액 (1토큰 = 약 1분 음성 대화 기준, 신규 가입 30토큰 무료 제공)
const userTokenBalances = new Map<string, number>();
const DEFAULT_FREE_TOKENS = 30;

function getBalance(userId: string): number {
  if (!userTokenBalances.has(userId)) {
    userTokenBalances.set(userId, DEFAULT_FREE_TOKENS);
  }
  return userTokenBalances.get(userId)!;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(body));
}

async function readBody(req: http.IncomingMessage): Promise<any> {
  return await new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    try {
      const html = fs.readFileSync(PUBLIC_HTML_PATH, 'utf-8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch {
      sendJson(res, 500, { error: 'index.html을 찾을 수 없습니다.' });
    }
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/recipes') {
    sendJson(res, 200, Object.values(RECIPES_DB));
    return;
  }

  // 4,892개 요리 카탈로그 초고속 검색 & 카테고리 필터 & 페이지네이션
  if (req.method === 'GET' && url.pathname === '/api/catalog') {
    const category = url.searchParams.get('category') || '전체';
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page') || 1));
    const limit = Math.min(60, Math.max(10, Number(url.searchParams.get('limit') || 24)));

    const filtered = CATALOG_CACHE.filter((item) => {
      const catOk = category === '전체' || item.category === category;
      const qOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && qOk;
    });

    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);
    sendJson(res, 200, {
      totalAll: CATALOG_CACHE.length,
      totalMatched: filtered.length,
      page,
      hasMore: start + limit < filtered.length,
      items,
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, {
      ok: true,
      livekitConfigured: Boolean(LIVEKIT_URL && LIVEKIT_API_KEY && LIVEKIT_API_SECRET),
    });
    return;
  }

  // 유저 잔여 요리 토큰 조회
  if (req.method === 'GET' && url.pathname.startsWith('/api/tokens/')) {
    const userId = decodeURIComponent(url.pathname.replace('/api/tokens/', '')) || 'guest';
    sendJson(res, 200, { userId, balance: getBalance(userId) });
    return;
  }

  // LiveKit 요리 세션 시작 & 1회용 토큰 발급
  if (req.method === 'POST' && url.pathname === '/api/session') {
    if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
      sendJson(res, 500, {
        error: '서버에 LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET가 설정되지 않았습니다.',
      });
      return;
    }

    try {
      const body = await readBody(req);
      const userId = String(body.userId || 'guest');
      const recipeId = String(body.recipeId || 'kimchi-jjigae');
      const customDishTitle = body.customDishTitle ? String(body.customDishTitle).trim() : '';
      const customDishCategory = body.customDishCategory ? String(body.customDishCategory).trim() : '';
      const missingIngredients: string[] = Array.isArray(body.missingIngredients)
        ? body.missingIngredients
        : [];
      const servings = Number(body.servings || 2);
      const tone = body.tone === 'polite' ? 'polite' : 'casual';
      const callName = body.callName ? String(body.callName).trim() : '';
      const dislikedIngredients: string[] = Array.isArray(body.dislikedIngredients)
        ? body.dislikedIngredients
        : [];
      const resumeFromStep =
        typeof body.resumeFromStep === 'number' && body.resumeFromStep > 0
          ? Math.floor(body.resumeFromStep)
          : 0;
      const resumeSummary = body.resumeSummary ? String(body.resumeSummary).trim() : '';

      const balance = getBalance(userId);
      if (balance <= 0) {
        sendJson(res, 402, {
          error: '완두콩이 다 떨어졌어요. 완두콩을 채워주세요!',
          balance: 0,
        });
        return;
      }

      const roomName = `cooking-${recipeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}-${Date.now()}`;
      const roomMetadata = JSON.stringify({
        userId,
        recipeId,
        customDishTitle,
        customDishCategory,
        missingIngredients,
        servings,
        tone,
        callName,
        dislikedIngredients,
        resumeFromStep,
        resumeSummary,
      });

      const httpUrl = LIVEKIT_URL.replace(/^wss:\/\//, 'https://').replace(/^ws:\/\//, 'http://');
      const roomService = new RoomServiceClient(httpUrl, LIVEKIT_API_KEY, LIVEKIT_API_SECRET);
      await roomService.createRoom({
        name: roomName,
        metadata: roomMetadata,
        emptyTimeout: 300,
        maxParticipants: 2,
      });

      const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
        identity: userId,
        name: '요리하는 나',
        ttl: '45m',
      });
      at.addGrant({
        roomJoin: true,
        room: roomName,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      });

      const token = await at.toJwt();
      sendJson(res, 200, {
        livekitUrl: LIVEKIT_URL,
        roomName,
        token,
        balance,
      });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || '세션 생성 실패' });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not Found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[엄마의 요리 Token Server] http://0.0.0.0:${PORT} 실행 중`);
});
