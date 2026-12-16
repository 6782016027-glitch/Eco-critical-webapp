/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { SYSTEM_INSTRUCTION_ECOBOT } from '../src/utils/ecoBotEngine';

export const config = {
  maxDuration: 30,
};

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
    const { message, history, mode, caseStudyContext, pageContext } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'กรุณาระบุข้อความที่ต้องการสนทนา' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ กรุณาตรวจสอบการตั้งค่า',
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
    try {
      const response = await ai.models.generateContent({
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
      reply = response.text?.trim();
    } catch {
      const backoffDelays = [700, 1500];
      for (let attempt = 0; attempt <= backoffDelays.length; attempt++) {
        try {
          const fallbackResponse = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents,
            config: {
              systemInstruction: contextualSystemPrompt,
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.MINIMAL,
              },
              abortSignal: AbortSignal.timeout(14000),
            },
          });
          reply = fallbackResponse.text?.trim();
          if (reply) break;
        } catch (fbErr) {
          if (attempt === backoffDelays.length) throw fbErr;
          await new Promise((r) => setTimeout(r, backoffDelays[attempt]));
        }
      }
    }

    if (!reply) {
      res.status(502).json({ error: 'ไม่ได้รับข้อความตอบกลับจาก Eco bot AI กรุณาลองใหม่อีกครั้งค่ะ' });
      return;
    }

    res.status(200).json({ reply });
  } catch (err: unknown) {
    console.error('Serverless /api/chat error:', err);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเชื่อมต่อ Eco bot AI กรุณาลองใหม่อีกครั้ง' });
  }
}
