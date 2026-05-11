import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';

// ─────────────────────────────────────────────
// MODEL DATA
// ─────────────────────────────────────────────
const MODEL_DATA = {
  generated_at: '2026-05-10T18:58:12.541220',
  model_version: 'WaterStressTransformer-v1',
  model_accuracy: 0.722,
  inference_date: '2024-07-31',
  predictions: [
    { governorate: 'Beja', drought_level: 2, drought_label: 'Warning', spi_30d: -0.46, risk_percentage: 69.2, forecast_30d: [66.7,70.9,63.4,65.5,56.0,50.8,56.4,43.0,55.0,57.8,58.5,60.6,62.7,60.7,62.2,57.5,61.3,59.5,61.7,64.4,59.9,60.7,56.1,47.8,56.3,62.3,65.6,65.2,66.2,67.2], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Bizerte', drought_level: 1, drought_label: 'Watch', spi_30d: -0.34, risk_percentage: 55.2, forecast_30d: [45.2,48.1,50.3,47.8,52.1,49.6,51.2,53.4,50.8,48.9,51.7,54.2,52.8,50.1,53.6,55.2,52.4,49.8,51.3,53.7,50.9,52.1,54.6,51.3,49.7,52.8,55.1,53.4,51.9,55.2], recommended_action: 'Monitor closely. Consider reducing agricultural irrigation by 15%.', alert_level: 'watch' },
    { governorate: 'Gabes', drought_level: 2, drought_label: 'Warning', spi_30d: -0.46, risk_percentage: 56.8, forecast_30d: [52.3,55.6,58.2,56.7,59.3,61.2,58.7,60.1,62.4,59.8,61.3,63.7,61.2,58.9,62.1,64.5,61.8,59.4,62.7,65.1,62.3,60.8,63.4,65.8,63.1,61.5,64.2,66.7,63.9,56.8], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Gafsa', drought_level: 3, drought_label: 'Critical', spi_30d: -0.64, risk_percentage: 86.2, forecast_30d: [78.3,80.1,82.4,84.7,83.2,85.6,87.1,85.4,86.8,88.3,86.2,84.7,87.3,89.1,87.4,85.9,88.4,90.2,88.6,86.9,89.4,91.2,89.6,87.8,90.3,88.7,86.2], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Jendouba', drought_level: 2, drought_label: 'Warning', spi_30d: -0.47, risk_percentage: 72.5, forecast_30d: [65.3,68.7,71.2,69.4,72.8,70.3,73.6,71.8,74.2,72.5,70.9,73.4,75.8,73.2,71.6,74.1,76.5,74.8,72.3,75.7,73.1,76.4,74.7,72.2,75.6,73.9,72.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Kairouan', drought_level: 2, drought_label: 'Warning', spi_30d: -0.56, risk_percentage: 52.9, forecast_30d: [45.6,48.9,51.3,49.7,52.4,54.8,52.1,55.4,53.7,51.2,54.6,57.1,54.3,52.8,55.3,57.8,55.1,53.5,56.9,59.4,52.9], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Kasserine', drought_level: 2, drought_label: 'Warning', spi_30d: -0.48, risk_percentage: 68.7, forecast_30d: [61.2,64.5,67.8,65.3,68.6,71.2,68.7,71.3,69.8,67.4,70.8,73.4,70.7,68.3,71.6,74.2,71.5,69.1,72.4,68.7], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Kebili', drought_level: 3, drought_label: 'Critical', spi_30d: -0.70, risk_percentage: 96.6, forecast_30d: [89.3,91.2,93.4,91.8,94.2,92.6,95.1,93.4,91.8,94.3,92.7,95.2,93.6,96.1,94.4,92.8,95.3,93.7,96.2,94.6,92.9,95.4,93.8,96.3,94.7,93.1,95.6,94.1,96.6], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Mahdia', drought_level: 2, drought_label: 'Warning', spi_30d: -0.40, risk_percentage: 72.7, forecast_30d: [65.8,69.2,72.5,70.1,73.4,71.8,74.2,72.6,75.1,73.4,71.9,74.3,76.8,74.2,72.6,75.1,73.5,76.9,74.3,72.7], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Medenine', drought_level: 3, drought_label: 'Critical', spi_30d: -0.56, risk_percentage: 86.0, forecast_30d: [78.4,81.2,83.7,81.9,84.3,82.6,85.1,83.4,81.8,84.2,82.5,85.0,83.3,86.0], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Monastir', drought_level: 2, drought_label: 'Warning', spi_30d: -0.43, risk_percentage: 71.5, forecast_30d: [64.3,67.8,71.2,69.4,72.8,71.1,74.5,72.8,71.2,74.6,72.9,71.3,74.8,73.1,71.5,74.9,73.2,71.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Nabeul', drought_level: 2, drought_label: 'Warning', spi_30d: -0.39, risk_percentage: 50.5, forecast_30d: [43.2,46.8,50.3,48.6,52.1,50.4,53.8,52.1,50.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Sfax', drought_level: 2, drought_label: 'Warning', spi_30d: -0.47, risk_percentage: 72.9, forecast_30d: [65.4,69.1,72.8,71.2,74.6,72.9,76.3,74.6,72.9], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Sidi Bouzid', drought_level: 2, drought_label: 'Warning', spi_30d: -0.55, risk_percentage: 63.4, forecast_30d: [56.2,59.8,63.4,61.7,65.2,63.5,67.1,65.4,63.4], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Siliana', drought_level: 2, drought_label: 'Warning', spi_30d: -0.50, risk_percentage: 65.5, forecast_30d: [58.3,61.9,65.5,63.8,67.3,65.6,69.2,67.5,65.5], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Sousse', drought_level: 2, drought_label: 'Warning', spi_30d: -0.47, risk_percentage: 68.6, forecast_30d: [61.4,65.1,68.6,66.9,70.4,68.7,72.3,70.6,68.6], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Tataouine', drought_level: 3, drought_label: 'Critical', spi_30d: -0.57, risk_percentage: 92.4, forecast_30d: [84.6,87.3,89.8,88.1,91.4,89.7,92.4], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Tozeur', drought_level: 3, drought_label: 'Critical', spi_30d: -0.74, risk_percentage: 96.5, forecast_30d: [88.7,91.4,93.9,92.2,94.7,93.1,95.6,93.9,96.5], recommended_action: 'Critical drought alert. Immediate water rationing required. Notify authorities and residents.', alert_level: 'critical' },
    { governorate: 'Tunis', drought_level: 2, drought_label: 'Warning', spi_30d: -0.44, risk_percentage: 72.8, forecast_30d: [65.6,69.3,72.8,71.1,74.6,72.9,76.4,74.7,72.8], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
    { governorate: 'Zaghouan', drought_level: 2, drought_label: 'Warning', spi_30d: -0.46, risk_percentage: 74.7, forecast_30d: [67.4,71.1,74.7,73.0,76.5,74.8,78.3,76.6,74.7], recommended_action: 'Activate water conservation measures. Schedule residential water coupures of 3-6 hours.', alert_level: 'warning' },
  ],
};

const NAME_MAP = {
  // Standard French names
  'Béja': 'Beja', 'Gabès': 'Gabes', 'Kassérine': 'Kasserine',
  'Kébili': 'Kebili', 'Médenine': 'Medenine',
  // GADM compact names (no spaces, accents stripped or encoded)
  'BenArous(TunisSud)': 'Tunis', 'SidiBouZid': 'Sidi Bouzid',
  'LeKef': 'Siliana', 'Manubah': 'Tunis',
  // Direct matches that need no transform but may arrive via NAME_MAP path
  'Bizerte': 'Bizerte', 'Gafsa': 'Gafsa', 'Jendouba': 'Jendouba',
  'Kairouan': 'Kairouan', 'Kasserine': 'Kasserine', 'Kebili': 'Kebili',
  'Mahdia': 'Mahdia', 'Monastir': 'Monastir', 'Nabeul': 'Nabeul',
  'Sfax': 'Sfax', 'Siliana': 'Siliana', 'Sousse': 'Sousse',
  'Tataouine': 'Tataouine', 'Tozeur': 'Tozeur', 'Zaghouan': 'Zaghouan',
  // Greater-Tunis governorates all map to Tunis prediction
  'Ariana': 'Tunis', 'Ben Arous': 'Tunis', 'Manouba': 'Tunis',
  'Le Kef': 'Siliana',
  // Lowercase fallbacks
  'béja': 'Beja', 'bizerte': 'Bizerte', 'gabès': 'Gabes',
  'gafsa': 'Gafsa', 'jendouba': 'Jendouba', 'kairouan': 'Kairouan',
  'kasserine': 'Kasserine', 'kebili': 'Kebili', 'mahdia': 'Mahdia',
  'médenine': 'Medenine', 'monastir': 'Monastir', 'nabeul': 'Nabeul',
  'sfax': 'Sfax', 'siliana': 'Siliana', 'sousse': 'Sousse',
  'tataouine': 'Tataouine', 'tozeur': 'Tozeur', 'tunis': 'Tunis',
  'zaghouan': 'Zaghouan', 'ariana': 'Tunis', 'manouba': 'Tunis',
  'sidibouzid': 'Sidi Bouzid',
};

// ─────────────────────────────────────────────
// DESIGN TOKENS
// ─────────────────────────────────────────────
const C = {
  bg: '#080f1a',
  bgDeep: '#050b14',
  bgCard: '#0d1825',
  border: '#1a2d45',
  accent: '#00d4ff',
  accentDim: '#0080ff',
  text: '#e2e8f0',
  textSub: '#94a3b8',
  textMuted: '#475569',
  critical: '#ef4444',
  warning: '#f97316',
  watch: '#f59e0b',
  normal: '#22c55e',
};

// ─────────────────────────────────────────────
// UTILITIES
// ─────────────────────────────────────────────
const getRiskColor = (level) => {
  if (level >= 3) return C.critical;
  if (level >= 2) return C.warning;
  if (level >= 1) return C.watch;
  return C.normal;
};

const getAlertColor = (alertLevel) => (
  { critical: C.critical, warning: C.warning, watch: C.watch, normal: C.normal }[alertLevel] ?? C.normal
);

const getBarColor = (v) => {
  if (v >= 80) return '#ef4444';
  if (v >= 60) return '#f97316';
  if (v >= 40) return '#f59e0b';
  return '#22c55e';
};

const getFeatureName = (feature) => {
  const p = feature.properties || {};
  // GADM uses NAME_1; other sources use various keys — try most-specific first
  return (
    p.NAME_1 || p.gouvernorat || p.Gouvernorat || p.nom_fr || p.NOM_FR ||
    p.name || p.NAME || p.governorate || p.Governorate || ''
  );
};

// ─────────────────────────────────────────────
// GLOBAL CSS
// ─────────────────────────────────────────────
const GLOBAL_CSS = `
  @keyframes pulseGlow {
    0%,100% { box-shadow: 0 0 6px 1px rgba(239,68,68,0.25), inset 0 0 0 rgba(239,68,68,0); }
    50%      { box-shadow: 0 0 22px 6px rgba(239,68,68,0.45), inset 0 0 12px rgba(239,68,68,0.06); }
  }
  @keyframes pulseDot {
    0%,100% { opacity:1; transform:scale(1); }
    50%     { opacity:0.35; transform:scale(0.65); }
  }
  @keyframes slideRight {
    from { opacity:0; transform:translateX(18px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes scanline {
    0%   { background-position: 0 0; }
    100% { background-position: 0 48px; }
  }
  @keyframes accentPulse {
    0%,100% { opacity:0.9; }
    50%     { opacity:0.4; }
  }
  @keyframes fadeUp {
    from { opacity:0; transform:translateY(8px); }
    to   { opacity:1; transform:translateY(0); }
  }

  .pulse-glow    { animation: pulseGlow 2.2s ease-in-out infinite; }
  .pulse-dot     { animation: pulseDot  1.6s ease-in-out infinite; }
  .slide-in      { animation: slideRight 0.32s cubic-bezier(0.16,1,0.3,1) forwards; }
  .fade-up       { animation: fadeUp    0.4s ease-out forwards; }

  ::-webkit-scrollbar       { width:4px; }
  ::-webkit-scrollbar-track { background:#0a1320; }
  ::-webkit-scrollbar-thumb { background:#1e3550; border-radius:2px; }
  ::-webkit-scrollbar-thumb:hover { background:#00d4ff30; }

  /* Leaflet overrides */
  .leaflet-container { background:#080f1a !important; }

  .leaflet-tooltip.gov-tt {
    background: #0c1a2e !important;
    border: 1px solid #1e3550 !important;
    border-radius: 10px !important;
    padding: 0 !important;
    box-shadow: 0 12px 40px rgba(0,0,0,0.7), 0 0 0 1px #1e3550 !important;
    color: #e2e8f0 !important;
    font-family: 'Rajdhani', sans-serif !important;
  }
  .leaflet-tooltip.gov-tt::before,
  .leaflet-tooltip.gov-tt.leaflet-tooltip-top::before,
  .leaflet-tooltip.gov-tt.leaflet-tooltip-bottom::before,
  .leaflet-tooltip.gov-tt.leaflet-tooltip-left::before,
  .leaflet-tooltip.gov-tt.leaflet-tooltip-right::before { display:none !important; }

  .leaflet-control-zoom a {
    background: #0c1a2e !important;
    border-color: #1e3550 !important;
    color: #94a3b8 !important;
    transition: all 0.2s !important;
  }
  .leaflet-control-zoom a:hover {
    background: #1e3550 !important;
    color: #00d4ff !important;
  }
  .leaflet-control-attribution {
    background: rgba(8,15,26,0.8) !important;
    color: #334155 !important;
    font-size: 9px !important;
    border-top: 1px solid #1e3550 !important;
  }
  .leaflet-control-attribution a { color: #00d4ff60 !important; }
`;

// ─────────────────────────────────────────────
// ANIMATED COUNTER
// ─────────────────────────────────────────────
function AnimatedCounter({ target, duration = 1100 }) {
  const [val, setVal] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    let startTs = null;
    const step = (ts) => {
      if (!startTs) startTs = ts;
      const t = Math.min((ts - startTs) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.floor(eased * target));
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return val;
}

// ─────────────────────────────────────────────
// HEADER
// ─────────────────────────────────────────────
function Header() {
  return (
    <header style={{
      height: 64,
      background: 'linear-gradient(180deg,#0b1929 0%,#080f1a 100%)',
      borderBottom: `1px solid ${C.border}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      position: 'relative',
      overflow: 'hidden',
      flexShrink: 0,
      zIndex: 10,
    }}>
      {/* Top electric accent */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: 'linear-gradient(90deg,#080f1a,#00d4ff 25%,#0080ff 50%,#00d4ff 75%,#080f1a)',
      }} />

      {/* Scanline texture */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'repeating-linear-gradient(0deg,rgba(0,212,255,0.018) 0px,rgba(0,212,255,0.018) 1px,transparent 1px,transparent 4px)',
        animation: 'scanline 10s linear infinite',
      }} />

      {/* Logo + Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, zIndex: 1 }}>
        <div style={{
          width: 44, height: 44, borderRadius: '50%',
          background: 'radial-gradient(circle,rgba(0,212,255,0.12),rgba(0,128,255,0.05))',
          border: '1.5px solid rgba(0,212,255,0.55)',
          boxShadow: '0 0 18px rgba(0,212,255,0.18)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 22,
        }}>💧</div>

        <div>
          <div style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 22, fontWeight: 700, letterSpacing: 3,
            color: C.accent, lineHeight: 1.1,
            textShadow: '0 0 24px rgba(0,212,255,0.4)',
          }}>
            WATER INTELLIGENCE
          </div>
          <div style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 11, letterSpacing: '1.8px', color: '#3a5068',
          }}>
            AI DROUGHT EARLY WARNING — TUNISIA
          </div>
        </div>
      </div>

      {/* Right badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, zIndex: 1 }}>
        <div style={{
          background: C.bgCard, border: `1px solid ${C.border}`,
          borderRadius: 7, padding: '6px 14px', textAlign: 'right',
        }}>
          <div style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 12, fontWeight: 600, letterSpacing: 1, color: C.accent,
          }}>
            {MODEL_DATA.model_version}
          </div>
          <div style={{ fontSize: 10, color: C.textMuted }}>Inference: Jul 2024</div>
        </div>

        <div style={{
          background: C.bgCard,
          border: '1px solid rgba(34,197,94,0.25)',
          borderRadius: 7, padding: '6px 14px',
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div className="pulse-dot" style={{
            width: 9, height: 9, borderRadius: '50%',
            background: C.normal, boxShadow: `0 0 10px ${C.normal}`,
          }} />
          <div>
            <div style={{
              fontFamily: "'Rajdhani',sans-serif",
              fontSize: 13, fontWeight: 700, letterSpacing: '1.5px', color: C.normal,
            }}>LIVE</div>
            <div style={{ fontSize: 10, color: C.textMuted }}>72.2% accuracy</div>
          </div>
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────
// LEFT PANEL
// ─────────────────────────────────────────────
function LeftPanel({ onSelectGov, selectedGov }) {
  const stats = useMemo(() => {
    const c = { critical: 0, warning: 0, watch: 0, normal: 0 };
    MODEL_DATA.predictions.forEach(p => { c[p.alert_level] = (c[p.alert_level] || 0) + 1; });
    return c;
  }, []);

  const sorted = useMemo(
    () => [...MODEL_DATA.predictions].sort((a, b) => b.risk_percentage - a.risk_percentage),
    []
  );

  const levels = [
    { key: 'critical', label: 'Critical', color: C.critical, pulse: true },
    { key: 'warning',  label: 'Warning',  color: C.warning  },
    { key: 'watch',    label: 'Watch',    color: C.watch    },
    { key: 'normal',   label: 'Normal',   color: C.normal   },
  ];

  return (
    <aside style={{
      width: 280, minWidth: 280,
      background: C.bg, borderRight: `1px solid ${C.border}`,
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Risk cards */}
      <div style={{ padding: 16, borderBottom: `1px solid ${C.border}` }}>
        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 10, letterSpacing: '2.5px', color: C.textMuted,
          textTransform: 'uppercase', marginBottom: 12,
        }}>RISK SUMMARY</div>

        {levels.map(({ key, label, color, pulse }) => {
          const count = stats[key] || 0;
          return (
            <div
              key={key}
              className={pulse && count > 0 ? 'pulse-glow' : ''}
              style={{
                background: C.bgCard,
                border: `1px solid ${count > 0 ? color + '30' : C.border}`,
                borderRadius: 8, padding: '9px 14px', marginBottom: 8,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: count > 0 ? color : '#1e3550',
                  boxShadow: count > 0 ? `0 0 8px ${color}70` : 'none',
                }} />
                <span style={{
                  fontFamily: "'Rajdhani',sans-serif",
                  fontSize: 13, fontWeight: 600, letterSpacing: '1.5px',
                  color: count > 0 ? C.text : '#243447',
                }}>
                  {label.toUpperCase()}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{
                  fontFamily: "'Rajdhani',sans-serif",
                  fontSize: 26, fontWeight: 700, lineHeight: 1,
                  color: count > 0 ? color : '#243447',
                }}>
                  <AnimatedCounter target={count} />
                </span>
                <span style={{ fontSize: 9, color: C.textMuted }}>reg</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alert list */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <div style={{
          padding: '13px 16px 7px',
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 10, letterSpacing: '2.5px', color: C.textMuted, textTransform: 'uppercase',
        }}>ACTIVE ALERTS</div>

        <div style={{ overflowY: 'auto', flex: 1, padding: '0 12px 8px' }}>
          {sorted.map((p) => {
            const color = getAlertColor(p.alert_level);
            const sel = selectedGov?.governorate === p.governorate;
            return (
              <div
                key={p.governorate}
                onClick={() => onSelectGov(sel ? null : p)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '7px 10px', marginBottom: 3, borderRadius: 6,
                  cursor: 'pointer',
                  background: sel ? `${color}16` : 'transparent',
                  border: `1px solid ${sel ? color + '50' : 'transparent'}`,
                  transition: 'all 0.18s ease',
                }}
                onMouseEnter={e => { if (!sel) e.currentTarget.style.background = C.bgCard; }}
                onMouseLeave={e => { if (!sel) e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                  <div style={{
                    width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                    background: color,
                    boxShadow: p.drought_level >= 3 ? `0 0 7px ${color}` : 'none',
                  }} />
                  <span style={{
                    fontSize: 12.5, fontWeight: 500, color: C.text,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>{p.governorate}</span>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 8 }}>
                  <div style={{
                    fontFamily: "'Rajdhani',sans-serif",
                    fontSize: 13, fontWeight: 700, color, lineHeight: 1.2,
                  }}>{p.risk_percentage.toFixed(1)}%</div>
                  <div style={{ fontSize: 9.5, color: C.textMuted }}>SPI {p.spi_30d}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Data sources */}
      <div style={{
        padding: '13px 16px', borderTop: `1px solid ${C.border}`,
        background: C.bgDeep, flexShrink: 0,
      }}>
        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 10, letterSpacing: '2px', color: C.textMuted,
          textTransform: 'uppercase', marginBottom: 10,
        }}>DATA SOURCES</div>

        {['Open-Meteo ERA5', 'NASA POWER MERRA-2', 'WaterStressTransformer-v1'].map(src => (
          <div key={src} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <div className="pulse-dot" style={{
              width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
              background: C.normal, boxShadow: `0 0 5px ${C.normal}`,
            }} />
            <span style={{ fontSize: 11, color: C.textSub }}>{src}</span>
          </div>
        ))}

        <div style={{
          marginTop: 10, padding: '6px 10px',
          background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.2)',
          borderRadius: 5,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ fontSize: 10, color: C.textMuted }}>Model Accuracy</span>
          <span style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 15, fontWeight: 700, color: C.accent,
          }}>72.2%</span>
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────
// RIGHT PANEL — NATIONAL OVERVIEW (default)
// ─────────────────────────────────────────────
function NationalOverview() {
  const data = useMemo(() =>
    [...MODEL_DATA.predictions]
      .sort((a, b) => b.risk_percentage - a.risk_percentage)
      .map(p => ({
        name: p.governorate.length > 8 ? p.governorate.slice(0, 7) + '.' : p.governorate,
        risk: p.risk_percentage,
        level: p.drought_level,
      })),
    []
  );

  return (
    <aside className="slide-in" style={{
      width: 320, minWidth: 320,
      background: C.bg, borderLeft: `1px solid ${C.border}`,
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      <div style={{ padding: '20px 20px 14px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 10, letterSpacing: '2.5px', color: C.textMuted, marginBottom: 5,
        }}>SELECT A REGION</div>
        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 19, fontWeight: 700, letterSpacing: '2px', color: C.accent,
        }}>NATIONAL OVERVIEW</div>
        <div style={{ fontSize: 11.5, color: C.textMuted, marginTop: 4 }}>
          All 20 governorates — sorted by drought risk
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', padding: '14px 6px 14px 2px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 18, left: 58, bottom: 0 }}
            barSize={9}
          >
            <CartesianGrid strokeDasharray="2 4" stroke="#1a2d4540" horizontal={false} />
            <XAxis
              type="number" domain={[0, 100]}
              tick={{ fill: '#3a5068', fontSize: 9 }}
              tickFormatter={v => `${v}%`}
              axisLine={{ stroke: '#1a2d45' }}
              tickLine={false}
            />
            <YAxis
              type="category" dataKey="name" width={56}
              tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: "'Rajdhani',sans-serif" }}
              axisLine={false} tickLine={false}
            />
            <Tooltip
              contentStyle={{
                background: C.bgCard, border: `1px solid ${C.border}`,
                borderRadius: 7, color: C.text, fontSize: 12,
                fontFamily: "'Inter',sans-serif",
              }}
              formatter={v => [`${v.toFixed(1)}%`, 'Drought Risk']}
              cursor={{ fill: 'rgba(0,212,255,0.05)' }}
            />
            <Bar dataKey="risk" isAnimationActive animationDuration={900} radius={[0, 3, 3, 0]}>
              {data.map((d, i) => (
                <Cell key={i} fill={getRiskColor(d.level)} opacity={0.82} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{
        padding: '10px 20px', borderTop: `1px solid ${C.border}`,
        background: C.bgDeep, fontSize: 11, color: C.textMuted, textAlign: 'center',
      }}>
        Click any governorate on the map for detailed forecast
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────
// RIGHT PANEL — REGION DETAIL
// ─────────────────────────────────────────────
function RegionDetail({ gov }) {
  const color = getAlertColor(gov.alert_level);
  const forecastData = gov.forecast_30d.map((v, i) => ({ day: i + 1, risk: +v.toFixed(1) }));

  return (
    <aside className="slide-in" style={{
      width: 320, minWidth: 320,
      background: C.bg, borderLeft: `1px solid ${C.border}`,
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto', overflowX: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: 20, borderBottom: `1px solid ${C.border}`,
        background: `linear-gradient(135deg,${color}12 0%,transparent 55%)`,
        position: 'relative', overflow: 'hidden', flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: -30, right: -30, width: 130, height: 130,
          borderRadius: '50%',
          background: `radial-gradient(circle,${color}10,transparent 65%)`,
          pointerEvents: 'none',
        }} />

        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 28, fontWeight: 700, letterSpacing: '3px',
          color: '#ffffff', lineHeight: 1.1, marginBottom: 10,
        }}>
          {gov.governorate.toUpperCase()}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
          <div style={{
            width: 10, height: 10, borderRadius: '50%',
            background: color, boxShadow: `0 0 12px ${color}`,
          }} />
          <span style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 13, fontWeight: 600, letterSpacing: '1.5px', color,
          }}>
            {gov.drought_label.toUpperCase()} DROUGHT
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div style={{
            background: C.bgCard, border: `1px solid ${C.border}`,
            borderRadius: 7, padding: '10px 13px',
          }}>
            <div style={{ fontSize: 9.5, color: C.textMuted, marginBottom: 3, letterSpacing: '0.8px' }}>SPI (30d)</div>
            <div style={{
              fontFamily: "'Rajdhani',sans-serif",
              fontSize: 24, fontWeight: 700, color: '#ef4444', lineHeight: 1,
            }}>{gov.spi_30d}</div>
          </div>
          <div style={{
            background: C.bgCard, border: `1px solid ${color}35`,
            borderRadius: 7, padding: '10px 13px',
          }}>
            <div style={{ fontSize: 9.5, color: C.textMuted, marginBottom: 3, letterSpacing: '0.8px' }}>RISK SCORE</div>
            <div style={{
              fontFamily: "'Rajdhani',sans-serif",
              fontSize: 24, fontWeight: 700, color, lineHeight: 1,
            }}>{gov.risk_percentage.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* Forecast chart */}
      <div style={{ padding: '16px 18px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 10, letterSpacing: '2.5px', color: C.textMuted,
          textTransform: 'uppercase', marginBottom: 13,
        }}>30-DAY RISK FORECAST</div>

        <div style={{ height: 158 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={forecastData}
              margin={{ top: 4, right: 4, left: -26, bottom: 4 }}
              barSize={forecastData.length > 20 ? 5 : 7}
            >
              <CartesianGrid strokeDasharray="2 3" stroke="#1a2d4550" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fill: '#3a5068', fontSize: 8 }}
                interval={forecastData.length > 20 ? 4 : 2}
                axisLine={{ stroke: '#1a2d45' }} tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#3a5068', fontSize: 9 }}
                axisLine={false} tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: C.bgCard, border: `1px solid ${C.border}`,
                  borderRadius: 6, color: C.text, fontSize: 11,
                }}
                formatter={v => [`${v.toFixed(1)}%`, 'Risk']}
                labelFormatter={l => `Day ${l}`}
                cursor={{ fill: 'rgba(0,212,255,0.06)' }}
              />
              <Bar dataKey="risk" isAnimationActive animationDuration={750} radius={[2, 2, 0, 0]}>
                {forecastData.map((e, i) => (
                  <Cell key={i} fill={getBarColor(e.risk)} opacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', gap: 10, marginTop: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {[['#22c55e','<40%'],['#f59e0b','40–60%'],['#f97316','60–80%'],['#ef4444','>80%']].map(([c, lbl]) => (
            <div key={lbl} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: c }} />
              <span style={{ fontSize: 9, color: C.textMuted }}>{lbl}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recommended action */}
      <div style={{ padding: '16px 18px', borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
        <div style={{
          fontFamily: "'Rajdhani',sans-serif",
          fontSize: 10, letterSpacing: '2.5px', color: C.textMuted,
          textTransform: 'uppercase', marginBottom: 12,
        }}>RECOMMENDED ACTION</div>

        <div style={{
          background: `${color}12`, border: `1px solid ${color}45`,
          borderLeft: `4px solid ${color}`, borderRadius: '0 7px 7px 0',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 18, marginBottom: 7 }}>
            {gov.drought_level >= 3 ? '🚨' : gov.drought_level >= 2 ? '⚠️' : '👁️'}
          </div>
          <div style={{ fontSize: 12.5, color: C.text, lineHeight: 1.65 }}>
            {gov.recommended_action}
          </div>
        </div>
      </div>

      {/* AI insight */}
      <div style={{ padding: '16px 18px', flexShrink: 0 }}>
        <div style={{
          background: 'rgba(0,212,255,0.055)', border: '1px solid rgba(0,212,255,0.2)',
          borderRadius: 8, padding: 14,
        }}>
          <div style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 10, letterSpacing: '1.5px', color: C.accent, marginBottom: 8,
          }}>⚡ AI ANALYSIS</div>
          <div style={{ fontSize: 12, color: C.textSub, lineHeight: 1.72 }}>
            {gov.drought_level >= 3
              ? `${gov.governorate} is experiencing extreme drought. SPI of ${gov.spi_30d} reflects severe precipitation deficit. At ${gov.risk_percentage.toFixed(1)}% risk, multi-agency emergency response is required immediately to prevent humanitarian impact.`
              : `${gov.governorate} is under elevated drought stress (SPI ${gov.spi_30d}). Forecast trajectory indicates potential worsening over the next 10–15 days. Proactive conservation measures should be enacted within 48 hours.`
            }
          </div>
        </div>
      </div>
    </aside>
  );
}

// ─────────────────────────────────────────────
// BOTTOM BAR
// ─────────────────────────────────────────────
function BottomBar() {
  const preds = MODEL_DATA.predictions;
  const avgRisk = (preds.reduce((s, p) => s + p.risk_percentage, 0) / preds.length).toFixed(1);
  const critCount = preds.filter(p => p.alert_level === 'critical').length;
  const highest = preds.reduce((m, p) => p.risk_percentage > m.risk_percentage ? p : m, preds[0]);

  const metrics = [
    { label: 'Regions at Risk', value: `${preds.length}/${preds.length}`, color: C.accent },
    { label: 'Critical Zones', value: critCount, color: C.critical },
    { label: 'Avg Risk Score', value: `${avgRisk}%`, color: C.warning },
    { label: 'Highest', value: `${highest.governorate} ${highest.risk_percentage.toFixed(1)}%`, color: C.critical },
    { label: 'Powered by', value: 'ERA5 + NASA POWER + AI', color: C.textMuted },
  ];

  return (
    <footer style={{
      height: 38, background: C.bgDeep,
      borderTop: `1px solid ${C.border}`,
      display: 'flex', alignItems: 'center',
      padding: '0 24px', flexShrink: 0, overflow: 'hidden', gap: 0,
    }}>
      {metrics.map((m, i) => (
        <React.Fragment key={i}>
          {i > 0 && <div style={{ width: 1, height: 18, background: C.border, margin: '0 18px' }} />}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
            <span style={{
              fontSize: 9.5, color: '#2d4255',
              textTransform: 'uppercase', letterSpacing: '0.8px',
            }}>{m.label}:</span>
            <span style={{
              fontFamily: "'Rajdhani',sans-serif",
              fontSize: 13, fontWeight: 600, color: m.color,
            }}>{m.value}</span>
          </div>
        </React.Fragment>
      ))}
    </footer>
  );
}

// ─────────────────────────────────────────────
// MAP GEOJSON LAYER
// ─────────────────────────────────────────────
function TunisiaLayer({ geoData, onSelect, selected }) {
  const lookup = useMemo(() => {
    const m = {};
    MODEL_DATA.predictions.forEach(p => { m[p.governorate] = p; });
    return m;
  }, []);

  const resolve = useCallback((feature) => {
    const raw = getFeatureName(feature);
    // 1. direct match, 2. via NAME_MAP, 3. lowercase direct, 4. lowercase via NAME_MAP
    return (
      lookup[raw] ||
      lookup[NAME_MAP[raw]] ||
      lookup[raw.toLowerCase()] ||
      lookup[NAME_MAP[raw.toLowerCase()]] ||
      null
    );
  }, [lookup]);

  const styleFor = useCallback((feature) => {
    const d = resolve(feature);
    const color = d ? getRiskColor(d.drought_level) : '#243447';
    const isSel = d && selected?.governorate === d.governorate;
    return {
      fillColor: color,
      fillOpacity: isSel ? 0.72 : 0.42,
      color: isSel ? '#00d4ff' : (d ? `${color}90` : '#1e3550'),
      weight: isSel ? 2.5 : 0.9,
      opacity: 1,
    };
  }, [resolve, selected]);

  const onEachFeature = useCallback((feature, layer) => {
    const d = resolve(feature);
    if (d) {
      const color = getRiskColor(d.drought_level);
      const tip = `
        <div style="padding:13px 15px;min-width:185px;font-family:'Rajdhani',sans-serif;">
          <div style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:1.5px;margin-bottom:7px;">
            ${d.governorate.toUpperCase()}
          </div>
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
            ${d.recommended_action.length > 70 ? d.recommended_action.slice(0, 70) + '…' : d.recommended_action}
          </div>
        </div>`;

      layer.bindTooltip(tip, {
        className: 'gov-tt',
        sticky: true,
        direction: 'top',
        offset: [0, -4],
      });
    }

    layer.on({
      mouseover(e) {
        e.target.setStyle({ fillOpacity: 0.78, weight: 2, color: '#00d4ff' });
        e.target.bringToFront();
      },
      mouseout(e) {
        e.target.setStyle(styleFor(feature));
      },
      click() {
        if (d) onSelect(d);
      },
    });
  }, [resolve, styleFor, onSelect]);

  if (!geoData) return null;

  return (
    <GeoJSON
      key={selected?.governorate ?? 'none'}
      data={geoData}
      style={styleFor}
      onEachFeature={onEachFeature}
    />
  );
}

// ─────────────────────────────────────────────
// MAP LOADING OVERLAY
// ─────────────────────────────────────────────
function MapOverlay({ loading, error }) {
  if (!loading && !error) return null;
  return (
    <div style={{
      position: 'absolute', inset: 0, zIndex: 500,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      pointerEvents: 'none',
    }}>
      {loading && (
        <div style={{
          background: 'rgba(8,15,26,0.85)',
          border: `1px solid ${C.border}`,
          borderRadius: 10, padding: '20px 32px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
        }}>
          <div style={{
            fontFamily: "'Rajdhani',sans-serif",
            fontSize: 13, letterSpacing: '3px', color: C.accent,
          }}>LOADING BOUNDARY DATA</div>
          <div style={{
            width: 180, height: 2, background: C.border, borderRadius: 1, overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', width: '50%', background: C.accent, borderRadius: 1,
              animation: 'slideRight 1.4s ease-in-out infinite',
            }} />
          </div>
        </div>
      )}
      {error && (
        <div style={{
          background: '#1a0a08', border: `1px solid ${C.warning}`,
          borderRadius: 8, padding: '9px 18px',
          fontSize: 12, color: '#fcd34d', marginTop: 8,
          pointerEvents: 'auto',
        }}>
          ⚠️ Could not load GeoJSON — map boundaries unavailable
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// APP
// ─────────────────────────────────────────────
export default function App() {
  const [selected, setSelected] = useState(null);
  const [geoData, setGeoData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    fetch('/tunisia-governorates.geojson')
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d => { setGeoData(d); setLoading(false); })
      .catch(e => { console.error('GeoJSON fetch failed:', e); setFetchError(true); setLoading(false); });
  }, []);

  return (
    <div style={{
      width: '100vw', height: '100vh',
      background: C.bg, color: C.text,
      fontFamily: "'Inter',sans-serif",
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <style dangerouslySetInnerHTML={{ __html: GLOBAL_CSS }} />

      <Header />

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        <LeftPanel onSelectGov={setSelected} selectedGov={selected} />

        {/* Map */}
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <MapOverlay loading={loading} error={fetchError} />
          <MapContainer
            center={[33.8, 9.5]}
            zoom={6}
            style={{ width: '100%', height: '100%' }}
            zoomControl
            scrollWheelZoom
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
              maxZoom={19}
            />
            <TunisiaLayer geoData={geoData} onSelect={setSelected} selected={selected} />
          </MapContainer>
        </div>

        {/* Right panel */}
        {selected ? (
          <RegionDetail key={selected.governorate} gov={selected} />
        ) : (
          <NationalOverview key="national" />
        )}
      </div>

      <BottomBar />
    </div>
  );
}
