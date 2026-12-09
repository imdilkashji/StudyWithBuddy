import { config } from '../constants/config';

/**
 * OCR pipeline — Google Vision via Cloud Function (preferred) with local fallback message.
 * Upload image to Storage first, then pass URL to processOCR.
 */
export async function extractTextFromImage(imageUri: string): Promise<string> {
  try {
    const base64 = await fetchImageAsBase64(imageUri);
    const res = await fetch(`${config.functionsBaseUrl}/ocr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: base64 }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.text ?? '';
    }
  } catch {
    // Cloud function unavailable
  }
  return '[OCR] Connect Google Vision API via backend/functions for full OCR. Paste text manually for now.';
}

async function fetchImageAsBase64(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
