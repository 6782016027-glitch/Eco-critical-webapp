/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  RotateCcw,
  Minus,
  X,
  Sparkles,
  AlertCircle,
  Check,
  Leaf,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { sendEcoBotMessage } from '../services/aiService';
import ecobotAvatarImg from '../assets/images/ecobot_anime_avatar_1796290704047.jpg';

interface WidgetMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

const STORAGE_MESSAGES_KEY = 'ecocritical_floating_ecobot_messages_v1';
const STORAGE_OPEN_KEY = 'ecocritical_floating_ecobot_open_v1';

const QUICK_PROMPTS = [
  'ช่วยวิเคราะห์ผลกระทบสิ่งแวดล้อมของเรื่องนี้หน่อย',
  'ตั้งคำถามชวนคิดวิพากษ์เกี่ยวกับบทเรียนนี้',
  'เปรียบเทียบข้อดี-ข้อเสียของนโยบายสิ่งแวดล้อม',
];

function createWelcomeMessage(userName?: string): WidgetMessage {
  const greeting = userName ? `สวัสดีค่า ${userName}!` : 'สวัสดีค่า!';
  return {
    id: 'welcome_ecobot_ai_v2',
    role: 'model',
    content: `${greeting} เรา **Eco bot AI** เพื่อนสาวผู้ช่วยคิดวิพากษ์สิ่งแวดล้อมพร้อมลุยไปด้วยกันแล้วนะคะ 🌿\n\nไม่ว่าจะกำลังอ่านบทเรียน ดูคลังกรณีศึกษา หรือทำใบงานอยู่ ลองพิมพ์ประเด็นที่สงสัย หรือเลือกคำถามแนะนำด้านล่างมาคุยกันได้เลยน้า เราจะไม่เฉลยสำเร็จรูป แต่จะช่วยกันแกะรอยเหตุและผล มองมุมผู้มีส่วนได้ส่วนเสีย และวิเคราะห์ผลกระทบระยะยาวไปด้วยกันค่ะ!`,
    timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
  };
}

/**
 * Render clean inline bold (**text**) and line breaks without raw markdown syntax clutter.
 */
function renderFormattedContent(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, partIdx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={partIdx} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={partIdx}>{part}</React.Fragment>;
    });

    return (
      <React.Fragment key={lineIdx}>
        {renderedParts}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function detectCurrentPageContext(): string {
  if (typeof document === 'undefined') return 'หน้าเว็บไซต์ Eco-critical';
  const heading = document.querySelector('main h1, main h2, h1, h2');
  const headingText = heading?.textContent?.trim();
  if (headingText && headingText.length > 2) {
    return `หัวข้อหน้าปัจจุบัน: "${headingText.slice(0, 140)}"`;
  }
  return document.title || 'ห้องเรียนภูมิศาสตร์สิ่งแวดล้อม Eco-critical';
}

export const FloatingEcoBotWidget: React.FC = () => {
  const { currentUser } = usePortal();

  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(STORAGE_OPEN_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [messages, setMessages] = useState<WidgetMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (parsed.length === 1 && parsed[0]?.id === 'welcome_ecobot_ai') {
            return [createWelcomeMessage(currentUser?.name)];
          }
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return [createWelcomeMessage(currentUser?.name)];
  });

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [hasUnreadHint, setHasUnreadHint] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Persist messages across page/lesson navigation
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // ignore quota errors
    }
  }, [messages]);

  // Persist open/collapsed state in sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_OPEN_KEY, String(isOpen));
    } catch {
      // ignore storage errors
    }
    if (isOpen) {
      setHasUnreadHint(false);
    }
  }, [isOpen]);

  // Auto-scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Auto-resize textarea height smoothly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 112);
    el.style.height = `${Math.max(40, nextHeight)}px`;
  }, [inputValue, isOpen]);

  // Auto-dismiss reset confirmation after 4 seconds
  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => setConfirmReset(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  const handleSend = useCallback(
    async (overrideText?: string, isRetry = false) => {
      const text = (overrideText ?? inputValue).trim();
      if (!text || isLoading) return;

      const previousHistory = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      if (!isRetry) {
        const userMessage: WidgetMessage = {
          id: `usr_${Date.now()}`,
          role: 'user',
          content: text,
          timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, userMessage]);
        if (!overrideText) {
          setInputValue('');
        }
      }

      setErrorMsg(null);
      setLastFailedText(null);
      setIsLoading(true);
      setConfirmReset(false);

      try {
        const pageContext = detectCurrentPageContext();
        const reply = await sendEcoBotMessage({
          message: text,
          history: previousHistory,
          mode: 'inquiry',
          pageContext,
        });

        const botMessage: WidgetMessage = {
          id: `bot_${Date.now()}`,
          role: 'model',
          content: reply,
          timestamp: new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };

        setMessages((prev) => [...prev, botMessage]);
        if (!isOpen) {
          setHasUnreadHint(true);
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'เกิดข้อผิดพลาดในการเชื่อมต่อ Eco bot AI กรุณาลองใหม่อีกครั้ง';
        setErrorMsg(msg);
        setLastFailedText(text);
      } finally {
        setIsLoading(false);
      }
    },
    [inputValue, isLoading, messages, isOpen]
  );

  const handleResetChat = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const freshWelcome = createWelcomeMessage(currentUser?.name);
    setMessages([freshWelcome]);
    setErrorMsg(null);
    setLastFailedText(null);
    setConfirmReset(false);
    try {
      localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify([freshWelcome]));
    } catch {
      // ignore storage error
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* 1. Floating Trigger Button (Visible when chat window is minimized/closed) */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-[70] flex items-center gap-3 group">
          {/* Tooltip Pill */}
          <div className="pointer-events-none hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/95 backdrop-blur-md text-emerald-900 text-xs font-extrabold shadow-lg shadow-emerald-950/10 border border-emerald-100/80 translate-x-1 opacity-95 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-200">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>คุยกับ Eco bot AI</span>
          </div>

          {/* Main Circular Avatar Button with Soft Pulse Halo & Online Dot */}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="เปิดหน้าต่างแชท Eco bot AI — ผู้ช่วยคิดวิพากษ์สิ่งแวดล้อม"
            title="ปรึกษา Eco bot AI"
            className="relative w-15 h-15 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 p-1 shadow-xl shadow-emerald-700/30 hover:shadow-2xl hover:shadow-emerald-600/40 hover:-translate-y-1 hover:scale-105 active:scale-95 transition-all duration-250 cursor-pointer focus:outline-none focus:ring-4 focus:ring-emerald-400/40"
          >
            {/* Gentle Pulse Halo */}
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-emerald-400/40 animate-ping [animation-duration:2.8s]"
            />

            {/* Anime Avatar Portrait */}
            <div className="relative w-full h-full rounded-full overflow-hidden bg-white ring-2 ring-white">
              <img
                src={ecobotAvatarImg}
                alt="Eco bot AI"
                className="w-full h-full object-cover object-top"
              />
            </div>

            {/* Online Status Dot (Emerald Green) */}
            <span
              title="Eco bot AI ออนไลน์พร้อมสนทนา"
              className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-emerald-400 ring-2 ring-white shadow-xs flex items-center justify-center"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
            </span>

            {/* Unread Reply Indicator if replied while minimized */}
            {hasUnreadHint && (
              <span className="absolute -top-0.5 -left-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                1
              </span>
            )}
          </button>
        </div>
      )}

      {/* 2. Floating Popup Chat Window */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="หน้าต่างสนทนา Eco bot AI — ผู้ช่วยคิดวิพากษ์สิ่งแวดล้อม"
          className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 z-[75] w-full h-full sm:w-[392px] sm:h-[580px] sm:max-h-[calc(100vh-4.5rem)] bg-white sm:rounded-2xl shadow-2xl shadow-emerald-950/20 flex flex-col overflow-hidden border border-emerald-100/80 animate-in fade-in slide-in-from-bottom-4 duration-200"
        >
          {/* Header */}
          <header className="bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full overflow-hidden bg-white ring-2 ring-white/90 shadow-xs">
                  <img
                    src={ecobotAvatarImg}
                    alt="อวตาร Eco bot AI"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-300 ring-2 ring-emerald-600" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                    Eco bot AI
                  </h2>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white/20 text-[10px] font-bold">
                    <Leaf className="w-2.5 h-2.5" />
                    <span>Online</span>
                  </span>
                </div>
                <p className="text-[11px] text-emerald-50/95 truncate">
                  ผู้ช่วยคิดวิพากษ์สิ่งแวดล้อม
                </p>
              </div>
            </div>

            {/* Header Controls: Reset / Minimize / Close */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title={confirmReset ? 'คลิกอีกครั้งเพื่อยืนยันล้างประวัติแชท' : 'ล้างประวัติแชท'}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  confirmReset
                    ? 'bg-amber-400 text-slate-900'
                    : 'text-emerald-50 hover:bg-white/15 hover:text-white'
                }`}
                aria-label="ล้างประวัติแชท"
              >
                {confirmReset ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span className="text-[11px]">ยืนยัน?</span>
                  </>
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setIsOpen(false);
                }}
                title="ย่อหน้าต่างแชท"
                aria-label="ย่อหน้าต่างแชท"
                className="p-1.5 rounded-xl text-emerald-50 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setIsOpen(false);
                }}
                title="ปิดหน้าต่างแชท"
                aria-label="ปิดหน้าต่างแชท"
                className="p-1.5 rounded-xl text-emerald-50 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[#f7fbf8]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full overflow-hidden bg-white ring-1 ring-emerald-200 shadow-2xs shrink-0 mb-1">
                      <img
                        src={ecobotAvatarImg}
                        alt="Eco bot AI"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-emerald-600 text-white rounded-2xl rounded-br-xs'
                        : 'bg-white text-slate-800 rounded-2xl rounded-bl-xs border border-emerald-100/90'
                    }`}
                  >
                    <div className="break-words">
                      {isUser ? msg.content : renderFormattedContent(msg.content)}
                    </div>
                    <div
                      className={`text-[10px] mt-1.5 text-right ${
                        isUser ? 'text-emerald-100/90' : 'text-slate-400'
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex items-end gap-2 justify-start">
                <div className="w-7 h-7 rounded-full overflow-hidden bg-white ring-1 ring-emerald-200 shadow-2xs shrink-0 mb-1">
                  <img
                    src={ecobotAvatarImg}
                    alt="Eco bot AI"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="bg-emerald-50/90 text-emerald-900 border border-emerald-100 px-3.5 py-2.5 rounded-2xl rounded-bl-xs shadow-2xs flex items-center gap-2.5 text-xs font-medium">
                  <span className="inline-flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" />
                  </span>
                  <span>กำลังคิดวิเคราะห์ให้อยู่น้า...</span>
                </div>
              </div>
            )}

            {/* Error Banner */}
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="flex-1 leading-relaxed">{errorMsg}</span>
                </div>
                {lastFailedText && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSend(lastFailedText, true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold text-[11px] transition-colors cursor-pointer shadow-2xs"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>ลองส่งใหม่อีกครั้ง</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts / Suggested Questions */}
          <div className="px-3.5 pt-2.5 pb-2 bg-white border-t border-emerald-100/80 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 mb-1.5">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>คำถามแนะนำชวนคิดวิพากษ์</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleSend(prompt)}
                  className="shrink-0 px-2.5 py-1.5 rounded-xl bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900 text-[11px] font-semibold transition-colors disabled:opacity-50 cursor-pointer text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Input Area with Auto-Expanding Textarea */}
          <div className="px-3.5 pb-3.5 pt-1.5 bg-white shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2 bg-slate-50 focus-within:bg-white rounded-2xl p-1.5 border border-slate-200 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="พิมพ์คำถามหรือมุมมองที่อยากชวนคุยกับเราได้เลย..."
                disabled={isLoading}
                className="flex-1 resize-none bg-transparent px-2.5 py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none max-h-[112px] leading-snug"
              />
              <button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                aria-label="ส่งข้อความ"
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-600/25 transition-all cursor-pointer active:scale-95"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  );
};
