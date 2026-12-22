import { GoogleGenerativeAI } from '@google/generative-ai';

const SCAN_PROMPT = `You are a highly skilled pharmacist and medical OCR assistant. Carefully examine this prescription image or PDF.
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

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Server missing GEMINI_API_KEY environment variable.' }),
    };
  }

  try {
    const payload = JSON.parse(event.body || '{}');
    const genAI = new GoogleGenerativeAI(apiKey);
    let content;
    let modelsToTry;

    if (payload.action === 'scan') {
      if (!payload.base64 || !payload.mimeType) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Missing file data for scan.' }),
        };
      }
      content = [
        SCAN_PROMPT,
        { inlineData: { data: payload.base64, mimeType: payload.mimeType } },
      ];
      modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
    } else if (payload.action === 'explain') {
      const name = String(payload.medicineName || '').trim();
      const uses = payload.uses ? String(payload.uses).trim() : '';
      if (!name) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Missing medicineName.' }),
        };
      }
      content = `You are a pharmacist. For the medicine "${name}"${uses ? ` (used for: ${uses})` : ''}, write EXACTLY 2 short simple sentences for a patient: (1) what it treats and how it works, (2) key instructions like food timing or important side effects. No bullet points. Plain text only. End with: "Follow your doctor's instructions."`;
      modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-latest'];
    } else {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid action.' }),
      };
    }

    let result;
    let lastError;
    const isScan = payload.action === 'scan';
    for (const modelName of modelsToTry) {
      const start = Date.now();
      try {
        console.log(`[Netlify Gemini] Trying ${modelName} (${payload.action})`);
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: isScan
            ? { responseMimeType: 'application/json', temperature: 0.1 }
            : { temperature: 0.3 },
        });
        result = await withTimeout(model.generateContent(content), 14000, modelName);
        console.log(`[Netlify Gemini] ${modelName} succeeded in ${Date.now() - start}ms`);
        break;
      } catch (err) {
        lastError = err;
        console.warn(`[Netlify Gemini] ${modelName} failed in ${Date.now() - start}ms:`, err?.message);
      }
    }

    if (!result) {
      throw lastError || new Error('All Gemini models failed.');
    }

    const response = await result.response;
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: response.text() || '' }),
    };
  } catch (err) {
    console.error('[Netlify Gemini] Error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err?.message || 'Gemini request failed.' }),
    };
  }
}
