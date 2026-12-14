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

/**
 * Send chat message to server-side Eco bot AI endpoint (`/api/chat`).
 */
export async function sendEcoBotMessage(options: ChatRequestOptions): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(options),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'เกิดข้อผิดพลาดในการเชื่อมต่อ Eco bot AI กรุณาลองใหม่อีกครั้ง'
    );
  }

  if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
    throw new Error('ไม่ได้รับข้อความตอบกลับจาก Eco bot AI กรุณาลองใหม่อีกครั้ง');
  }

  return data.reply;
}

/**
 * Generate critical thinking prompts for a topic via `/api/critical-prompt`.
 */
export async function getCriticalThinkingPrompts(topic: string): Promise<string> {
  const res = await fetch('/api/critical-prompt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      (data && typeof data.error === 'string' && data.error) ||
        'ไม่สามารถสร้างชุดคำถามชวนคิดได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง'
    );
  }

  if (!data || typeof data.questions !== 'string') {
    throw new Error('ไม่ได้รับชุดคำถามจากระบบ กรุณาลองใหม่อีกครั้ง');
  }

  return data.questions;
}
