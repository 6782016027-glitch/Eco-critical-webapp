/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { usePortal } from '../../context/PortalContext';
import { Lesson } from '../../types/portal';
import { getStartedLessons, getLessonStatus, LessonStatus } from '../../utils/lessonProgress';
import thaiStudentsPlantingImg from '../../assets/images/anime_thai_students_study_1796202755756.jpg';
import {
  BookOpen,
  Search,
  Clock,
  ClipboardCheck,
  Award,
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  GraduationCap,
  Image as ImageIcon,
  Library,
} from 'lucide-react';

interface LessonCatalogProps {
  onSelectLesson: (lesson: Lesson) => void;
}

export const LessonCatalog: React.FC<LessonCatalogProps> = ({ onSelectLesson }) => {
  const { lessons, quizResults } = usePortal();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | LessonStatus>('all');

  const startedLessons = useMemo(() => getStartedLessons(), [lessons, quizResults]);

  const categories = [
    { id: 'all', label: 'ทุกหมวดหมู่' },
    { id: 'ภูมิสารสนเทศและเครื่องมือทางภูมิศาสตร์', label: 'ภูมิสารสนเทศ & GIS (ส 5.1)' },
    { id: 'ภูมิศาสตร์กายภาพ', label: 'ภูมิศาสตร์กายภาพ (ส 5.1)' },
    { id: 'ภูมิศาสตร์มนุษย์และสิ่งแวดล้อม', label: 'มนุษย์กับสิ่งแวดล้อม (ส 5.2)' },
    { id: 'การจัดการภัยพิบัติและการพัฒนาที่ยั่งยืน', label: 'การจัดการสิ่งแวดล้อม (ส 5.2)' },
  ];

  const statusTabs: { id: 'all' | LessonStatus; label: string }[] = [
    { id: 'all', label: 'ทุกสถานะ' },
    { id: 'not_started', label: 'ยังไม่เริ่ม' },
    { id: 'in_progress', label: 'กำลังเรียน' },
    { id: 'completed', label: 'เรียนจบแล้ว' },
  ];

  const filteredLessons = lessons.filter((lesson) => {
    const matchesSearch =
      lesson.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lesson.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lesson.subtitle.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === 'all' || lesson.category === selectedCategory;

    const status = getLessonStatus(lesson.id, quizResults, startedLessons);
    const matchesStatus = statusFilter === 'all' || status === statusFilter;

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const completedCount = lessons.filter((l) => Boolean(quizResults[l.id])).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Search Card */}
      <section className="edtech-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <img
              src={thaiStudentsPlantingImg}
              alt="นักเรียนมัธยมไทยในคลังบทเรียนสิ่งแวดล้อม"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover shadow-sm shrink-0"
            />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <GraduationCap className="w-4 h-4" />
                <span>สาระภูมิศาสตร์ ม.ปลาย · ผ่านแล้ว {completedCount}/{lessons.length} บทเรียน</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                คลังบทเรียนภูมิศาสตร์สิ่งแวดล้อม
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                ศึกษาเนื้อหา ดาวน์โหลดสรุปบทเรียน และทำแบบทดสอบท้ายบทเพื่อเก็บคะแนน
              </p>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาชื่อบทเรียนหรือหัวข้อ..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 rounded-2xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/30 transition-all"
            />
          </div>
        </div>

        {/* Status Filter & Category Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs sm:text-sm">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Status Segmented Filter */}
          <div className="inline-flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl text-xs font-semibold shrink-0 self-start sm:self-auto">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-emerald-700 font-bold shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Lesson Cards Grid */}
      {filteredLessons.length === 0 ? (
        <div className="edtech-card rounded-3xl p-12 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-700">ไม่พบบทเรียนที่ตรงกับตัวกรอง</h3>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('all');
              setStatusFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-bold hover:bg-emerald-100 cursor-pointer"
          >
            แสดงบทเรียนทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredLessons.map((lesson) => {
            const quizResult = quizResults[lesson.id];
            const status = getLessonStatus(lesson.id, quizResults, startedLessons);

            return (
              <article
                key={lesson.id}
                onClick={() => onSelectLesson(lesson)}
                className="edtech-card edtech-card-hover group rounded-3xl overflow-hidden cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Cover Image */}
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={lesson.coverUrl}
                      alt={lesson.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />

                    {/* Status Badge */}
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

                    {/* Duration */}
                    <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900/75 text-white px-2.5 py-1 rounded-xl backdrop-blur-xs">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{lesson.duration}</span>
                    </div>

                    {/* Quiz score badge */}
                    {quizResult && (
                      <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-xs font-bold bg-white/95 text-emerald-800 px-3 py-1 rounded-xl shadow-xs tabular-nums">
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          คะแนนควิซ {quizResult.score}/{quizResult.total}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="p-6 space-y-2.5">
                    <div className="text-xs font-semibold text-emerald-700">
                      {lesson.category} · {lesson.level}
                    </div>
                    <h2 className="font-extrabold text-base sm:text-lg text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                      {lesson.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed">
                      {lesson.description}
                    </p>

                    {/* Multimedia & Academic Resource Indicators */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-semibold text-slate-600">
                      {lesson.video && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>วิดีโอประกอบ</span>
                        </span>
                      )}
                      {lesson.illustrations && lesson.illustrations.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>ภาพประกอบ {lesson.illustrations.length} ภาพ</span>
                        </span>
                      )}
                      {lesson.academicResources && lesson.academicResources.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700">
                          <Library className="w-3.5 h-3.5" />
                          <span>แหล่งวิชาการ {lesson.academicResources.length} แห่ง</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Footer */}
                <div className="px-6 py-4 bg-slate-50/75 flex items-center justify-between text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
                    <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                    <span>แบบทดสอบท้ายบท {lesson.quizzes.length} ข้อ</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 group-hover:translate-x-1 transition-transform">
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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
