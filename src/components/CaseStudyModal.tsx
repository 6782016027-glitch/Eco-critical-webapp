import React, { useState, useRef, useEffect } from 'react';
import { CaseStudy, CaseStudyIllustration } from '../data/caseStudies';
import {
  X,
  Calendar,
  MapPin,
  Wind,
  Mountain,
  AlertTriangle,
  Scale,
  Bot,
  Lightbulb,
  CheckCircle2,
  ChevronRight,
  Compass,
  BookOpenCheck,
  PlayCircle,
  Images,
  Library,
  ExternalLink,
  Clock,
  ZoomIn,
  Sparkles,
  Building2,
} from 'lucide-react';

interface CaseStudyModalProps {
  caseStudy: CaseStudy | null;
  onClose: () => void;
  onConsultEcoBot: (caseStudy: CaseStudy) => void;
}

type ModalTab =
  | 'overview'
  | 'media'
  | 'geography'
  | 'causes'
  | 'critical'
  | 'lessons'
  | 'resources';

export const CaseStudyModal: React.FC<CaseStudyModalProps> = ({
  caseStudy,
  onClose,
  onConsultEcoBot,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('overview');
  const [readingProgress, setReadingProgress] = useState<number>(0);
  const [lightboxItem, setLightboxItem] = useState<CaseStudyIllustration | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Reset to overview when opening a different case study
  useEffect(() => {
    setActiveTab('overview');
    setLightboxItem(null);
  }, [caseStudy?.id]);

  // Reset scroll and recalculate reading progress when changing tab or case study
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
      const { scrollHeight, clientHeight } = contentRef.current;
      if (scrollHeight <= clientHeight + 10) {
        setReadingProgress(100);
      } else {
        setReadingProgress(0);
      }
    }
  }, [activeTab, caseStudy]);

  // Close lightbox or modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxItem) {
          setLightboxItem(null);
        } else if (caseStudy) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxItem, caseStudy, onClose]);

  const handleContentScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll > 0) {
      const percentage = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      setReadingProgress(percentage);
    } else {
      setReadingProgress(100);
    }
  };

  if (!caseStudy) return null;

  const tabs: { id: ModalTab; label: string; icon?: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'ภาพรวม' },
    {
      id: 'media',
      label: 'วิดีโอ & ภาพประกอบ',
      icon: <PlayCircle className="w-3.5 h-3.5" />,
      count: caseStudy.illustrations.length + 1,
    },
    { id: 'geography', label: 'ภูมิศาสตร์' },
    { id: 'causes', label: 'สาเหตุ & ผลกระทบ' },
    { id: 'critical', label: 'คำถามคิดวิพากษ์' },
    { id: 'lessons', label: 'บทเรียน & การแก้ไข' },
    {
      id: 'resources',
      label: 'แหล่งวิชาการ',
      icon: <Library className="w-3.5 h-3.5" />,
      count: caseStudy.academicResources.length,
    },
  ];

  const getResourceTypeColor = (type: string) => {
    switch (type) {
      case 'องค์กรระหว่างประเทศ':
        return 'bg-sky-50 text-sky-700';
      case 'งานวิจัย / สถาบันวิชาการ':
        return 'bg-indigo-50 text-indigo-700';
      case 'เอกสารประวัติศาสตร์ & กฎหมาย':
        return 'bg-amber-50 text-amber-800';
      default:
        return 'bg-emerald-50 text-emerald-700';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Reading Progress Bar */}
        <div
          className="absolute top-0 left-0 right-0 h-1.5 bg-slate-100 z-30 overflow-hidden"
          title={`ความคืบหน้าการอ่าน: ${Math.round(readingProgress)}%`}
        >
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 transition-all duration-150 ease-out"
            style={{ width: `${readingProgress}%` }}
          />
        </div>

        {/* Header Banner */}
        <div className="relative bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/70 px-6 pt-6 pb-5 border-b border-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-xl font-bold bg-emerald-100/90 text-emerald-800">
                  {caseStudy.typeLabelTh}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600 bg-white px-2.5 py-1 rounded-xl shadow-2xs">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    {caseStudy.location}, {caseStudy.country}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600 bg-white px-2.5 py-1 rounded-xl shadow-2xs">
                  <Calendar className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>{caseStudy.period}</span>
                </span>
                {caseStudy.isOngoing && (
                  <span className="px-2.5 py-1 rounded-xl font-bold bg-rose-100 text-rose-700">
                    วิกฤตต่อเนื่อง / ประจำปี
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
                  {caseStudy.titleTh}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{caseStudy.titleEn}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-2xl bg-white hover:bg-slate-100 shadow-xs transition-colors shrink-0 cursor-pointer"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pollutants Strip */}
          <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-emerald-100/80">
            <span className="text-xs text-slate-500 font-semibold">มลพิษสำคัญ:</span>
            {caseStudy.mainPollutants.map((pollutant, idx) => (
              <span
                key={idx}
                className="text-xs px-2.5 py-1 bg-white text-slate-700 font-medium rounded-xl shadow-2xs"
              >
                {pollutant}
              </span>
            ))}
            <span className="ml-auto text-xs text-rose-800 bg-rose-50 px-3 py-1 rounded-xl font-semibold">
              ระดับวิกฤต: {caseStudy.peakAQIorLevel}
            </span>
          </div>
        </div>

        {/* Navigation Tabs & Reading Progress */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 sm:px-6 overflow-x-auto gap-3 shrink-0">
          <div className="flex items-center gap-1 py-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white font-bold shadow-sm shadow-emerald-600/20'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white font-medium'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-lg font-bold tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Reading Progress Indicator */}
          <div
            className="hidden md:flex items-center gap-1.5 shrink-0 py-1 px-3 rounded-xl bg-white shadow-2xs text-xs font-medium"
            title={`ความคืบหน้าในการอ่านเนื้อหา: ${Math.round(readingProgress)}%`}
          >
            <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-slate-500">อ่านแล้ว</span>
            <span className="font-bold text-emerald-700 tabular-nums">
              {Math.round(readingProgress)}%
            </span>
            {readingProgress >= 95 && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            )}
          </div>
        </div>

        {/* Scrollable Modal Body */}
        <div
          ref={contentRef}
          onScroll={handleContentScroll}
          className="p-5 sm:p-6 overflow-y-auto space-y-5 text-slate-700 text-sm leading-relaxed flex-1 scroll-smooth bg-[#fbfdfc]"
        >
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Hero Case Image */}
              {caseStudy.imageUrl && (
                <div className="rounded-3xl overflow-hidden bg-white shadow-sm">
                  <div
                    className="relative aspect-video sm:aspect-[21/9] max-h-[320px] w-full overflow-hidden group cursor-pointer bg-slate-100"
                    onClick={() =>
                      setLightboxItem(
                        caseStudy.illustrations[0] || {
                          id: 'primary',
                          imageUrl: caseStudy.imageUrl,
                          title: caseStudy.titleTh,
                          caption: caseStudy.imageCaption,
                          tag: 'ภาพประกอบกรณีศึกษา',
                        }
                      )
                    }
                  >
                    <img
                      src={caseStudy.imageUrl}
                      alt={caseStudy.titleTh}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                    <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/70 text-white text-xs font-semibold backdrop-blur-xs opacity-90 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>คลิกขยายภาพ</span>
                    </div>
                  </div>
                  {caseStudy.imageCaption && (
                    <div className="px-4 py-3 bg-slate-50/90 text-xs text-slate-600 flex items-start gap-2">
                      <Images className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{caseStudy.imageCaption}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Quick Jump Cards to Multimedia & Academic Resources */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('media')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50/70 hover:from-emerald-100/80 hover:to-teal-100/70 transition-all flex items-center gap-3.5 group cursor-pointer shadow-2xs"
                >
                  <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                    <PlayCircle className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                      <span>วิดีโอสื่อการเรียนรู้ & ภาพประกอบ</span>
                      <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-lg">
                        {caseStudy.video.duration}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {caseStudy.video.title} · ภาพประกอบ {caseStudy.illustrations.length} ภาพ
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('resources')}
                  className="text-left p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-indigo-50/60 hover:from-sky-100/80 hover:to-indigo-100/70 transition-all flex items-center gap-3.5 group cursor-pointer shadow-2xs"
                >
                  <div className="w-11 h-11 rounded-2xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-sky-600/20 group-hover:scale-105 transition-transform">
                    <Library className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-sky-950 flex items-center gap-1.5">
                      <span>แหล่งเรียนรู้ทางวิชาการอ้างอิง</span>
                      <span className="text-[11px] font-bold text-sky-700 bg-white px-2 py-0.5 rounded-lg">
                        {caseStudy.academicResources.length} แห่ง
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {caseStudy.academicResources.map((r) => r.organization).join(' · ')}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-sky-600 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

              {/* Summary */}
              <div className="bg-white p-5 rounded-2xl shadow-xs space-y-2">
                <h4 className="text-base font-extrabold text-emerald-800 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-emerald-600" />
                  <span>สรุปบริบทและสาระสำคัญ</span>
                </h4>
                <p className="text-slate-700 leading-relaxed">{caseStudy.summary}</p>
              </div>

              {/* Policy & Comparative Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-sky-50/55 p-4.5 rounded-2xl space-y-2">
                  <h5 className="font-extrabold text-sky-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="w-4 h-4 text-sky-600" />
                    <span>การตอบสนองเชิงนโยบาย</span>
                  </h5>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {caseStudy.policyResponse}
                  </p>
                </div>

                <div className="bg-teal-50/55 p-4.5 rounded-2xl space-y-2">
                  <h5 className="font-extrabold text-teal-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-teal-600" />
                    <span>เปรียบเทียบกับบริบทไทย</span>
                  </h5>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {caseStudy.comparativeAnalysis}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VIDEO & VISUAL ILLUSTRATIONS */}
          {activeTab === 'media' && (
            <div className="space-y-6">
              {/* Educational Video Player Card */}
              <section className="bg-white rounded-3xl overflow-hidden shadow-sm">
                <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-50/80 via-white to-teal-50/50 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-600 text-white">
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>วิดีโอสื่อการเรียนรู้ประจำกรณีศึกษา</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{caseStudy.video.duration}</span>
                      </span>
                      <span className="text-slate-500 font-semibold">
                        ช่อง: {caseStudy.video.channel}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {caseStudy.video.title}
                    </h3>
                  </div>

                  <a
                    href={`https://www.youtube.com/watch?v=${caseStudy.video.youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold shadow-xs transition-colors shrink-0 self-start"
                  >
                    <span>เปิดบน YouTube</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Responsive 16:9 YouTube Embed */}
                <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-4">
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 shadow-md">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${caseStudy.video.youtubeId}?rel=0&hl=th&cc_lang_pref=th`}
                      title={caseStudy.video.title}
                      className="absolute inset-0 w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {caseStudy.video.description}
                  </p>

                  {/* Video Key Takeaways */}
                  <div className="p-4 rounded-2xl bg-emerald-50/55 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>ประเด็นสำคัญที่ควรสังเกตขณะชมวิดีโอ</span>
                    </div>
                    <ul className="space-y-1.5">
                      {caseStudy.video.keyTakeaways.map((point, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs sm:text-sm text-slate-700"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Visual Illustrations Gallery */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Images className="w-5 h-5 text-emerald-600" />
                    <span>ภาพประกอบและแผนภาพกลไกทางภูมิศาสตร์</span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-xl bg-emerald-50 text-emerald-700 tabular-nums">
                      {caseStudy.illustrations.length} ภาพ
                    </span>
                  </h3>
                  <span className="text-xs text-slate-500 hidden sm:inline">
                    คลิกที่ภาพเพื่อขยายดูรายละเอียด
                  </span>
                </div>

                <div
                  className={`grid grid-cols-1 ${
                    caseStudy.illustrations.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
                  } gap-4`}
                >
                  {caseStudy.illustrations.map((item) => (
                    <figure
                      key={item.id}
                      onClick={() => setLightboxItem(item)}
                      className="group bg-white rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col"
                    >
                      <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-slate-900/75 text-white text-[11px] font-bold backdrop-blur-xs">
                          {item.tag}
                        </span>
                        <span className="absolute bottom-3 right-3 w-8 h-8 rounded-xl bg-white/90 text-slate-800 flex items-center justify-center shadow-sm opacity-85 group-hover:opacity-100 transition-opacity">
                          <ZoomIn className="w-4 h-4" />
                        </span>
                      </div>
                      <figcaption className="p-4 space-y-1.5 flex-1">
                        <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{item.caption}</p>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: GEOGRAPHY */}
          {activeTab === 'geography' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50/75 rounded-2xl text-xs sm:text-sm text-emerald-900 flex items-start gap-2.5">
                <Compass className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>มุมมองนักภูมิศาสตร์:</strong> มลพิษทางอากาศไม่ได้เกิดขึ้นในสุญญากาศ
                  แต่ถูกกำหนดด้วยธรณีสัณฐาน อุณหพลศาสตร์บรรยากาศ และกระแสลมประจำถิ่น
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-extrabold">
                    <Mountain className="w-4 h-4 text-emerald-600" />
                    <span>ลักษณะภูมิประเทศ (Topography)</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {caseStudy.geographyFactors.topography}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-sky-700 font-extrabold">
                    <Wind className="w-4 h-4 text-sky-600" />
                    <span>สภาพอุตุนิยมวิทยา & อุณหภูมิผกผัน</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {caseStudy.geographyFactors.meteorology}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-teal-700 font-extrabold">
                    <Wind className="w-4 h-4 text-teal-600" />
                    <span>กระแสลม & การเคลื่อนย้ายข้ามแดน</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {caseStudy.geographyFactors.windAndTransboundary}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl shadow-xs space-y-2">
                  <div className="flex items-center gap-2 text-cyan-700 font-extrabold">
                    <Calendar className="w-4 h-4 text-cyan-600" />
                    <span>แบบแผนความเป็นฤดูกาล (Seasonality)</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {caseStudy.geographyFactors.seasonalPattern}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CAUSES & IMPACTS */}
          {activeTab === 'causes' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  <span>สาเหตุที่แท้จริงเชิงโครงสร้าง (Root Causes)</span>
                </h4>
                <ul className="space-y-2.5">
                  {caseStudy.rootCauses.map((cause, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 bg-white p-4 rounded-2xl shadow-xs text-xs sm:text-sm text-slate-700"
                    >
                      <span className="w-6 h-6 rounded-xl bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0 mt-0.5 text-xs tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{cause}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-rose-50/65 p-4 rounded-2xl space-y-1.5">
                  <span className="text-xs font-extrabold text-rose-800 block">
                    ผลกระทบต่อสุขภาพ
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {caseStudy.impacts.health}
                  </p>
                </div>

                <div className="bg-amber-50/65 p-4 rounded-2xl space-y-1.5">
                  <span className="text-xs font-extrabold text-amber-900 block">
                    ผลกระทบต่อสังคม & ความเหลื่อมล้ำ
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {caseStudy.impacts.society}
                  </p>
                </div>

                <div className="bg-sky-50/65 p-4 rounded-2xl space-y-1.5">
                  <span className="text-xs font-extrabold text-sky-900 block">
                    ผลกระทบต่อเศรษฐกิจ
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {caseStudy.impacts.economy}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: CRITICAL QUESTIONS */}
          {activeTab === 'critical' && (
            <div className="space-y-4">
              <div className="p-4 bg-sky-50/80 rounded-2xl text-xs sm:text-sm text-sky-900">
                <strong>ชุดคำถามชวนคิดวิพากษ์ (Critical Thinking Questions):</strong>{' '}
                ใช้สำหรับการอภิปรายในชั้นเรียน หรือทดลองวิเคราะห์แล้วส่งให้ Eco bot
                ช่วยสะท้อนมุมมองเพิ่มเติม
              </div>

              <div className="space-y-3">
                {caseStudy.criticalQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-4.5 rounded-2xl shadow-xs flex items-start gap-3.5"
                  >
                    <div className="w-7 h-7 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5 tabular-nums shadow-xs">
                      {idx + 1}
                    </div>
                    <p className="text-slate-800 font-semibold text-sm leading-relaxed">{q}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: LESSONS */}
          {activeTab === 'lessons' && (
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-2xl shadow-xs space-y-3">
                <h4 className="font-extrabold text-emerald-800 text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>บทเรียนสำคัญที่โลกและประเทศไทยต้องเรียนรู้</span>
                </h4>
                <ul className="space-y-2.5">
                  {caseStudy.keyLessons.map((lesson, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"
                    >
                      <ChevronRight className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{lesson}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-emerald-50/65 p-5 rounded-2xl text-xs sm:text-sm space-y-1.5">
                <span className="font-extrabold text-emerald-900 block">
                  แนวทางการนำไปประยุกต์ใช้ในการเรียนรู้
                </span>
                <p className="text-slate-700 leading-relaxed">
                  นักเรียนสามารถนำกรณีศึกษานี้ไปเปรียบเทียบกับปรากฏการณ์ฝุ่น PM2.5 ในพื้นที่ของตนเอง
                  โดยพิจารณาทั้งลักษณะภูมิประเทศ อัตราการระบายอากาศ แหล่งกำเนิดมลพิษ
                  และมาตรการเชิงนโยบายที่เหมาะสมกับบริบทท้องถิ่น
                </p>
              </div>
            </div>
          )}

          {/* TAB 7: CREDIBLE ACADEMIC RESOURCES */}
          {activeTab === 'resources' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/80 to-sky-50/80 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
                  <Library className="w-4.5 h-4.5" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    แหล่งเรียนรู้และเอกสารอ้างอิงทางวิชาการที่เชื่อถือได้
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    คัดสรรจากหน่วยงานภาครัฐ องค์กรระหว่างประเทศ และสถาบันวิจัยสิ่งแวดล้อมชั้นนำ
                    สำหรับใช้ค้นคว้าต่อยอดทำรายงาน อ้างอิงข้อมูลเชิงสถิติ และอภิปรายในชั้นเรียน
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {caseStudy.academicResources.map((resource) => (
                  <a
                    key={resource.id}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block bg-white hover:bg-emerald-50/35 p-4.5 sm:p-5 rounded-2xl shadow-xs hover:shadow-md transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg font-bold ${getResourceTypeColor(
                              resource.type
                            )}`}
                          >
                            {resource.type}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{resource.organization}</span>
                          </span>
                        </div>
                        <h5 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                          {resource.title}
                        </h5>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {resource.description}
                        </p>
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 group-hover:bg-emerald-600 text-emerald-700 group-hover:text-white text-xs font-bold transition-colors shrink-0 self-start">
                        <span>เปิดแหล่งข้อมูล</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-white px-5 sm:px-6 py-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-xs sm:text-sm text-slate-600 hover:text-slate-900 rounded-xl bg-slate-100 hover:bg-slate-200/80 transition-colors font-bold cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab !== 'media' && (
              <button
                onClick={() => setActiveTab('media')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <PlayCircle className="w-4 h-4 text-emerald-600" />
                <span>ชมวิดีโอ & ภาพประกอบ</span>
              </button>
            )}

            <button
              onClick={() => {
                onConsultEcoBot(caseStudy);
                onClose();
              }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>เปิดห้องวิพากษ์กับ Eco bot</span>
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Illustration Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxItem(null);
          }}
        >
          <div
            className="relative max-w-5xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightboxItem(null)}
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-2xl bg-slate-900/75 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
              aria-label="ปิดภาพขยาย"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-slate-950 max-h-[70vh] flex items-center justify-center overflow-hidden">
              <img
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                className="w-full h-full max-h-[70vh] object-contain"
              />
            </div>
            <div className="p-5 sm:p-6 bg-white space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                {lightboxItem.tag}
              </span>
              <h4 className="text-base sm:text-lg font-extrabold text-slate-900">
                {lightboxItem.title}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lightboxItem.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
