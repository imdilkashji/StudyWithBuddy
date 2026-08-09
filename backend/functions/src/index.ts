/**
 * Cloud Functions (v2) — production-ready
 * Fixes:
 * - `functions.pubsub.schedule is not a function` (older v1 scheduler API is not available in newer runtimes)
 * - `functions.config()` deprecation (Runtime Config will shut down in 2027)
 *
 * Keys are provided via Secrets:
 * - GEMINI_API_KEY
 * - GOOGLE_VISION_API_KEY (optional)
 */
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineSecret } from 'firebase-functions/params';
import * as admin from 'firebase-admin';
import express from 'express';
import cors from 'cors';

admin.initializeApp();

const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');
const GOOGLE_VISION_API_KEY = defineSecret('GOOGLE_VISION_API_KEY');

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '10mb' }));

/** Rate limit map — simple in-memory per IP (use Redis in production scale) */
const rateMap = new Map<string, { count: number; reset: number }>();
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60_000;

function rateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip) ?? { count: 0, reset: now + RATE_WINDOW_MS };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + RATE_WINDOW_MS;
  }
  entry.count++;
  rateMap.set(ip, entry);
  return entry.count <= RATE_LIMIT;
}

async function verifyAuth(req: express.Request): Promise<string | null> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const token = header.split('Bearer ')[1]!;
    const decoded = await admin.auth().verifyIdToken(token);
    return decoded.uid;
  } catch {
    return null;
  }
}

/** Proxy Gemini calls — keeps API key server-side in production */
app.post('/ai/chat', async (req, res): Promise<void> => {
  const ip = req.ip ?? 'unknown';
  if (!rateLimit(ip)) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }

  const uid = await verifyAuth(req);
  if (!uid) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { prompt, systemPrompt } = req.body as { prompt?: string; systemPrompt?: string };
  if (!prompt) {
    res.status(400).json({ error: 'prompt required' });
    return;
  }

  const apiKey = GEMINI_API_KEY.value() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Gemini not configured' });
    return;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      }
    );
    const data = await response.json();

    if (!response.ok) {
      res.status(500).json({
        error: 'Gemini request failed',
        status: response.status,
        details: data,
      });
      return;
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!text) {
      res.status(500).json({
        error: 'Gemini returned empty text',
        details: data,
      });
      return;
    }

    res.json({ text });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** OCR via Google Vision API */
app.post('/ocr', async (req, res): Promise<void> => {
  const ip = req.ip ?? 'unknown';
  if (!rateLimit(ip)) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }

  const { imageBase64 } = req.body as { imageBase64?: string };
  if (!imageBase64) {
    res.status(400).json({ error: 'imageBase64 required' });
    return;
  }

  const visionKey = GOOGLE_VISION_API_KEY.value() || process.env.GOOGLE_VISION_API_KEY;
  if (!visionKey) {
    res.json({
      text: '',
      message: 'Configure GOOGLE_VISION_API_KEY for OCR. Client can paste text meanwhile.',
    });
    return;
  }

  try {
    const response = await fetch(
      `https://vision.googleapis.com/v1/images:annotate?key=${visionKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requests: [
            {
              image: { content: imageBase64 },
              features: [{ type: 'TEXT_DETECTION' }],
            },
          ],
        }),
      }
    );
    const data = await response.json();
    const text =
      data?.responses?.[0]?.fullTextAnnotation?.text ??
      data?.responses?.[0]?.textAnnotations?.[0]?.description ??
      '';
    res.json({ text });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

export const api = onRequest(
  {
    cors: true,
    secrets: [GEMINI_API_KEY, GOOGLE_VISION_API_KEY],
  },
  app
);

/** Scheduled discipline nudge — runs hourly */
export const disciplineCheck = onSchedule('every 60 minutes', async () => {
  const db = admin.firestore();
  const now = new Date();
  const blocks = await db
    .collection('schedules')
    .where('status', '==', 'scheduled')
    .limit(100)
    .get();

  for (const docSnap of blocks.docs) {
    const block = docSnap.data() as any;
    const [y, m, d] = (block.date as string).split('-').map(Number);
    const [hh, mm] = (block.startTime as string).split(':').map(Number);
    const start = new Date(y!, m! - 1, d!, hh!, mm!);
    const diff = (now.getTime() - start.getTime()) / 60000;
    if (diff > 15 && diff < 20) {
      await db.collection('notifications').add({
        userId: block.userId,
        type: 'missed_session',
        blockId: docSnap.id,
        message: `Missed "${block.title}" — streak at risk!`,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }
  }
});
