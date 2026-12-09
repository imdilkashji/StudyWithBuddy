/**
 * FLUX Code Visualizer Service
 * Handles execution trace retrieval via local TraceWise FastAPI server,
 * precomputed curriculum caches, and Gemini AI fallback tracer.
 */

import {
  CodeLanguage,
  TraceResponse,
  BackendHealth,
  TraceEvent,
} from '../types/codeVisualizer';
import { CODE_EXAMPLES } from '../data/codeVisualizerExamples';
import { callGemini, extractJsonObject } from '../ai/geminiClient';

export const DEFAULT_TRACEWISE_URL = 'http://127.0.0.1:8000';

/**
 * Normalizes source code and stdin line endings to eliminate CRLF/LF desynchronization.
 */
export function normalizeLineEndings(text: string): string {
  if (!text) return '';
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

/**
 * Checks if the TraceWise FastAPI backend is running and reachable on localhost.
 */
export async function checkBackendHealth(
  baseUrl = DEFAULT_TRACEWISE_URL
): Promise<BackendHealth> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1800);

    const res = await fetch(`${baseUrl}/api/health`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      return {
        status: 'healthy',
        service: data.service || 'TraceWise API',
        version: data.version || '1.0.0',
      };
    }
    return { status: 'unreachable' };
  } catch {
    return { status: 'unreachable' };
  }
}

/**
 * Checks if the source code and stdin exactly match a precomputed curriculum example.
 */
export function findPrecomputedTrace(
  language: CodeLanguage,
  sourceCode: string,
  stdin: string
): TraceResponse | null {
  const normSource = normalizeLineEndings(sourceCode).trim();
  const normStdin = normalizeLineEndings(stdin).trim();

  for (const ex of CODE_EXAMPLES) {
    if (ex.language === language && ex.precomputedTrace) {
      const exSource = normalizeLineEndings(ex.source_code).trim();
      const exStdin = normalizeLineEndings(ex.default_stdin).trim();
      if (normSource === exSource && normStdin === exStdin) {
        return ex.precomputedTrace;
      }
    }
  }
  return null;
}

/**
 * Executes a program trace. Priority:
 * 1. Precomputed verified example (instant zero-latency)
 * 2. Local TraceWise FastAPI engine (GCC/GDB / sys.settrace on port 8000)
 * 3. Gemini AI intelligent simulation fallback
 */
export async function executeTrace(
  language: CodeLanguage,
  sourceCode: string,
  stdin = '',
  baseUrl = DEFAULT_TRACEWISE_URL
): Promise<TraceResponse> {
  const normSource = normalizeLineEndings(sourceCode);
  const normStdin = normalizeLineEndings(stdin);

  if (!normSource.trim()) {
    throw new Error('Source code cannot be empty.');
  }

  // 1. Instant Precomputed Cache Check
  const precomputed = findPrecomputedTrace(language, normSource, normStdin);
  if (precomputed) {
    return precomputed;
  }

  // 2. Local FastAPI Engine
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`${baseUrl}/api/trace`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        language,
        source_code: normSource,
        stdin: normStdin,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const trace: TraceResponse = await res.json();
      return trace;
    }
  } catch (err: any) {
    // If backend is offline or aborted, continue to Gemini simulation fallback
    console.warn('TraceWise local API unavailable, attempting Gemini AI simulation...', err?.message);
  }

  // 3. Gemini AI Simulation Fallback
  return await simulateTraceWithGemini(language, normSource, normStdin);
}

/**
 * Uses Gemini to simulate code execution and return structured trace events.
 */
async function simulateTraceWithGemini(
  language: CodeLanguage,
  sourceCode: string,
  stdin: string
): Promise<TraceResponse> {
  const systemPrompt = `You are the FLUX Trace Engine, an authoritative code execution tracer for educational programming.
Execute the user's ${language.toUpperCase()} code step-by-step following the standard pre-execution stepping model:
- Step 0 starts before the first executable line.
- For each step, emit the line number (1-indexed), the active function name, call stack depth, all variable states (name, type, value, changed flag), condition truth evaluation if on a branch/loop guard, and an educational explanation of what this line does.
- Capture stdout cumulatively in accumulated_stdout.
- Return strictly valid JSON conforming to the TraceResponse schema without markdown code blocks.`;

  const userPrompt = `LANGUAGE: ${language}
STDIN: ${stdin}

SOURCE CODE:
${sourceCode}

OUTPUT FORMAT (JSON only):
{
  "trace_id": "gemini-sim-trace",
  "language": "${language}",
  "status": "completed",
  "exit_code": 0,
  "stdout": "<final_stdout>",
  "stderr": "",
  "total_steps": <count>,
  "execution_time_ms": 150,
  "truncated": false,
  "message": "Simulated via FLUX AI Engine",
  "input_tokens_total": 1,
  "input_tokens_consumed": 1,
  "input_stream_status": "all_consumed",
  "unused_input_tokens": [],
  "input_interactions": [],
  "events": [
    {
      "step": 0,
      "kind": "line",
      "line": 1,
      "function": "main",
      "depth": 0,
      "variables": {
        "x": { "name": "x", "type": "int", "value": "10", "is_initialized": true, "scope": "local", "changed": true }
      },
      "changes": [{ "name": "x", "new_value": "10", "change_type": "initialization" }],
      "accumulated_stdout": "",
      "explanation": "Initializing variable x to 10.",
      "call_stack": [{ "function": "main", "line": 1, "depth": 0 }]
    }
  ],
  "diagnostics": []
}`;

  try {
    const raw = await callGemini(userPrompt, {
      systemPrompt,
      temperature: 0.1,
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonObject<TraceResponse>(raw);
    return parsed;
  } catch (geminiErr: any) {
    // If Gemini fails as well, return a friendly diagnostic trace
    return {
      trace_id: 'offline-notice',
      language,
      status: 'failed',
      stdout: '',
      stderr: `TraceWise local engine is offline (checked http://127.0.0.1:8000) and AI simulation could not be reached.`,
      events: [],
      diagnostics: [
        {
          stage: 'system',
          severity: 'warning',
          message:
            'TraceWise local compiler backend is not running on port 8000. Start it by launching TraceWise.bat or choose one of the precomputed curriculum examples.',
        },
      ],
      total_steps: 0,
      execution_time_ms: 0,
      truncated: false,
      message: 'Local compiler server offline',
      input_tokens_total: 0,
      input_tokens_consumed: 0,
      unused_input_tokens: [],
      input_interactions: [],
    };
  }
}
