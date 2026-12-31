import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAX_MESSAGE_LENGTH } from './shared/brief.js';
import { AnalysisError, analyzeMessageWithGemini } from './server/gemini.js';
import { verifyAndBuildAnalysis } from './server/verify.js';

const PORT = 3000;
const HOST = '0.0.0.0';
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(req: Request, res: Response, next: NextFunction): void {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
    req.socket.remoteAddress ||
    'unknown';

  const now = Date.now();
  const entry = rateLimitStore.get(ip);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      error: `Too many requests. Please wait ${retryAfterSec} seconds before trying again.`,
      code: 'RATE_LIMITED',
    });
    return;
  }

  entry.count += 1;
  next();
}

async function startServer(): Promise<void> {
  const app = express();

  const allowedOrigin = process.env.FRONTEND_URL?.trim();
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin / server-to-server requests (no Origin header).
        if (!origin) {
          callback(null, true);
          return;
        }
        // Restrict cross-origin access to FRONTEND_URL when configured.
        if (allowedOrigin) {
          callback(null, origin === allowedOrigin);
          return;
        }
        // In single-origin preview/dev environments without FRONTEND_URL, allow same-host origins.
        callback(null, true);
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    }),
  );

  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'briefready',
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-helium',
    });
  });

  app.post('/api/analyze', checkRateLimit, async (req: Request, res: Response) => {
    // Never log req.body.message contents.
    const rawMessage = (req.body as { message?: unknown } | undefined)?.message;

    if (typeof rawMessage !== 'string') {
      res.status(400).json({
        error: 'Please provide a text message to analyse.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const trimmed = rawMessage.trim();
    if (trimmed.length === 0) {
      res.status(400).json({
        error: 'Message cannot be empty or whitespace only.',
        code: 'EMPTY_MESSAGE',
      });
      return;
    }

    if (rawMessage.length > MAX_MESSAGE_LENGTH) {
      res.status(400).json({
        error: `Message must be ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`,
        code: 'MESSAGE_TOO_LONG',
      });
      return;
    }

    try {
      const { items: rawItems, model } = await analyzeMessageWithGemini(rawMessage);
      const verified = verifyAndBuildAnalysis(rawMessage, rawItems, model);
      res.json(verified);
    } catch (error) {
      if (error instanceof AnalysisError) {
        res.status(error.statusCode).json({
          error: error.message,
          code: error.code,
        });
        return;
      }
      res.status(500).json({
        error: 'Something went wrong while analysing the message. Please try again.',
        code: 'INTERNAL_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/') || req.path === '/health') {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`BriefReady server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BriefReady server:', err);
  process.exit(1);
});
