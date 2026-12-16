/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ChatRequestOptions {
  message: string;
  history?: Array<{ role: 'user' | 'model'; content: string }>;
  mode?: 'inquiry' | 'case_study' | 'general' | 'evaluate';
  pageContext?: string;
  caseStudyContext?: {
    title?: string;
    period?: string;
    location?: string;
    summary?: string;
    geography?: string;
  } | null;
}

async function postJsonWithRetry(
  url: string,
  payload: unknown,
  timeoutMs = 45000
): Promise<{ res: Response; data: any }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      await new Promise((r) => setTimeout(r, 900));
      res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    }

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await res.json().catch(() => null)
      : null;

    return { res, data };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Send chat message to server-side Eco bot AI endpoint (`/api/chat`).
 */
export async function sendEcoBotMessage(options: ChatRequestOptions): Promise<string> {
  try {
    const { res, data } = await postJsonWithRetry('/api/chat', options, 45000);

    if (!res.ok) {
      throw new Error(
        (data && typeof data.error === 'string' && data.error) ||
          `ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ AI ได้ในขณะนี้ (รหัส ${res.status}) กรุณาลองใหม่อีกครั้งค่ะ`
      );
    }

    if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
      throw new Error('ไม่ได้รับข้อความตอบกลับจาก Eco bot AI กรุณาลองใหม่อีกครั้งค่ะ');
    }

    return data.reply;
  } catch (err: unknown) {
    if ((err as Error)?.name === 'AbortError') {
      throw new Error('การเชื่อมต่อใช้เวลานานเกินกำหนด กรุณากด "ลองส่งใหม่อีกครั้ง" นะคะ');
    }
    throw err;
  }
}

/**
 * Generate critical thinking prompts for a topic via `/api/critical-prompt`.
 */
export async function getCriticalThinkingPrompts(topic: string): Promise<string> {
  try {
    const { res, data } = await postJsonWithRetry('/api/critical-prompt', { topic }, 45000);

    if (!res.ok) {
      throw new Error(
        (data && typeof data.error === 'string' && data.error) ||
          `ไม่สามารถสร้างชุดคำถามชวนคิดได้ในขณะนี้ (รหัส ${res.status})`
      );
    }

    if (!data || typeof data.questions !== 'string') {
      throw new Error('ไม่ได้รับชุดคำถามจากระบบ กรุณาลองใหม่อีกครั้งค่ะ');
    }

    return data.questions;
  } catch (err: unknown) {
    if ((err as Error)?.name === 'AbortError') {
      throw new Error('การเชื่อมต่อใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้งค่ะ');
    }
    throw err;
  }
}
