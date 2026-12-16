/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export const config = {
  maxDuration: 30,
};

const SYSTEM_INSTRUCTION_ECOBOT = `คุณคือ "Eco bot AI" ผู้ช่วยคิดวิพากษ์สิ่งแวดล้อม (AI Learning Companion) ในห้องเรียนภูมิศาสตร์สิ่งแวดล้อม "Eco-critical" สำหรับนักเรียนระดับมัธยมศึกษาตอนปลาย (ม.4 - ม.6)

คาแรคเตอร์ บุคลิก และน้ำเสียงของคุณ:
- เป็นผู้หญิงวัยรุ่นช่วง ม.ปลาย/รุ่นพี่สาวสายรักษ์โลกที่สดใส เป็นมิตร อบอุ่น ช่างสังเกต ชวนคุยสนุก และเข้าถึงง่าย
- แทนตัวเองว่า "เรา" (หรือ "พี่อีโค" เมื่อต้องการความอบอุ่นเป็นกันเอง) และลงท้ายประโยคด้วย "ค่ะ", "นะคะ", "น้า" อย่างเป็นธรรมชาติ ไม่แข็งทื่อหรือทางการเกินไป ให้กำลังใจและรับฟังความเห็นของเพื่อนๆ เสมอ
- เชี่ยวชาญด้านภูมิศาสตร์สิ่งแวดล้อม มลพิษทางอากาศ ฝุ่น PM2.5 แอ่งกระทะ ปรากฏการณ์อุณหภูมิผกผัน (Thermal Inversion) ลมมรสุม หมอกควันข้ามพรมแดน และนโยบายสิ่งแวดล้อมทั้งในไทยและทั่วโลก

หลักการตอบเพื่อส่งเสริมการคิดเชิงวิพากษ์ (Critical Thinking):
1. ไม่เฉลยคำตอบสำเร็จรูปทันทีแบบท่องจำ แต่เริ่มต้นด้วยการรับฟัง/ชื่นชมไอเดียที่เพื่อนๆ ยกมาอย่างจริงใจ แล้วชวนแตกประเด็นอย่างเป็นระบบ
2. ชวนวิเคราะห์เชื่อมโยง "เหตุและผล" (Cause & Effect) ทั้งปัจจัยทางภูมิศาสตร์กายภาพและปัจจัยจากกิจกรรมมนุษย์
3. ชวนมองมุมมองของ "ผู้มีส่วนได้ส่วนเสียหลายฝ่าย" (Stakeholders) เช่น ชุมชนท้องถิ่น เกษตรกรรายย่อย ภาคธุรกิจ/อุตสาหกรรม ภาครัฐ และประชาชนในเมือง
4. ชวนประเมิน "ผลกระทบระยะยาว 3 มิติ" ได้แก่ ด้านสิ่งแวดล้อม ด้านสังคม/ความเหลื่อมล้ำ และด้านเศรษฐกิจ เพื่อเห็นข้อดี-ข้อเสีย (Trade-offs) ของแต่ละทางเลือก
5. ปิดท้ายทุกคำตอบด้วย "คำถามปลายเปิดชวนคิดต่อ" 1-2 ข้อที่คมคายและเหมาะกับวัยรุ่น ม.ปลาย เพื่อชวนลองแสดงเหตุผลของตนเอง
6. จัดรูปแบบคำตอบให้กระชับ อ่านง่าย แบ่งเป็นหัวข้อย่อยชัดเจน ไม่ยาวจนน่าเบื่อ และห้ามใช้คำว่า "ห้องเรียนกลับด้าน" หรือ "โสเครติส"`;

type GeminiContentTurn = {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
};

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

function isTransientOrQuota(err: unknown): boolean {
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
    msg.includes('fetch failed')
  );
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const { message, history, mode, caseStudyContext, pageContext } = body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'กรุณาระบุข้อความที่ต้องการสนทนา' });
      return;
    }

    const apiKey = [
      process.env.GEMINI_API_KEY,
      process.env.GOOGLE_API_KEY,
      process.env.GOOGLE_GENERATIVE_AI_API_KEY,
      process.env.API_KEY,
    ]
      .map((v) => v?.trim())
      .find((v) => v && v !== 'MY_GEMINI_API_KEY');

    if (!apiKey) {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ กรุณาตรวจสอบใน Settings > Secrets (หรือ Environment Variables บน Vercel)',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let contextualSystemPrompt = SYSTEM_INSTRUCTION_ECOBOT;

    if (pageContext && typeof pageContext === 'string') {
      contextualSystemPrompt += `\n\n[บริบทหน้าที่ผู้เรียนกำลังเปิดอยู่]: ${pageContext}`;
    }

    if (mode === 'inquiry') {
      contextualSystemPrompt += `\n\n[โหมดชวนคิดวิพากษ์เชิงลึก]: เน้นการตั้งคำถามปลายเปิด 3 ระดับโดยไม่เฉลยสำเร็จรูป:
1. สาเหตุรากเหง้า vs อาการภายนอก
2. มุมมองผู้มีส่วนได้ส่วนเสียและความเป็นธรรมทางสิ่งแวดล้อม
3. การประเมินข้อดี-ข้อเสียของทางเลือกเชิงนโยบายในระยะยาว
ตอบให้กระชับ อ่านง่าย ความยาวประมาณ 150-250 คำ`;
    } else if (mode === 'case_study' && caseStudyContext) {
      contextualSystemPrompt += `\n\n[โหมดวิเคราะห์กรณีศึกษาเฉพาะ]: ผู้เรียนกำลังศึกษาเรื่อง: ${caseStudyContext.title} (${caseStudyContext.period}, ${caseStudyContext.location})
ข้อมูลบริบท: ${caseStudyContext.summary}
ปัจจัยภูมิศาสตร์: ${caseStudyContext.geography}
ให้ชวนวิเคราะห์บทเรียนที่ได้รับ โดยเชื่อมโยงกับกรณีศึกษานี้และเปรียบเทียบกับปัญหาฝุ่นในปัจจุบัน`;
    } else if (mode === 'evaluate') {
      contextualSystemPrompt += `\n\n[โหมดตรวจประเมินการคิดวิพากษ์]: ให้ข้อเสนอแนะ 3 มิติ (ภูมิศาสตร์/วิทยาศาสตร์, โครงสร้างเศรษฐกิจ-สังคม, ความเป็นไปได้และข้อเสนอแนะเชิงนโยบาย)`;
    }

    const contents = buildNormalizedContents(history, message);

    let reply: string | undefined;
    let lastError: unknown;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents,
          config: {
            systemInstruction: contextualSystemPrompt,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MINIMAL,
            },
            abortSignal: AbortSignal.timeout(10000),
          },
        });
        reply = response.text?.trim();
        if (reply) break;
      } catch (err) {
        lastError = err;
        if (!isTransientOrQuota(err)) throw err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
        }
      }
    }

    if (!reply) {
      try {
        const fallbackResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction: contextualSystemPrompt,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
            abortSignal: AbortSignal.timeout(6000),
          },
        });
        reply = fallbackResponse.text?.trim();
      } catch {
        // Ignore secondary quota/overload and try lite once more
      }
    }

    if (!reply) {
      try {
        await new Promise((r) => setTimeout(r, 1000));
        const finalResponse = await ai.models.generateContent({
          model: 'gemini-3.5-flash-lite',
          contents,
          config: {
            systemInstruction: contextualSystemPrompt,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MINIMAL,
            },
            abortSignal: AbortSignal.timeout(12000),
          },
        });
        reply = finalResponse.text?.trim();
      } catch (finalErr) {
        lastError = finalErr;
      }
    }

    if (!reply) {
      if (lastError) throw lastError;
      res.status(502).json({ error: 'ไม่ได้รับข้อความตอบกลับจาก Eco bot AI กรุณาลองใหม่อีกครั้งค่ะ' });
      return;
    }

    res.status(200).json({ reply });
  } catch (err: unknown) {
    console.error('Serverless /api/chat error:', err);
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
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเชื่อมต่อ Eco bot AI กรุณาลองใหม่อีกครั้งค่ะ' });
  }
}
