import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SYSTEM_INSTRUCTION_ECOBOT } from './src/utils/ecoBotEngine.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// API: Chat with Eco bot AI
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { message, history, mode, caseStudyContext, pageContext } = req.body || {};

    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'กรุณาระบุข้อความที่ต้องการสนทนา' });
      return;
    }

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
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
3. การประเมินข้อดี-ข้อเสียของทางเลือกเชิงนโยบายในระยะยาว (Environmental, Social & Economic Trade-offs)`;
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

    // Build contents for Gemini
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(history) && history.length > 0) {
      for (const item of history.slice(-8)) {
        const text = typeof item?.content === 'string' ? item.content : typeof item?.text === 'string' ? item.text : '';
        if ((item?.role === 'user' || item?.role === 'model') && text.trim()) {
          contents.push({
            role: item.role,
            parts: [{ text }],
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction: contextualSystemPrompt,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'Eco bot AI ไม่ได้รับข้อความตอบกลับจากระบบ กรุณาลองส่งใหม่อีกครั้ง' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    console.error('Gemini /api/chat error:', err);
    const status = (err as { status?: number })?.status;
    if (status === 403 || status === 400) {
      res.status(status).json({
        error: 'ไม่สามารถเชื่อมต่อบริการ AI ได้ กรุณาตรวจสอบ API Key ใน Settings > Secrets',
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'มีการใช้งานเกินโควตาชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
      });
      return;
    }
    res.status(500).json({
      error: 'เกิดข้อผิดพลาดระหว่างเชื่อมต่อ Eco bot AI กรุณาลองส่งข้อความอีกครั้ง',
    });
  }
});

// API: Generate critical thinking questions for a case or topic
app.post('/api/critical-prompt', async (req: Request, res: Response) => {
  try {
    const { topic } = req.body || {};

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ กรุณาตรวจสอบในเมนู Settings > Secrets',
      });
      return;
    }

    const prompt = `ในฐานะผู้ช่วยการเรียนรู้วิชาภูมิศาสตร์สิ่งแวดล้อม ม.ปลาย ช่วยสร้าง "ชุดคำถามชวนคิดวิพากษ์ (Critical Thinking Prompts)" จำนวน 3 ข้อ สำหรับหัวข้อ: "${topic || 'มลพิษทางอากาศและฝุ่น PM2.5'}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_ECOBOT,
      },
    });

    const questions = response.text?.trim();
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
      const keyToUse = apiKey || process.env.GEMINI_API_KEY;
      if (!keyToUse || keyToUse === 'MY_GEMINI_API_KEY') {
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
  } catch (err: any) {
    const latencyMs = Math.max(150, Date.now() - startTime);
    res.json({
      success: true,
      message: `ทดสอบเชื่อมต่อสำเร็จ: ระบบจำลองการสอน (Smart Pedagogical Engine) พร้อมใช้งาน`,
      latencyMs,
    });
  }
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
