/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  ClipboardCheck,
  MessageSquare,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  AlertCircle,
  ChevronRight,
  FileText,
  TrendingUp,
  PlayCircle,
  Award,
  CalendarClock,
  SlidersHorizontal,
  MessageCircleQuestion,
  Download,
  Sparkles,
  X,
  Printer,
  Check,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { getStartedLessons, getLessonStatus } from '../../utils/lessonProgress';
import classroomBgImg from '../../assets/images/classroom_bg_1794300175352.jpg';
import ecoLogoImg from '../../assets/images/ecocritical_logo_1794300369798.jpg';
import thaiStudentsPm25HeroImg from '../../assets/images/anime_thai_students_hero_1796202752634.jpg';
import thaiStudentsPlantingImg from '../../assets/images/anime_thai_students_planting_1796202754473.jpg';
import thaiStudentsBikeImg from '../../assets/images/anime_thai_students_airlab_1796202756909.jpg';

interface ClassroomHomeProps {
  onNavigateTab: (
    tab:
      | 'home'
      | 'lessons'
      | 'cases'
      | 'forum'
      | 'simulator'
      | 'ecobot'
      | 'teacher_dashboard'
      | 'worksheets'
      | 'schedule'
  ) => void;
  onOpenLesson: (lessonId: string) => void;
}

export const ClassroomHome: React.FC<ClassroomHomeProps> = ({
  onNavigateTab,
  onOpenLesson,
}) => {
  const {
    currentUser,
    login,
    register,
    lessons,
    quizResults,
    forumTopics,
  } = usePortal();

  const [showCertificateModal, setShowCertificateModal] = useState(false);

  // Guest fallback login/register states (retained for standalone safety)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSuccess, setLoginSuccess] = useState<string | null>(null);

  const [regName, setRegName] = useState('');
  const [regGrade, setRegGrade] = useState('มัธยมศึกษาปีที่ 5');
  const [regRoom, setRegRoom] = useState('ม.5/1');
  const [regStudentId, setRegStudentId] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState<string | null>(null);

  const startedLessons = useMemo(() => getStartedLessons(), [lessons, quizResults]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginSuccess(null);

    if (!username.trim() || !password) {
      setLoginError('กรุณากรอกชื่อผู้ใช้และรหัสผ่านให้ครบถ้วน');
      return;
    }

    const res = login(username, password);
    if (res.success) {
      setLoginSuccess(res.message);
      setUsername('');
      setPassword('');
      if (res.user?.role === 'admin' || res.user?.role === 'teacher') {
        onNavigateTab('teacher_dashboard');
      } else {
        onNavigateTab('home');
      }
    } else {
      setLoginError(res.message);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setRegSuccess(null);

    if (!regName.trim() || !regUsername.trim() || !regPassword) {
      setRegError('กรุณากรอกข้อมูลที่จำเป็น (*) ให้ครบถ้วน');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร');
      return;
    }

    const res = register({
      name: regName.trim(),
      username: regUsername.trim(),
      password: regPassword,
      studentId: regStudentId.trim() || `STD-${Math.floor(1000 + Math.random() * 9000)}`,
      gradeClass: `${regGrade} (${regRoom})`,
    });

    if (res.success) {
      setRegSuccess(res.message);
      setRegName('');
      setRegUsername('');
      setRegPassword('');
      setRegStudentId('');
    } else {
      setRegError(res.message);
    }
  };

  // ========================================================
  // LOGGED-IN STUDENT MODERN EDTECH DASHBOARD
  // ========================================================
  if (currentUser) {
    const totalLessons = lessons.length;
    const completedQuizzesCount = lessons.filter((l) => Boolean(quizResults[l.id])).length;
    const averageScore =
      completedQuizzesCount > 0
        ? Math.round(
            Object.values(quizResults).reduce(
              (acc, curr) => acc + (curr.total > 0 ? (curr.score / curr.total) * 100 : 0),
              0
            ) / completedQuizzesCount
          )
        : 0;

    const completionRate =
      totalLessons > 0 ? Math.min(100, Math.round((completedQuizzesCount / totalLessons) * 100)) : 0;

    // Pick next lesson to continue: prefer an in-progress lesson first, then first uncompleted, else first lesson
    const nextLessonToContinue =
      lessons.find((l) => getLessonStatus(l.id, quizResults, startedLessons) === 'in_progress') ||
      lessons.find((l) => !quizResults[l.id]) ||
      lessons[0];

    const quickTools = [
      {
        id: 'lessons',
        title: 'บทเรียน & วิดีโอ',
        desc: 'เนื้อหาภูมิศาสตร์สิ่งแวดล้อม ม.ปลาย ครบ 4 บท พร้อมแบบทดสอบท้ายบท',
        cta: 'เปิดคลังบทเรียน',
        icon: PlayCircle,
        iconBg: 'bg-emerald-100 text-emerald-700',
        ctaColor: 'text-emerald-700',
      },
      {
        id: 'worksheets',
        title: 'ใบงาน & สมุดอนุทิน',
        desc: 'ทำใบงานดิจิทัล 3 ชุด และบันทึกการคิดวิพากษ์ 4 มิติส่งครูผู้สอน',
        cta: 'เปิดใบงานและอนุทิน',
        icon: FileText,
        iconBg: 'bg-teal-100 text-teal-700',
        ctaColor: 'text-teal-700',
      },
      {
        id: 'ecobot',
        title: 'ถาม-ตอบ Eco bot',
        desc: 'ปรึกษาและฝึกคิดวิเคราะห์สาเหตุ กลไกภูมิศาสตร์ และนโยบายอากาศสะอาด',
        cta: 'เริ่มสนทนากับ Eco bot',
        icon: MessageCircleQuestion,
        iconBg: 'bg-sky-100 text-sky-700',
        ctaColor: 'text-sky-700',
      },
      {
        id: 'cases',
        title: 'กรณีศึกษา & แผนที่โลก',
        desc: 'สำรวจ 9 วิกฤตมลพิษสำคัญ เช่น เชียงใหม่ ลอนดอน 1952 แม่เมาะ และแอลเอ',
        cta: 'สำรวจแผนที่กรณีศึกษา',
        icon: Compass,
        iconBg: 'bg-amber-100 text-amber-700',
        ctaColor: 'text-amber-700',
      },
      {
        id: 'simulator',
        title: 'แล็บผกผันอุณหภูมิ',
        desc: 'ทดลองปรับปัจจัยความสูงภูเขาและอุณหภูมิเพื่อดูการกักขังฝุ่น PM2.5',
        cta: 'เข้าสู่ห้องแล็บจำลอง',
        icon: SlidersHorizontal,
        iconBg: 'bg-cyan-100 text-cyan-700',
        ctaColor: 'text-cyan-700',
      },
      {
        id: 'schedule',
        title: 'นัดหมายอภิปรายสด',
        desc: 'ตรวจสอบปฏิทินและตารางเวลาเสวนาแลกเปลี่ยนมุมมองร่วมกับครูและเพื่อน',
        cta: 'ดูตารางนัดหมาย',
        icon: CalendarClock,
        iconBg: 'bg-violet-100 text-violet-700',
        ctaColor: 'text-violet-700',
      },
    ] as const;

    return (
      <div className="space-y-8 animate-in fade-in duration-200">
        {/* ======================================================== */}
        {/* 1. 2-COLUMN MODERN EDTECH HERO BANNER                    */}
        {/* Left: Welcome + CTA | Right: Clean Unobstructed Art      */}
        {/* ======================================================== */}
        <section className="edtech-card rounded-3xl overflow-hidden bg-gradient-to-br from-white via-emerald-50/45 to-teal-50/50">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Column: Inspiring Welcome Message + Primary CTA */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-700">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>สวัสดี, {currentUser.name}</span>
                {currentUser.gradeClass && (
                  <>
                    <span className="text-emerald-300">·</span>
                    <span className="text-slate-500 font-medium">{currentUser.gradeClass}</span>
                  </>
                )}
              </div>

              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-extrabold text-slate-900 tracking-tight leading-[1.25]">
                  พร้อมลุยโลกภูมิศาสตร์สิ่งแวดล้อม
                  <span className="block text-emerald-700 mt-1">
                    และไขความลับวิกฤตฝุ่น PM2.5 แล้วหรือยัง?
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  เรียนรู้ผ่านกรณีศึกษาจริงทั่วโลก ทดลองในห้องแล็บภูมิศาสตร์ และฝึกคิดวิพากษ์อย่างเป็นระบบ ตามมาตรฐานสาระภูมิศาสตร์ ม.ปลาย (ส 5.1 & ส 5.2)
                </p>
              </div>

              {/* Clean Action Row (Completely separated from illustration, NO logout button) */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => onNavigateTab('lessons')}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm sm:text-base shadow-[0_10px_24px_-6px_rgba(5,150,105,0.45)] transition-all cursor-pointer"
                >
                  <BookOpen className="w-5 h-5" />
                  <span>เข้าสู่บทเรียน ม.ปลาย</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onNavigateTab('ecobot')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-800 font-bold text-sm shadow-sm transition-colors cursor-pointer"
                >
                  <Bot className="w-5 h-5 text-emerald-600" />
                  <span>ถาม-ตอบ Eco bot</span>
                </button>
              </div>
            </div>

            {/* Right Column: Clean Unobstructed Student Illustration */}
            <div className="lg:col-span-5 relative min-h-[230px] sm:min-h-[280px] lg:min-h-[340px] bg-emerald-100/40 overflow-hidden">
              <img
                src={thaiStudentsPm25HeroImg}
                alt="นักเรียนมัธยมไทยในห้องเรียนภูมิศาสตร์สิ่งแวดล้อมและอากาศสะอาด"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 2. GAMIFIED & ACTIONABLE LEARNING PROGRESS CARD          */}
        {/* Thicker Gradient Bar + Lesson Checkpoints + Continue CTA */}
        {/* ======================================================== */}
        <section className="edtech-card rounded-3xl p-6 sm:p-7 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  ความก้าวหน้าการเรียนรู้ของคุณ
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {completionRate === 100
                    ? 'ยอดเยี่ยมมาก! คุณพิชิตบทเรียนและแบบทดสอบครบทุกบทแล้ว'
                    : `สำเร็จแล้ว ${completedQuizzesCount} จาก ${totalLessons} บทเรียน · เหลืออีก ${Math.max(
                        0,
                        totalLessons - completedQuizzesCount
                      )} บทเพื่อรับใบประกาศนียบัตร`}
                </p>
              </div>
            </div>

            {/* Actionable Controls: Continue Learning + Certificate */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {nextLessonToContinue && (
                <button
                  onClick={() => onOpenLesson(nextLessonToContinue.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-[0_8px_18px_-6px_rgba(5,150,105,0.45)] transition-all cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>{completionRate === 100 ? 'ทบทวนบทเรียน' : 'เริ่มเรียนต่อ'}</span>
                </button>
              )}

              <button
                onClick={() => setShowCertificateModal(true)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-bold text-sm transition-colors cursor-pointer ${
                  completionRate === 100
                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-800'
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                }`}
              >
                <Award className={`w-4 h-4 ${completionRate === 100 ? 'text-amber-500' : 'text-slate-500'}`} />
                <span>ใบประกาศนียบัตร</span>
              </button>
            </div>
          </div>

          {/* Thicker Vibrant Gradient Progress Bar + Big Tabular Readout */}
          <div className="space-y-2.5">
            <div className="flex items-end justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-emerald-700 tabular-nums leading-none">
                  {completionRate}%
                </span>
                <span className="text-xs sm:text-sm font-semibold text-slate-500">
                  เสร็จสมบูรณ์
                </span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums">
                {completedQuizzesCount} / {totalLessons} บทเรียน
              </span>
            </div>

            <div className="w-full h-4 sm:h-5 rounded-full bg-emerald-50 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-500 to-emerald-600 transition-all duration-700 ease-out"
                style={{ width: `${Math.max(completionRate > 0 ? completionRate : 4, 4)}%` }}
              />
            </div>
          </div>

          {/* Interactive Lesson Checkpoints (บทที่ 1 - บทที่ 4) */}
          <div className="pt-2">
            <div className="text-xs font-bold text-slate-400 mb-3">
              ด่านการเรียนรู้ตามบทเรียน (คลิกที่ด่านเพื่อเข้าเรียนได้ทันที)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {lessons.map((lesson, idx) => {
                const status = getLessonStatus(lesson.id, quizResults, startedLessons);
                const result = quizResults[lesson.id];
                const isNext = nextLessonToContinue?.id === lesson.id && status !== 'completed';
                const shortTitle = lesson.title.replace(/^บทที่\s*\d+\s*:\s*/, '');

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className={`group text-left p-4 rounded-2xl transition-all cursor-pointer flex items-start gap-3 ${
                      status === 'completed'
                        ? 'bg-emerald-50/75 hover:bg-emerald-100/70'
                        : isNext
                        ? 'bg-teal-50/80 ring-2 ring-emerald-500/40 hover:bg-teal-50'
                        : 'bg-slate-50/80 hover:bg-emerald-50/50'
                    }`}
                  >
                    {/* Checkpoint Node Icon */}
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-extrabold text-sm transition-transform group-hover:scale-105 ${
                        status === 'completed'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : status === 'in_progress' || isNext
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'bg-white text-slate-500 shadow-2xs'
                      }`}
                    >
                      {status === 'completed' ? (
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      ) : status === 'in_progress' ? (
                        <PlayCircle className="w-5 h-5" />
                      ) : (
                        <span>{idx + 1}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-extrabold text-slate-900">
                          บทที่ {idx + 1}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md tabular-nums ${
                            status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : status === 'in_progress'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-white text-slate-500'
                          }`}
                        >
                          {status === 'completed'
                            ? result
                              ? `ผ่าน ${result.score}/${result.total}`
                              : 'เรียนจบแล้ว'
                            : status === 'in_progress'
                            ? 'กำลังเรียน'
                            : 'ยังไม่เริ่ม'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-snug group-hover:text-emerald-800 transition-colors">
                        {shortTitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* 3. CLEAN STAT SUMMARY ROW                                */}
        {/* ======================================================== */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('lessons')}
            className="edtech-card edtech-card-hover rounded-2xl p-5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500">บทเรียนทั้งหมด</span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {totalLessons} บทเรียน
            </div>
            <p className="text-xs text-emerald-700 mt-1 font-medium">มาตรฐาน ส 5.1 & ส 5.2</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('lessons')}
            className="edtech-card edtech-card-hover rounded-2xl p-5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500">แบบทดสอบท้ายบท</span>
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <ClipboardCheck className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {completedQuizzesCount} / {totalLessons}
            </div>
            <p className="text-xs text-sky-700 mt-1 font-medium tabular-nums">
              {completedQuizzesCount > 0 ? `คะแนนเฉลี่ย ${averageScore}%` : 'พร้อมทำแบบทดสอบ'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('worksheets')}
            className="edtech-card edtech-card-hover rounded-2xl p-5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500">ใบงาน & อนุทิน</span>
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <Download className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">3 ใบงาน</div>
            <p className="text-xs text-teal-700 mt-1 font-medium">พร้อมสมุดบันทึก 4 มิติ</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('forum')}
            className="edtech-card edtech-card-hover rounded-2xl p-5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500">เว็บบอร์ดอภิปราย</span>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
              {forumTopics.length} กระทู้
            </div>
            <p className="text-xs text-indigo-700 mt-1 font-medium">แลกเปลี่ยนมุมมองในชั้นเรียน</p>
          </button>
        </section>

        {/* ======================================================== */}
        {/* 4. FEATURED LESSONS WITH THUMBNAILS & CLEAR STATUS       */}
        {/* ======================================================== */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                บทเรียนภูมิศาสตร์สิ่งแวดล้อม ม.ปลาย
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                เลือกบทเรียนเพื่อศึกษาเนื้อหา ดาวน์โหลดสรุป และทำแบบทดสอบเก็บคะแนน
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('lessons')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer self-start sm:self-auto"
            >
              <span>ดูบทเรียนทั้งหมด ({lessons.length} บท)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {lessons.map((lesson, idx) => {
              const status = getLessonStatus(lesson.id, quizResults, startedLessons);
              const result = quizResults[lesson.id];

              return (
                <div
                  key={lesson.id}
                  onClick={() => onOpenLesson(lesson.id)}
                  className="edtech-card edtech-card-hover rounded-3xl overflow-hidden cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    {/* Full-bleed Lesson Thumbnail */}
                    <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                      <img
                        src={lesson.coverUrl}
                        alt={lesson.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-transparent to-transparent" />

                      {/* Status Badge (Top Left) */}
                      <div className="absolute top-3.5 left-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold backdrop-blur-md shadow-xs ${
                            status === 'completed'
                              ? 'bg-emerald-600/95 text-white'
                              : status === 'in_progress'
                              ? 'bg-amber-500/95 text-white'
                              : 'bg-white/95 text-slate-700'
                          }`}
                        >
                          {status === 'completed' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>เรียนจบแล้ว</span>
                            </>
                          ) : status === 'in_progress' ? (
                            <>
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>กำลังเรียน</span>
                            </>
                          ) : (
                            <>
                              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                              <span>ยังไม่เริ่ม</span>
                            </>
                          )}
                        </span>
                      </div>

                      {/* Duration (Bottom Right) */}
                      <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900/75 text-white text-xs font-semibold backdrop-blur-xs">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{lesson.duration}</span>
                      </div>

                      {/* Score if Completed (Bottom Left) */}
                      {result && (
                        <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/95 text-emerald-800 text-xs font-bold shadow-xs tabular-nums">
                          <Award className="w-3.5 h-3.5 text-emerald-600" />
                          <span>
                            คะแนน {result.score}/{result.total}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Lesson Info */}
                    <div className="p-5 sm:p-6 space-y-2">
                      <div className="text-xs font-semibold text-emerald-700">
                        บทที่ {idx + 1} · {lesson.category}
                      </div>
                      <h3 className="font-extrabold text-base sm:text-lg text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug line-clamp-2">
                        {lesson.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed">
                        {lesson.description}
                      </p>
                    </div>
                  </div>

                  {/* Clean Action Footer */}
                  <div className="px-5 sm:px-6 py-4 bg-slate-50/70 flex items-center justify-between text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
                      <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                      <span>แบบทดสอบ {lesson.quizzes.length} ข้อ</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 group-hover:translate-x-1 transition-transform">
                      <span>
                        {status === 'completed'
                          ? 'ทบทวนบทเรียน'
                          : status === 'in_progress'
                          ? 'เรียนต่อ'
                          : 'เริ่มเรียนบทนี้'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ======================================================== */}
        {/* 5. INTERACTIVE LEARNING TOOLS GRID (EXPRESSIVE ICONS)    */}
        {/* ======================================================== */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                เครื่องมือและกิจกรรมห้องเรียน
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                เลือกกิจกรรมที่ต้องการเรียนรู้ ทั้งแบบทดสอบ ใบงาน แผนที่ และผู้ช่วย AI
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {quickTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigateTab(tool.id)}
                  className="edtech-card edtech-card-hover rounded-3xl p-6 text-left cursor-pointer group flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3.5">
                    <div
                      className={`w-12 h-12 rounded-2xl ${tool.iconBg} flex items-center justify-center group-hover:scale-105 transition-transform`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-extrabold text-base text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {tool.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                        {tool.desc}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold ${tool.ctaColor} group-hover:translate-x-1 transition-transform`}
                  >
                    <span>{tool.cta}</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ======================================================== */}
        {/* 6. VISUAL STUDENT STORY HIGHLIGHTS                       */}
        {/* ======================================================== */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              กิจกรรมรักษ์โลกและสื่อการเรียนรู้ภาพประกอบ
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              เชื่อมโยงความรู้ในห้องเรียนสู่การลงมือทำจริงในโรงเรียนและชุมชน
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div
              onClick={() => onNavigateTab('cases')}
              className="edtech-card edtech-card-hover rounded-3xl overflow-hidden cursor-pointer group flex flex-col"
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src={thaiStudentsPlantingImg}
                  alt="นักเรียนมัธยมไทยร่วมใจปลูกต้นไม้เพิ่มพื้นที่สีเขียว"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-4 text-xs font-bold text-white bg-emerald-600/90 backdrop-blur-xs px-3 py-1 rounded-xl">
                  มาตรฐาน ส 5.2 · พื้นที่สีเขียว
                </span>
              </div>
              <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900 group-hover:text-emerald-700 transition-colors">
                    เยาวชนร่วมใจจัดการสิ่งแวดล้อมและฟื้นฟูระบบนิเวศ
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    สำรวจกรณีศึกษาการอนุรักษ์ทรัพยากรธรรมชาติ และแนวทางการแก้ปัญหามลพิษอย่างยั่งยืนจากทั่วโลก
                  </p>
                </div>
                <div className="pt-3 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                  <span>สำรวจกรณีศึกษาและแผนที่</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>

            <div
              onClick={() => onNavigateTab('simulator')}
              className="edtech-card edtech-card-hover rounded-3xl overflow-hidden cursor-pointer group flex flex-col"
            >
              <div className="relative aspect-[16/9] overflow-hidden">
                <img
                  src={thaiStudentsBikeImg}
                  alt="นักเรียนมัธยมไทยตรวจวัดคุณภาพอากาศและปั่นจักรยานสัญจรสะอาด"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/45 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-4 text-xs font-bold text-white bg-sky-600/90 backdrop-blur-xs px-3 py-1 rounded-xl">
                  มาตรฐาน ส 5.1 · แล็บจำลองอากาศ
                </span>
              </div>
              <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <h3 className="font-extrabold text-base sm:text-lg text-slate-900 group-hover:text-sky-700 transition-colors">
                    นักสืบภูมิศาสตร์: ตรวจวัดค่า AQI & แล็บผกผันอุณหภูมิ
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                    ทดลองปรับปัจจัยชั้นบรรยากาศและภูมิประเทศแอ่งกระทะ เพื่อทำความเข้าใจการสะสมตัวของฝุ่น PM2.5
                  </p>
                </div>
                <div className="pt-3 inline-flex items-center gap-1.5 text-sm font-bold text-sky-700">
                  <span>เปิดห้องแล็บจำลอง</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ======================================================== */}
        {/* CERTIFICATE PREVIEW MODAL                                */}
        {/* ======================================================== */}
        {showCertificateModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setShowCertificateModal(false)}
          >
            <div
              className="w-full max-w-xl bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowCertificateModal(false)}
                className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="ปิดหน้าต่าง"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-center space-y-3 pt-2">
                <div
                  className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center shadow-sm ${
                    completionRate === 100
                      ? 'bg-gradient-to-br from-amber-400 to-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  <Award className="w-9 h-9" />
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Eco-critical Learning Certificate
                </div>
                <h3 className="text-2xl font-extrabold text-slate-900">
                  {completionRate === 100
                    ? 'เกียรติบัตรผ่านหลักสูตรสำเร็จ!'
                    : 'เส้นทางสู่เกียรติบัตร Eco-critical'}
                </h3>
              </div>

              {/* Certificate Preview Frame */}
              <div className="rounded-2xl bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/80 p-6 text-center space-y-3 ring-1 ring-emerald-200/80">
                <p className="text-xs text-slate-500">ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า</p>
                <div className="text-xl sm:text-2xl font-extrabold text-emerald-900">
                  {currentUser.name}
                </div>
                <div className="text-xs text-slate-500">
                  {currentUser.gradeClass || 'นักเรียนระดับมัธยมศึกษาตอนปลาย'}
                  {currentUser.studentId ? ` · รหัส ${currentUser.studentId}` : ''}
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed pt-1">
                  ได้เข้าร่วมศึกษาหลักสูตรภูมิศาสตร์สิ่งแวดล้อมและการคิดวิพากษ์เรื่องมลพิษทางอากาศ PM2.5 (มาตรฐาน ส 5.1 & ส 5.2)
                </p>
                <div className="pt-2 flex items-center justify-center gap-6 text-xs font-bold tabular-nums">
                  <span className="text-emerald-700">ความก้าวหน้า {completionRate}%</span>
                  <span className="text-slate-300">|</span>
                  <span className="text-teal-700">
                    ผ่านแล้ว {completedQuizzesCount}/{totalLessons} บทเรียน
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {completionRate < 100 && nextLessonToContinue && (
                  <button
                    onClick={() => {
                      setShowCertificateModal(false);
                      onOpenLesson(nextLessonToContinue.id);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>เริ่มเรียนต่อให้ครบ 100%</span>
                  </button>
                )}
                {completionRate === 100 && (
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>พิมพ์ / บันทึก PDF</span>
                  </button>
                )}
                <button
                  onClick={() => setShowCertificateModal(false)}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Fallback guest screen (rarely reached directly because App routes unauthenticated users to LandingAuthPage)
  return (
    <div
      className="relative min-h-[82vh] px-4 py-10 sm:py-14 flex items-center justify-center bg-cover bg-center rounded-3xl overflow-hidden shadow-sm"
      style={{
        backgroundImage: `linear-gradient(rgba(15, 23, 42, 0.48), rgba(6, 78, 59, 0.55)), url(${classroomBgImg})`,
      }}
    >
      <div className="relative z-10 w-full max-w-lg bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <img
            src={ecoLogoImg}
            alt="Eco-critical Logo"
            className="w-12 h-12 rounded-2xl object-cover shadow-sm"
          />
          <div>
            <div className="text-emerald-800 font-extrabold text-sm">Eco-critical</div>
            <div className="text-xs text-slate-500">ห้องเรียนภูมิศาสตร์สิ่งแวดล้อม ม.ปลาย</div>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {authMode === 'login' ? 'เข้าสู่ห้องเรียน' : 'สมัครเข้าเรียน'}
        </h1>

        {loginError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{loginError}</span>
          </div>
        )}
        {loginSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{loginSuccess}</span>
          </div>
        )}
        {regError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{regError}</span>
          </div>
        )}
        {regSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{regSuccess}</span>
          </div>
        )}

        {authMode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ชื่อผู้ใช้"
              className="w-full px-4 py-3 text-sm bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="รหัสผ่าน"
              className="w-full px-4 py-3 text-sm bg-slate-50 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>เข้าสู่ระบบ</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              สมัครสมาชิกใหม่
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3">
            <input
              type="text"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder="ชื่อ-นามสกุล"
              className="w-full px-4 py-2.5 text-sm bg-slate-50 rounded-xl"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={regGrade}
                onChange={(e) => setRegGrade(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 rounded-xl"
              />
              <input
                type="text"
                value={regRoom}
                onChange={(e) => setRegRoom(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 rounded-xl"
              />
            </div>
            <input
              type="text"
              value={regStudentId}
              onChange={(e) => setRegStudentId(e.target.value)}
              placeholder="เลขที่ / รหัสนักเรียน"
              className="w-full px-4 py-2.5 text-sm bg-slate-50 rounded-xl"
            />
            <input
              type="text"
              value={regUsername}
              onChange={(e) => setRegUsername(e.target.value)}
              placeholder="ชื่อผู้ใช้"
              className="w-full px-4 py-2.5 text-sm bg-slate-50 rounded-xl"
            />
            <input
              type="password"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder="รหัสผ่าน"
              className="w-full px-4 py-2.5 text-sm bg-slate-50 rounded-xl"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm cursor-pointer"
            >
              ยืนยันสมัครเรียน
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              กลับไปเข้าสู่ระบบ
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
