import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';

// ─────────────────────────────────────────────
// API
// ─────────────────────────────────────────────
const PROXY_API  = '';
const DIRECT_API = 'http://127.0.0.1:8000';

// ─────────────────────────────────────────────
// FALLBACK DATA (used when backend is offline)
// ─────────────────────────────────────────────
const FALLBACK_DATA = {
  generated_at: '2026-05-10T18:58:12.541220',
  model_version: 'WaterStressTransformer-v1',
  model_accuracy: 0.722,
  inference_date: '2024-07-31',
  predictions: [
    { governorate: 'Beja',        drought_level: 2, drought_label: 'Warning',  spi_30d: -0.46, risk_percentage: 69.2, forecast_30d: [66.7,70.9,63.4,65.5,56.0,50.8,56.4,43.0,55.0,57.8,58.5,60.6,62.7,60.7,62.2,57.5,61.3,59.5,61.7,64.4,59.9,60.7,56.1,47.8,56.3,62.3,65.6,65.2,66.2,67.2], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Bizerte',     drought_level: 1, drought_label: 'Watch',    spi_30d: -0.34, risk_percentage: 55.2, forecast_30d: [45.2,48.1,50.3,47.8,52.1,49.6,51.2,53.4,50.8,48.9,51.7,54.2,52.8,50.1,53.6,55.2,52.4,49.8,51.3,53.7,50.9,52.1,54.6,51.3,49.7,52.8,55.1,53.4,51.9,55.2], recommended_action: 'Monitor closely. Consider reducing agricultural irrigation by 15%.', alert_level: 'watch' },
    { governorate: 'Gabes',       drought_level: 2, drought_label: 'Warning',  spi_30d: -0.46, risk_percentage: 56.8, forecast_30d: [52.3,55.6,58.2,56.7,59.3,61.2,58.7,60.1,62.4,59.8,61.3,63.7,61.2,58.9,62.1,64.5,61.8,59.4,62.7,65.1,62.3,60.8,63.4,65.8,63.1,61.5,64.2,66.7,63.9,56.8], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Gafsa',       drought_level: 3, drought_label: 'Critical', spi_30d: -0.64, risk_percentage: 86.2, forecast_30d: [78.3,80.1,82.4,84.7,83.2,85.6,87.1,85.4,86.8,88.3,86.2,84.7,87.3,89.1,87.4,85.9,88.4,90.2,88.6,86.9,89.4,91.2,89.6,87.8,90.3,88.7,86.2], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Jendouba',    drought_level: 2, drought_label: 'Warning',  spi_30d: -0.47, risk_percentage: 72.5, forecast_30d: [65.3,68.7,71.2,69.4,72.8,70.3,73.6,71.8,74.2,72.5,70.9,73.4,75.8,73.2,71.6,74.1,76.5,74.8,72.3,75.7,73.1,76.4,74.7,72.2,75.6,73.9,72.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Kairouan',    drought_level: 2, drought_label: 'Warning',  spi_30d: -0.56, risk_percentage: 52.9, forecast_30d: [45.6,48.9,51.3,49.7,52.4,54.8,52.1,55.4,53.7,51.2,54.6,57.1,54.3,52.8,55.3,57.8,55.1,53.5,56.9,59.4,52.9], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Kasserine',   drought_level: 2, drought_label: 'Warning',  spi_30d: -0.48, risk_percentage: 68.7, forecast_30d: [61.2,64.5,67.8,65.3,68.6,71.2,68.7,71.3,69.8,67.4,70.8,73.4,70.7,68.3,71.6,74.2,71.5,69.1,72.4,68.7], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Kebili',      drought_level: 3, drought_label: 'Critical', spi_30d: -0.70, risk_percentage: 96.6, forecast_30d: [89.3,91.2,93.4,91.8,94.2,92.6,95.1,93.4,91.8,94.3,92.7,95.2,93.6,96.1,94.4,92.8,95.3,93.7,96.2,94.6,92.9,95.4,93.8,96.3,94.7,93.1,95.6,94.1,96.6], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Mahdia',      drought_level: 2, drought_label: 'Warning',  spi_30d: -0.40, risk_percentage: 72.7, forecast_30d: [65.8,69.2,72.5,70.1,73.4,71.8,74.2,72.6,75.1,73.4,71.9,74.3,76.8,74.2,72.6,75.1,73.5,76.9,74.3,72.7], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Medenine',    drought_level: 3, drought_label: 'Critical', spi_30d: -0.56, risk_percentage: 86.0, forecast_30d: [78.4,81.2,83.7,81.9,84.3,82.6,85.1,83.4,81.8,84.2,82.5,85.0,83.3,86.0], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Monastir',    drought_level: 2, drought_label: 'Warning',  spi_30d: -0.43, risk_percentage: 71.5, forecast_30d: [64.3,67.8,71.2,69.4,72.8,71.1,74.5,72.8,71.2,74.6,72.9,71.3,74.8,73.1,71.5,74.9,73.2,71.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Nabeul',      drought_level: 2, drought_label: 'Warning',  spi_30d: -0.39, risk_percentage: 50.5, forecast_30d: [43.2,46.8,50.3,48.6,52.1,50.4,53.8,52.1,50.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Sfax',        drought_level: 2, drought_label: 'Warning',  spi_30d: -0.47, risk_percentage: 72.9, forecast_30d: [65.4,69.1,72.8,71.2,74.6,72.9,76.3,74.6,72.9], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Sidi Bouzid', drought_level: 2, drought_label: 'Warning',  spi_30d: -0.55, risk_percentage: 63.4, forecast_30d: [56.2,59.8,63.4,61.7,65.2,63.5,67.1,65.4,63.4], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Siliana',     drought_level: 2, drought_label: 'Warning',  spi_30d: -0.50, risk_percentage: 65.5, forecast_30d: [58.3,61.9,65.5,63.8,67.3,65.6,69.2,67.5,65.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Sousse',      drought_level: 2, drought_label: 'Warning',  spi_30d: -0.47, risk_percentage: 68.6, forecast_30d: [61.4,65.1,68.6,66.9,70.4,68.7,72.3,70.6,68.6], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Tataouine',   drought_level: 3, drought_label: 'Critical', spi_30d: -0.57, risk_percentage: 92.4, forecast_30d: [84.6,87.3,89.8,88.1,91.4,89.7,92.4], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Tozeur',      drought_level: 3, drought_label: 'Critical', spi_30d: -0.74, risk_percentage: 96.5, forecast_30d: [88.7,91.4,93.9,92.2,94.7,93.1,95.6,93.9,96.5], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Tunis',       drought_level: 2, drought_label: 'Warning',  spi_30d: -0.44, risk_percentage: 72.8, forecast_30d: [65.6,69.3,72.8,71.1,74.6,72.9,76.4,74.7,72.8], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Zaghouan',    drought_level: 2, drought_label: 'Warning',  spi_30d: -0.46, risk_percentage: 74.7, forecast_30d: [67.4,71.1,74.7,73.0,76.5,74.8,78.3,76.6,74.7], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
  ],
};

const FALLBACK_SCHEDULES = {
  0: { cuts: [], summary: 'No water cuts required. Conditions are normal.', agricultural_reduction: '0%', residential_impact: 'None' },
  1: {
    cuts: [
      { day: 'Wednesday', time: '06:00–09:00', zone: 'Agricultural zones',  duration_hours: 3 },
      { day: 'Saturday',  time: '06:00–09:00', zone: 'Agricultural zones',  duration_hours: 3 },
    ],
    summary: 'Moderate water conservation. Agricultural zones prioritized for cuts.',
    agricultural_reduction: '15%', residential_impact: 'Minimal',
  },
  2: {
    cuts: [
      { day: 'Monday',    time: '06:00–10:00', zone: 'Agricultural zones',     duration_hours: 4 },
      { day: 'Wednesday', time: '06:00–10:00', zone: 'Residential zones north', duration_hours: 4 },
      { day: 'Friday',    time: '06:00–10:00', zone: 'Agricultural zones',     duration_hours: 4 },
      { day: 'Sunday',    time: '06:00–10:00', zone: 'Residential zones south', duration_hours: 4 },
    ],
    summary: 'Significant water conservation required. Mixed agricultural and residential cuts.',
    agricultural_reduction: '30%', residential_impact: 'Moderate — 4 hour cuts twice weekly per zone',
  },
  3: {
    cuts: [
      { day: 'Monday',    time: '05:00–11:00', zone: 'Agricultural zones',       duration_hours: 6  },
      { day: 'Tuesday',   time: '05:00–09:00', zone: 'Residential zones north',  duration_hours: 4  },
      { day: 'Wednesday', time: '05:00–11:00', zone: 'Agricultural zones',       duration_hours: 6  },
      { day: 'Thursday',  time: '05:00–09:00', zone: 'Residential zones south',  duration_hours: 4  },
      { day: 'Friday',    time: '05:00–11:00', zone: 'Agricultural zones',       duration_hours: 6  },
      { day: 'Saturday',  time: '08:00–18:00', zone: 'All zones reduced pressure', duration_hours: 10 },
      { day: 'Sunday',    time: 'Emergency reserves only', zone: 'All zones',    duration_hours: 0  },
    ],
    summary: 'Critical emergency measures. Daily agricultural cuts, regular residential cuts.',
    agricultural_reduction: '50%',
    residential_impact: 'Significant — daily cuts for agricultural, twice weekly for residential',
  },
};

const generateFallbackSchedule = (gov) => {
  if (!gov) return null;
  const base = FALLBACK_SCHEDULES[gov.drought_level] || FALLBACK_SCHEDULES[0];
  return {
    ...base,
    governorate:     gov.governorate,
    drought_level:   gov.drought_level,
    drought_label:   gov.drought_label,
    spi_30d:         gov.spi_30d,
    risk_percentage: gov.risk_percentage,
    ai_reasoning:    base.summary,
  };
};

// ─────────────────────────────────────────────
// NAME MAP (GeoJSON → MODEL_DATA)
// ─────────────────────────────────────────────
const NAME_MAP = {
  'Béja': 'Beja', 'Gabès': 'Gabes', 'Kassérine': 'Kasserine',
  'Kébili': 'Kebili', 'Médenine': 'Medenine',
  'BenArous(TunisSud)': 'Tunis', 'SidiBouZid': 'Sidi Bouzid',
  'LeKef': 'Siliana', 'Manubah': 'Tunis',
  'Bizerte': 'Bizerte', 'Gafsa': 'Gafsa', 'Jendouba': 'Jendouba',
  'Kairouan': 'Kairouan', 'Kasserine': 'Kasserine', 'Kebili': 'Kebili',
  'Mahdia': 'Mahdia', 'Monastir': 'Monastir', 'Nabeul': 'Nabeul',
  'Sfax': 'Sfax', 'Siliana': 'Siliana', 'Sousse': 'Sousse',
  'Tataouine': 'Tataouine', 'Tozeur': 'Tozeur', 'Zaghouan': 'Zaghouan',
  'Ariana': 'Tunis', 'Ben Arous': 'Tunis', 'Manouba': 'Tunis', 'Le Kef': 'Siliana',
  'ariana': 'Tunis', 'manouba': 'Tunis', 'sidibouzid': 'Sidi Bouzid',
};

// ─────────────────────────────────────────────
// DESIGN TOKENS
// ─────────────────────────────────────────────
const C = {
  bg: '#080f1a', bgDeep: '#050b14', bgCard: '#0d1825',
  border: '#1a2d45', accent: '#00d4ff',
  text: '#e2e8f0', textSub: '#94a3b8', textMuted: '#475569',
  critical: '#ef4444', warning: '#f97316', watch: '#f59e0b', normal: '#22c55e',
};

// ─────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────
const getRiskColor  = (level) => [C.normal, C.watch, C.warning, C.critical][level] ?? C.normal;
const getAlertColor = (lvl)   => ({ critical: C.critical, warning: C.warning, watch: C.watch, normal: C.normal }[lvl] ?? C.normal);
const getBarColor   = (v)     => v >= 80 ? '#ef4444' : v >= 60 ? '#f97316' : v >= 40 ? '#f59e0b' : '#22c55e';
const getFeatureName = (f) => {
  const p = f.properties || {};
  return p.NAME_1 || p.gouvernorat || p.Gouvernorat || p.nom_fr || p.NOM_FR || p.name || p.NAME || '';
};

// ─────────────────────────────────────────────
// ALERT COMPUTATION
// ─────────────────────────────────────────────
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function computeAlerts(cuts, governorate, inferenceDate) {
  const base = new Date(inferenceDate + 'T00:00:00');
  return cuts
    .filter(cut => cut.duration_hours > 0)
    .map((cut, i) => {
      const targetIdx = DAY_NAMES.indexOf(cut.day);
      if (targetIdx === -1) return null;
      const cutDate   = new Date(base);
      const daysAhead = (targetIdx - cutDate.getDay() + 7) % 7 || 7;
      cutDate.setDate(cutDate.getDate() + daysAhead);
      const parts = cut.time.split(/[–—\-]/)[0].trim().split(':');
      cutDate.setHours(+(parts[0] || 6), +(parts[1] || 0), 0, 0);
      const alertDate = new Date(cutDate.getTime() - 48 * 60 * 60 * 1000);
      return {
        id:          `${governorate}-${cut.day}-${i}-${Date.now() + i}`,
        governorate,
        day:         cut.day,
        time:        cut.time,
        zone:        cut.zone,
        cutDate:     cutDate.toISOString(),
        alertDate:   alertDate.toISOString(),
        status:      'pending',
      };
    })
    .filter(Boolean);
}

// ─────────────────────────────────────────────
// GLOBAL CSS
// ─────────────────────────────────────────────
const GLOBAL_CSS = `
  @keyframes pulseGlow {
    0%,100% { box-shadow:0 0 6px 1px rgba(239,68,68,.22),inset 0 0 0 rgba(239,68,68,0); }
    50%      { box-shadow:0 0 22px 6px rgba(239,68,68,.44),inset 0 0 12px rgba(239,68,68,.05); }
  }
  @keyframes pulseDot  { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.35;transform:scale(.65)} }
  @keyframes slideRight{ from{opacity:0;transform:translateX(18px)} to{opacity:1;transform:translateX(0)} }
  @keyframes fadeUp    { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn    { from{opacity:0} to{opacity:1} }
  @keyframes scanline  { 0%{background-position:0 0} 100%{background-position:0 48px} }
  @keyframes shimmer   { 0%{background-position:-200% 0} 100%{background-position:200% 0} }

  .pulse-glow  { animation:pulseGlow 2.2s ease-in-out infinite; }
  .pulse-dot   { animation:pulseDot  1.6s ease-in-out infinite; }
  .slide-in    { animation:slideRight .32s cubic-bezier(.16,1,.3,1) forwards; }
  .fade-up     { animation:fadeUp .25s ease-out forwards; }
  .fade-in     { animation:fadeIn .18s ease-out forwards; }
  .shimmer-row {
    background:linear-gradient(90deg,#0d1825 25%,#1a2d45 50%,#0d1825 75%);
    background-size:200% 100%;
    animation:shimmer 1.8s infinite;
    border-radius:5px;
  }

  ::-webkit-scrollbar       { width:4px; }
  ::-webkit-scrollbar-track { background:#0a1320; }
  ::-webkit-scrollbar-thumb { background:#1e3550;border-radius:2px; }
  ::-webkit-scrollbar-thumb:hover { background:#00d4ff30; }

  .leaflet-container { background:#080f1a !important; }
  .leaflet-tooltip.gov-tt {
    background:#0c1a2e !important; border:1px solid #1e3550 !important;
    border-radius:10px !important; padding:0 !important;
    box-shadow:0 12px 40px rgba(0,0,0,.7),0 0 0 1px #1e3550 !important;
    color:#e2e8f0 !important; font-family:'Rajdhani',sans-serif !important;
  }
  .leaflet-tooltip.gov-tt::before,
  .leaflet-tooltip.gov-tt.leaflet-tooltip-top::before,
  .leaflet-tooltip.gov-tt.leaflet-tooltip-bottom::before { display:none !important; }
  .leaflet-control-zoom a {
    background:#0c1a2e !important; border-color:#1e3550 !important;
    color:#94a3b8 !important; transition:all .2s !important;
  }
  .leaflet-control-zoom a:hover { background:#1e3550 !important; color:#00d4ff !important; }
  .leaflet-control-attribution {
    background:rgba(8,15,26,.8) !important; color:#334155 !important; font-size:9px !important;
  }
  .leaflet-control-attribution a { color:#00d4ff60 !important; }

  input[type="date"].dark-picker {
    background:#0d1825; border:1px solid #1a2d45; color:#e2e8f0;
    padding:5px 10px; border-radius:6px; font-family:'Rajdhani',sans-serif;
    font-size:13px; font-weight:600; letter-spacing:1px;
    cursor:pointer; color-scheme:dark; outline:none;
    transition:border-color .2s;
  }
  input[type="date"].dark-picker:hover  { border-color:#00d4ff60; }
  input[type="date"].dark-picker:focus  { border-color:#00d4ff; }
  input[type="date"].dark-picker::-webkit-calendar-picker-indicator {
    filter:invert(.7) sepia(1) saturate(3) hue-rotate(170deg);
    cursor:pointer;
  }

  .modal-input {
    background:#0d1825; border:1px solid #1a2d45; color:#e2e8f0;
    outline:none; transition:border-color .18s; font-family:'Inter',sans-serif;
  }
  .modal-input:focus { border-color:#00d4ff; }
  .modal-input::placeholder { color:#334155; }
  select.modal-input option { background:#0d1825; }
`;

// ─────────────────────────────────────────────
// ANIMATED COUNTER
// ─────────────────────────────────────────────
function AnimatedCounter({ target, duration = 1000 }) {
  const [val, setVal] = useState(0);
  const raf = useRef(null);
  useEffect(() => {
    let t0 = null;
    const step = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / duration, 1);
      setVal(Math.floor((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return val;
}

// ─────────────────────────────────────────────
// HEADER
// ─────────────────────────────────────────────
function Header({ backendOnline, onRetry, inferenceDate, onDateChange, dateRange, alertCount, onBellClick, actualInferenceDate, onDownloadReport }) {
  return (
    <header style={{
      height: 64, background: 'linear-gradient(180deg,#0b1929,#080f1a)',
      borderBottom: `1px solid ${C.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 24px', position: 'relative', overflow: 'hidden', flexShrink: 0, zIndex: 10,
    }}>
      <div style={{ position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,#080f1a,#00d4ff 25%,#0080ff 50%,#00d4ff 75%,#080f1a)' }} />
      <div style={{ position:'absolute',inset:0,pointerEvents:'none',backgroundImage:'repeating-linear-gradient(0deg,rgba(0,212,255,.018) 0,rgba(0,212,255,.018) 1px,transparent 1px,transparent 4px)',animation:'scanline 10s linear infinite' }} />

      <div style={{ display:'flex', alignItems:'center', gap:16, zIndex:1 }}>
        <div style={{ width:44,height:44,borderRadius:'50%',background:'radial-gradient(circle,rgba(0,212,255,.12),rgba(0,128,255,.05))',border:'1.5px solid rgba(0,212,255,.55)',boxShadow:'0 0 18px rgba(0,212,255,.18)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22 }}>💧</div>
        <div>
          <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:22,fontWeight:700,letterSpacing:3,color:C.accent,lineHeight:1.1,textShadow:'0 0 24px rgba(0,212,255,.4)' }}>AQUAGUARD</div>
          <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:11,letterSpacing:'1.8px',color:'#3a5068' }}>AI DROUGHT EARLY WARNING — TUNISIA</div>
        </div>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:12, zIndex:1 }}>
        {/* Date picker */}
        <div style={{ display:'flex', alignItems:'center', gap:8, background:C.bgCard, border:`1px solid ${C.border}`, borderRadius:7, padding:'5px 12px' }}>
          <span style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'1.5px', color:C.textMuted }}>INFERENCE DATE</span>
          <input
            type="date"
            className="dark-picker"
            value={inferenceDate}
            min={dateRange?.start}
            max={dateRange?.end}
            onChange={e => onDateChange(e.target.value)}
          />
        </div>

        {/* Weekly report download */}
        <button onClick={onDownloadReport} title="Download national weekly report"
          style={{ background:C.bgCard, border:`1px solid ${C.border}`, borderRadius:7, padding:'7px 14px', cursor:'pointer', display:'flex', alignItems:'center', gap:7, transition:'all .18s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; e.currentTarget.style.background = `${C.accent}12`; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.background = C.bgCard; }}
        >
          <span style={{ fontSize:15, lineHeight:1 }}>📄</span>
          <span style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:11, fontWeight:700, letterSpacing:'1.5px', color:C.textSub }}>WEEKLY REPORT</span>
        </button>

        {/* Bell icon with alert badge */}
        <button onClick={onBellClick} title="Scheduled alerts" style={{ position:'relative', background:alertCount > 0 ? 'rgba(245,158,11,.1)' : C.bgCard, border:`1px solid ${alertCount > 0 ? 'rgba(245,158,11,.4)' : C.border}`, borderRadius:7, padding:'7px 13px', cursor:'pointer', fontSize:18, lineHeight:1, transition:'all .18s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = C.accent; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = alertCount > 0 ? 'rgba(245,158,11,.4)' : C.border; }}
        >
          🔔
          {alertCount > 0 && (
            <div style={{ position:'absolute', top:-5, right:-5, background:C.critical, borderRadius:'50%', minWidth:17, height:17, display:'flex', alignItems:'center', justifyContent:'center', fontSize:9, fontWeight:700, color:'#fff', fontFamily:"'Rajdhani',sans-serif", padding:'0 3px' }}>
              {alertCount}
            </div>
          )}
        </button>

        {backendOnline === null && (
          <div style={{ background:C.bgCard,border:`1px solid #f59e0b30`,borderRadius:6,padding:'5px 12px',display:'flex',alignItems:'center',gap:7 }}>
            <div style={{ width:7,height:7,borderRadius:'50%',background:'#f59e0b',animation:'pulseDot 1s ease-in-out infinite' }} />
            <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:11,fontWeight:600,color:'#f59e0b',letterSpacing:'1px' }}>CONNECTING…</span>
          </div>
        )}
        {backendOnline === true && (
          <div style={{ background:C.bgCard,border:`1px solid #22c55e30`,borderRadius:6,padding:'5px 12px',display:'flex',alignItems:'center',gap:7 }}>
            <div style={{ width:7,height:7,borderRadius:'50%',background:C.normal,boxShadow:`0 0 8px ${C.normal}` }} />
            <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:11,fontWeight:600,color:C.normal,letterSpacing:'1px' }}>API LIVE</span>
          </div>
        )}
        {backendOnline === false && (
          <div style={{ display:'flex',alignItems:'center',gap:8 }}>
            <div style={{ background:C.bgCard,border:'1px solid #ef444430',borderRadius:6,padding:'5px 12px',display:'flex',alignItems:'center',gap:7 }}>
              <div style={{ width:7,height:7,borderRadius:'50%',background:C.critical,boxShadow:`0 0 8px ${C.critical}` }} />
              <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:11,fontWeight:600,color:C.critical,letterSpacing:'1px' }}>OFFLINE — {DIRECT_API}</span>
            </div>
            <button onClick={onRetry} style={{ background:'rgba(0,212,255,.1)',border:'1px solid rgba(0,212,255,.35)',borderRadius:6,padding:'5px 12px',color:C.accent,fontFamily:"'Rajdhani',sans-serif",fontSize:11,fontWeight:600,letterSpacing:'1px',cursor:'pointer' }}>
              ↺ RETRY
            </button>
          </div>
        )}
        <div style={{ background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:7,padding:'6px 14px',textAlign:'right' }}>
          <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:12,fontWeight:600,letterSpacing:1,color:C.accent }}>WaterStressTransformer-v1</div>
          <div style={{ fontSize:10,color:C.textMuted }}>Data: {actualInferenceDate || inferenceDate}</div>
        </div>
        <div style={{ background:C.bgCard,border:'1px solid rgba(34,197,94,.25)',borderRadius:7,padding:'6px 14px',display:'flex',alignItems:'center',gap:10 }}>
          <div className="pulse-dot" style={{ width:9,height:9,borderRadius:'50%',background:C.normal,boxShadow:`0 0 10px ${C.normal}` }} />
          <div>
            <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:13,fontWeight:700,letterSpacing:'1.5px',color:C.normal }}>LIVE</div>
            <div style={{ fontSize:10,color:C.textMuted }}>72.2% accuracy</div>
          </div>
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────
// LEFT PANEL
// ─────────────────────────────────────────────
function LeftPanel({ predictions, onSelectGov, selectedGov }) {
  const stats = useMemo(() => {
    const c = { critical:0, warning:0, watch:0, normal:0 };
    predictions.forEach(p => { c[p.alert_level] = (c[p.alert_level] || 0) + 1; });
    return c;
  }, [predictions]);

  const sorted = useMemo(
    () => [...predictions].sort((a, b) => b.risk_percentage - a.risk_percentage),
    [predictions]
  );

  const levels = [
    { key:'critical', label:'Critical', color:C.critical, pulse:true },
    { key:'warning',  label:'Warning',  color:C.warning  },
    { key:'watch',    label:'Watch',    color:C.watch    },
    { key:'normal',   label:'Normal',   color:C.normal   },
  ];

  return (
    <aside style={{ width:280, minWidth:280, background:C.bg, borderRight:`1px solid ${C.border}`, display:'flex', flexDirection:'column', overflow:'hidden' }}>
      <div style={{ padding:16, borderBottom:`1px solid ${C.border}` }}>
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:10,letterSpacing:'2.5px',color:C.textMuted,textTransform:'uppercase',marginBottom:12 }}>RISK SUMMARY</div>
        {levels.map(({ key, label, color, pulse }) => {
          const count = stats[key] || 0;
          return (
            <div key={key} className={pulse && count > 0 ? 'pulse-glow' : ''} style={{ background:C.bgCard,border:`1px solid ${count>0 ? color+'30' : C.border}`,borderRadius:8,padding:'9px 14px',marginBottom:8,display:'flex',alignItems:'center',justifyContent:'space-between' }}>
              <div style={{ display:'flex',alignItems:'center',gap:10 }}>
                <div style={{ width:10,height:10,borderRadius:'50%',background:count>0?color:'#1e3550',boxShadow:count>0?`0 0 8px ${color}70`:'none' }} />
                <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:13,fontWeight:600,letterSpacing:'1.5px',color:count>0?C.text:'#243447' }}>{label.toUpperCase()}</span>
              </div>
              <div style={{ display:'flex',alignItems:'baseline',gap:4 }}>
                <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:26,fontWeight:700,lineHeight:1,color:count>0?color:'#243447' }}><AnimatedCounter target={count} /></span>
                <span style={{ fontSize:9,color:C.textMuted }}>reg</span>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ flex:1,overflow:'hidden',display:'flex',flexDirection:'column',minHeight:0 }}>
        <div style={{ padding:'13px 16px 7px',fontFamily:"'Rajdhani',sans-serif",fontSize:10,letterSpacing:'2.5px',color:C.textMuted,textTransform:'uppercase' }}>ACTIVE ALERTS</div>
        <div style={{ overflowY:'auto',flex:1,padding:'0 12px 8px' }}>
          {sorted.map(p => {
            const color = getAlertColor(p.alert_level);
            const sel   = selectedGov?.governorate === p.governorate;
            return (
              <div key={p.governorate} onClick={() => onSelectGov(sel ? null : p)}
                style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'7px 10px',marginBottom:3,borderRadius:6,cursor:'pointer',background:sel?`${color}16`:'transparent',border:`1px solid ${sel?color+'50':'transparent'}`,transition:'all .18s ease' }}
                onMouseEnter={e => { if (!sel) e.currentTarget.style.background = C.bgCard; }}
                onMouseLeave={e => { if (!sel) e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{ display:'flex',alignItems:'center',gap:8,flex:1,minWidth:0 }}>
                  <div style={{ width:7,height:7,borderRadius:'50%',flexShrink:0,background:color,boxShadow:p.drought_level>=3?`0 0 7px ${color}`:'none' }} />
                  <span style={{ fontSize:12.5,fontWeight:500,color:C.text,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{p.governorate}</span>
                </div>
                <div style={{ textAlign:'right',flexShrink:0,marginLeft:8 }}>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:13,fontWeight:700,color,lineHeight:1.2 }}>{p.risk_percentage.toFixed(1)}%</div>
                  <div style={{ fontSize:9.5,color:C.textMuted }}>SPI {p.spi_30d}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ padding:'13px 16px',borderTop:`1px solid ${C.border}`,background:C.bgDeep,flexShrink:0 }}>
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:10,letterSpacing:'2px',color:C.textMuted,textTransform:'uppercase',marginBottom:10 }}>DATA SOURCES</div>
        {['Open-Meteo ERA5','NASA POWER MERRA-2','WaterStressTransformer-v1'].map(src => (
          <div key={src} style={{ display:'flex',alignItems:'center',gap:8,marginBottom:6 }}>
            <div className="pulse-dot" style={{ width:6,height:6,borderRadius:'50%',flexShrink:0,background:C.normal,boxShadow:`0 0 5px ${C.normal}` }} />
            <span style={{ fontSize:11,color:C.textSub }}>{src}</span>
          </div>
        ))}
        <div style={{ marginTop:10,padding:'6px 10px',background:'rgba(0,212,255,.06)',border:'1px solid rgba(0,212,255,.2)',borderRadius:5,display:'flex',justifyContent:'space-between',alignItems:'center' }}>
          <span style={{ fontSize:10,color:C.textMuted }}>Model Accuracy</span>
          <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:15,fontWeight:700,color:C.accent }}>72.2%</span>
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────
// NATIONAL OVERVIEW (right panel default)
// ─────────────────────────────────────────────
function NationalOverview({ predictions }) {
  const data = useMemo(() =>
    [...predictions].sort((a, b) => b.risk_percentage - a.risk_percentage)
      .map(p => ({ name: p.governorate.length > 8 ? p.governorate.slice(0,7)+'.' : p.governorate, risk: p.risk_percentage, level: p.drought_level })),
    [predictions]
  );

  return (
    <aside className="slide-in" style={{ width:320,minWidth:320,background:C.bg,borderLeft:`1px solid ${C.border}`,display:'flex',flexDirection:'column',overflow:'hidden' }}>
      <div style={{ padding:'20px 20px 14px',borderBottom:`1px solid ${C.border}` }}>
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:10,letterSpacing:'2.5px',color:C.textMuted,marginBottom:5 }}>SELECT A REGION</div>
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:19,fontWeight:700,letterSpacing:'2px',color:C.accent }}>NATIONAL OVERVIEW</div>
        <div style={{ fontSize:11.5,color:C.textMuted,marginTop:4 }}>All {data.length} governorates — sorted by drought risk</div>
      </div>
      <div style={{ flex:1,overflow:'hidden',padding:'14px 6px 14px 2px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top:0,right:18,left:58,bottom:0 }} barSize={9}>
            <CartesianGrid strokeDasharray="2 4" stroke="#1a2d4540" horizontal={false} />
            <XAxis type="number" domain={[0,100]} tick={{ fill:'#3a5068',fontSize:9 }} tickFormatter={v=>`${v}%`} axisLine={{ stroke:'#1a2d45' }} tickLine={false} />
            <YAxis type="category" dataKey="name" width={56} tick={{ fill:'#94a3b8',fontSize:10,fontFamily:"'Rajdhani',sans-serif" }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:7,color:C.text,fontSize:12 }} formatter={v=>[`${v.toFixed(1)}%`,'Risk']} cursor={{ fill:'rgba(0,212,255,.05)' }} />
            <Bar dataKey="risk" isAnimationActive animationDuration={900} radius={[0,3,3,0]}>
              {data.map((d,i) => <Cell key={i} fill={getRiskColor(d.level)} opacity={0.82} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ padding:'10px 20px',borderTop:`1px solid ${C.border}`,background:C.bgDeep,fontSize:11,color:C.textMuted,textAlign:'center' }}>
        Click any governorate on the map for detailed forecast
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────
// FORECAST TAB
// ─────────────────────────────────────────────
function ForecastTab({ gov, color }) {
  const forecastData = gov.forecast_30d.map((v, i) => ({ day: i + 1, risk: +v.toFixed(1) }));
  return (
    <div className="fade-up" style={{ display:'flex',flexDirection:'column',flex:1,overflow:'hidden' }}>
      <div style={{ padding:'14px 18px',borderBottom:`1px solid ${C.border}`,flexShrink:0 }}>
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:10,letterSpacing:'2.5px',color:C.textMuted,textTransform:'uppercase',marginBottom:13 }}>30-DAY RISK FORECAST</div>
        <div style={{ height:158 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={forecastData} margin={{ top:4,right:4,left:-26,bottom:4 }} barSize={forecastData.length>20?5:7}>
              <CartesianGrid strokeDasharray="2 3" stroke="#1a2d4550" vertical={false} />
              <XAxis dataKey="day" tick={{ fill:'#3a5068',fontSize:8 }} interval={forecastData.length>20?4:2} axisLine={{ stroke:'#1a2d45' }} tickLine={false} />
              <YAxis domain={[0,100]} tick={{ fill:'#3a5068',fontSize:9 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:6,color:C.text,fontSize:11 }} formatter={v=>[`${v.toFixed(1)}%`,'Risk']} labelFormatter={l=>`Day ${l}`} cursor={{ fill:'rgba(0,212,255,.06)' }} />
              <Bar dataKey="risk" isAnimationActive animationDuration={700} radius={[2,2,0,0]}>
                {forecastData.map((e,i) => <Cell key={i} fill={getBarColor(e.risk)} opacity={0.85} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ display:'flex',gap:10,marginTop:8,justifyContent:'center',flexWrap:'wrap' }}>
          {[['#22c55e','<40%'],['#f59e0b','40–60%'],['#f97316','60–80%'],['#ef4444','>80%']].map(([c,lbl]) => (
            <div key={lbl} style={{ display:'flex',alignItems:'center',gap:4 }}>
              <div style={{ width:8,height:8,borderRadius:2,background:c }} />
              <span style={{ fontSize:9,color:C.textMuted }}>{lbl}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding:'14px 18px',flex:1,overflowY:'auto' }}>
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:10,letterSpacing:'2.5px',color:C.textMuted,textTransform:'uppercase',marginBottom:12 }}>RECOMMENDED ACTION</div>
        <div style={{ background:`${color}12`,border:`1px solid ${color}45`,borderLeft:`4px solid ${color}`,borderRadius:'0 7px 7px 0',padding:'13px 14px' }}>
          <div style={{ fontSize:16,marginBottom:7 }}>{gov.drought_level>=3?'🚨':gov.drought_level>=2?'⚠️':'👁️'}</div>
          <div style={{ fontSize:12.5,color:C.text,lineHeight:1.65 }}>{gov.recommended_action}</div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// SCHEDULE SKELETON
// ─────────────────────────────────────────────
function ScheduleSkeleton() {
  return (
    <div className="fade-up" style={{ padding:18, display:'flex', flexDirection:'column', gap:10 }}>
      <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:6 }}>
        <div className="shimmer-row" style={{ width:16,height:16,borderRadius:'50%' }} />
        <div className="shimmer-row" style={{ width:140,height:14 }} />
      </div>
      {[...Array(7)].map((_,i) => (
        <div key={i} style={{ display:'grid',gridTemplateColumns:'90px 110px 1fr',gap:8,alignItems:'center' }}>
          <div className="shimmer-row" style={{ height:32 }} />
          <div className="shimmer-row" style={{ height:32 }} />
          <div className="shimmer-row" style={{ height:32 }} />
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// WATER PLAN MODAL
// ─────────────────────────────────────────────
const WEEKDAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

function WaterPlanModal({ schedule, color, onClose, onApprove, inferenceDate }) {
  const initCuts = (schedule?.cuts || []).map((c, i) => ({ ...c, _id: i }));
  const [cuts,        setCuts]        = useState(initCuts);
  const [reasoning,   setReasoning]   = useState(schedule?.ai_reasoning || schedule?.summary || '');
  const [agReduction, setAgReduction] = useState(schedule?.agricultural_reduction || '0%');
  const [resImpact,   setResImpact]   = useState(schedule?.residential_impact || 'None');
  const nextId = useRef(initCuts.length);

  const updateCut = (id, field, val) =>
    setCuts(prev => prev.map(c => c._id === id ? { ...c, [field]: field === 'duration_hours' ? +val : val } : c));
  const removeCut = (id) => setCuts(prev => prev.filter(c => c._id !== id));
  const addCut    = () => {
    const newId = nextId.current++;
    setCuts(prev => [...prev, { _id: newId, day: 'Monday', time: '06:00–10:00', zone: 'Agricultural zones', duration_hours: 4 }]);
  };

  const cleanCuts   = () => cuts.map(({ _id, ...rest }) => rest);
  const previewAlerts = useMemo(
    () => computeAlerts(cleanCuts(), schedule?.governorate || '', inferenceDate),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cuts, schedule?.governorate, inferenceDate]
  );

  const handleApprove = () => {
    onApprove({
      ...schedule,
      cuts: cleanCuts(),
      ai_reasoning: reasoning,
      agricultural_reduction: agReduction,
      residential_impact: resImpact,
    });
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const PW = 210, PH = 297, ml = 15, mr = 15;
    const uw = PW - ml - mr; // 180mm
    const gov       = schedule?.governorate || '';
    const lvl       = schedule?.drought_level ?? 0;
    const lvlLabel  = (schedule?.drought_label || 'Normal').toUpperCase();
    const riskPct   = (schedule?.risk_percentage ?? 0).toFixed(1);
    const spi       = schedule?.spi_30d ?? '—';
    const pdfCuts   = cleanCuts().filter(c => c.duration_hours > 0);
    const reasonTxt = reasoning || schedule?.summary || 'No analysis available.';

    // Level colour (print-safe, on white)
    const LC = [[22,163,74],[202,138,4],[234,88,12],[220,38,38]][lvl] || [22,163,74];

    // ── helpers ──────────────────────────────────────────────────
    const sectionBar = (y, title, subtitle = '') => {
      doc.setFillColor(15, 28, 50);
      doc.rect(ml, y, uw, 9, 'F');
      doc.setFillColor(...LC);
      doc.rect(ml, y, 3, 9, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(210, 225, 240);
      doc.text(title, ml + 7, y + 6);
      if (subtitle) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(100, 130, 160);
        doc.text(subtitle, PW - mr, y + 6, { align: 'right' });
      }
      return y + 9;
    };

    // ── HEADER BAND ──────────────────────────────────────────────
    // cyan top strip
    doc.setFillColor(0, 212, 255);
    doc.rect(0, 0, PW, 1.8, 'F');
    // dark navy body
    doc.setFillColor(8, 18, 34);
    doc.rect(0, 1.8, PW, 38, 'F');

    // Left brand
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(0, 212, 255);
    doc.text('AQUAGUARD', ml, 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 95, 130);
    doc.text('AI DROUGHT EARLY WARNING — TUNISIA', ml, 24.5);
    doc.text('SONEDE · Direction Générale des Ressources en Eau', ml, 30);

    // Right doc info
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(190, 215, 235);
    doc.text('WATER MANAGEMENT PLAN', PW - mr, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 95, 130);
    doc.text(new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' }), PW - mr, 24.5, { align: 'right' });
    doc.text(`Inference date: ${inferenceDate}`, PW - mr, 30, { align: 'right' });

    // Level-coloured strip at bottom of header
    doc.setFillColor(...LC);
    doc.rect(0, 39.8, PW, 2.5, 'F');

    // ── GOVERNORATE IDENTITY ROW ─────────────────────────────────
    // Light gray band
    doc.setFillColor(245, 248, 252);
    doc.rect(0, 42.3, PW, 26, 'F');

    // Gov name
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(27);
    doc.setTextColor(12, 26, 46);
    doc.text(gov.toUpperCase(), ml, 58);

    // Drought badge (pill)
    doc.setFillColor(...LC);
    doc.roundedRect(ml, 62, 48, 7, 1.8, 1.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(`${lvlLabel} DROUGHT`, ml + 24, 66.6, { align: 'center' });

    // Risk + SPI inline
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...LC);
    doc.text(`${riskPct}%`, ml + 54, 66.7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(110, 130, 155);
    doc.text('risk score', ml + 68, 66.7);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(50, 75, 110);
    doc.text(`SPI: ${spi}`, PW - mr, 66.7, { align: 'right' });

    // ── METRIC CARDS ─────────────────────────────────────────────
    let y = 72;
    const cards = [
      { label: 'DROUGHT LEVEL', val: `Level ${lvl}`, sub: lvlLabel,            color: LC },
      { label: 'RISK SCORE',    val: `${riskPct}%`, sub: 'composite index',    color: LC },
      { label: 'SPI (30-DAY)', val: String(spi),    sub: 'precip. anomaly',    color: [50, 90, 155] },
      { label: 'CUT EVENTS',   val: `${pdfCuts.length}`, sub: 'this week',     color: [50, 90, 155] },
    ];
    const cw = uw / 4 - 1;
    cards.forEach((card, i) => {
      const cx = ml + i * (cw + 1.3);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(card.color[0], card.color[1], card.color[2]);
      doc.setLineWidth(0.35);
      doc.rect(cx, y, cw, 19, 'FD');
      // top accent strip
      doc.setFillColor(...card.color);
      doc.rect(cx, y, cw, 2, 'F');
      // label
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6);
      doc.setTextColor(130, 148, 170);
      doc.text(card.label, cx + cw / 2, y + 7.5, { align: 'center' });
      // value
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(card.color[0], card.color[1], card.color[2]);
      doc.text(card.val, cx + cw / 2, y + 14.5, { align: 'center' });
      // sub
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);
      doc.setTextColor(155, 170, 185);
      doc.text(card.sub, cx + cw / 2, y + 18, { align: 'center' });
    });
    y += 25;

    // ── SCHEDULE TABLE ───────────────────────────────────────────
    y = sectionBar(y, 'WEEKLY WATER CUT SCHEDULE', `${pdfCuts.length} event${pdfCuts.length !== 1 ? 's' : ''} active`);

    const cols = [
      { label: 'DAY OF WEEK',    w: 30 },
      { label: 'TIME WINDOW',    w: 38 },
      { label: 'AFFECTED ZONE',  w: 75 },
      { label: 'DURATION',       w: 37 },
    ];
    const rh = 8.5;

    // Column headers
    doc.setFillColor(228, 234, 244);
    doc.setDrawColor(185, 198, 215);
    doc.setLineWidth(0.25);
    doc.rect(ml, y, uw, rh, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(55, 80, 115);
    let cx = ml;
    cols.forEach((col, i) => {
      doc.text(col.label, cx + 3.5, y + 5.8);
      if (i < cols.length - 1) {
        doc.setDrawColor(185, 198, 215);
        doc.line(cx + col.w, y, cx + col.w, y + rh);
      }
      cx += col.w;
    });
    y += rh;

    // Data rows
    if (pdfCuts.length === 0) {
      doc.setFillColor(252, 253, 255);
      doc.setDrawColor(210, 220, 232);
      doc.rect(ml, y, uw, rh, 'FD');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(160, 175, 195);
      doc.text('No active water cuts scheduled for this period.', ml + uw / 2, y + 5.8, { align: 'center' });
      y += rh;
    } else {
      pdfCuts.forEach((cut, i) => {
        const rowBg = i % 2 === 0 ? [255, 255, 255] : [247, 250, 254];
        doc.setFillColor(...rowBg);
        doc.setDrawColor(210, 220, 232);
        doc.setLineWidth(0.2);
        doc.rect(ml, y, uw, rh, 'FD');
        cx = ml;
        cols.forEach((col, j) => {
          if (j === 0) {
            // dot + bold day name
            doc.setFillColor(...LC);
            doc.circle(cx + 4.5, y + rh / 2, 1.8, 'F');
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(15, 30, 55);
            doc.text(cut.day, cx + 8.5, y + 5.8);
          } else if (j === 3) {
            // duration highlighted in level colour
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(8.5);
            doc.setTextColor(...LC);
            doc.text(`${cut.duration_hours}h`, cx + 3.5, y + 5.8);
          } else {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8.5);
            doc.setTextColor(35, 55, 85);
            doc.text(String(j === 1 ? cut.time : cut.zone), cx + 3.5, y + 5.8, { maxWidth: col.w - 6 });
          }
          if (j < cols.length - 1) {
            doc.setDrawColor(210, 220, 232);
            doc.line(cx + col.w, y, cx + col.w, y + rh);
          }
          cx += col.w;
        });
        y += rh;
      });
    }
    y += 8;

    // ── AI ANALYSIS ───────────────────────────────────────────────
    y = sectionBar(y, 'AI ANALYSIS & REASONING', 'WaterStressTransformer-v1');
    const rLines = doc.splitTextToSize(reasonTxt, uw - 10);
    const rH = Math.max(rLines.length * 5.2, 14) + 7;
    doc.setFillColor(250, 252, 255);
    doc.setDrawColor(205, 215, 230);
    doc.setLineWidth(0.25);
    doc.rect(ml, y, uw, rH, 'FD');
    // left accent
    doc.setFillColor(...LC);
    doc.rect(ml, y, 3, rH, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(25, 45, 75);
    doc.text(rLines, ml + 8, y + 6);
    y += rH + 8;

    // ── IMPACT SUMMARY (two side-by-side cards) ───────────────────
    const hw = uw / 2 - 3;
    // Agri header + body
    let impY = y;
    impY = sectionBar(impY, 'AGRICULTURAL IMPACT', '');
    doc.setFillColor(250, 252, 255);
    doc.setDrawColor(205, 215, 230);
    doc.rect(ml, impY, hw, 15, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(...LC);
    doc.text(agReduction || '—', ml + 5, impY + 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(130, 150, 175);
    doc.text('water reduction from baseline', ml + 5, impY + 14);

    // Residential header + body (right column, same rows)
    const rx = ml + hw + 6;
    const ry0 = y;
    // draw header at same y as agri header
    doc.setFillColor(15, 28, 50);
    doc.rect(rx, ry0, hw, 9, 'F');
    doc.setFillColor(0, 212, 255);
    doc.rect(rx, ry0, 3, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(210, 225, 240);
    doc.text('RESIDENTIAL IMPACT', rx + 7, ry0 + 6);
    const ry1 = ry0 + 9;
    doc.setFillColor(250, 252, 255);
    doc.setDrawColor(205, 215, 230);
    doc.rect(rx, ry1, hw, 15, 'FD');
    const impLines = doc.splitTextToSize(resImpact || '—', hw - 10);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(25, 45, 75);
    doc.text(impLines, rx + 5, ry1 + 6.5);

    // ── FOOTER ────────────────────────────────────────────────────
    const fy = PH - 16;
    doc.setFillColor(8, 18, 34);
    doc.rect(0, fy, PW, 16, 'F');
    doc.setFillColor(0, 212, 255);
    doc.rect(0, fy, PW, 1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0, 212, 255);
    doc.text('Generated by AquaGuard — Tunisia Water Intelligence System', ml, fy + 7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(60, 95, 130);
    doc.text(`Model: WaterStressTransformer-v1  ·  Accuracy: 72.2%  ·  ${new Date().toISOString().slice(0,10)}`, ml, fy + 12.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 135, 170);
    doc.text('SONEDE', PW - mr, fy + 7, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(60, 95, 130);
    doc.text("Société Nationale d'Exploitation et de Distribution des Eaux", PW - mr, fy + 12.5, { align: 'right' });

    doc.save(`AquaGuard_${gov || 'Plan'}_WaterPlan.pdf`);
  };

  const inputStyle = { background: C.bgDeep, border: `1px solid ${C.border}`, borderRadius: 5, color: C.text, padding: '5px 8px', width: '100%', boxSizing: 'border-box', fontSize: 12 };

  return (
    <div className="fade-in" style={{ position:'fixed', inset:0, zIndex:1000, display:'flex', flexDirection:'column', background:'rgba(5,11,20,.97)', backdropFilter:'blur(6px)' }}>
      {/* Modal header */}
      <div style={{ padding:'16px 28px', borderBottom:`1px solid ${C.border}`, background:C.bgDeep, display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
        <div>
          <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'2.5px', color:C.textMuted, marginBottom:3 }}>WATER MANAGEMENT PLAN</div>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:22, fontWeight:700, letterSpacing:'3px', color:C.accent }}>{schedule?.governorate?.toUpperCase()}</div>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ width:8, height:8, borderRadius:'50%', background:color, boxShadow:`0 0 8px ${color}` }} />
              <span style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:12, fontWeight:600, color, letterSpacing:'1.5px' }}>{schedule?.drought_label?.toUpperCase()} — {schedule?.risk_percentage?.toFixed(1)}% RISK</span>
            </div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <button onClick={handleDownloadPDF}
            style={{ background:'rgba(34,197,94,.1)', border:'1px solid rgba(34,197,94,.4)', borderRadius:7, padding:'9px 18px', color:'#22c55e', fontFamily:"'Rajdhani',sans-serif", fontSize:13, fontWeight:700, letterSpacing:'1.5px', cursor:'pointer', transition:'all .18s' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(34,197,94,.22)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(34,197,94,.1)'; }}
          >
            ↓ DOWNLOAD PDF
          </button>
          <button onClick={handleApprove}
            style={{ background:`${C.accent}22`, border:`1px solid ${C.accent}`, borderRadius:7, padding:'9px 22px', color:C.accent, fontFamily:"'Rajdhani',sans-serif", fontSize:13, fontWeight:700, letterSpacing:'2px', cursor:'pointer', transition:'all .18s' }}
            onMouseEnter={e => { e.currentTarget.style.background = `${C.accent}40`; }}
            onMouseLeave={e => { e.currentTarget.style.background = `${C.accent}22`; }}
          >
            ✓ APPROVE &amp; SCHEDULE ALERTS
          </button>
          <button onClick={onClose}
            style={{ background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)', borderRadius:7, padding:'9px 16px', color:'#ef4444', fontFamily:"'Rajdhani',sans-serif", fontSize:13, fontWeight:700, cursor:'pointer' }}
          >
            ✕ CLOSE
          </button>
        </div>
      </div>

      {/* Modal body */}
      <div style={{ flex:1, overflow:'hidden', display:'flex' }}>
        {/* LEFT: schedule table */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', borderRight:`1px solid ${C.border}`, overflow:'hidden' }}>
          <div style={{ padding:'18px 28px 10px', flexShrink:0 }}>
            <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'2.5px', color:C.textMuted }}>WATER CUT SCHEDULE — EDITABLE</div>
          </div>

          {/* Table */}
          <div style={{ flex:1, overflowY:'auto', padding:'0 28px 20px' }}>
            {/* Header row */}
            <div style={{ display:'grid', gridTemplateColumns:'130px 160px 1fr 90px 38px', gap:8, padding:'8px 12px', background:C.bgDeep, borderRadius:'7px 7px 0 0', border:`1px solid ${C.border}`, borderBottom:'none' }}>
              {['Day','Time Window','Zone / Description','Hours',''].map(h => (
                <div key={h} style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9.5, letterSpacing:'1.5px', color:C.textMuted, textTransform:'uppercase' }}>{h}</div>
              ))}
            </div>

            {cuts.length === 0 && (
              <div style={{ padding:20, textAlign:'center', background:C.bgCard, border:`1px solid ${C.border}`, borderTop:'none' }}>
                <div style={{ fontSize:12, color:C.textMuted }}>No cuts scheduled — click ADD ROW below</div>
              </div>
            )}

            {cuts.map((cut, i) => (
              <div key={cut._id} style={{ display:'grid', gridTemplateColumns:'130px 160px 1fr 90px 38px', gap:8, padding:'7px 12px', background: i%2===0 ? C.bgCard : 'rgba(13,24,37,.6)', border:`1px solid ${C.border}`, borderTop:'none', alignItems:'center' }}>
                <select value={cut.day} onChange={e => updateCut(cut._id, 'day', e.target.value)}
                  className="modal-input"
                  style={{ ...inputStyle, fontFamily:"'Rajdhani',sans-serif", fontWeight:600 }}>
                  {WEEKDAYS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <input value={cut.time} onChange={e => updateCut(cut._id, 'time', e.target.value)}
                  className="modal-input"
                  style={{ ...inputStyle, color:C.accent, fontFamily:"'Rajdhani',sans-serif", fontWeight:600 }} />
                <input value={cut.zone} onChange={e => updateCut(cut._id, 'zone', e.target.value)}
                  className="modal-input"
                  style={{ ...inputStyle }} />
                <input type="number" min={0} max={24} value={cut.duration_hours} onChange={e => updateCut(cut._id, 'duration_hours', e.target.value)}
                  className="modal-input"
                  style={{ ...inputStyle, fontFamily:"'Rajdhani',sans-serif", fontWeight:600 }} />
                <button onClick={() => removeCut(cut._id)}
                  style={{ background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.25)', borderRadius:5, color:'#ef4444', fontSize:14, cursor:'pointer', padding:'4px 0', width:38, lineHeight:1 }}>✕</button>
              </div>
            ))}

            {/* Add row + footer */}
            <div style={{ border:`1px solid ${C.border}`, borderTop:'none', borderRadius:'0 0 7px 7px', background:C.bgDeep, padding:'10px 12px' }}>
              <button onClick={addCut}
                style={{ background:`${C.accent}14`, border:`1px solid ${C.accent}40`, borderRadius:6, padding:'7px 18px', color:C.accent, fontFamily:"'Rajdhani',sans-serif", fontSize:12, fontWeight:700, letterSpacing:'1.5px', cursor:'pointer' }}>
                + ADD ROW
              </button>
            </div>

            {/* Alert preview */}
            {previewAlerts.length > 0 && (
              <div style={{ marginTop:20, padding:16, background:'rgba(0,212,255,.05)', border:'1px solid rgba(0,212,255,.2)', borderRadius:8 }}>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'2px', color:C.accent, marginBottom:10 }}>⏰ ALERT PREVIEW — NOTIFICATIONS FIRE 48H BEFORE EACH CUT</div>
                {previewAlerts.map((a, i) => (
                  <div key={i} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'6px 0', borderBottom:`1px solid ${C.border}40` }}>
                    <div>
                      <span style={{ fontSize:11, color:C.text, fontWeight:500 }}>{a.day}</span>
                      <span style={{ fontSize:10, color:C.textMuted }}> · {a.time} · {a.zone}</span>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:11, color:C.accent }}>
                        Alert: {new Date(a.alertDate).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                      </div>
                      <div style={{ fontSize:9, color:C.textMuted }}>
                        Cut: {new Date(a.cutDate).toLocaleString('en-GB', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: metadata + drought info */}
        <div style={{ width:380, flexShrink:0, display:'flex', flexDirection:'column', overflow:'hidden' }}>
          <div style={{ flex:1, overflowY:'auto', padding:'18px 24px', display:'flex', flexDirection:'column', gap:18 }}>

            {/* AI Reasoning */}
            <div>
              <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'2px', color:C.textMuted, marginBottom:8 }}>⚡ AI ANALYSIS / REASONING</div>
              <textarea value={reasoning} onChange={e => setReasoning(e.target.value)} rows={7}
                className="modal-input"
                style={{ width:'100%', background:C.bgCard, border:`1px solid ${C.border}`, borderRadius:7, color:C.text, fontSize:12.5, lineHeight:1.72, padding:12, resize:'vertical', boxSizing:'border-box' }} />
            </div>

            {/* Stats editors */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
              <div>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9.5, letterSpacing:'1.5px', color:C.textMuted, marginBottom:6 }}>AGRICULTURAL REDUCTION</div>
                <input value={agReduction} onChange={e => setAgReduction(e.target.value)}
                  className="modal-input"
                  style={{ width:'100%', background:C.bgCard, border:`1px solid ${C.border}`, borderRadius:6, color:C.normal, fontFamily:"'Rajdhani',sans-serif", fontSize:18, fontWeight:700, padding:'8px 12px', boxSizing:'border-box' }} />
              </div>
              <div>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9.5, letterSpacing:'1.5px', color:C.textMuted, marginBottom:6 }}>RESIDENTIAL IMPACT</div>
                <input value={resImpact} onChange={e => setResImpact(e.target.value)}
                  className="modal-input"
                  style={{ width:'100%', background:C.bgCard, border:`1px solid ${color}30`, borderRadius:6, color, fontFamily:"'Rajdhani',sans-serif", fontSize:13, fontWeight:700, padding:'8px 12px', boxSizing:'border-box' }} />
              </div>
            </div>

            {/* Drought status card */}
            <div style={{ padding:16, background:C.bgCard, border:`1px solid ${color}30`, borderRadius:8 }}>
              <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'2px', color:C.textMuted, marginBottom:12 }}>DROUGHT STATUS</div>
              <div style={{ display:'flex', gap:0 }}>
                <div style={{ flex:1, textAlign:'center', padding:'8px 0' }}>
                  <div style={{ fontSize:9, color:C.textMuted, marginBottom:4, letterSpacing:'1px' }}>LEVEL</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:32, fontWeight:700, color }}>{schedule?.drought_level}</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:11, color, letterSpacing:'1px' }}>{schedule?.drought_label?.toUpperCase()}</div>
                </div>
                <div style={{ width:1, background:C.border }} />
                <div style={{ flex:1, textAlign:'center', padding:'8px 0' }}>
                  <div style={{ fontSize:9, color:C.textMuted, marginBottom:4, letterSpacing:'1px' }}>RISK SCORE</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:32, fontWeight:700, color }}>{schedule?.risk_percentage?.toFixed(1)}%</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:11, color:C.textMuted, letterSpacing:'1px' }}>SPI {schedule?.spi_30d}</div>
                </div>
                <div style={{ width:1, background:C.border }} />
                <div style={{ flex:1, textAlign:'center', padding:'8px 0' }}>
                  <div style={{ fontSize:9, color:C.textMuted, marginBottom:4, letterSpacing:'1px' }}>CUTS</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:32, fontWeight:700, color:C.accent }}>{cuts.filter(c => c.duration_hours > 0).length}</div>
                  <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:11, color:C.textMuted, letterSpacing:'1px' }}>THIS WEEK</div>
                </div>
              </div>
            </div>

            {/* Tips */}
            <div style={{ padding:14, background:'rgba(245,158,11,.05)', border:'1px solid rgba(245,158,11,.2)', borderRadius:8 }}>
              <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:10, letterSpacing:'2px', color:C.watch, marginBottom:8 }}>ℹ EDITING GUIDE</div>
              <div style={{ fontSize:11, color:C.textSub, lineHeight:1.7 }}>
                Edit any row by clicking the fields. Use the time format <strong style={{ color:C.accent }}>HH:MM–HH:MM</strong>.
                Set duration to 0 to mark as emergency-only (no alert). Click <strong style={{ color:C.accent }}>APPROVE</strong> to lock the schedule and register 48h pre-cut citizen alerts.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ALERTS PANEL
// ─────────────────────────────────────────────
function AlertsPanel({ alerts, onAbort, onClose }) {
  const pending = [...alerts].filter(a => a.status === 'pending').sort((a,b) => new Date(a.alertDate) - new Date(b.alertDate));
  const fired   = [...alerts].filter(a => a.status === 'fired').sort((a,b) => new Date(b.alertDate) - new Date(a.alertDate));
  const aborted = [...alerts].filter(a => a.status === 'aborted');

  const fmt = (iso) => new Date(iso).toLocaleString('en-GB', { weekday:'short', day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' });

  const AlertRow = ({ a, showAbort }) => {
    const isPending  = a.status === 'pending';
    const rowColor   = isPending ? C.watch : a.status === 'fired' ? C.normal : C.textMuted;
    return (
      <div style={{ background:C.bgCard, border:`1px solid ${rowColor}25`, borderRadius:7, padding:'10px 12px', marginBottom:6, opacity: a.status === 'aborted' ? 0.45 : 1 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:8 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:4 }}>
              <div style={{ width:6, height:6, borderRadius:'50%', background:rowColor, flexShrink:0 }} />
              <span style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:13, fontWeight:700, color:rowColor, letterSpacing:'1px' }}>{a.governorate} — {a.day}</span>
              {a.status === 'fired' && <span style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9, color:C.normal, background:'rgba(34,197,94,.12)', border:'1px solid rgba(34,197,94,.3)', borderRadius:3, padding:'1px 5px' }}>SENT</span>}
              {a.status === 'aborted' && <span style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9, color:C.textMuted, background:C.bgDeep, border:`1px solid ${C.border}`, borderRadius:3, padding:'1px 5px' }}>ABORTED</span>}
            </div>
            <div style={{ fontSize:10.5, color:C.textSub, marginBottom:2 }}>Cut: {a.time} · {a.zone}</div>
            <div style={{ fontSize:10, color:C.textMuted }}>
              Alert: <span style={{ color: isPending ? C.accent : C.textMuted }}>{fmt(a.alertDate)}</span>
            </div>
          </div>
          {showAbort && (
            <button onClick={() => onAbort(a.id)}
              style={{ background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)', borderRadius:5, padding:'4px 10px', color:'#ef4444', fontFamily:"'Rajdhani',sans-serif", fontSize:10, fontWeight:700, letterSpacing:'1px', cursor:'pointer', flexShrink:0, whiteSpace:'nowrap' }}>
              ABORT
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fade-in" style={{ position:'fixed', top:72, right:24, width:400, maxHeight:'72vh', background:C.bgDeep, border:`1px solid ${C.border}`, borderRadius:10, boxShadow:'0 24px 64px rgba(0,0,0,.7)', zIndex:900, display:'flex', flexDirection:'column', overflow:'hidden' }}>
      {/* Header */}
      <div style={{ padding:'14px 18px', borderBottom:`1px solid ${C.border}`, display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ fontSize:18 }}>🔔</span>
          <div>
            <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:14, fontWeight:700, letterSpacing:'2px', color:C.accent }}>SCHEDULED ALERTS</div>
            <div style={{ fontSize:10, color:C.textMuted }}>{pending.length} pending · {fired.length} sent · {aborted.length} aborted</div>
          </div>
        </div>
        <button onClick={onClose} style={{ background:'transparent', border:`1px solid ${C.border}`, borderRadius:5, color:C.textSub, fontSize:14, cursor:'pointer', padding:'4px 9px', lineHeight:1 }}>✕</button>
      </div>

      <div style={{ flex:1, overflowY:'auto', padding:'14px 16px' }}>
        {alerts.length === 0 ? (
          <div style={{ textAlign:'center', padding:'32px 16px', color:C.textMuted }}>
            <div style={{ fontSize:32, marginBottom:12 }}>🔔</div>
            <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:13, letterSpacing:'1px', marginBottom:6 }}>NO ALERTS SCHEDULED</div>
            <div style={{ fontSize:11, lineHeight:1.6 }}>Open a governorate's Water Plan, edit the schedule, and click Approve to schedule 48h pre-cut alerts.</div>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <div style={{ marginBottom:16 }}>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9.5, letterSpacing:'2px', color:C.watch, marginBottom:8 }}>PENDING ({pending.length})</div>
                {pending.map(a => <AlertRow key={a.id} a={a} showAbort />)}
              </div>
            )}
            {fired.length > 0 && (
              <div style={{ marginBottom:16 }}>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9.5, letterSpacing:'2px', color:C.normal, marginBottom:8 }}>SENT ({fired.length})</div>
                {fired.map(a => <AlertRow key={a.id} a={a} showAbort={false} />)}
              </div>
            )}
            {aborted.length > 0 && (
              <div>
                <div style={{ fontFamily:"'Rajdhani',sans-serif", fontSize:9.5, letterSpacing:'2px', color:C.textMuted, marginBottom:8 }}>ABORTED ({aborted.length})</div>
                {aborted.map(a => <AlertRow key={a.id} a={a} showAbort={false} />)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// RIGHT PANEL (tabbed)
// ─────────────────────────────────────────────
function RightPanel({ selectedGov, predictions, onOpenWaterPlan, isPlanOpen }) {
  const [tab, setTab] = useState('forecast');
  const prevGovRef = useRef(null);

  useEffect(() => {
    if (selectedGov?.governorate !== prevGovRef.current) {
      setTab('forecast');
      prevGovRef.current = selectedGov?.governorate ?? null;
    }
  }, [selectedGov]);

  if (!selectedGov) return <NationalOverview predictions={predictions} />;

  const color = getAlertColor(selectedGov.alert_level);

  return (
    <aside key={selectedGov.governorate} className="slide-in" style={{ width:320,minWidth:320,background:C.bg,borderLeft:`1px solid ${C.border}`,display:'flex',flexDirection:'column',overflow:'hidden' }}>
      {/* Region header */}
      <div style={{ padding:18,borderBottom:`1px solid ${C.border}`,background:`linear-gradient(135deg,${color}10 0%,transparent 55%)`,position:'relative',overflow:'hidden',flexShrink:0 }}>
        <div style={{ position:'absolute',top:-30,right:-30,width:130,height:130,borderRadius:'50%',background:`radial-gradient(circle,${color}10,transparent 65%)`,pointerEvents:'none' }} />
        <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:26,fontWeight:700,letterSpacing:'3px',color:'#fff',lineHeight:1.1,marginBottom:8 }}>{selectedGov.governorate.toUpperCase()}</div>
        <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:12 }}>
          <div style={{ width:9,height:9,borderRadius:'50%',background:color,boxShadow:`0 0 12px ${color}` }} />
          <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:13,fontWeight:600,letterSpacing:'1.5px',color }}>{selectedGov.drought_label.toUpperCase()} DROUGHT</span>
        </div>
        <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
          <div style={{ background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:7,padding:'9px 12px' }}>
            <div style={{ fontSize:9.5,color:C.textMuted,marginBottom:3,letterSpacing:'0.8px' }}>SPI (30d)</div>
            <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:22,fontWeight:700,color:'#ef4444',lineHeight:1 }}>{selectedGov.spi_30d}</div>
          </div>
          <div style={{ background:C.bgCard,border:`1px solid ${color}35`,borderRadius:7,padding:'9px 12px' }}>
            <div style={{ fontSize:9.5,color:C.textMuted,marginBottom:3,letterSpacing:'0.8px' }}>RISK SCORE</div>
            <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:22,fontWeight:700,color,lineHeight:1 }}>{selectedGov.risk_percentage.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', background:C.bgDeep, borderBottom:`2px solid ${C.border}`, flexShrink:0 }}>
        {[['forecast','📈  FORECAST'],['plan','🗓  WATER PLAN']].map(([key, label]) => {
          const isActive = key === 'plan' ? isPlanOpen : (tab === 'forecast' && !isPlanOpen && key === 'forecast');
          return (
            <button key={key}
              onClick={() => key === 'plan' ? onOpenWaterPlan() : setTab('forecast')}
              style={{
                flex:1, padding:'13px 0', fontSize:12, fontWeight:700,
                fontFamily:"'Rajdhani',sans-serif", letterSpacing:'2px',
                background: isActive ? `${C.accent}18` : 'transparent',
                color: isActive ? C.accent : C.textSub,
                border:'none',
                borderBottom: isActive ? `3px solid ${C.accent}` : '3px solid transparent',
                cursor:'pointer', transition:'all .18s ease',
              }}>
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab content — always forecast (plan opens as full modal) */}
      <div style={{ flex:1,overflow:'hidden',display:'flex',flexDirection:'column',minHeight:0 }}>
        <ForecastTab gov={selectedGov} color={color} />
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────
// BOTTOM BAR
// ─────────────────────────────────────────────
function BottomBar({ metrics }) {
  if (!metrics) return (
    <footer style={{ height:38,background:C.bgDeep,borderTop:`1px solid ${C.border}`,flexShrink:0 }} />
  );
  const items = [
    { label:'Regions at Risk', value:`${metrics.regions_at_risk}/${metrics.total_governorates}`, color:C.accent },
    { label:'Critical Zones',  value:metrics.critical_count,     color:C.critical  },
    { label:'Avg Risk Score',  value:`${metrics.avg_risk_pct}%`, color:C.warning   },
    { label:'Highest',         value:`${metrics.highest_risk?.governorate} ${metrics.highest_risk?.risk?.toFixed(1)}%`, color:C.critical },
    { label:'Powered by',      value:'ERA5 + NASA POWER + Claude AI', color:C.textMuted },
  ];
  return (
    <footer style={{ height:38,background:C.bgDeep,borderTop:`1px solid ${C.border}`,display:'flex',alignItems:'center',padding:'0 24px',flexShrink:0,overflow:'hidden' }}>
      {items.map((m, i) => (
        <React.Fragment key={i}>
          {i > 0 && <div style={{ width:1,height:18,background:C.border,margin:'0 18px' }} />}
          <div style={{ display:'flex',alignItems:'center',gap:6,whiteSpace:'nowrap' }}>
            <span style={{ fontSize:9.5,color:'#2d4255',textTransform:'uppercase',letterSpacing:'0.8px' }}>{m.label}:</span>
            <span style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:13,fontWeight:600,color:m.color }}>{m.value}</span>
          </div>
        </React.Fragment>
      ))}
    </footer>
  );
}

// ─────────────────────────────────────────────
// MAP HELPERS (module-level — no stale closure risk)
// ─────────────────────────────────────────────
function resolveFeature(lk, feature) {
  const raw = getFeatureName(feature);
  return lk[raw] || lk[NAME_MAP[raw]] || lk[raw.toLowerCase()] || lk[NAME_MAP[raw.toLowerCase()]] || null;
}

function featureStyle(d, isSel) {
  const color = d ? getRiskColor(d.drought_level) : '#243447';
  return {
    fillColor:   color,
    fillOpacity: isSel ? .72 : .42,
    color:       isSel ? '#00d4ff' : (d ? `${color}90` : '#1e3550'),
    weight:      isSel ? 2.5 : .9,
    opacity:     1,
  };
}

function tooltipHTML(d) {
  const color = getRiskColor(d.drought_level);
  return `
    <div style="padding:13px 15px;min-width:185px;font-family:'Rajdhani',sans-serif;">
      <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:1.5px;margin-bottom:7px;">${d.governorate.toUpperCase()}</div>
      <div style="display:flex;align-items:center;gap:7px;margin-bottom:8px;">
        <div style="width:9px;height:9px;border-radius:50%;background:${color};box-shadow:0 0 7px ${color};"></div>
        <span style="color:${color};font-weight:600;font-size:13px;">${d.drought_label} Drought</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:9px;">
        <div style="background:#0a1928;border-radius:5px;padding:6px 9px;">
          <div style="font-size:9px;color:#475569;margin-bottom:2px;">RISK</div>
          <div style="font-size:16px;font-weight:700;color:${color};">${d.risk_percentage.toFixed(1)}%</div>
        </div>
        <div style="background:#0a1928;border-radius:5px;padding:6px 9px;">
          <div style="font-size:9px;color:#475569;margin-bottom:2px;">SPI 30d</div>
          <div style="font-size:16px;font-weight:700;color:#ef4444;">${d.spi_30d}</div>
        </div>
      </div>
      <div style="font-size:10px;color:#475569;border-top:1px solid #1e3550;padding-top:7px;line-height:1.45;">
        ${d.recommended_action.length>70?d.recommended_action.slice(0,70)+'…':d.recommended_action}
      </div>
    </div>`;
}

// ─────────────────────────────────────────────
// MAP GEOJSON LAYER
// ─────────────────────────────────────────────
function TunisiaLayer({ geoData, predictions, onSelect, selected }) {
  const lookup = useMemo(() => {
    const m = {};
    predictions.forEach(p => { m[p.governorate] = p; });
    return m;
  }, [predictions]);

  // Mutable refs — event handlers always read current values, never stale closures
  const lookupRef   = useRef(lookup);
  const selectedRef = useRef(selected);
  const onSelectRef = useRef(onSelect);
  lookupRef.current   = lookup;
  selectedRef.current = selected;
  onSelectRef.current = onSelect;

  // styleFor changes ref when lookup/selected changes → react-leaflet re-applies style to map
  // But the function body only reads from refs, so any captured version computes correctly
  const styleFor = useCallback(
    (feature) => {
      const d = resolveFeature(lookupRef.current, feature);
      return featureStyle(d, d && selectedRef.current?.governorate === d.governorate);
    },
    [lookup, selected], // trigger react-leaflet setStyle when data changes
  );

  // onEachFeature bound once by Leaflet — reads everything through refs, zero stale data
  const onEachFeature = useCallback((feature, layer) => {
    layer.on({
      mouseover(e) {
        e.target.setStyle({ fillOpacity:.78, weight:2, color:'#00d4ff' });
        const d = resolveFeature(lookupRef.current, feature);
        if (d) e.target.bindTooltip(tooltipHTML(d), { className:'gov-tt', sticky:true, direction:'top', offset:[0,-4] });
      },
      mouseout(e) {
        const d = resolveFeature(lookupRef.current, feature);
        e.target.setStyle(featureStyle(d, d && selectedRef.current?.governorate === d.governorate));
      },
      click() {
        const d = resolveFeature(lookupRef.current, feature);
        if (d) onSelectRef.current(d);
      },
    });
  }, []); // no deps — all reads go through refs

  if (!geoData) return null;
  return (
    <GeoJSON key={selected?.governorate ?? 'none'} data={geoData} style={styleFor} onEachFeature={onEachFeature} />
  );
}

// ─────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────
const fetchWithTimeout = (url, options = {}, ms = 30000) => {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal, ...options }).finally(() => clearTimeout(tid));
};

// GET — tries Vite proxy first, falls back to direct
const apiFetch = async (path) => {
  try {
    const r = await fetchWithTimeout(`${PROXY_API}${path}`);
    if (r.ok) { console.log(`[AquaGuard] proxy OK: ${path}`); return r; }
    throw new Error(`proxy ${r.status}`);
  } catch (e) {
    console.warn(`[AquaGuard] proxy failed (${e.message}), trying direct…`);
    return fetchWithTimeout(`${DIRECT_API}${path}`);
  }
};

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function App() {
  const [predictions,       setPredictions]       = useState(FALLBACK_DATA.predictions);
  const [metrics,           setMetrics]           = useState(null);
  const [selectedGov,       setSelectedGov]       = useState(null);
  const [schedule,          setSchedule]          = useState(null);
  const [scheduleLoading,   setScheduleLoading]   = useState(false);
  const [geoData,           setGeoData]           = useState(null);
  const [geoLoading,        setGeoLoading]        = useState(true);
  const [backendOnline,     setBackendOnline]     = useState(null);
  const [retryCount,        setRetryCount]        = useState(0);
  const [inferenceDate,       setInferenceDate]       = useState(todayStr());
  const [actualInferenceDate, setActualInferenceDate] = useState(null);
  const [dateRange,           setDateRange]           = useState(null);
  const [showWaterPlanModal, setShowWaterPlanModal] = useState(false);
  const [showAlertsPanel,   setShowAlertsPanel]   = useState(false);
  const [scheduledAlerts,   setScheduledAlerts]   = useState(() => {
    try { return JSON.parse(localStorage.getItem('waterIntelAlerts') || '[]'); } catch { return []; }
  });

  // Persist alerts to localStorage
  useEffect(() => {
    localStorage.setItem('waterIntelAlerts', JSON.stringify(scheduledAlerts));
  }, [scheduledAlerts]);

  // Fire alerts whose alertDate has passed
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setScheduledAlerts(prev => {
        const updated = prev.map(a =>
          a.status === 'pending' && new Date(a.alertDate) <= now ? { ...a, status: 'fired' } : a
        );
        return updated.some((a, i) => a !== prev[i]) ? updated : prev;
      });
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  // GeoJSON loads once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/tunisia-governorates.geojson');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const d = await res.json();
        console.log(`[WaterIntel] GeoJSON loaded — ${d.features?.length} features ✅`);
        if (!cancelled) setGeoData(d);
      } catch (err) {
        console.error('[WaterIntel] GeoJSON load failed:', err.message);
      } finally {
        if (!cancelled) setGeoLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Predictions re-fetch on date change or manual retry
  useEffect(() => {
    let cancelled = false;
    const qs = `?date=${inferenceDate}`;
    console.log(`[WaterIntel] Fetching predictions for ${inferenceDate}…`);

    (async () => {
      try {
        const res = await apiFetch(`/predict${qs}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        console.log(`[WaterIntel] ✅ ${data.predictions?.length} predictions — inference: ${data.inference_date}`);
        if (!cancelled) {
          const newPreds = data.predictions ?? FALLBACK_DATA.predictions;
          setPredictions(newPreds);
          setBackendOnline(true);
          if (data.data_range) setDateRange(data.data_range);
          if (data.inference_date) setActualInferenceDate(data.inference_date);
          // Sync selectedGov: if user clicked before API responded, update it with real data
          setSelectedGov(prev =>
            prev ? (newPreds.find(p => p.governorate === prev.governorate) ?? prev) : null
          );
        }
      } catch (err) {
        console.error(`[WaterIntel] ❌ /predict failed: ${err.message}`);
        if (!cancelled) { setPredictions(FALLBACK_DATA.predictions); setBackendOnline(false); }
      }

      try {
        const res  = await apiFetch(`/metrics${qs}`);
        const data = await res.json();
        if (!cancelled) setMetrics(data);
      } catch {}
    })();

    return () => { cancelled = true; };
  }, [retryCount, inferenceDate]);

  const fetchSchedule = useCallback(async (governorate, govData) => {
    setScheduleLoading(true);
    try {
      const r = await apiFetch(`/schedule/${encodeURIComponent(governorate)}?date=${inferenceDate}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      setSchedule(await r.json());
    } catch {
      setSchedule(generateFallbackSchedule(govData));
    }
    setScheduleLoading(false);
  }, [inferenceDate]);

  const handleSelectGov = useCallback((gov) => {
    setSelectedGov(gov);
    setSchedule(null);
    setShowWaterPlanModal(false);
    if (gov) fetchSchedule(gov.governorate, gov);
  }, [fetchSchedule]);

  const retryConnection = useCallback(() => {
    setBackendOnline(null);
    setPredictions(FALLBACK_DATA.predictions);
    setMetrics(null);
    setActualInferenceDate(null);
    setRetryCount(c => c + 1);
  }, []);

  const handleOpenWaterPlan = useCallback(() => {
    if (scheduleLoading) return;
    setShowWaterPlanModal(true);
  }, [scheduleLoading]);

  const handleApproveSchedule = useCallback((editedSchedule) => {
    const alerts = computeAlerts(editedSchedule.cuts, selectedGov.governorate, inferenceDate);
    setScheduledAlerts(prev => {
      const filtered = prev.filter(a => !(a.governorate === selectedGov.governorate && a.status === 'pending'));
      return [...filtered, ...alerts];
    });
    setSchedule(editedSchedule);
    setShowWaterPlanModal(false);
    setShowAlertsPanel(true);
  }, [selectedGov, inferenceDate]);

  const handleAbortAlert = useCallback((id) => {
    setScheduledAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'aborted' } : a));
  }, []);

  const displayMetrics = useMemo(() => {
    if (metrics) return metrics;
    if (!predictions.length) return null;
    const levels  = predictions.map(p => p.drought_level);
    const risks   = predictions.map(p => p.risk_percentage);
    const highest = predictions.reduce((m, p) => p.risk_percentage > m.risk_percentage ? p : m, predictions[0]);
    return {
      total_governorates: predictions.length,
      regions_at_risk:    levels.filter(l => l > 0).length,
      critical_count:     levels.filter(l => l === 3).length,
      warning_count:      levels.filter(l => l === 2).length,
      watch_count:        levels.filter(l => l === 1).length,
      normal_count:       levels.filter(l => l === 0).length,
      avg_risk_pct:       (risks.reduce((s, r) => s + r, 0) / risks.length).toFixed(1),
      highest_risk:       { governorate: highest?.governorate, risk: highest?.risk_percentage },
    };
  }, [metrics, predictions]);

  const handleDownloadWeeklyReport = useCallback(() => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const PW = 210, PH = 297, ml = 15, mr = 15, uw = PW - ml - mr;
    const sorted = [...predictions].sort((a, b) => b.risk_percentage - a.risk_percentage);
    const m = displayMetrics;
    const lcMap = [[22,163,74],[202,138,4],[234,88,12],[220,38,38]];

    // Header band
    doc.setFillColor(0, 212, 255);
    doc.rect(0, 0, PW, 1.8, 'F');
    doc.setFillColor(8, 18, 34);
    doc.rect(0, 1.8, PW, 38, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(0, 212, 255);
    doc.text('AQUAGUARD', ml, 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 95, 130);
    doc.text('AI DROUGHT EARLY WARNING — TUNISIA', ml, 24.5);
    doc.text('SONEDE · Direction Générale des Ressources en Eau', ml, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(190, 215, 235);
    doc.text('NATIONAL WEEKLY DROUGHT REPORT', PW - mr, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 95, 130);
    doc.text(new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' }), PW - mr, 24.5, { align: 'right' });
    doc.text(`Inference date: ${inferenceDate}`, PW - mr, 30, { align: 'right' });
    doc.setFillColor(220, 38, 38);
    doc.rect(0, 39.8, PW, 2.5, 'F');

    let y = 48;

    // Summary metric cards
    if (m) {
      const cards = [
        { label: 'AT RISK',   val: `${m.regions_at_risk}/${m.total_governorates}`, color: [0, 212, 255]  },
        { label: 'CRITICAL',  val: String(m.critical_count),   color: [220, 38,  38]  },
        { label: 'WARNING',   val: String(m.warning_count),    color: [234, 88,  12]  },
        { label: 'WATCH',     val: String(m.watch_count),      color: [202, 138,  4]  },
        { label: 'AVG RISK',  val: `${m.avg_risk_pct}%`,       color: [0,  212, 255]  },
      ];
      const cw = uw / cards.length - 1;
      cards.forEach((card, i) => {
        const cx = ml + i * (cw + 1.25);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(...card.color);
        doc.setLineWidth(0.35);
        doc.rect(cx, y, cw, 18, 'FD');
        doc.setFillColor(...card.color);
        doc.rect(cx, y, cw, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6);
        doc.setTextColor(130, 148, 170);
        doc.text(card.label, cx + cw / 2, y + 8, { align: 'center' });
        doc.setFontSize(15);
        doc.setTextColor(...card.color);
        doc.text(card.val, cx + cw / 2, y + 15, { align: 'center' });
      });
      y += 24;
    }

    // Section bar
    doc.setFillColor(15, 28, 50);
    doc.rect(ml, y, uw, 9, 'F');
    doc.setFillColor(0, 212, 255);
    doc.rect(ml, y, 3, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(210, 225, 240);
    doc.text('GOVERNORATE DROUGHT STATUS — ALL REGIONS', ml + 7, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 130, 160);
    doc.text(`${sorted.length} governorates · sorted by risk`, PW - mr, y + 6, { align: 'right' });
    y += 9;

    // Table column headers
    const cols = [
      { label: 'GOVERNORATE',        w: 40 },
      { label: 'STATUS',             w: 26 },
      { label: 'RISK',               w: 22 },
      { label: 'SPI 30d',            w: 22 },
      { label: 'RECOMMENDED ACTION', w: 70 },
    ];
    const rh = 8;
    doc.setFillColor(228, 234, 244);
    doc.setDrawColor(185, 198, 215);
    doc.setLineWidth(0.25);
    doc.rect(ml, y, uw, rh, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(55, 80, 115);
    let cx = ml;
    cols.forEach((col, i) => {
      doc.text(col.label, cx + 3, y + 5.5);
      if (i < cols.length - 1) { doc.setDrawColor(185, 198, 215); doc.line(cx + col.w, y, cx + col.w, y + rh); }
      cx += col.w;
    });
    y += rh;

    // Data rows
    sorted.forEach((p, i) => {
      const lc = lcMap[p.drought_level] || lcMap[0];
      doc.setFillColor(...(i % 2 === 0 ? [255, 255, 255] : [247, 250, 254]));
      doc.setDrawColor(210, 220, 232);
      doc.setLineWidth(0.2);
      doc.rect(ml, y, uw, rh, 'FD');
      cx = ml;

      doc.setFillColor(...lc);
      doc.circle(cx + 4, y + rh / 2, 1.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 30, 55);
      doc.text(p.governorate, cx + 8, y + 5.5);
      cx += cols[0].w; doc.setDrawColor(210, 220, 232); doc.line(cx, y, cx, y + rh);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...lc);
      doc.text(p.drought_label, cx + 3, y + 5.5);
      cx += cols[1].w; doc.line(cx, y, cx, y + rh);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...lc);
      doc.text(`${p.risk_percentage.toFixed(1)}%`, cx + 3, y + 5.5);
      cx += cols[2].w; doc.line(cx, y, cx, y + rh);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(50, 75, 110);
      doc.text(String(p.spi_30d), cx + 3, y + 5.5);
      cx += cols[3].w; doc.line(cx, y, cx, y + rh);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(60, 85, 120);
      doc.text(p.recommended_action || '', cx + 3, y + 5.5, { maxWidth: cols[4].w - 5 });

      y += rh;
    });

    // Footer
    doc.setFillColor(8, 18, 34);
    doc.rect(0, PH - 16, PW, 16, 'F');
    doc.setFillColor(0, 212, 255);
    doc.rect(0, PH - 16, PW, 1, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(0, 212, 255);
    doc.text('Generated by AquaGuard — Tunisia Water Intelligence System', ml, PH - 9);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(60, 95, 130);
    doc.text(`Model: WaterStressTransformer-v1  ·  Accuracy: 72.2%  ·  ${new Date().toISOString().slice(0, 10)}`, ml, PH - 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 135, 170);
    doc.text('SONEDE', PW - mr, PH - 9, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(60, 95, 130);
    doc.text("Société Nationale d'Exploitation et de Distribution des Eaux", PW - mr, PH - 4.5, { align: 'right' });

    doc.save(`AquaGuard_National_Report_${inferenceDate}.pdf`);
  }, [predictions, displayMetrics, inferenceDate]);

  const pendingAlertCount = scheduledAlerts.filter(a => a.status === 'pending').length;

  return (
    <div style={{ width:'100vw',height:'100vh',background:C.bg,color:C.text,fontFamily:"'Inter',sans-serif",display:'flex',flexDirection:'column',overflow:'hidden' }}>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />
      <Header
        backendOnline={backendOnline}
        onRetry={retryConnection}
        inferenceDate={inferenceDate}
        onDateChange={setInferenceDate}
        dateRange={dateRange}
        alertCount={pendingAlertCount}
        onBellClick={() => setShowAlertsPanel(v => !v)}
        actualInferenceDate={actualInferenceDate}
        onDownloadReport={handleDownloadWeeklyReport}
      />

      <div style={{ flex:1,display:'flex',overflow:'hidden',minHeight:0,position:'relative' }}>
        <LeftPanel predictions={predictions} onSelectGov={handleSelectGov} selectedGov={selectedGov} />

        {/* Map */}
        <div style={{ flex:1,position:'relative',overflow:'hidden' }}>
          {geoLoading && (
            <div style={{ position:'absolute',inset:0,zIndex:500,display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none' }}>
              <div style={{ background:'rgba(8,15,26,.85)',border:`1px solid ${C.border}`,borderRadius:10,padding:'20px 32px',display:'flex',flexDirection:'column',alignItems:'center',gap:12 }}>
                <div style={{ fontFamily:"'Rajdhani',sans-serif",fontSize:13,letterSpacing:'3px',color:C.accent }}>LOADING BOUNDARY DATA</div>
                <div style={{ width:180,height:2,background:C.border,borderRadius:1,overflow:'hidden' }}>
                  <div style={{ height:'100%',width:'50%',background:C.accent,borderRadius:1,animation:'slideRight 1.4s ease-in-out infinite' }} />
                </div>
              </div>
            </div>
          )}
          <MapContainer center={[33.8, 9.5]} zoom={6} style={{ width:'100%',height:'100%' }} zoomControl scrollWheelZoom>
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
              maxZoom={19}
            />
            <TunisiaLayer geoData={geoData} predictions={predictions} onSelect={handleSelectGov} selected={selectedGov} />
          </MapContainer>
        </div>

        <RightPanel
          selectedGov={selectedGov}
          predictions={predictions}
          onOpenWaterPlan={handleOpenWaterPlan}
          isPlanOpen={showWaterPlanModal}
        />

        {/* Alerts panel (dropdown from header bell) */}
        {showAlertsPanel && (
          <AlertsPanel
            alerts={scheduledAlerts}
            onAbort={handleAbortAlert}
            onClose={() => setShowAlertsPanel(false)}
          />
        )}
      </div>

      <BottomBar metrics={displayMetrics} />

      {/* Water Plan full-screen modal */}
      {showWaterPlanModal && selectedGov && (
        <WaterPlanModal
          schedule={scheduleLoading ? generateFallbackSchedule(selectedGov) : (schedule || generateFallbackSchedule(selectedGov))}
          color={getAlertColor(selectedGov.alert_level)}
          onClose={() => setShowWaterPlanModal(false)}
          onApprove={handleApproveSchedule}
          inferenceDate={inferenceDate}
        />
      )}

    </div>
  );
}
