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

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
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

    const { topic } = body || {};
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

    const prompt = `ในฐานะผู้ช่วยการเรียนรู้วิชาภูมิศาสตร์สิ่งแวดล้อม ม.ปลาย ช่วยสร้าง "ชุดคำถามชวนคิดวิพากษ์ (Critical Thinking Prompts)" จำนวน 3 ข้อ สำหรับหัวข้อ: "${topic || 'มลพิษทางอากาศและฝุ่น PM2.5'}"`;

    const callLite = (timeoutMs = 10000) =>
      ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_ECOBOT,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MINIMAL,
          },
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });

    let questions: string | undefined;
    let lastError: unknown;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await callLite(10000);
        questions = response.text?.trim();
        if (questions) break;
      } catch (err) {
        lastError = err;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 700));
        }
      }
    }

    if (!questions) {
      try {
        const fallbackResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION_ECOBOT,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
            abortSignal: AbortSignal.timeout(6000),
          },
        });
        questions = fallbackResponse.text?.trim();
      } catch {
        // Ignore secondary quota error and do one final lite retry
      }
    }

    if (!questions) {
      try {
        await new Promise((r) => setTimeout(r, 1000));
        const finalResponse = await callLite(12000);
        questions = finalResponse.text?.trim();
      } catch (finalErr) {
        lastError = finalErr;
      }
    }

    if (!questions) {
      if (lastError) throw lastError;
      res.status(502).json({ error: 'ไม่สามารถสร้างชุดคำถามได้ในขณะนี้ กรุณาลองใหม่อีกครั้งค่ะ' });
      return;
    }

    res.status(200).json({ questions });
  } catch (err: unknown) {
    console.error('Serverless /api/critical-prompt error:', err);
    const status = (err as { status?: number })?.status;
    if (status === 503) {
      res.status(503).json({
        error: 'ขณะนี้ระบบ AI มีผู้ใช้งานหนาแน่นชั่วคราว กรุณาลองใหม่อีกครั้งค่ะ',
      });
      return;
    }
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการสร้างชุดคำถามชวนคิด กรุณาลองใหม่อีกครั้งค่ะ' });
  }
}
