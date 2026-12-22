import { GoogleGenerativeAI } from '@google/generative-ai';
import { ExtractedMedicine } from './types';

// Optional local-dev fallback (in production on Netlify, calls go through /.netlify/functions/gemini)
const localApiKey = import.meta.env.VITE_GEMINI_API_KEY || '';
const localGenAI = localApiKey ? new GoogleGenerativeAI(localApiKey) : null;

const PROMPT = `You are a highly skilled pharmacist and medical OCR assistant. Carefully examine this prescription image or PDF.
Extract EVERY medicine, tablet, capsule, syrup, injection, ointment, drops, or drug listed — including those with complex or handwritten names.

For EACH medicine found, return these fields:
- name: The full medicine/drug name as written (keep prefix like Tab., Syr., Inj., Oint., Drops if visible)
- dosage: Amount per dose (e.g. "500mg", "10mg", "1 tablet", "5ml") — use "Unknown" if not visible
- timing: Exactly one of: "Morning", "Afternoon", "Night", "Multiple", "Unknown"
  (use "Multiple" if taken at more than one time of day)
- foodInstruction: Exactly one of: "Before Food", "After Food", "Anytime", "Unknown"
- uses: A precise 3-6 word medical phrase (e.g. "Type 2 diabetes control", "Hypertension management", "Pain and inflammation relief")
- sideEffects: One short sentence listing 2-3 common side effects (e.g. "May cause nausea, dizziness, or dry mouth.")

Return ONLY a raw JSON array. No explanation, no markdown, no code blocks, no labels.
If you find NO medicines, return: []`;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read the uploaded file.'));
    reader.readAsDataURL(file);
  });
}

function getMimeType(file: File): string {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    return 'application/pdf';
  }
  if (file.type?.startsWith('image/')) {
    return file.type;
  }
  return 'image/jpeg';
}

const MAX_IMAGE_DIM = 1400;

async function compressImageForUpload(file: File): Promise<{ base64: string; mimeType: string }> {
  // PDFs cannot be resized via canvas — send as-is
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const base64 = await fileToBase64(file);
    return { base64, mimeType: 'application/pdf' };
  }

  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
        const scale = MAX_IMAGE_DIM / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        fileToBase64(file).then(base64 => resolve({ base64, mimeType: getMimeType(file) }));
        return;
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      resolve({
        base64: dataUrl.split(',')[1],
        mimeType: 'image/jpeg',
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      fileToBase64(file).then(base64 => resolve({ base64, mimeType: getMimeType(file) }));
    };
    img.src = url;
  });
}

async function callNetlifyProxy(payload: Record<string, unknown>): Promise<string | null> {
  const res = await fetch('/.netlify/functions/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const contentType = res.headers.get('content-type') || '';

  // Plain local `vite dev` doesn't serve Netlify Functions — fall back to local key if present
  if ((res.status === 404 || !contentType.includes('application/json')) && localGenAI) {
    return null;
  }

  if (res.status === 504) {
    throw new Error('Scan timed out on the server (HTTP 504). Please try again with a smaller or clearer image.');
  }

  if (!contentType.includes('application/json')) {
    throw new Error(
      `Serverless function unavailable (HTTP ${res.status}). Check Netlify Deploys → Functions logs to verify "gemini" is deployed.`
    );
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Server error (HTTP ${res.status}) while calling Gemini.`);
  }
  return data.text || '';
}

export async function scanPrescription(file: File): Promise<ExtractedMedicine[]> {
  const { base64, mimeType } = await compressImageForUpload(file);

  let rawContent = '';

  const proxyText = await callNetlifyProxy({ action: 'scan', base64, mimeType });
  if (proxyText !== null) {
    rawContent = proxyText.trim();
  } else {
    if (!localGenAI) {
      throw new Error('No Gemini API key configured. Set GEMINI_API_KEY in Netlify (or VITE_GEMINI_API_KEY in .env.local for local dev).');
    }

    const imagePart = { inlineData: { data: base64, mimeType } };
    let result;
    let lastError;
    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];

    for (const modelName of modelsToTry) {
      try {
        console.log(`[Scan] Trying model: ${modelName}`);
        const model = localGenAI.getGenerativeModel({ model: modelName });
        result = await model.generateContent([PROMPT, imagePart]);
        break;
      } catch (err: any) {
        lastError = err;
        console.warn(`[Scan] Model ${modelName} failed:`, err.message);
      }
    }

    if (!result) {
      throw lastError;
    }
    const response = await result.response;
    rawContent = response.text().trim();
  }

  // Clean markdown if Gemini included it
  const cleaned = rawContent.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
  const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    if (Array.isArray(parsed)) {
      if (parsed.length === 0) {
        throw new Error('No medicines were detected in this prescription. Please try uploading a clearer image or PDF.');
      }
      return parsed.map((m: any, i: number) => ({
        id: `scan-${Date.now()}-${i}`,
        name: m.name || 'Unknown',
        dosage: m.dosage || 'Unknown',
        timing: m.timing || 'Unknown',
        foodInstruction: m.foodInstruction || 'Unknown',
        uses: m.uses || 'General use',
        sideEffects: m.sideEffects || undefined,
      }));
    }
  }

  throw new Error('Failed to extract medicines properly. Please try uploading a clearer image.');
}

export async function explainMedicine(medicineName: string, uses?: string): Promise<string> {
  const proxyText = await callNetlifyProxy({ action: 'explain', medicineName, uses });
  if (proxyText !== null) {
    return proxyText || 'No explanation available.';
  }

  if (!localGenAI) {
    throw new Error('No Gemini API key configured. Set GEMINI_API_KEY in Netlify (or VITE_GEMINI_API_KEY in .env.local for local dev).');
  }

  try {
    const prompt = `You are a pharmacist. For the medicine "${medicineName}"${uses ? ` (used for: ${uses})` : ''}, write EXACTLY 2 short simple sentences for a patient: (1) what it treats and how it works, (2) key instructions like food timing or important side effects. No bullet points. Plain text only. End with: "Follow your doctor's instructions."`;
    let result;
    let lastError;
    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-pro-latest'];

    for (const modelName of modelsToTry) {
      try {
        const model = localGenAI.getGenerativeModel({ model: modelName });
        result = await model.generateContent(prompt);
        break;
      } catch (err: any) {
        lastError = err;
        console.warn(`[Explain] Model ${modelName} failed:`, err.message);
      }
    }

    if (!result) {
      throw lastError;
    }
    const response = await result.response;
    return response.text() || 'No explanation available.';
  } catch (error: any) {
    console.error('Medicine Explain API Error:', error);
    throw new Error(error.message || 'Failed to get medicine explanation from Gemini');
  }
}
