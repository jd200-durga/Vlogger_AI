import { createReadStream, existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { searchLongFormVideos } from './youtube.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.resolve(__dirname, '..', 'public');

async function loadDotEnv() {
  const envPath = path.resolve(__dirname, '..', '.env');

  if (!existsSync(envPath)) {
    return;
  }

  const lines = (await readFile(envPath, 'utf8')).split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
      continue;
    }
    const [key, ...valueParts] = trimmed.split('=');
    if (!process.env[key]) {
      process.env[key] = valueParts.join('=').replace(/^['"]|['"]$/g, '');
    }
  }
}

await loadDotEnv();
const port = Number(process.env.PORT || 4000);

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': process.env.CLIENT_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  response.end(JSON.stringify(payload));
}

function sendStatic(request, response) {
  const requestedPath = decodeURIComponent(new URL(request.url, `http://${request.headers.host}`).pathname);
  const safePath = path.normalize(requestedPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(publicPath, safePath === '/' ? 'index.html' : safePath);
  const resolvedPath = existsSync(filePath) ? filePath : path.join(publicPath, 'index.html');
  const extension = path.extname(resolvedPath);

  response.writeHead(200, {
    'Content-Type': contentTypes[extension] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' https: data:; frame-src https://www.youtube.com https://www.youtube-nocookie.com; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'",
  });
  createReadStream(resolvedPath).pipe(response);
}

async function handleApi(request, response, url) {
  if (request.method === 'OPTIONS') {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method !== 'GET') {
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  if (url.pathname === '/api/health') {
    sendJson(response, 200, {
      status: 'ok',
      service: 'VLOGGER_AI API',
      youtubeConfigured: Boolean(process.env.YOUTUBE_API_KEY),
    });
    return;
  }

  if (url.pathname === '/api/videos/search') {
    const result = await searchLongFormVideos({
      query: url.searchParams.get('q') || '',
      maxResults: Number(url.searchParams.get('maxResults') || 12),
      apiKey: process.env.YOUTUBE_API_KEY,
    });
    sendJson(response, 200, { query: url.searchParams.get('q') || '', ...result });
    return;
  }

  sendJson(response, 404, { error: 'API route not found' });
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (url.pathname.startsWith('/api/')) {
      await handleApi(request, response, url);
      return;
    }

    sendStatic(request, response);
  } catch (error) {
    sendJson(response, error.status || 500, {
      error: error.status ? error.message : 'Internal server error',
      details: process.env.NODE_ENV === 'production' ? undefined : error.message,
    });
  }
});

if (process.env.NODE_ENV !== 'test') {
  server.listen(port, () => {
    console.log(`VLOGGER_AI running on http://localhost:${port}`);
  });
}

export { server };
