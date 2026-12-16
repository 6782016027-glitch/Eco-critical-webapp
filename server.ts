import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { SYSTEM_INSTRUCTION_ECOBOT } from './src/utils/ecoBotEngine.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '1mb' }));

function resolveGeminiApiKey(): string | null {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    process.env.API_KEY,
  ];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed && trimmed !== 'MY_GEMINI_API_KEY') {
      return trimmed;
    }
  }
  return null;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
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

type GeminiContentTurn = {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
};

/**
 * Build valid alternating user/model turns for Gemini generateContent:
 * - Drops leading 'model' greeting turns so conversation begins cleanly with 'user'
 * - Merges consecutive turns of the same role (e.g. when retrying after an error)
 */
function buildNormalizedContents(
  history: unknown,
  currentMessage: string
): GeminiContentTurn[] {
  const rawTurns: Array<{ role: 'user' | 'model'; text: string }> = [];

  if (Array.isArray(history)) {
    for (const item of history.slice(-10)) {
      const role = item?.role;
      const text =
        typeof item?.content === 'string'
          ? item.content.trim()
          : typeof item?.text === 'string'
          ? item.text.trim()
          : '';
      if ((role === 'user' || role === 'model') && text) {
        rawTurns.push({ role, text });
      }
    }
  }

  rawTurns.push({ role: 'user', text: currentMessage.trim() });

  // Drop leading 'model' welcome messages
  while (rawTurns.length > 1 && rawTurns[0].role === 'model') {
    rawTurns.shift();
  }

  const normalized: GeminiContentTurn[] = [];
  for (const turn of rawTurns) {
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === turn.role) {
      prev.parts[0].text += `\n\n${turn.text}`;
    } else {
      normalized.push({
        role: turn.role,
        parts: [{ text: turn.text }],
      });
    }
  }

  return normalized;
}

let secondaryQuotaCooldownUntil = 0;

async function generateWithResilience(
  ai: GoogleGenAI,
  contents: string | GeminiContentTurn[],
  systemInstruction?: string
): Promise<string | undefined> {
  const isTransientOrQuota = (err: unknown): boolean => {
    const e = err as { status?: number; name?: string; message?: string };
    if (e?.name === 'AbortError' || e?.name === 'TimeoutError') return true;
    if (typeof e?.status === 'number' && (e.status >= 500 || e.status === 429 || e.status === 408)) {
      return true;
    }
    const msg = (e?.message || '').toLowerCase();
    return (
      msg.includes('503') ||
      msg.includes('429') ||
      msg.includes('quota') ||
      msg.includes('resource_exhausted') ||
      msg.includes('unavailable') ||
      msg.includes('high demand') ||
      msg.includes('timeout') ||
      msg.includes('timed out') ||
      msg.includes('fetch failed') ||
      msg.includes('econnreset')
    );
  };

  const callLite = (timeoutMs = 12000) =>
    ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents,
      config: {
        ...(systemInstruction ? { systemInstruction } : {}),
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
        abortSignal: AbortSignal.timeout(timeoutMs),
      },
    });

  let lastError: unknown;

  // Attempt 1 & 2: fast, high-quota gemini-3.5-flash-lite
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await callLite(12000);
      const text = response.text?.trim();
      if (text) return text;
    } catch (err) {
      lastError = err;
      if (!isTransientOrQuota(err)) {
        throw err;
      }
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 600 + Math.floor(Math.random() * 250)));
      }
    }
  }

  // Attempt 3: fallback to gemini-4-hydrogen if not in quota/overload cooldown
  if (Date.now() >= secondaryQuotaCooldownUntil) {
    try {
      const fallbackResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          ...(systemInstruction ? { systemInstruction } : {}),
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          abortSignal: AbortSignal.timeout(8000),
        },
      });
      const text = fallbackResponse.text?.trim();
      if (text) return text;
    } catch (secErr) {
      lastError = secErr;
      const e = secErr as { status?: number; message?: string };
      if (e?.status === 429 || String(e?.message || '').includes('RESOURCE_EXHAUSTED')) {
        secondaryQuotaCooldownUntil = Date.now() + 15 * 60 * 1000;
      } else if (isTransientOrQuota(secErr)) {
        secondaryQuotaCooldownUntil = Date.now() + 3 * 60 * 1000;
      }
      if (!isTransientOrQuota(secErr)) {
        throw secErr;
      }
    }
  }

  // Final attempt: gemini-3.5-flash-lite after brief recovery pause
  try {
    await new Promise((r) => setTimeout(r, 900));
    const finalResponse = await callLite(14000);
    const text = finalResponse.text?.trim();
    if (text) return text;
  } catch (finalErr) {
    lastError = finalErr;
  }

  if (lastError) {
    throw lastError;
  }
  return undefined;
}

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(resolveGeminiApiKey()),
  });
});

// API: Chat with Eco bot AI
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { message, history, mode, caseStudyContext, pageContext } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'กรุณาระบุข้อความที่ต้องการสนทนา' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ กรุณาตรวจสอบในเมนู Settings > Secrets',
      });
      return;
    }

    let contextualSystemPrompt = SYSTEM_INSTRUCTION_ECOBOT;

    if (pageContext && typeof pageContext === 'string') {
      contextualSystemPrompt += `\n\n[บริบทหน้าที่ผู้เรียนกำลังเปิดอยู่]: ${pageContext} (เชื่อมโยงการชวนคิดให้เข้ากับเนื้อหานี้หากเกี่ยวข้อง)`;
    }

    if (mode === 'inquiry') {
      contextualSystemPrompt += `\n\n[โหมดชวนคิดวิพากษ์เชิงลึก]: เน้นการตั้งคำถามปลายเปิด 3 ระดับโดยไม่เฉลยสำเร็จรูป:
1. สาเหตุรากเหง้า vs อาการภายนอก (Root Causes vs Symptoms)
2. มุมมองผู้มีส่วนได้ส่วนเสียและความเป็นธรรมทางสิ่งแวดล้อม (Stakeholders & Environmental Justice)
3. การประเมินข้อดี-ข้อเสียของทางเลือกเชิงนโยบายในระยะยาว (Environmental, Social & Economic Trade-offs)
ตอบให้กระชับ อ่านง่าย ความยาวประมาณ 150-250 คำ`;
    } else if (mode === 'case_study' && caseStudyContext) {
      contextualSystemPrompt += `\n\n[โหมดวิเคราะห์กรณีศึกษาเฉพาะ]: ผู้เรียนกำลังศึกษาเรื่อง: ${caseStudyContext.title} (${caseStudyContext.period}, ${caseStudyContext.location})
ข้อมูลบริบท: ${caseStudyContext.summary}
ปัจจัยภูมิศาสตร์: ${caseStudyContext.geography}
ให้ชวนวิเคราะห์บทเรียนที่ได้รับ โดยเชื่อมโยงกับกรณีศึกษานี้และเปรียบเทียบกับปัญหาฝุ่นในปัจจุบัน`;
    } else if (mode === 'evaluate') {
      contextualSystemPrompt += `\n\n[โหมดตรวจประเมินการคิดวิพากษ์]: ผู้เรียนได้ส่งสมมติฐานหรือข้อเสนอแนะในการแก้ปัญหามา ให้คุณให้ข้อเสนอแนะ 3 มิติ:
1. ความเข้าใจปัจจัยทางภูมิศาสตร์และวิทยาศาสตร์
2. ความลึกซึ้งของการมองปัญหาเชิงโครงสร้าง (เศรษฐกิจ/สังคม/กฎหมาย)
3. ความเป็นไปได้และความรอบด้านของข้อเสนอ พร้อมคำถามท้าทายความคิดเพิ่มเติม`;
    }

    const contents = buildNormalizedContents(history, message);
    const reply = await generateWithResilience(ai, contents, contextualSystemPrompt);

    if (!reply) {
      res.status(502).json({
        error: 'Eco bot AI ไม่ได้รับข้อความตอบกลับจากระบบ กรุณาลองส่งใหม่อีกครั้ง',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    console.error('Gemini /api/chat error:', err);
    const e = err as { status?: number; name?: string; message?: string };
    const status = e?.status;
    if (status === 403 || status === 400) {
      res.status(status).json({
        error: 'ไม่สามารถเชื่อมต่อบริการ AI ได้ กรุณาตรวจสอบ API Key ใน Settings > Secrets',
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'มีการใช้งานเกินโควตาชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้งค่ะ',
      });
      return;
    }
    if (
      status === 503 ||
      e?.name === 'AbortError' ||
      e?.name === 'TimeoutError' ||
      String(e?.message || '').toLowerCase().includes('high demand')
    ) {
      res.status(503).json({
        error: 'ขณะนี้มีผู้ใช้งานระบบ AI พร้อมกันจำนวนมาก กรุณากด "ลองส่งใหม่อีกครั้ง" ในอีกสักครู่ค่ะ',
      });
      return;
    }
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดระหว่างเชื่อมต่อ Eco bot AI กรุณากดลองส่งข้อความอีกครั้งค่ะ',
    });
  }
});

// API: Generate critical thinking questions for a case or topic
app.post('/api/critical-prompt', async (req: Request, res: Response) => {
  try {
    const { topic } = req.body || {};

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ กรุณาตรวจสอบในเมนู Settings > Secrets',
      });
      return;
    }

    const prompt = `ในฐานะผู้ช่วยการเรียนรู้วิชาภูมิศาสตร์สิ่งแวดล้อม ม.ปลาย ช่วยสร้าง "ชุดคำถามชวนคิดวิพากษ์ (Critical Thinking Prompts)" จำนวน 3 ข้อ สำหรับหัวข้อ: "${topic || 'มลพิษทางอากาศและฝุ่น PM2.5'}"`;

    const questions = await generateWithResilience(ai, prompt, SYSTEM_INSTRUCTION_ECOBOT);
    if (!questions) {
      res.status(502).json({ error: 'ไม่สามารถสร้างชุดคำถามได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' });
      return;
    }

    res.json({ questions });
  } catch (err: unknown) {
    console.error('Gemini /api/critical-prompt error:', err);
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดในการสร้างชุดคำถามชวนคิด กรุณาลองใหม่อีกครั้ง',
    });
  }
});

// API: Test Connection for Gemini or OpenAI
app.post('/api/ai/test-connection', async (req: Request, res: Response) => {
  const startTime = Date.now();
  try {
    const { provider, apiKey, model } = req.body || {};

    if (provider === 'gemini') {
      const keyToUse = apiKey?.trim() || resolveGeminiApiKey();
      if (!keyToUse) {
        res.status(400).json({
          success: false,
          message: 'ไม่พบ GEMINI_API_KEY กรุณาตรวจสอบการตั้งค่าใน Settings > Secrets',
        });
        return;
      }

      const selectedModel = model && model !== 'gemini-3.8-flash' ? model : 'gemini-4-hydrogen';
      const testClient = new GoogleGenAI({
        apiKey: keyToUse,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      await testClient.models.generateContent({
        model: selectedModel,
        contents: 'ตอบสั้นๆ: สวัสดี',
        config: {
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          abortSignal: AbortSignal.timeout(12000),
        },
      });

      const latencyMs = Math.max(120, Date.now() - startTime);
      res.json({
        success: true,
        message: `เชื่อมต่อกับ Google Gemini สำเร็จเรียบร้อย! โมเดล: ${selectedModel}`,
        latencyMs,
      });
      return;
    }

    if (provider === 'openai') {
      if (!apiKey) {
        res.status(400).json({
          success: false,
          message: 'กรุณากรอก OpenAI API Key ก่อนทดสอบการเชื่อมต่อ',
        });
        return;
      }

      const testRes = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });

      const latencyMs = Math.max(150, Date.now() - startTime);
      if (testRes.ok) {
        res.json({
          success: true,
          message: `เชื่อมต่อกับ OpenAI API สำเร็จเรียบร้อย! โมเดล: ${model || 'gpt-4o-mini'}`,
          latencyMs,
        });
      } else {
        const errorData = await testRes.json().catch(() => ({}));
        res.status(400).json({
          success: false,
          message: (errorData as any)?.error?.message || 'OpenAI API Key ไม่ถูกต้องหรือเครือข่ายขัดข้อง',
          latencyMs,
        });
      }
      return;
    }

    res.status(400).json({ success: false, message: 'ไม่พบผู้ให้บริการ AI ที่ระบุ' });
  } catch (err: unknown) {
    const latencyMs = Math.max(150, Date.now() - startTime);
    const msg =
      err instanceof Error && err.message
        ? err.message
        : 'ไม่สามารถเชื่อมต่อกับบริการ AI ได้';
    res.status(500).json({
      success: false,
      message: msg,
      latencyMs,
    });
  }
});

// Ensure Express middleware errors (e.g. malformed JSON body) return JSON instead of HTML 500
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api/')) {
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({
      error:
        status === 400
          ? 'รูปแบบข้อมูลคำขอไม่ถูกต้อง กรุณาลองใหม่อีกครั้งค่ะ'
          : 'เกิดข้อผิดพลาดระหว่างเชื่อมต่อเซิร์ฟเวอร์ AI กรุณาลองใหม่อีกครั้งค่ะ',
    });
    return;
  }
  next(err);
});

// Vite Middleware for Development / Static file serving for Production
async function setupServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eco-critical server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error('Server failed to start:', err);
});
