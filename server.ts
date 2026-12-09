import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ALLOWED_SPECIALISTS = [
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Pediatrician',
  'Orthopedic',
  'Gynecologist',
  'ENT',
  'Neurologist',
] as const;

const app = express();
app.use(express.json({ limit: '1mb' }));

// 1. Symptom to Specialist
app.post('/api/ai/symptom-specialist', async (req, res) => {
  try {
    const { symptoms, language = 'en' } = req.body ?? {};
    if (!symptoms || typeof symptoms !== 'string') {
      return res.status(400).json({ error: 'Missing symptoms text' });
    }
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const langLabel = language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Patient symptom description: "${symptoms}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `You are a medical triage routing assistant for CareConnect in Pune, India.
Do NOT diagnose or prescribe. Only map symptoms to ONE specialist from this exact list:
${ALLOWED_SPECIALISTS.join(', ')}.
Also detect red-flag emergencies (chest pain, difficulty breathing, severe bleeding, stroke signs like slurred speech or sudden weakness, unconsciousness, severe allergic reaction).
Respond in ${langLabel} for the "reason" and "redFlagReason" fields (keep each to 1 short sentence).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            specialist: { type: Type.STRING },
            reason: { type: Type.STRING },
            isEmergency: { type: Type.BOOLEAN },
            redFlagReason: { type: Type.STRING },
          },
          required: ['specialist', 'reason', 'isEmergency'],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? '{}');
    const specialist = ALLOWED_SPECIALISTS.includes(parsed.specialist)
      ? parsed.specialist
      : 'General Physician';

    return res.json({
      specialist,
      reason: parsed.reason || 'A General Physician can evaluate your symptoms and guide next steps.',
      isEmergency: Boolean(parsed.isEmergency),
      redFlagReason: parsed.redFlagReason || '',
    });
  } catch (err) {
    console.error('symptom-specialist error:', err);
    return res.status(500).json({ error: 'Failed to analyze symptoms' });
  }
});

// 2. CareBot Chatbot
app.post('/api/ai/carebot', async (req, res) => {
  try {
    const { message, history = [], context = {} } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Missing message' });
    }
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }

    const { userName, role, language = 'en', doctors = [], counts = {} } = context;
    const langLabel = language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';

    const compactHistory = Array.isArray(history)
      ? history.slice(-6).map((m: { role: string; text: string }) => `${m.role}: ${m.text}`).join('\n')
      : '';

    const systemInstruction = `You are CareBot, the CareConnect assistant in Pune, India.
Current user: ${userName || 'Guest'} (role: ${role || 'patient'}).
Reply ONLY in ${langLabel}. Keep replies under 80 words, warm, clear, and practical.
Capabilities:
- Find Care (/care): search doctors, book slots.
- Medical Assistance (/assistance): submit blood/medicine/other requests, smart donor match.
- Community Help (/community): hospital transport, medical supplies, elderly care.
- Volunteer Dashboard (/volunteer): accept & complete tasks, earn points/badges.
- Provider Dashboard (/provider): manage appointments, blood/medicine requests, blood stock.
- Health Passport (/profile): emergency medical ID & QR.
- Impact Analytics (/impact): Pune demand & response analytics.
- Emergency SOS: triggers immediate emergency alert & 108/112 call options.

Available doctors JSON (ONLY reference these doctors, never invent others):
${JSON.stringify(doctors)}

Current open request counts: ${JSON.stringify(counts)}

Safety rules:
- Never diagnose or prescribe medications. Give only general health guidance and remind that this is not medical advice.
- If the user mentions red-flag symptoms (chest pain, breathing trouble, severe bleeding, stroke, unconsciousness), immediately give calm emergency steps, tell them to call 108 or 112, and include an "sos" action!
- Return actions that genuinely help the user navigate or pre-fill forms. Allowed action types:
  - "navigate": params { path: "/care" | "/appointments" | "/assistance" | "/community" | "/my-requests" | "/volunteer" | "/provider" | "/profile" | "/impact" }
  - "search_doctors": params { specialization?: string, area?: string }
  - "book_doctor": params { doctorId: string }
  - "prefill_blood": params { bloodGroup?: string, urgency?: "normal" | "urgent" }
  - "prefill_transport": params { details?: string }
  - "sos": params { kind?: string }`;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: compactHistory ? `Recent chat:\n${compactHistory}\n\nUser: ${message}` : message,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            actions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  label: { type: Type.STRING },
                  paramsJson: {
                    type: Type.STRING,
                    description: 'JSON string of action params object',
                  },
                },
                required: ['type', 'label'],
              },
            },
          },
          required: ['reply', 'actions'],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? '{}');
    const actions = Array.isArray(parsed.actions)
      ? parsed.actions.slice(0, 3).map((a: { type: string; label: string; paramsJson?: string; params?: Record<string, unknown> }) => {
          let params = a.params || {};
          if (a.paramsJson) {
            try {
              params = JSON.parse(a.paramsJson);
            } catch {
              params = {};
            }
          }
          return {
            type: a.type,
            label: a.label,
            params,
          };
        })
      : [];

    return res.json({
      reply: parsed.reply || 'How can I help you with CareConnect today?',
      actions,
    });
  } catch (err) {
    console.error('carebot error:', err);
    return res.status(500).json({ error: 'CareBot failed' });
  }
});

// 3. Urgency Check
app.post('/api/ai/urgency-check', async (req, res) => {
  try {
    const { details, type = 'blood', language = 'en' } = req.body ?? {};
    if (!details || typeof details !== 'string') {
      return res.status(400).json({ error: 'Missing details' });
    }
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }
    const langLabel = language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Request type: ${type}. Details: "${details}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `Classify whether a community medical assistance request is "urgent" or "normal" based on time sensitivity (surgery today, ICU, immediate need, critical shortage -> urgent). Return a 1-sentence reason in ${langLabel}.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            urgency: { type: Type.STRING },
            reason: { type: Type.STRING },
          },
          required: ['urgency', 'reason'],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? '{}');
    return res.json({
      urgency: parsed.urgency === 'urgent' ? 'urgent' : 'normal',
      reason: parsed.reason || 'Reviewed based on described timeline.',
    });
  } catch (err) {
    console.error('urgency-check error:', err);
    return res.status(500).json({ error: 'Urgency check failed' });
  }
});

// 4. Draft Request Message
app.post('/api/ai/draft-message', async (req, res) => {
  try {
    const { type = 'blood', bloodGroup, area = 'Pune', urgency = 'normal', notes = '', language = 'en' } = req.body ?? {};
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }
    const langLabel = language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Type: ${type}, BloodGroup: ${bloodGroup || 'N/A'}, Area: ${area}, Urgency: ${urgency}, Context: ${notes}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `Write a clear, polite, concise community medical request message (2-3 sentences max) in ${langLabel}. Include key details clearly without inventing facts.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: { type: Type.STRING },
          },
          required: ['message'],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? '{}');
    return res.json({ message: parsed.message || '' });
  } catch (err) {
    console.error('draft-message error:', err);
    return res.status(500).json({ error: 'Draft failed' });
  }
});

// 5. Weekly Insight
app.post('/api/ai/weekly-insight', async (req, res) => {
  try {
    const { stats, language = 'en' } = req.body ?? {};
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
    }
    const langLabel = language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Community healthcare analytics summary: ${JSON.stringify(stats)}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        systemInstruction: `Provide ONE crisp, actionable insight sentence in ${langLabel} summarizing the most notable trend, hotspot, or fulfilment metric from the stats.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insight: { type: Type.STRING },
          },
          required: ['insight'],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? '{}');
    return res.json({ insight: parsed.insight || '' });
  } catch (err) {
    console.error('weekly-insight error:', err);
    return res.status(500).json({ error: 'Insight generation failed' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareConnect server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
