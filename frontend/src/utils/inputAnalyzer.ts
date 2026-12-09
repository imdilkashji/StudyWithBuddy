/**
 * Utility to analyze C and Python source code for stdin input patterns (scanf, input(), etc.)
 * and generate structured prompts and default sample inputs.
 */

export interface AnalyzedInput {
  hasInput: boolean;
  expectedCount: number;
  prompts: string[];
  suggestedSample: string;
  isMatrixOrArray: boolean;
  matrixDimensions?: { rows: number; cols: number; count: number };
  breakdown: Array<{
    id: number;
    prompt: string;
    sampleValue: string;
  }>;
}

export function analyzeCodeInputs(language: 'c' | 'python', code: string): AnalyzedInput {
  if (!code || !code.trim()) {
    return {
      hasInput: false,
      expectedCount: 0,
      prompts: [],
      suggestedSample: '',
      isMatrixOrArray: false,
      breakdown: [],
    };
  }

  const lines = code.split('\n');
  const prompts: string[] = [];
  let totalInputTokens = 0;
  let isMatrix = false;
  let detectedRows = 0;
  let detectedCols = 0;
  let matrixCount = 0;

  if (language === 'c') {
    // Check if there are nested loops with scanf
    const nestedLoopScanf = /for\s*\([^)]*<\s*(\d+)[^)]*\)\s*\{?\s*for\s*\([^)]*<\s*(\d+)[^)]*\)\s*\{?[^}]*scanf\s*\([^)]+\)/g;
    let match;
    while ((match = nestedLoopScanf.exec(code)) !== null) {
      const r = parseInt(match[1], 10);
      const c = parseInt(match[2], 10);
      if (r > 0 && c > 0) {
        isMatrix = true;
        detectedRows = r;
        detectedCols = c;
        matrixCount++;
      }
    }

    // Extract printf prompts right before scanf
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line.includes('printf(')) {
        const pMatch = line.match(/printf\s*\(\s*"([^"]+)"/);
        if (pMatch && !pMatch[1].includes('%d') && !pMatch[1].includes('\\n\\n')) {
          const cleanPrompt = pMatch[1].replace(/\\n/g, '').replace(/:/g, '').trim();
          if (cleanPrompt.length > 0 && (cleanPrompt.toLowerCase().includes('enter') || cleanPrompt.toLowerCase().includes('input'))) {
            prompts.push(cleanPrompt);
          }
        }
      }

      // Count individual scanf tokens on this line
      if (line.includes('scanf(')) {
        const specMatches = line.match(/%[sdfc]/g);
        if (specMatches) {
          totalInputTokens += specMatches.length;
        } else {
          totalInputTokens += 1;
        }
      }
    }

    if (isMatrix && matrixCount > 0) {
      totalInputTokens = matrixCount * detectedRows * detectedCols;
    }
  } else {
    // Python input analysis
    const inputMatches = code.match(/input\s*\(/g);
    if (inputMatches) {
      totalInputTokens = inputMatches.length;
    }

    // Python input prompts: input("Enter n: ")
    const pyPromptRegex = /input\s*\(\s*["']([^"']+)["']\s*\)/g;
    let pyMatch;
    while ((pyMatch = pyPromptRegex.exec(code)) !== null) {
      const clean = pyMatch[1].replace(/:/g, '').trim();
      if (clean) prompts.push(clean);
    }

    // Check if split() is called on input: e.g. [int(x) for x in input().split()]
    if (code.includes('input().split(') || code.includes('input().split()')) {
      totalInputTokens = Math.max(totalInputTokens, 4);
    }
  }

  const hasInput = totalInputTokens > 0 || isMatrix || prompts.length > 0;
  if (!hasInput) {
    return {
      hasInput: false,
      expectedCount: 0,
      prompts: [],
      suggestedSample: '',
      isMatrixOrArray: false,
      breakdown: [],
    };
  }

  // Generate suggested sample inputs
  const breakdown: Array<{ id: number; prompt: string; sampleValue: string }> = [];
  let suggestedSample = '';

  if (isMatrix && detectedRows > 0 && detectedCols > 0) {
    const values: number[] = [];
    const totalCells = detectedRows * detectedCols * Math.max(1, matrixCount);
    for (let idx = 1; idx <= totalCells; idx++) {
      values.push(idx);
    }
    suggestedSample = values.join(' ');

    for (let m = 0; m < matrixCount; m++) {
      const matLabel = matrixCount > 1 ? `Matrix ${String.fromCharCode(65 + m)}` : 'Matrix';
      for (let r = 0; r < detectedRows; r++) {
        for (let c = 0; c < detectedCols; c++) {
          const id = m * detectedRows * detectedCols + r * detectedCols + c + 1;
          breakdown.push({
            id,
            prompt: `${matLabel}[${r}][${c}]`,
            sampleValue: String(id),
          });
        }
      }
    }
  } else {
    const count = Math.max(1, totalInputTokens);
    const sampleNums = [121, 10, 5, 25, 42, 7, 100, 3];
    const generated: string[] = [];

    for (let i = 0; i < count; i++) {
      const val = String(sampleNums[i % sampleNums.length]);
      generated.push(val);
      const promptLabel = prompts[i] || `Input value #${i + 1}`;
      breakdown.push({
        id: i + 1,
        prompt: promptLabel,
        sampleValue: val,
      });
    }
    suggestedSample = generated.join('\n');
  }

  return {
    hasInput: true,
    expectedCount: totalInputTokens,
    prompts,
    suggestedSample,
    isMatrixOrArray: isMatrix,
    matrixDimensions: isMatrix ? { rows: detectedRows, cols: detectedCols, count: matrixCount } : undefined,
    breakdown,
  };
}
