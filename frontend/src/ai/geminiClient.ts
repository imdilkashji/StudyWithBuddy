import { doc, getDoc } from 'firebase/firestore';
import { db, isFirebaseReady } from '../lib/firebase';
import { config } from '../constants/config';
import { buildBuddySystemPrompt } from './prompts';
import type { BuddyPersonality } from '../types';
import { auth } from '../lib/firebase';
import { useSettingsStore } from '../stores/settingsStore';

const GEMINI_2_5_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const GEMINI_FLASH_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent';
const GEMINI_MODELS_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface GeminiAttachment {
  mimeType: string;
  data: string; // Base64 encoded file data
}

let cachedFirestoreApiKey: string | null = null;

export async function fetchRemoteGeminiKey(): Promise<string | null> {
  if (!isFirebaseReady) return null;
  if (cachedFirestoreApiKey) return cachedFirestoreApiKey;
  try {
    const snap = await getDoc(doc(db, 'config', 'app_settings'));
    if (snap.exists()) {
      const data = snap.data();
      if (data.geminiApiKey) {
        cachedFirestoreApiKey = data.geminiApiKey;
        return cachedFirestoreApiKey;
      }
    }
  } catch (e) {
    console.warn('Failed to fetch remote Gemini key from Firestore:', e);
  }
  return null;
}

export async function resolveGeminiApiKey(): Promise<string> {
  const settings = useSettingsStore.getState();
  if (!settings.hydrated) {
    await settings.hydrate();
  }
  const userKey = useSettingsStore.getState().geminiApiKey?.trim();
  if (userKey) return userKey;

  const remoteKey = await fetchRemoteGeminiKey();
  return remoteKey || config.geminiApiKey || '';
}

export async function testGeminiApiKey(
  candidateKey: string
): Promise<{ valid: boolean; message: string }> {
  const key = candidateKey.trim();
  if (!key) {
    return { valid: false, message: 'Please paste your Gemini API key first.' };
  }
  if (!key.startsWith('AIza') || key.length < 25) {
    return {
      valid: false,
      message: 'That does not look like a valid Google Gemini API key (usually starts with "AIza").',
    };
  }

  try {
    const res = await fetch(`${GEMINI_MODELS_URL}?key=${encodeURIComponent(key)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      return { valid: true, message: 'Gemini API key verified and ready!' };
    }
    const errText = await res.text();
    if (res.status === 400 || res.status === 403) {
      return { valid: false, message: 'Invalid or restricted Gemini API key. Check Google AI Studio and try again.' };
    }
    return { valid: false, message: `Gemini responded with status ${res.status}: ${errText.slice(0, 120)}` };
  } catch {
    return {
      valid: false,
      message: 'Network error while verifying key. You can still save it offline if your key is correct.',
    };
  }
}

async function executeGeminiRequest(
  url: string,
  userPrompt: string,
  systemInstruction: string,
  options?: {
    temperature?: number;
    maxTokens?: number;
    attachments?: GeminiAttachment[];
    responseMimeType?: string;
  }
): Promise<string> {
  const apiKey = await resolveGeminiApiKey();

  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Add your personal key in API Setup or Edit Profile.');
  }

  const parts: any[] = [];
  if (options?.attachments && options.attachments.length > 0) {
    options.attachments.forEach((att) => {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data,
        },
      });
    });
  }
  parts.push({ text: userPrompt });

  const res = await fetch(`${url}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens ?? 2048,
        responseMimeType: options?.responseMimeType,
      },
    }),
  });

  const errOrData = await res.text();
  if (!res.ok) throw new Error(`Gemini API error (${res.status}): ${errOrData}`);
  const data = errOrData ? JSON.parse(errOrData) : {};
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini');
  return text;
}

export async function callGemini(
  userPrompt: string,
  options?: {
    systemPrompt?: string;
    temperature?: number;
    maxTokens?: number;
    attachments?: GeminiAttachment[];
    responseMimeType?: string;
  }
): Promise<string> {
  const systemInstruction = options?.systemPrompt ?? buildBuddySystemPrompt();

  if (true) {
    try {
      return await executeGeminiRequest(GEMINI_2_5_URL, userPrompt, systemInstruction, options);
    } catch (err: any) {
      const msg = err.message || '';
      const isTransientOrQuota = msg.includes('429') || msg.includes('503') || msg.includes('500') ||
        msg.includes('limit: 0') || msg.includes('quota') || msg.includes('overloaded') ||
        msg.includes('Service Unavailable') || msg.includes('Internal Server Error');

      if (isTransientOrQuota) {
        console.warn(`Gemini 2.5 Flash encountered ${msg}. Retrying with Gemini 1.5 Flash fallback...`);
        try {
          return await executeGeminiRequest(GEMINI_FLASH_URL, userPrompt, systemInstruction, options);
        } catch (err15: any) {
          throw new Error(`AI service temporarily unavailable on both Gemini 2.5 and 1.5. Details: ${err15.message}`);
        }
      }
      throw err;
    }
  }

  // Fallback to Cloud Function proxy if functions base URL is configured explicitly
  const hasCustomFunctionsUrl = process.env.EXPO_PUBLIC_FUNCTIONS_URL;
  if (hasCustomFunctionsUrl) {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Please login again — Buddy needs to verify your session before using AI.');
    }

    const token = await user!.getIdToken();
    const res = await fetch(`${config.functionsBaseUrl}/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        prompt: userPrompt,
        systemPrompt: systemInstruction,
      }),
    });

    const raw = await res.text();
    if (!res.ok) {
      throw new Error(`AI backend error (${res.status}): ${raw}`);
    }
    const data = raw ? JSON.parse(raw) : {};
    const text = data?.text;
    if (!text) throw new Error('AI backend returned an empty response');
    return text;
  }

  throw new Error('No AI configuration found. Please add EXPO_PUBLIC_GEMINI_API_KEY to your frontend/.env file.');
}

export async function solveDoubt(
  question: string,
  opts: {
    subject?: string;
    topic?: string;
    mode?: string;
    personality?: BuddyPersonality;
    buddyName?: string;
    imageBase64?: string;
    attachments?: GeminiAttachment[];
  }
): Promise<string> {
  const modeNote =
    opts.mode === 'hints'
      ? 'Give hints only, not the full answer.'
      : opts.mode === 'eli12'
        ? 'Explain like the student is 12 years old.'
        : 'Provide full step-by-step solution.';

  const prompt = `Subject: ${opts.subject ?? 'General'}
Topic: ${opts.topic ?? 'General'}
Mode: ${modeNote}

Student question:
${question}`;

  const attachments: GeminiAttachment[] = [];
  if (opts.imageBase64) {
    attachments.push({
      mimeType: 'image/jpeg',
      data: opts.imageBase64,
    });
  }
  if (opts.attachments) {
    attachments.push(...opts.attachments);
  }

  return callGemini(prompt, {
    systemPrompt: buildBuddySystemPrompt(opts.personality, opts.buddyName),
    attachments: attachments.length > 0 ? attachments : undefined,
  });
}

export function extractJsonArray<T>(text: string): T[] {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];

  let jsonStr = match[0]
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '')
    .replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'");

  try {
    return JSON.parse(jsonStr) as T[];
  } catch {
    // Retry with backslash sanitizer & trailing comma removal
    try {
      const sanitized = sanitizeJsonBackslashes(jsonStr).replace(/,\s*([\]}])/g, '$1');
      return JSON.parse(sanitized) as T[];
    } catch {
      return [];
    }
  }
}

export function extractJsonObject<T>(text: string): T {
  // Step 1: Extract the outermost JSON object from the response text
  const start = text.indexOf('{');
  if (start === -1) {
    throw new Error(`No JSON object found in response. Raw snippet: ${text.substring(0, 300)}`);
  }

  let end = text.lastIndexOf('}');
  let jsonStr: string;
  let wasTruncated = false;

  if (end === -1 || end <= start) {
    // JSON was TRUNCATED (no closing brace) — auto-close it
    jsonStr = text.substring(start);
    wasTruncated = true;
  } else {
    jsonStr = text.substring(start, end + 1);
  }

  // Step 2: Strip JS-style comments that Gemini sometimes inserts
  jsonStr = jsonStr
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');

  // Replace smart/curly quotes with standard double quotes
  jsonStr = jsonStr.replace(/[\u201C\u201D\u201E\u201F\u2033\u2036]/g, '"');
  jsonStr = jsonStr.replace(/[\u2018\u2019\u201A\u201B\u2032\u2035]/g, "'");

  // If truncated, auto-close the JSON structure
  if (wasTruncated) {
    jsonStr = autoCloseJson(jsonStr);
  }

  // Layer 1: Try direct parse (works when Gemini returns clean JSON via responseMimeType)
  try {
    return JSON.parse(jsonStr) as T;
  } catch (_e1) {
    // Continue to Layer 2
  }

  // Layer 2: Fix invalid backslash escapes with char-by-char sanitizer
  const fixed = sanitizeJsonBackslashes(jsonStr);

  try {
    return JSON.parse(fixed) as T;
  } catch (_e2) {
    // Continue to Layer 3
  }

  // Layer 3: Also strip trailing commas and retry
  try {
    const cleaned = fixed.replace(/,\s*([\]}])/g, '$1');
    return JSON.parse(cleaned) as T;
  } catch (_e3) {
    // Continue to Layer 4
  }

  // Layer 4: Try auto-closing even if it wasn't detected as truncated
  // (handles cases where there's a partial closing)
  try {
    const reClosed = autoCloseJson(sanitizeJsonBackslashes(jsonStr));
    const cleaned = reClosed.replace(/,\s*([\]}])/g, '$1');
    return JSON.parse(cleaned) as T;
  } catch (e4: any) {
    throw new Error(`JSON Syntax Error: ${e4.message}. Raw snippet: ${jsonStr.substring(0, 300)}`);
  }
}

/**
 * Auto-closes a truncated JSON string by tracking nesting depth.
 * Walks through the string, counting open/close braces and brackets,
 * respecting strings and escapes, then appends the needed closers.
 */
function autoCloseJson(input: string): string {
  const stack: string[] = []; // tracks open '{' and '['
  let inString = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (inString) {
      if (ch === '\\') {
        i += 2; // skip escaped char
        continue;
      }
      if (ch === '"') {
        inString = false;
      }
      i++;
    } else {
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        stack.push('}');
      } else if (ch === '[') {
        stack.push(']');
      } else if (ch === '}' || ch === ']') {
        if (stack.length > 0 && stack[stack.length - 1] === ch) {
          stack.pop();
        }
      }
      i++;
    }
  }

  // If we ended inside a string, close it
  let suffix = '';
  if (inString) {
    // Find the last complete-looking content and truncate to there
    // Then close the string
    suffix += '"';
  }

  // Trim trailing partial content (like a trailing comma or colon with no value)
  let result = input + suffix;
  result = result.replace(/,\s*$/, '');
  result = result.replace(/:\s*$/, ': null');
  result = result.replace(/"\s*$/, '"');

  // Close all open brackets/braces in reverse order
  while (stack.length > 0) {
    const closer = stack.pop()!;
    // Before closing, strip any trailing comma
    result = result.replace(/,\s*$/, '');
    result += closer;
  }

  return result;
}

/**
 * Walks through a JSON string character-by-character and double-escapes
 * any backslash that is NOT a valid JSON escape sequence.
 * This is the only reliable way to fix LaTeX math symbols in JSON strings.
 */
function sanitizeJsonBackslashes(input: string): string {
  const result: string[] = [];
  let inString = false;
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (!inString) {
      if (ch === '"') {
        inString = true;
      }
      result.push(ch);
      i++;
    } else {
      if (ch === '"') {
        inString = false;
        result.push(ch);
        i++;
      } else if (ch === '\n') {
        result.push('\\n');
        i++;
      } else if (ch === '\r') {
        // Skip CR in \r\n
        i++;
      } else if (ch === '\t') {
        result.push('\\t');
        i++;
      } else if (ch === '\\') {
        const next = i + 1 < input.length ? input[i + 1] : '';

        if (next === '"' || next === '\\' || next === '/' ||
            next === 'b' || next === 'f' || next === 'n' ||
            next === 'r' || next === 't') {
          result.push(ch);
          result.push(next);
          i += 2;
        } else if (next === 'u') {
          const hexPart = input.substring(i + 2, i + 6);
          if (/^[0-9a-fA-F]{4}$/.test(hexPart)) {
            result.push(input.substring(i, i + 6));
            i += 6;
          } else {
            result.push('\\\\');
            i++;
          }
        } else {
          result.push('\\\\');
          i++;
        }
      } else {
        result.push(ch);
        i++;
      }
    }
  }

  return result.join('');
}


