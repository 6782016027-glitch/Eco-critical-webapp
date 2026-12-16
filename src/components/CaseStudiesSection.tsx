import React, { useState, useMemo } from 'react';
import { CASE_STUDIES, CaseStudy } from '../data/caseStudies';
import { InteractiveMap } from './InteractiveMap';
import animeStudentsStudyImg from '../assets/images/anime_thai_students_study_1796202755756.jpg';
import {
  Search,
  Filter,
  Calendar,
  MapPin,
  MessageCircleQuestion,
  BookOpen,
  Compass,
  Map as MapIcon,
  LayoutGrid,
  Layers,
  Mountain,
  PlayCircle,
  Images,
  Library,
} from 'lucide-react';

interface CaseStudiesSectionProps {
  onSelectCaseStudy: (caseStudy: CaseStudy) => void;
  onConsultEcoBot: (caseStudy: CaseStudy) => void;
}

export const CaseStudiesSection: React.FC<CaseStudiesSectionProps> = ({
  onSelectCaseStudy,
  onConsultEcoBot,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedEra, setSelectedEra] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'both' | 'cards' | 'map'>('both');

  const filteredCases = useMemo(() => {
    return CASE_STUDIES.filter((item) => {
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchTitle =
          item.titleTh.toLowerCase().includes(term) ||
          item.titleEn.toLowerCase().includes(term);
        const matchLoc =
          item.location.toLowerCase().includes(term) ||
          item.country.toLowerCase().includes(term);
        const matchSummary = item.summary.toLowerCase().includes(term);
        const matchPollutants = item.mainPollutants.some((p) =>
          p.toLowerCase().includes(term)
        );
        if (!matchTitle && !matchLoc && !matchSummary && !matchPollutants) return false;
      }

      if (selectedRegion !== 'all') {
        if (selectedRegion === 'thailand' && item.region !== 'thailand') return false;
        if (selectedRegion === 'global' && item.region === 'thailand') return false;
        if (selectedRegion === 'asia' && item.region !== 'asia') return false;
        if (selectedRegion === 'west' && item.region !== 'europe' && item.region !== 'americas')
          return false;
      }

      if (selectedEra === 'past' && item.isOngoing) return false;
      if (selectedEra === 'ongoing' && !item.isOngoing) return false;

      if (selectedType !== 'all' && item.type !== selectedType) return false;

      return true;
    });
  }, [searchTerm, selectedRegion, selectedEra, selectedType]);

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 2-Column Modern EdTech Hero with Anime Thai High School Students */}
      <section className="edtech-card rounded-3xl overflow-hidden bg-gradient-to-br from-white via-emerald-50/45 to-teal-50/50">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-9 flex flex-col justify-center space-y-3.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
              <Compass className="w-4 h-4" />
              <span>คลังกรณีศึกษาประวัติศาสตร์และร่วมสมัย · 9 พื้นที่สำคัญ</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              บทเรียนมลพิษทางอากาศ & ฝุ่น PM2.5
              <span className="block text-emerald-700 mt-0.5">จากอดีตสู่ปัจจุบันทั่วโลก</span>
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
              สำรวจวิกฤตสิ่งแวดล้อมทั้งในประเทศไทยและต่างประเทศ พร้อมวิดีโอสื่อการเรียนรู้ แผนภาพกลไกทางภูมิศาสตร์ และแหล่งอ้างอิงทางวิชาการครบทุกกรณีศึกษา
            </p>
          </div>

          <div className="lg:col-span-5 relative min-h-[210px] sm:min-h-[240px] bg-emerald-50 overflow-hidden">
            <img
              src={animeStudentsStudyImg}
              alt="ภาพอะนิเมะนักเรียนมัธยมไทยสำรวจแผนที่โลกและกรณีศึกษามลพิษทางอากาศ"
              className="w-full h-full object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* Clean Search & Filter Controls (Zero nested heavy borders) */}
      <section className="edtech-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหากรณีศึกษา เช่น ลอนดอน, เชียงใหม่, แม่เมาะ, อุณหภูมิผกผัน..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 rounded-2xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/25 transition-all"
            />
          </div>

          {/* View Mode Toggle with Expressive Icons */}
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-2xl text-xs font-semibold self-start md:self-auto">
            <button
              onClick={() => setViewMode('both')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                viewMode === 'both'
                  ? 'bg-white text-emerald-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>แผนที่ + การ์ด</span>
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-emerald-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>เฉพาะแผนที่</span>
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-white text-emerald-700 font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>เฉพาะการ์ด</span>
            </button>
          </div>
        </div>

        {/* Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 text-xs sm:text-sm">
          <span className="text-slate-500 font-semibold inline-flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-emerald-600" />
            <span>ตัวกรอง:</span>
          </span>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 cursor-pointer"
          >
            <option value="all">ภูมิภาค: ทั้งหมด</option>
            <option value="thailand">เฉพาะประเทศไทย</option>
            <option value="global">ต่างประเทศทั่วโลก</option>
            <option value="asia">ทวีปเอเชีย & อาเซียน</option>
            <option value="west">ยุโรป & อเมริกา</option>
          </select>

          <select
            value={selectedEra}
            onChange={(e) => setSelectedEra(e.target.value)}
            className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 cursor-pointer"
          >
            <option value="all">ช่วงเวลา: ทั้งหมด</option>
            <option value="past">กรณีศึกษาในอดีต</option>
            <option value="ongoing">วิกฤตต่อเนื่อง / ปัจจุบัน</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 cursor-pointer"
          >
            <option value="all">ประเภทมลพิษ: ทั้งหมด</option>
            <option value="agricultural">ไฟป่า & เกษตรชีวมวล</option>
            <option value="industrial">อุตสาหกรรม & โรงไฟฟ้า</option>
            <option value="urban">ไอเสียเมือง & ปฏิกิริยาแสงแดด</option>
            <option value="transboundary">หมอกควันข้ามพรมแดน</option>
          </select>

          {(selectedRegion !== 'all' ||
            selectedEra !== 'all' ||
            selectedType !== 'all' ||
            searchTerm) && (
            <button
              onClick={() => {
                setSelectedRegion('all');
                setSelectedEra('all');
                setSelectedType('all');
                setSearchTerm('');
              }}
              className="text-xs font-bold text-rose-600 hover:underline ml-auto cursor-pointer"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      </section>

      {/* Interactive Map Section */}
      {(viewMode === 'both' || viewMode === 'map') && (
        <InteractiveMap onSelectCaseStudy={onSelectCaseStudy} />
      )}

      {/* Case Studies Cards Grid (Full-bleed thumbnails + soft shadows, zero nested borders) */}
      {(viewMode === 'both' || viewMode === 'cards') && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span>รายการกรณีศึกษา</span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 tabular-nums">
                {filteredCases.length} แห่ง
              </span>
            </h2>
            <span className="text-xs sm:text-sm text-slate-500">
              คลิกที่การ์ดเพื่ออ่านรายละเอียดเชิงลึกและปัจจัยทางภูมิศาสตร์
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCases.map((caseStudy) => {
              const caseOrder = CASE_STUDIES.findIndex((c) => c.id === caseStudy.id) + 1;
              return (
              <article
                key={caseStudy.id}
                onClick={() => onSelectCaseStudy(caseStudy)}
                className="edtech-card edtech-card-hover group rounded-3xl overflow-hidden cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Full-bleed Edge-to-Edge Thumbnail */}
                  <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={caseStudy.imageUrl}
                      alt={caseStudy.titleTh}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />

                    {/* Case Number & Status Badges */}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-emerald-600/95 text-white backdrop-blur-md shadow-xs tabular-nums">
                        กรณีที่ {caseOrder}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-bold backdrop-blur-md shadow-xs ${
                          caseStudy.isOngoing
                            ? 'bg-rose-500/95 text-white'
                            : 'bg-white/95 text-slate-700'
                        }`}
                      >
                        {caseStudy.isOngoing ? 'วิกฤตปัจจุบัน' : 'กรณีศึกษาในอดีต'}
                      </span>
                    </div>

                    {/* Location & Period on Bottom Scrim */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] text-white/95 font-medium">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span className="truncate">{caseStudy.location}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0 bg-slate-900/60 px-2 py-0.5 rounded-lg backdrop-blur-xs">
                        <Calendar className="w-3 h-3 text-sky-300" />
                        <span>{caseStudy.yearStart}</span>
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 sm:p-6 space-y-3">
                    <div className="text-xs font-bold text-emerald-700">
                      {caseStudy.typeLabelTh}
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                        {caseStudy.titleTh}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{caseStudy.titleEn}</p>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {caseStudy.summary}
                    </p>

                    {/* Clean Unbordered Geographic Insight Strip */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/55 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                        <Mountain className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>ปัจจัยภูมิศาสตร์สำคัญ</span>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {caseStudy.geographyFactors.topography}
                      </p>
                    </div>

                    {/* Multimedia & Academic Resources Indicators */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-teal-50 text-teal-800">
                        <PlayCircle className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>วิดีโอ {caseStudy.video.duration}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800">
                        <Images className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{caseStudy.illustrations.length} ภาพประกอบ</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-sky-50 text-sky-800">
                        <Library className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>{caseStudy.academicResources.length} แหล่งวิชาการ</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expressive Card Footer Actions */}
                <div className="px-5 sm:px-6 py-4 bg-slate-50/75 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 group-hover:text-emerald-700 transition-colors">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    <span>อ่านกรณีศึกษา</span>
                  </span>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onConsultEcoBot(caseStudy);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold transition-colors cursor-pointer"
                    title="ถาม-ตอบ Eco bot ในหัวข้อนี้"
                  >
                    <MessageCircleQuestion className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ถาม Eco bot</span>
                  </button>
                </div>
              </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
