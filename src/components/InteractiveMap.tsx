import React, { useState, useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CASE_STUDIES, CaseStudy } from '../data/caseStudies';
import {
  MapPin,
  Globe,
  ExternalLink,
  Mountain,
  Flame,
  Satellite,
  Layers,
  Crosshair,
  Activity,
  Radio,
  ShieldCheck,
  Navigation,
} from 'lucide-react';

interface InteractiveMapProps {
  onSelectCaseStudy: (caseStudy: CaseStudy) => void;
}

type BaseMapLayer = 'satellite' | 'terrain' | 'nasa_true';

interface LiveAirQualityData {
  pm2_5: number | null;
  pm10: number | null;
  us_aqi: number | null;
  sulphur_dioxide: number | null;
  nitrogen_dioxide: number | null;
  time: string | null;
}

interface MonitoringAgency {
  id: string;
  name: string;
  org: string;
  description: string;
  url: string;
  badge: string;
  regions: Array<'thailand' | 'asia' | 'europe' | 'americas'>;
}

const MONITORING_AGENCIES: MonitoringAgency[] = [
  {
    id: 'gistda-fire',
    name: 'GISTDA Fire (จุดความร้อนไทย-ลุ่มน้ำโขง)',
    org: 'สำนักงานพัฒนาเทคโนโลยีอวกาศและภูมิสารสนเทศ',
    description: 'แผนที่จุดความร้อนจากดาวเทียม MODIS/VIIRS และพื้นที่เผาไหม้แบบรายวัน',
    url: 'https://fire.gistda.or.th',
    badge: 'ดาวเทียมไทย',
    regions: ['thailand', 'asia'],
  },
  {
    id: 'nasa-firms',
    name: 'NASA FIRMS (Active Fire Map)',
    org: 'NASA Earthdata',
    description: 'ระบบติดตามจุดความร้อนและไฟป่าความละเอียด 375 เมตร ครอบคลุมทั่วโลก',
    url: 'https://firms.modaps.eosdis.nasa.gov/map/',
    badge: 'ดาวเทียมโลก',
    regions: ['thailand', 'asia', 'europe', 'americas'],
  },
  {
    id: 'air4thai',
    name: 'Air4Thai (คุณภาพอากาศประเทศไทย)',
    org: 'กรมควบคุมมลพิษ (PCD)',
    description: 'ค่าตรวจวัด PM2.5, PM10, SO₂, NO₂ และดัชนี AQI จากสถานีภาครัฐ',
    url: 'https://air4thai.pcd.go.th',
    badge: 'สถานีตรวจวัดไทย',
    regions: ['thailand'],
  },
  {
    id: 'dustboy',
    name: 'CMU CCDC DustBoy',
    org: 'มหาวิทยาลัยเชียงใหม่',
    description: 'เครือข่ายเซนเซอร์ตรวจวัดฝุ่น PM2.5 รายชั่วโมงในภาคเหนือและทั่วไทย',
    url: 'https://www.cmuccdc.org',
    badge: 'วิชาการภาคเหนือ',
    regions: ['thailand'],
  },
  {
    id: 'asmc-asean',
    name: 'ASMC ASEAN Haze Monitor',
    org: 'ASEAN Specialised Meteorological Centre',
    description: 'เฝ้าระวังหมอกควันข้ามพรมแดน จุดความร้อน และทิศทางลมมรสุมอาเซียน',
    url: 'https://asmc.asean.org',
    badge: 'อาเซียน',
    regions: ['thailand', 'asia'],
  },
  {
    id: 'waqi-global',
    name: 'WAQI / AQICN World Air Quality',
    org: 'World Air Quality Index Project',
    description: 'แผนที่ดัชนีคุณภาพอากาศเรียลไทม์จากสถานีตรวจวัดมาตรฐานทั่วโลก',
    url: 'https://waqi.info',
    badge: 'เครือข่ายโลก',
    regions: ['thailand', 'asia', 'europe', 'americas'],
  },
];

function getRecentGibsDate(daysAgo = 2): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

function getMarkerTheme(type: CaseStudy['type']) {
  switch (type) {
    case 'agricultural':
    case 'transboundary':
      return {
        hex: '#e11d48',
        ring: 'rgba(225, 29, 72, 0.28)',
        label: 'ไฟป่า / ชีวมวล / ข้ามแดน',
      };
    case 'industrial':
      return {
        hex: '#059669',
        ring: 'rgba(5, 150, 105, 0.28)',
        label: 'อุตสาหกรรม / ถ่านหิน',
      };
    case 'urban':
    default:
      return {
        hex: '#d97706',
        ring: 'rgba(217, 119, 6, 0.28)',
        label: 'ไอเสียเมือง / โฟโตเคมิคัล',
      };
  }
}

function getAqiBadgeStyle(aqi: number | null) {
  if (aqi === null) return { bg: 'bg-slate-100 text-slate-600', text: 'ไม่มีข้อมูล' };
  if (aqi <= 50) return { bg: 'bg-emerald-100 text-emerald-800', text: 'ดี (Good)' };
  if (aqi <= 100) return { bg: 'bg-amber-100 text-amber-800', text: 'ปานกลาง (Moderate)' };
  if (aqi <= 150) return { bg: 'bg-orange-100 text-orange-800', text: 'เริ่มมีผลต่อกลุ่มเสี่ยง' };
  return { bg: 'bg-rose-100 text-rose-800', text: 'ส่งผลกระทบต่อสุขภาพ' };
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({ onSelectCaseStudy }) => {
  const [selectedPin, setSelectedPin] = useState<CaseStudy>(CASE_STUDIES[0]);
  const [mapScope, setMapScope] = useState<'asia' | 'world'>('asia');
  const [baseLayer, setBaseLayer] = useState<BaseMapLayer>('satellite');
  const [showHotspots, setShowHotspots] = useState<boolean>(true);
  const [showBasinZones, setShowBasinZones] = useState<boolean>(true);

  const [liveAqi, setLiveAqi] = useState<LiveAirQualityData | null>(null);
  const [aqiLoading, setAqiLoading] = useState<boolean>(false);
  const [aqiError, setAqiError] = useState<boolean>(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseTileGroupRef = useRef<L.LayerGroup | null>(null);
  const hotspotLayerRef = useRef<L.TileLayer | null>(null);
  const basinLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());

  const gibsDate = getRecentGibsDate(2);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [21.5, 104.5],
      zoom: 4,
      minZoom: 2,
      maxZoom: 16,
      worldCopyJump: true,
      zoomControl: true,
    });

    const baseTileGroup = L.layerGroup().addTo(map);
    const basinLayerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    baseTileGroupRef.current = baseTileGroup;
    basinLayerGroupRef.current = basinLayerGroup;

    // Force correct container sizing after mount
    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      baseTileGroupRef.current = null;
      hotspotLayerRef.current = null;
      basinLayerGroupRef.current = null;
      markerMapRef.current.clear();
    };
  }, []);

  // Update Base Geography / Satellite Layer
  useEffect(() => {
    const baseGroup = baseTileGroupRef.current;
    if (!baseGroup) return;

    baseGroup.clearLayers();

    if (baseLayer === 'satellite') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 17,
          attribution: 'Tiles &copy; Esri &mdash; Earthstar Geographics',
        }
      ).addTo(baseGroup);

      L.tileLayer(
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 17,
          opacity: 0.85,
        }
      ).addTo(baseGroup);
    } else if (baseLayer === 'terrain') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 17,
          attribution: 'Tiles &copy; Esri &mdash; Physical Topographic Relief',
        }
      ).addTo(baseGroup);
    } else {
      // Base world imagery underneath for zoom levels > 9
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 17,
          opacity: 0.35,
        }
      ).addTo(baseGroup);

      // NASA GIBS MODIS Terra True Color Daily Global Satellite Layer
      L.tileLayer(
        `https://gibs-{s}.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${gibsDate}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,
        {
          subdomains: 'abc',
          tileSize: 256,
          maxNativeZoom: 9,
          maxZoom: 16,
          minZoom: 1,
          attribution: `NASA GIBS MODIS Terra (${gibsDate})`,
        }
      ).addTo(baseGroup);
    }
  }, [baseLayer, gibsDate]);

  // Toggle NASA GIBS VIIRS 375m Thermal Anomalies / Active Fires Satellite Overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (hotspotLayerRef.current) {
      map.removeLayer(hotspotLayerRef.current);
      hotspotLayerRef.current = null;
    }

    if (showHotspots) {
      const viirsLayer = L.tileLayer(
        `https://gibs-{s}.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_Thermal_Anomalies_375m_All/default/${gibsDate}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`,
        {
          subdomains: 'abc',
          tileSize: 256,
          maxNativeZoom: 9,
          maxZoom: 16,
          minZoom: 1,
          opacity: 0.95,
          zIndex: 450,
          attribution: `NASA VIIRS 375m Hotspots (${gibsDate})`,
        }
      );
      viirsLayer.addTo(map);
      hotspotLayerRef.current = viirsLayer;
    }
  }, [showHotspots, gibsDate]);

  // Render Case Study Markers & Physical Basin Dispersion Zones
  useEffect(() => {
    const map = mapRef.current;
    const basinGroup = basinLayerGroupRef.current;
    if (!map || !basinGroup) return;

    // Clear old markers & basin circles
    markerMapRef.current.forEach((m) => map.removeLayer(m));
    markerMapRef.current.clear();
    basinGroup.clearLayers();

    CASE_STUDIES.forEach((item, index) => {
      const caseNum = index + 1;
      const isSelected = selectedPin?.id === item.id;
      const theme = getMarkerTheme(item.type);

      if (showBasinZones) {
        const radiusMeters =
          item.type === 'transboundary'
            ? 260000
            : item.type === 'agricultural'
            ? 110000
            : 55000;
        L.circle([item.coordinates.lat, item.coordinates.lng], {
          radius: radiusMeters,
          color: theme.hex,
          weight: isSelected ? 2 : 1.2,
          opacity: isSelected ? 0.85 : 0.45,
          fillColor: theme.hex,
          fillOpacity: isSelected ? 0.22 : 0.09,
          dashArray: item.isOngoing ? undefined : '5 5',
        }).addTo(basinGroup);
      }

      const iconHtml = `
        <div style="
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: ${isSelected ? 36 : 30}px;
          height: ${isSelected ? 36 : 30}px;
          border-radius: 9999px;
          background: ${isSelected ? theme.hex : '#ffffff'};
          color: ${isSelected ? '#ffffff' : theme.hex};
          border: 2.5px solid ${isSelected ? '#ffffff' : theme.hex};
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.35)${
            isSelected ? `, 0 0 0 6px ${theme.ring}` : ''
          };
          font-weight: 800;
          font-size: ${isSelected ? 14 : 12}px;
          cursor: pointer;
          transition: transform 0.18s ease;
        ">
          ${caseNum}
        </div>
      `;

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-ecocritical-pin',
        iconSize: [isSelected ? 36 : 30, isSelected ? 36 : 30],
        iconAnchor: [isSelected ? 18 : 15, isSelected ? 18 : 15],
      });

      const marker = L.marker([item.coordinates.lat, item.coordinates.lng], {
        icon: customIcon,
        zIndexOffset: isSelected ? 900 : 100,
      }).addTo(map);

      marker.bindTooltip(
        `<div style="font-family: Prompt, sans-serif; font-size: 12px; line-height: 1.35;">
          <strong style="color:#065f46;">กรณีที่ ${caseNum}: ${item.location}</strong><br/>
          <span style="color:#475569;">${item.titleTh}</span>
        </div>`,
        { direction: 'top', offset: [0, -14] }
      );

      marker.on('click', () => {
        setSelectedPin(item);
        map.flyTo([item.coordinates.lat, item.coordinates.lng], Math.max(map.getZoom(), 6), {
          duration: 0.75,
        });
      });

      markerMapRef.current.set(item.id, marker);
    });
  }, [selectedPin, showBasinZones]);

  // Fetch Live Air Quality Telemetry (Open-Meteo Copernicus CAMS) for selected real coordinate
  useEffect(() => {
    if (!selectedPin) return;
    const controller = new AbortController();

    async function fetchLiveAirQuality() {
      setAqiLoading(true);
      setAqiError(false);
      try {
        const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${selectedPin.coordinates.lat}&longitude=${selectedPin.coordinates.lng}&current=pm2_5,pm10,us_aqi,sulphur_dioxide,nitrogen_dioxide`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error('Air quality fetch failed');
        const json = await res.json();
        const cur = json?.current;
        setLiveAqi({
          pm2_5: typeof cur?.pm2_5 === 'number' ? cur.pm2_5 : null,
          pm10: typeof cur?.pm10 === 'number' ? cur.pm10 : null,
          us_aqi: typeof cur?.us_aqi === 'number' ? cur.us_aqi : null,
          sulphur_dioxide: typeof cur?.sulphur_dioxide === 'number' ? cur.sulphur_dioxide : null,
          nitrogen_dioxide: typeof cur?.nitrogen_dioxide === 'number' ? cur.nitrogen_dioxide : null,
          time: typeof cur?.time === 'string' ? cur.time : null,
        });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setAqiError(true);
          setLiveAqi(null);
        }
      } finally {
        setAqiLoading(false);
      }
    }

    fetchLiveAirQuality();
    return () => controller.abort();
  }, [selectedPin]);

  const handleScopeChange = useCallback((scope: 'asia' | 'world') => {
    setMapScope(scope);
    const map = mapRef.current;
    if (!map) return;

    if (scope === 'asia') {
      map.flyTo([20.5, 105.0], 4, { duration: 0.9 });
    } else {
      map.flyTo([26.0, 22.0], 2, { duration: 0.9 });
    }
  }, []);

  const handleJumpToCase = useCallback((item: CaseStudy) => {
    setSelectedPin(item);
    const map = mapRef.current;
    if (!map) return;
    const targetZoom = item.type === 'transboundary' ? 5 : 8;
    map.flyTo([item.coordinates.lat, item.coordinates.lng], targetZoom, { duration: 0.9 });
  }, []);

  const selectedCaseNumber =
    CASE_STUDIES.findIndex((c) => c.id === selectedPin?.id) + 1 || 1;
  const aqiBadge = getAqiBadgeStyle(liveAqi?.us_aqi ?? null);

  return (
    <div className="edtech-card rounded-3xl overflow-hidden bg-white">
      {/* Header Control Bar */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-sky-50/75 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
              แผนที่ภูมิศาสตร์กรณีศึกษามลพิษทางอากาศ (Geographical Hotspots)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              พิกัดจริงอ้างอิงภูมิประเทศและภาพถ่ายดาวเทียม พร้อมชั้นข้อมูลจุดความร้อน NASA VIIRS และข้อมูลอากาศปัจจุบัน
            </p>
          </div>
        </div>

        {/* Regional Scope Toggle */}
        <div className="flex items-center bg-white p-1 rounded-2xl shadow-2xs text-xs gap-1">
          <button
            type="button"
            onClick={() => handleScopeChange('asia')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              mapScope === 'asia'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            🇹🇭 เอเชีย & อาเซียน
          </button>
          <button
            type="button"
            onClick={() => handleScopeChange('world')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              mapScope === 'world'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            🌍 แผนที่โลก (9 พิกัด)
          </button>
        </div>
      </div>

      {/* Satellite Layer Switcher & Quick Case Navigator */}
      <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Base Layer & Overlays */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-slate-600 mr-1">
            <Layers className="w-3.5 h-3.5 text-emerald-600" />
            <span>ชั้นข้อมูลภาพโลก:</span>
          </span>

          <button
            type="button"
            onClick={() => setBaseLayer('satellite')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              baseLayer === 'satellite'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 shadow-2xs'
            }`}
          >
            <Satellite className="w-3.5 h-3.5" />
            <span>ดาวเทียมความละเอียดสูง</span>
          </button>

          <button
            type="button"
            onClick={() => setBaseLayer('terrain')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              baseLayer === 'terrain'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 shadow-2xs'
            }`}
          >
            <Mountain className="w-3.5 h-3.5" />
            <span>ภูมิประเทศกายภาพ (แอ่ง/ภูเขา)</span>
          </button>

          <button
            type="button"
            onClick={() => setBaseLayer('nasa_true')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              baseLayer === 'nasa_true'
                ? 'bg-sky-700 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 shadow-2xs'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>NASA MODIS True Color</span>
          </button>

          <div className="h-4 w-px bg-slate-200 hidden sm:block mx-0.5" />

          {/* NASA VIIRS Hotspots Overlay Toggle */}
          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              showHotspots
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-rose-50 hover:text-rose-700 shadow-2xs'
            }`}
            title={`แสดงจุดความร้อนดาวเทียม NASA VIIRS 375m (${gibsDate})`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>จุดความร้อนดาวเทียม (NASA VIIRS)</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBasinZones((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              showBasinZones
                ? 'bg-teal-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-teal-50 shadow-2xs'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>ขอบเขตแอ่ง/การฟุ้งกระจาย</span>
          </button>
        </div>
      </div>

      {/* Case Number Quick-Jump Strip (1-9 matching exact order) */}
      <div className="px-4 sm:px-5 py-2.5 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto text-xs">
        <span className="font-bold text-slate-500 shrink-0 inline-flex items-center gap-1">
          <Navigation className="w-3.5 h-3.5 text-emerald-600" />
          <span>บินไปพิกัดกรณีที่:</span>
        </span>
        {CASE_STUDIES.map((c, idx) => {
          const num = idx + 1;
          const active = selectedPin?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => handleJumpToCase(c)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-extrabold ${
                  active ? 'bg-white text-emerald-700' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {num}
              </span>
              <span className="truncate max-w-[140px]">
                {c.id === 'northern-thailand-haze'
                  ? 'ภาคเหนือไทย'
                  : c.id === 'beijing-airpocalypse'
                  ? 'ปักกิ่ง จีน'
                  : c.id === 'asean-peatland-haze'
                  ? 'อาเซียน'
                  : c.id === 'london-smog-1952'
                  ? 'ลอนดอน 1952'
                  : c.location.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Map Viewport + Details Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Real-World Interactive Leaflet Map */}
        <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-100">
          <div className="leaflet-map-host relative w-full h-[430px] sm:h-[490px]">
            <div ref={mapContainerRef} className="w-full h-full" />

            {/* Floating Satellite Legend Badge */}
            <div className="absolute bottom-3 left-3 z-[500] max-w-[92%] bg-white/92 backdrop-blur-md px-3 py-2 rounded-2xl shadow-md flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                <span>ไฟป่า / ชีวมวล / ข้ามแดน</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <span>อุตสาหกรรม / ถ่านหิน</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                <span>ไอเสียเมือง / โฟโตเคมิคัล</span>
              </span>
              {showHotspots && (
                <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                  <Flame className="w-3 h-3 fill-rose-500 text-rose-600" />
                  <span>จุดสีส้ม/แดง = จุดความร้อน NASA VIIRS ({gibsDate})</span>
                </span>
              )}
            </div>
          </div>

          {/* Trusted Real-Time Monitoring Agencies Footer inside Map Column */}
          <div className="p-4 sm:p-5 bg-slate-50/75 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>แหล่งข้อมูลจุดความร้อนและระบบเฝ้าระวังสถานการณ์มลพิษทางการ</span>
              </div>
              <span className="text-[11px] text-slate-500">
                คลิกเพื่อเปิดเว็บไซต์ติดตามข้อมูลดาวเทียมและสถานีตรวจวัดจริง
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {MONITORING_AGENCIES.map((agency) => {
                const isRelevant = selectedPin
                  ? agency.regions.includes(selectedPin.region)
                  : false;
                return (
                  <a
                    key={agency.id}
                    href={agency.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group p-3 rounded-2xl bg-white transition-all flex flex-col justify-between gap-1.5 shadow-2xs hover:shadow-md ${
                      isRelevant ? 'ring-1 ring-emerald-300/80' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                          isRelevant
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {agency.badge}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors shrink-0" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug">
                        {agency.name}
                      </div>
                      <p className="text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-2">
                        {agency.description}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Selected Hotspot Details & Live Real-Time Telemetry */}
        <div className="lg:col-span-4 bg-white p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            {/* Case Thumbnail */}
            {selectedPin.imageUrl && (
              <div className="relative aspect-video rounded-2xl overflow-hidden shadow-xs bg-slate-100">
                <img
                  src={selectedPin.imageUrl}
                  alt={selectedPin.titleTh}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-transparent to-transparent" />
                <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-extrabold shadow-xs">
                  <span>กรณีที่ {selectedCaseNumber}</span>
                </div>
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[11px] text-white font-semibold">
                  <span className="truncate">{selectedPin.location}</span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-900/70 font-mono text-[10px] shrink-0">
                    {selectedPin.coordinates.lat.toFixed(2)}°, {selectedPin.coordinates.lng.toFixed(2)}°
                  </span>
                </div>
              </div>
            )}

            {/* Case Header */}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800">
                  {selectedPin.typeLabelTh}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  {selectedPin.period}
                </span>
              </div>
              <h4 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                {selectedPin.titleTh}
              </h4>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {selectedPin.location}, {selectedPin.country}
                </span>
              </p>
            </div>

            {/* Real-Time Current Air Quality at Coordinates vs Historical Peak */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/50 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                  <Radio className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ค่าอากาศปัจจุบัน ณ พิกัดนี้</span>
                </span>
                <span className="text-[10px] text-slate-500 font-medium">
                  Open-Meteo CAMS
                </span>
              </div>

              {aqiLoading ? (
                <div className="text-xs text-slate-500 py-2 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                  <span>กำลังดึงข้อมูลคุณภาพอากาศล่าสุด...</span>
                </div>
              ) : aqiError || !liveAqi ? (
                <div className="text-[11px] text-slate-500">
                  ไม่สามารถดึงค่าอากาศล่าสุดชั่วคราว สามารถตรวจสอบได้จากลิงก์หน่วยงานด้านซ้าย
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white rounded-xl p-2 shadow-2xs">
                      <div className="text-[10px] text-slate-500 font-semibold">PM2.5</div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {liveAqi.pm2_5 !== null ? liveAqi.pm2_5.toFixed(1) : '-'}
                      </div>
                      <div className="text-[9px] text-slate-400">µg/m³</div>
                    </div>
                    <div className="bg-white rounded-xl p-2 shadow-2xs">
                      <div className="text-[10px] text-slate-500 font-semibold">US AQI</div>
                      <div className="text-sm font-extrabold text-emerald-700 tabular-nums">
                        {liveAqi.us_aqi ?? '-'}
                      </div>
                      <div className="text-[9px] text-slate-400">ดัชนี</div>
                    </div>
                    <div className="bg-white rounded-xl p-2 shadow-2xs">
                      <div className="text-[10px] text-slate-500 font-semibold">SO₂ / NO₂</div>
                      <div className="text-xs font-extrabold text-slate-800 tabular-nums mt-0.5">
                        {liveAqi.sulphur_dioxide !== null
                          ? liveAqi.sulphur_dioxide.toFixed(1)
                          : '-'}{' '}
                        /{' '}
                        {liveAqi.nitrogen_dioxide !== null
                          ? liveAqi.nitrogen_dioxide.toFixed(1)
                          : '-'}
                      </div>
                      <div className="text-[9px] text-slate-400">µg/m³</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`px-2 py-0.5 rounded-lg font-bold ${aqiBadge.bg}`}>
                      สถานะปัจจุบัน: {aqiBadge.text}
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200/70 text-xs">
                <span className="font-bold text-slate-700">เปรียบเทียบระดับช่วงวิกฤต: </span>
                <span className="text-rose-700 font-semibold">{selectedPin.peakAQIorLevel}</span>
              </div>
            </div>

            {/* Geography Factors Highlight */}
            <div className="bg-sky-50/65 p-4 rounded-2xl space-y-2">
              <span className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                <Mountain className="w-4 h-4 text-sky-600" />
                <span>ลักษณะภูมิประเทศและอุตุนิยมวิทยาจริง</span>
              </span>
              <p className="text-xs text-slate-700 leading-relaxed">
                {selectedPin.geographyFactors.topography}
              </p>
              <p className="text-[11px] text-sky-800 leading-relaxed font-medium">
                {selectedPin.geographyFactors.meteorology}
              </p>
            </div>

            {/* Critical Question Preview */}
            <div className="bg-emerald-50/65 p-3.5 rounded-2xl space-y-1">
              <span className="text-[11px] font-extrabold text-emerald-900 block">
                ประเด็นชวนคิดวิพากษ์:
              </span>
              <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                “{selectedPin.criticalQuestions[0]}”
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectCaseStudy(selectedPin)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <span>เปิดอ่านกรณีศึกษา วิดีโอ & แหล่งวิชาการ</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
