/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lesson, LessonIllustration } from '../../types/portal';
import { usePortal } from '../../context/PortalContext';
import { markLessonStarted } from '../../utils/lessonProgress';
import { QuizModal } from './QuizModal';
import {
  ArrowLeft,
  Clock,
  ClipboardCheck,
  Award,
  MessageCircleQuestion,
  Download,
  CheckCircle2,
  BookOpen,
  PlayCircle,
  Image as ImageIcon,
  Library,
  ExternalLink,
  Maximize2,
  X,
  Check,
  Sparkles,
} from 'lucide-react';

interface LessonDetailViewProps {
  lesson: Lesson;
  onBack: () => void;
  onConsultEcoAi?: (prompt: string, context?: unknown) => void;
}

export const LessonDetailView: React.FC<LessonDetailViewProps> = ({
  lesson,
  onBack,
  onConsultEcoAi,
}) => {
  const { quizResults } = usePortal();
  const [showQuizModal, setShowQuizModal] = useState<boolean>(false);
  const [downloadedNotice, setDownloadedNotice] = useState(false);
  const [zoomedIllustration, setZoomedIllustration] = useState<LessonIllustration | null>(null);

  const quizResult = quizResults[lesson.id];

  useEffect(() => {
    markLessonStarted(lesson.id);
  }, [lesson.id]);

  const handleDownloadSummary = () => {
    const resourceLines =
      lesson.academicResources && lesson.academicResources.length > 0
        ? [
            '',
            '------------------------------------------------------------',
            'แหล่งเรียนรู้ทางวิชาการเพิ่มเติม:',
            ...lesson.academicResources.map(
              (r, idx) => `${idx + 1}. ${r.title} — ${r.organization}\n   ${r.url}`
            ),
          ]
        : [];

    const videoLines = lesson.video
      ? [
          '',
          `วิดีโอประกอบบทเรียน: ${lesson.video.title} (${lesson.video.channel})`,
          `ลิงก์วิดีโอ: https://www.youtube.com/watch?v=${lesson.video.youtubeId}`,
        ]
      : [];

    const content = [
      `สรุปบทเรียน: ${lesson.title}`,
      `หัวข้อย่อย: ${lesson.subtitle}`,
      `หมวดหมู่: ${lesson.category} | ระดับชั้น: ${lesson.level} | ระยะเวลา: ${lesson.duration}`,
      `ผู้สอน: ${lesson.author}`,
      '------------------------------------------------------------',
      '',
      lesson.contentMarkdown.replace(/^### /gm, '\n● '),
      ...videoLines,
      ...resourceLines,
      '',
      '------------------------------------------------------------',
      'เอกสารสรุปบทเรียนจากระบบห้องเรียนภูมิศาสตร์สิ่งแวดล้อม Eco-critical',
    ].join('\n');

    const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${lesson.id}_summary.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadedNotice(true);
    setTimeout(() => setDownloadedNotice(false), 2500);
  };

  // Split markdown paragraphs so we can interleave illustrations gracefully within the reading flow
  const paragraphs = lesson.contentMarkdown.split('\n\n');

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Top Action Bar with Expressive Icons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>กลับสู่คลังบทเรียน</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleDownloadSummary}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            {downloadedNotice ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">ดาวน์โหลดสรุปแล้ว</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-emerald-600" />
                <span>ดาวน์โหลดสรุปบทเรียน</span>
              </>
            )}
          </button>

          {onConsultEcoAi && (
            <button
              onClick={() =>
                onConsultEcoAi(
                  `ผมเพิ่งศึกษาบทเรียน "${lesson.title}" อยากให้ Eco bot ช่วยตั้งคำถามชวนคิดวิพากษ์และวิเคราะห์เพิ่มเติมครับ`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <MessageCircleQuestion className="w-4 h-4 text-emerald-600" />
              <span>ถาม-ตอบ Eco bot</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Article Card */}
      <article className="edtech-card rounded-3xl overflow-hidden">
        {/* Cover Image Banner */}
        <div className="relative h-64 sm:h-80 bg-slate-100 overflow-hidden">
          <img
            src={lesson.coverUrl}
            alt={lesson.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/35 to-transparent" />

          {/* Banner Metadata & Title */}
          <div className="absolute bottom-6 left-6 right-6 text-white space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="px-3 py-1 rounded-xl bg-emerald-500/90 backdrop-blur-xs">
                {lesson.category}
              </span>
              <span className="px-3 py-1 rounded-xl bg-white/20 backdrop-blur-xs">
                {lesson.level}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/20 backdrop-blur-xs">
                <Clock className="w-3.5 h-3.5" />
                <span>{lesson.duration}</span>
              </span>
              {quizResult && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-400/95 text-emerald-950 font-bold tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    เรียนจบแล้ว · {quizResult.score}/{quizResult.total}
                  </span>
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-3xl font-extrabold text-white leading-tight">
              {lesson.title}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/95 font-medium">
              {lesson.subtitle}
            </p>
          </div>
        </div>

        {/* Lesson Body Content */}
        <div className="p-6 sm:p-10 space-y-10">
          {/* Clean Metadata Bar + Quick Section Jump Links */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 text-xs sm:text-sm text-slate-500">
            <span className="inline-flex items-center gap-2 font-medium text-slate-600">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>ผู้สอน: {lesson.author}</span>
            </span>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              {lesson.video && (
                <a
                  href="#lesson-video"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>วิดีโอประกอบ</span>
                </a>
              )}
              {lesson.illustrations && lesson.illustrations.length > 0 && (
                <a
                  href="#lesson-illustrations"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 hover:bg-teal-100 transition-colors"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>ภาพประกอบ ({lesson.illustrations.length})</span>
                </a>
              )}
              {lesson.academicResources && lesson.academicResources.length > 0 && (
                <a
                  href="#lesson-resources"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 text-sky-700 hover:bg-sky-100 transition-colors"
                >
                  <Library className="w-3.5 h-3.5" />
                  <span>แหล่งอ้างอิง ({lesson.academicResources.length})</span>
                </a>
              )}
            </div>
          </div>

          {/* ======================================================== */}
          {/* 1. EMBEDDED EDUCATIONAL VIDEO SECTION                    */}
          {/* ======================================================== */}
          {lesson.video && (
            <section id="lesson-video" className="space-y-4 scroll-mt-24">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <PlayCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                      วิดีโอสื่อการเรียนรู้ประจำบทเรียน
                    </h2>
                    <p className="text-xs text-slate-500">
                      {lesson.video.channel} · ความยาว {lesson.video.duration}
                    </p>
                  </div>
                </div>

                <a
                  href={`https://www.youtube.com/watch?v=${lesson.video.youtubeId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-xs font-bold transition-colors w-fit"
                >
                  <span>เปิดบน YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* 16:9 Responsive YouTube Embed */}
              <div className="rounded-3xl overflow-hidden bg-slate-900 shadow-[0_12px_32px_-10px_rgba(15,23,42,0.22)]">
                <div className="relative aspect-video w-full">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${lesson.video.youtubeId}?rel=0&hl=th&cc_lang_pref=th`}
                    title={lesson.video.title}
                    className="absolute inset-0 w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    loading="lazy"
                  />
                </div>
              </div>

              {/* Video Title, Summary & Key Takeaways */}
              <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50/55 space-y-3">
                <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                  {lesson.video.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lesson.video.description}
                </p>

                {lesson.video.keyTakeaways.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      <span>ประเด็นสำคัญที่ได้จากวิดีโอนี้:</span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      {lesson.video.keyTakeaways.map((point, idx) => (
                        <li
                          key={idx}
                          className="p-3 rounded-xl bg-white/90 text-xs text-slate-700 leading-relaxed flex items-start gap-2 shadow-2xs"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ======================================================== */}
          {/* 2. LESSON READING CONTENT (CLEAN TYPOGRAPHY)             */}
          {/* ======================================================== */}
          <section className="max-w-none text-slate-700 text-sm sm:text-base leading-8 space-y-6">
            {paragraphs.map((paragraph, idx) => {
              if (paragraph.startsWith('### ')) {
                return (
                  <h2
                    key={idx}
                    className="text-lg sm:text-xl font-extrabold text-slate-900 pt-2 flex items-center gap-2.5"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>{paragraph.replace('### ', '')}</span>
                  </h2>
                );
              }
              if (paragraph.startsWith('- ')) {
                const items = paragraph.split('\n- ');
                return (
                  <ul key={idx} className="space-y-2.5 pl-1">
                    {items.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-3 shrink-0" />
                        <span>{item.replace('- ', '')}</span>
                      </li>
                    ))}
                  </ul>
                );
              }
              return <p key={idx}>{paragraph}</p>;
            })}
          </section>

          {/* ======================================================== */}
          {/* 3. IN-LESSON VISUAL ILLUSTRATIONS GALLERY                */}
          {/* ======================================================== */}
          {lesson.illustrations && lesson.illustrations.length > 0 && (
            <section id="lesson-illustrations" className="space-y-4 pt-2 scroll-mt-24">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    ภาพประกอบและแผนภาพสรุปความเข้าใจ
                  </h2>
                  <p className="text-xs text-slate-500">
                    คลิกที่ภาพเพื่อขยายดูรายละเอียดแผนภาพและคำอธิบายประกอบบทเรียน
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {lesson.illustrations.map((item, index) => (
                  <figure
                    key={item.id}
                    onClick={() => setZoomedIllustration(item)}
                    className="group rounded-3xl overflow-hidden bg-slate-50/90 hover:bg-emerald-50/45 transition-all cursor-pointer shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_-8px_rgba(5,150,105,0.14)] flex flex-col"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-slate-200">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-white/95 text-emerald-800 text-[11px] font-bold shadow-xs">
                        ภาพที่ {index + 1} · {item.tag}
                      </div>
                      <div className="absolute bottom-3 right-3 w-8 h-8 rounded-xl bg-slate-900/70 text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity backdrop-blur-xs">
                        <Maximize2 className="w-4 h-4" />
                      </div>
                    </div>

                    <figcaption className="p-5 space-y-1.5 flex-1">
                      <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.caption}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* ======================================================== */}
          {/* 4. CREDIBLE ACADEMIC LEARNING RESOURCES                  */}
          {/* ======================================================== */}
          {lesson.academicResources && lesson.academicResources.length > 0 && (
            <section id="lesson-resources" className="space-y-4 pt-2 scroll-mt-24">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Library className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    แหล่งเรียนรู้และเอกสารอ้างอิงทางวิชาการเพิ่มเติม
                  </h2>
                  <p className="text-xs text-slate-500">
                    ฐานข้อมูลจากหน่วยงานรัฐ มหาวิทยาลัย และองค์กรระหว่างประเทศที่น่าเชื่อถือสำหรับศึกษาค้นคว้าต่อยอด
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                {lesson.academicResources.map((res) => (
                  <a
                    key={res.id}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group p-5 rounded-2xl bg-slate-50/85 hover:bg-emerald-50/55 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.04)]"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-white text-emerald-700 shadow-2xs">
                          {res.type}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {res.organization}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-sm sm:text-base text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                        {res.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {res.description}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white font-bold text-xs shadow-2xs transition-colors shrink-0 w-fit">
                      <span>เปิดแหล่งเรียนรู้</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* ======================================================== */}
          {/* 5. QUIZ CALLOUT SECTION                                  */}
          {/* ======================================================== */}
          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50/80 to-emerald-50/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-emerald-700">
                  กิจกรรมวัดความเข้าใจท้ายบทเรียน
                </span>
                {quizResult && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 bg-white px-2.5 py-0.5 rounded-lg shadow-2xs tabular-nums">
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      คะแนนล่าสุด {quizResult.score}/{quizResult.total}
                    </span>
                  </span>
                )}
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                แบบทดสอบท้ายบทเรียน ({lesson.quizzes.length} ข้อ)
              </h3>
              <p className="text-xs sm:text-sm text-slate-600">
                ทำแบบทดสอบเพื่อบันทึกความก้าวหน้าและสะสมคะแนนสู่ใบประกาศนียบัตร
              </p>
            </div>

            <button
              onClick={() => setShowQuizModal(true)}
              className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-[0_8px_20px_-6px_rgba(5,150,105,0.45)] transition-all shrink-0 inline-flex items-center gap-2 cursor-pointer"
            >
              <ClipboardCheck className="w-5 h-5" />
              <span>{quizResult ? 'ทำแบบทดสอบอีกครั้ง' : 'เริ่มทำแบบทดสอบ'}</span>
            </button>
          </div>
        </div>
      </article>

      {/* Illustration Zoom Lightbox Modal */}
      {zoomedIllustration && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setZoomedIllustration(null)}
        >
          <div
            className="w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-slate-900">
              <img
                src={zoomedIllustration.imageUrl}
                alt={zoomedIllustration.title}
                className="w-full max-h-[68vh] object-contain mx-auto"
              />
              <button
                onClick={() => setZoomedIllustration(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-slate-900/75 hover:bg-slate-900 text-white cursor-pointer"
                aria-label="ปิดภาพขยาย"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-1.5">
              <span className="text-xs font-bold text-emerald-700">
                {zoomedIllustration.tag}
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                {zoomedIllustration.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {zoomedIllustration.caption}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Quiz Modal */}
      {showQuizModal && (
        <QuizModal lesson={lesson} onClose={() => setShowQuizModal(false)} />
      )}
    </div>
  );
};
