const SCAN_PROMPT = `You are a highly skilled pharmacist and medical OCR assistant. Carefully examine this prescription image.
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

  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Server missing GROQ_API_KEY environment variable.' }),
    };
  }

  try {
    const payload = JSON.parse(event.body || '{}');
    const isScan = payload.action === 'scan';
    let models;
    let messages;

    if (isScan) {
      if (!payload.base64 || !payload.mimeType) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Missing file data for scan.' }),
        };
      }
      if (!payload.mimeType.startsWith('image/')) {
        return {
          statusCode: 400,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: 'Please upload a prescription image (JPG, PNG, or WebP).' }),
        };
      }
      models = [
        'meta-llama/llama-4-scout-17b-16e-instruct',
        'meta-llama/llama-4-maverick-17b-128e-instruct',
      ];
      messages = [
        {
          role: 'user',
          content: [
            { type: 'text', text: SCAN_PROMPT },
            { type: 'image_url', image_url: { url: `data:${payload.mimeType};base64,${payload.base64}` } },
          ],
        },
      ];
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
      models = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
      messages = [
        {
          role: 'user',
          content: `You are a pharmacist. For the medicine "${name}"${uses ? ` (used for: ${uses})` : ''}, write EXACTLY 2 short simple sentences for a patient: (1) what it treats and how it works, (2) key instructions like food timing or important side effects. No bullet points. Plain text only. End with: "Follow your doctor's instructions."`,
        },
      ];
    } else {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid action.' }),
      };
    }

    let lastError;
    for (const model of models) {
      const start = Date.now();
      try {
        console.log(`[Netlify Groq] Trying ${model} (${payload.action})`);
        const res = await withTimeout(
          fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${groqKey}`,
            },
            body: JSON.stringify({
              model,
              messages,
              temperature: isScan ? 0.1 : 0.3,
              max_tokens: 1500,
            }),
          }),
          15000,
          model
        );

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error?.message || `Groq HTTP ${res.status}`);
        }

        const text = data?.choices?.[0]?.message?.content || '';
        if (!text.trim()) {
          throw new Error(`${model} returned an empty response.`);
        }

        console.log(`[Netlify Groq] ${model} succeeded in ${Date.now() - start}ms`);
        return {
          statusCode: 200,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, provider: 'groq', model }),
        };
      } catch (err) {
        lastError = err;
        console.warn(`[Netlify Groq] ${model} failed in ${Date.now() - start}ms:`, err?.message);
      }
    }

    throw lastError || new Error('All Groq models failed.');
  } catch (err) {
    console.error('[Netlify Groq] Error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err?.message || 'AI request failed.' }),
    };
  }
}
