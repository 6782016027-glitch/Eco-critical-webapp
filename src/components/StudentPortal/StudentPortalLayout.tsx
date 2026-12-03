/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { usePortal } from '../../context/PortalContext';
import { ClassroomHome } from './ClassroomHome';
import { LessonCatalog } from './LessonCatalog';
import { LessonDetailView } from './LessonDetailView';
import { WorksheetAndLogbook } from './WorksheetAndLogbook';
import { LiveDiscussionSchedule } from './LiveDiscussionSchedule';
import { DiscussionEtiquetteModal } from './DiscussionEtiquetteModal';
import { DiscussionBoard } from './DiscussionBoard';
import { CaseStudiesSection } from '../CaseStudiesSection';
import { CaseStudyModal } from '../CaseStudyModal';
import { InversionSimulator } from '../InversionSimulator';
import { EcoBotChat } from '../EcoBotChat';
import { CriticalJournal } from '../CriticalJournal';
import { Lesson } from '../../types/portal';
import { CaseStudy } from '../../data/caseStudies';
import { markLessonStarted } from '../../utils/lessonProgress';
import ecoLogoImg from '../../assets/images/ecocritical_logo_1794300369798.jpg';
import {
  GraduationCap,
  BookOpen,
  FileText,
  CalendarClock,
  MapPin,
  MessagesSquare,
  Bot,
  SlidersHorizontal,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Compass,
  ChevronRight,
  ChevronDown,
  UserCheck,
} from 'lucide-react';

export type StudentTab =
  | 'home'
  | 'lessons'
  | 'worksheets'
  | 'schedule'
  | 'cases'
  | 'forum'
  | 'ecobot'
  | 'simulator';

export const StudentPortalLayout: React.FC = () => {
  const { currentUser, logout, lessons, quizResults } = usePortal();

  const [activeTab, setActiveTab] = useState<StudentTab>('home');
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [selectedCaseModal, setSelectedCaseModal] = useState<CaseStudy | null>(null);
  const [showEtiquetteModal, setShowEtiquetteModal] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  // States to pass context when transitioning to Eco bot
  const [botInitialPrompt, setBotInitialPrompt] = useState<string>('');
  const [botInitialCaseStudy, setBotInitialCaseStudy] = useState<CaseStudy | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenLesson = (lesson: Lesson) => {
    markLessonStarted(lesson.id);
    setSelectedLesson(lesson);
    setActiveTab('lessons');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConsultEcoBotFromCase = (caseStudy: CaseStudy) => {
    setBotInitialCaseStudy(caseStudy);
    setBotInitialPrompt(
      `ช่วยชวนผมคิดวิพากษ์กรณีศึกษา "${caseStudy.titleTh}" หน่อยครับ โดยเฉพาะประเด็น: "${caseStudy.criticalQuestions[0]}"`
    );
    setActiveTab('ecobot');
  };

  const completedCount = Object.keys(quizResults).length;

  const navMenuItems = [
    {
      id: 'home',
      label: 'หน้าหลักห้องเรียน',
      icon: GraduationCap,
      iconBg: 'bg-emerald-50 text-emerald-600',
      meta: 'ภาพรวม',
    },
    {
      id: 'lessons',
      label: 'บทเรียน & แบบทดสอบ',
      icon: BookOpen,
      iconBg: 'bg-teal-50 text-teal-600',
      meta: `${completedCount}/${lessons.length}`,
    },
    {
      id: 'worksheets',
      label: 'ใบงาน & สมุดอนุทิน',
      icon: FileText,
      iconBg: 'bg-sky-50 text-sky-600',
      meta: '4 มิติ',
    },
    {
      id: 'cases',
      label: 'กรณีศึกษา & แผนที่',
      icon: MapPin,
      iconBg: 'bg-amber-50 text-amber-600',
      meta: '9 แห่ง',
    },
    {
      id: 'ecobot',
      label: 'ถาม-ตอบ Eco bot',
      icon: Bot,
      iconBg: 'bg-emerald-50 text-emerald-700',
      meta: 'AI',
    },
    {
      id: 'simulator',
      label: 'แล็บผกผันอุณหภูมิ',
      icon: SlidersHorizontal,
      iconBg: 'bg-cyan-50 text-cyan-600',
      meta: 'จำลอง',
    },
    {
      id: 'schedule',
      label: 'นัดหมายอภิปรายสด',
      icon: CalendarClock,
      iconBg: 'bg-violet-50 text-violet-600',
      meta: 'ปฏิทิน',
    },
    {
      id: 'forum',
      label: 'เว็บบอร์ดอภิปราย',
      icon: MessagesSquare,
      iconBg: 'bg-indigo-50 text-indigo-600',
      meta: 'ชุมชน',
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f9f6] text-slate-900 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* ======================================================== */}
      {/* 1. CLEAN MODERN EDTECH TOP NAVBAR                        */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-[0_2px_20px_-6px_rgba(15,23,42,0.07)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          {/* Brand & Mobile Drawer Trigger */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2.5 rounded-2xl text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 lg:hidden cursor-pointer transition-colors"
              aria-label="เปิดเมนูห้องเรียน"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                setSelectedLesson(null);
              }}
              className="flex items-center gap-3 cursor-pointer group shrink-0 text-left"
            >
              <img
                src={ecoLogoImg}
                alt="Eco-critical Logo"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl object-cover shadow-sm group-hover:scale-105 transition-transform"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                    Eco-critical
                  </span>
                  <span className="hidden xs:inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700">
                    ม.ปลาย
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden sm:block truncate">
                  ห้องเรียนภูมิศาสตร์สิ่งแวดล้อมเพื่อการคิดวิพากษ์
                </p>
              </div>
            </button>
          </div>

          {/* Right Area: Etiquette Quick Button + Student Profile Menu (Logout safely inside) */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              onClick={() => setShowEtiquetteModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-50/80 hover:bg-emerald-100 text-emerald-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              title="อ่านกฎกติกาและมารยาทการอภิปราย"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="hidden md:inline">กฎกติกามารยาท</span>
            </button>

            {/* Student Profile Dropdown Menu */}
            {currentUser && (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-2xl bg-slate-50 hover:bg-emerald-50/70 transition-colors cursor-pointer"
                  aria-expanded={isProfileMenuOpen}
                  aria-haspopup="menu"
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center font-bold text-sm shadow-sm shrink-0">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="hidden sm:block text-left max-w-[160px]">
                    <div className="font-bold text-slate-900 text-xs sm:text-sm leading-tight truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {currentUser.gradeClass || 'นักเรียน ม.ปลาย'}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                      isProfileMenuOpen ? 'rotate-180 text-emerald-600' : ''
                    }`}
                  />
                </button>

                {isProfileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2.5 w-64 rounded-2xl bg-white shadow-[0_18px_45px_-12px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 p-2 space-y-1 z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    <div className="px-3 py-2.5 rounded-xl bg-emerald-50/60 mb-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>บัญชีนักเรียนที่ใช้งานอยู่</span>
                      </div>
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {currentUser.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {currentUser.gradeClass || 'มัธยมศึกษาตอนปลาย'}
                        {currentUser.studentId ? ` · เลขที่/รหัส ${currentUser.studentId}` : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowEtiquetteModal(true);
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>กฎกติกามารยาทการอภิปราย</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. BODY LAYOUT: SIDEBAR + MAIN CONTENT AREA              */}
      {/* ======================================================== */}
      <div className="max-w-7xl mx-auto w-full flex-1 flex px-4 sm:px-6 py-6 sm:py-8 gap-6 lg:gap-8 relative">
        {/* SIDEBAR NAVIGATION (Desktop & Mobile Drawer) */}
        <aside
          className={`fixed lg:sticky top-16 sm:top-[72px] lg:top-24 left-0 bottom-0 lg:bottom-auto z-30 lg:z-10 w-72 lg:w-64 xl:w-68 shrink-0 p-4 lg:p-0 bg-[#f4f9f6] lg:bg-transparent overflow-y-auto lg:overflow-visible transition-transform duration-300 lg:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="edtech-card rounded-3xl p-3.5 space-y-2">
            <div className="px-3 pt-1.5 pb-1 text-xs font-bold tracking-wide text-slate-400">
              เมนูการเรียนรู้
            </div>

            <nav className="space-y-1">
              {navMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id as StudentTab);
                      if (item.id !== 'lessons') {
                        setSelectedLesson(null);
                      }
                      setIsSidebarOpen(false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-200 cursor-pointer group ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-[0_8px_20px_-6px_rgba(5,150,105,0.45)]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-emerald-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isActive ? 'bg-white/20 text-white' : item.iconBg
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="truncate">{item.label}</span>
                    </div>

                    {item.meta && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-lg shrink-0 ml-1 tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'text-slate-400 group-hover:text-emerald-700'
                        }`}
                      >
                        {item.meta}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Sidebar Footer Action: Etiquette + Mobile Logout */}
            <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-1">
              <button
                onClick={() => {
                  setShowEtiquetteModal(true);
                  setIsSidebarOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50/70 hover:bg-teal-100/80 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white text-teal-600 flex items-center justify-center shrink-0 shadow-2xs">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span>กฎกติกามารยาท</span>
                </div>
                <ChevronRight className="w-4 h-4 text-teal-500 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => {
                  setIsSidebarOpen(false);
                  logout();
                }}
                className="lg:hidden w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <LogOut className="w-4 h-4" />
                </div>
                <span>ออกจากระบบ</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Backdrop for Mobile Sidebar */}
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] z-20 lg:hidden"
          />
        )}

        {/* MAIN CONTENT VIEW AREA */}
        <main className="flex-1 min-w-0">
          {/* 1. Classroom Homepage & Dashboard */}
          {activeTab === 'home' && (
            <ClassroomHome
              onNavigateTab={(tab) => {
                setActiveTab(tab as StudentTab);
                if (tab !== 'lessons') {
                  setSelectedLesson(null);
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenLesson={(lessonId) => {
                const found = lessons.find((l) => l.id === lessonId);
                if (found) {
                  handleOpenLesson(found);
                }
              }}
            />
          )}

          {/* 2. Lessons & Quizzes */}
          {activeTab === 'lessons' &&
            (selectedLesson ? (
              <LessonDetailView
                lesson={selectedLesson}
                onBack={() => setSelectedLesson(null)}
                onConsultEcoAi={(prompt) => {
                  setBotInitialPrompt(prompt);
                  setActiveTab('ecobot');
                }}
              />
            ) : (
              <LessonCatalog onSelectLesson={handleOpenLesson} />
            ))}

          {/* 3. Worksheets & Digital Logbook */}
          {activeTab === 'worksheets' && <WorksheetAndLogbook />}

          {/* 4. Live Discussion Schedule */}
          {activeTab === 'schedule' && (
            <LiveDiscussionSchedule onOpenEtiquetteModal={() => setShowEtiquetteModal(true)} />
          )}

          {/* 5. Case Studies & Map */}
          {activeTab === 'cases' && (
            <CaseStudiesSection
              onSelectCaseStudy={(caseStudy) => setSelectedCaseModal(caseStudy)}
              onConsultEcoBot={handleConsultEcoBotFromCase}
            />
          )}

          {/* 6. Discussion Forum */}
          {activeTab === 'forum' && <DiscussionBoard />}

          {/* 7. Eco bot AI Chat */}
          {activeTab === 'ecobot' && (
            <EcoBotChat
              initialPrompt={botInitialPrompt}
              initialCaseStudy={botInitialCaseStudy}
            />
          )}

          {/* 8. Simulator Lab */}
          {activeTab === 'simulator' && (
            <div className="space-y-8">
              <InversionSimulator />
              <CriticalJournal />
            </div>
          )}
        </main>
      </div>

      {/* Case Study Detail Modal */}
      <CaseStudyModal
        caseStudy={selectedCaseModal}
        onClose={() => setSelectedCaseModal(null)}
        onConsultEcoBot={handleConsultEcoBotFromCase}
      />

      {/* Discussion Etiquette Modal (Exclusively rendered in Student View) */}
      <DiscussionEtiquetteModal
        isOpen={showEtiquetteModal}
        onClose={() => setShowEtiquetteModal(false)}
      />

      {/* Footer */}
      <footer className="mt-auto bg-white/80 py-6 px-4 text-xs sm:text-sm text-slate-500 shadow-[0_-1px_16px_-6px_rgba(15,23,42,0.05)]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <Compass className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold text-slate-800">Eco-critical</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">
              ห้องเรียนภูมิศาสตร์สิ่งแวดล้อมเพื่อการคิดวิพากษ์ (ม.ปลาย)
            </span>
          </div>
          <p className="text-slate-400 text-xs">
            เรียนรู้และตรวจสอบข้อเท็จจริงด้านมลพิษทางอากาศ PM2.5 ด้วยภูมิสารสนเทศ
          </p>
        </div>
      </footer>
    </div>
  );
};
