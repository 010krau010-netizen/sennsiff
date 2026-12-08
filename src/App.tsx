import React, { useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  SlidersHorizontal,
  Smartphone,
  Wrench,
} from 'lucide-react';
import { DEVICES, getDeviceById } from './data/devices';
import {
  CalibrationPreferences,
  DragSample,
  FingerGrip,
  PlayStyle,
  SavedPreset,
  SensitivityConfig,
} from './types/calibration';
import {
  computeBaselineSensitivity,
  finalizeCalibratedSensitivity,
} from './utils/sensitivityEngine';
import { DragCalibrator } from './components/DragCalibrator';
import { SensitivityResults } from './components/SensitivityResults';
import { RedmiNote13Guide } from './components/RedmiNote13Guide';
import { FineTuner } from './components/FineTuner';

type ActiveTab = 'calibrador' | 'resultados' | 'dispositivo' | 'ajuste';

const STORAGE_PRESETS_KEY = 'sensilab_ff_presets_v1';
const STORAGE_PREFS_KEY = 'sensilab_ff_prefs_v1';

const DEFAULT_PREFS: CalibrationPreferences = {
  deviceId: 'redmi-note-13-4g',
  activeDpi: 480,
  playStyle: 'equilibrado',
  fingerGrip: 'dos_dedos',
  usesCustomDpi: true,
};

const PLAY_STYLE_OPTIONS: Array<{ id: PlayStyle; label: string; desc: string }> = [
  { id: 'equilibrado', label: 'Equilibrado', desc: 'AR + SMG en clasificatoria' },
  { id: 'rush_smg', label: 'Rush / SMG', desc: 'MP40, UMP y M1887 de cerca' },
  { id: 'un_tiro', label: 'Un tiro / PvP', desc: 'Desert Eagle y escopeta' },
  { id: 'preciso_larga', label: 'Larga distancia', desc: 'Woodpecker, AC80 y miras' },
];

const FINGER_GRIP_OPTIONS: Array<{ id: FingerGrip; label: string }> = [
  { id: 'dos_dedos', label: '2 dedos' },
  { id: 'tres_dedos', label: '3 dedos' },
  { id: 'cuatro_dedos', label: '4 dedos' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('calibrador');

  const [prefs, setPrefs] = useState<CalibrationPreferences>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (raw) {
        return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PREFS;
  });

  const [presets, setPresets] = useState<SavedPreset[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PRESETS_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const [samples, setSamples] = useState<DragSample[]>([]);
  const [customConfig, setCustomConfig] = useState<SensitivityConfig | null>(null);

  const selectedDevice = useMemo(() => getDeviceById(prefs.deviceId), [prefs.deviceId]);

  // Persist prefs & presets
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore
    }
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(presets));
    } catch {
      // Ignore
    }
  }, [presets]);

  // Compute baseline or calibrated config whenever inputs change unless manually tuned
  const baselineConfig = useMemo(
    () => computeBaselineSensitivity(selectedDevice, prefs),
    [selectedDevice, prefs]
  );

  const calibratedConfig = useMemo(() => {
    if (samples.length === 0) return baselineConfig;
    return finalizeCalibratedSensitivity(
      samples,
      selectedDevice,
      prefs,
      baselineConfig.fireButtonSize
    );
  }, [samples, selectedDevice, prefs, baselineConfig]);

  const activeConfig = customConfig ?? calibratedConfig;

  const handleDeviceChange = (deviceId: string) => {
    const dev = getDeviceById(deviceId);
    setCustomConfig(null);
    setSamples([]);
    setPrefs((prev) => ({
      ...prev,
      deviceId,
      activeDpi: dev.recommendedDpis[1]?.dpi ?? dev.stockDpi,
    }));
  };

  const handleDpiChange = (dpi: number) => {
    setCustomConfig(null);
    setPrefs((prev) => ({
      ...prev,
      activeDpi: dpi,
      usesCustomDpi: dpi !== selectedDevice.stockDpi,
    }));
  };

  const handleAddSample = (sample: DragSample) => {
    setCustomConfig(null);
    setSamples((prev) => [...prev, sample]);
  };

  const handleResetSamples = () => {
    setCustomConfig(null);
    setSamples([]);
  };

  const handleSavePreset = (name: string) => {
    const newPreset: SavedPreset = {
      id: `${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      deviceName: selectedDevice.name,
      dpi: prefs.activeDpi,
      config: activeConfig,
      notes: [],
    };
    setPresets((prev) => [newPreset, ...prev].slice(0, 15));
  };

  const handleLoadPreset = (preset: SavedPreset) => {
    setCustomConfig(preset.config);
    setPrefs((prev) => ({ ...prev, activeDpi: preset.dpi }));
    setActiveTab('resultados');
  };

  const handleDeletePreset = (id: string) => {
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F3F5F8] pb-20 md:pb-12">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-14 bg-[#0B0E14]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('calibrador')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display"
          >
            SensiLab FF
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('calibrador')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeTab === 'calibrador'
                  ? 'text-white border-orange-500'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              Calibrador
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('resultados')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeTab === 'resultados'
                  ? 'text-white border-orange-500'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              Resultados
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dispositivo')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeTab === 'dispositivo'
                  ? 'text-white border-orange-500'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              Redmi Note 13
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ajuste')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                activeTab === 'ajuste'
                  ? 'text-white border-orange-500'
                  : 'text-slate-400 border-transparent hover:text-white'
              }`}
            >
              Ajuste fino
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('resultados')}
              className="px-4 py-2 min-h-[38px] rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0"
            >
              Ver sensibilidad
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* Focused Editorial Intro Strip */}
        <section className="mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
            <span>{selectedDevice.name}</span>
            <span aria-hidden="true">·</span>
            <span>Escala Free Fire 0–200</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">DPI {prefs.activeDpi} dp</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight text-balance max-w-3xl">
            Encuentra tu sensibilidad real midiendo cómo levantas la mira
          </h1>
          <p className="text-sm sm:text-base text-slate-400 mt-2 max-w-2xl leading-relaxed">
            En lugar de copiar números genéricos, realiza 6 arrastres reales en pantalla para calcular tu sensibilidad exacta según la velocidad de tu pulgar y las características táctiles de tu Xiaomi.
          </p>
        </section>

        {/* Tab 1: Interactive Drag Calibrator + Device/Style Sidebar */}
        {activeTab === 'calibrador' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Configuration Panel */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 space-y-5">
                {/* Device Selector */}
                <div>
                  <label
                    htmlFor="device-select"
                    className="block text-xs font-medium text-slate-400 mb-1.5"
                  >
                    Teléfono
                  </label>
                  <select
                    id="device-select"
                    value={prefs.deviceId}
                    onChange={(e) => handleDeviceChange(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[44px] rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm text-white focus:outline-none focus:border-orange-500"
                  >
                    {DEVICES.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quick DPI Selector */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-slate-400">DPI (Ancho más pequeño)</span>
                    <span className="font-mono-nums text-orange-400 font-semibold">
                      {prefs.activeDpi} dp
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {selectedDevice.recommendedDpis.map((tier) => {
                      const active = prefs.activeDpi === tier.dpi;
                      return (
                        <button
                          key={tier.dpi}
                          type="button"
                          onClick={() => handleDpiChange(tier.dpi)}
                          className={`py-2 px-2 min-h-[44px] rounded-xl border text-center transition-colors ${
                            active
                              ? 'bg-orange-500/15 border-orange-500 text-white'
                              : 'bg-[#0B0E14] border-white/[0.08] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          <div className="font-mono-nums text-sm font-semibold">{tier.dpi}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {tier.label.split(' ')[0]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Play Style */}
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">
                    Estilo de juego principal
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {PLAY_STYLE_OPTIONS.map((style) => {
                      const active = prefs.playStyle === style.id;
                      return (
                        <button
                          key={style.id}
                          type="button"
                          onClick={() => {
                            setCustomConfig(null);
                            setPrefs((prev) => ({ ...prev, playStyle: style.id }));
                          }}
                          className={`p-2.5 min-h-[44px] text-left rounded-xl border transition-colors ${
                            active
                              ? 'bg-orange-500/15 border-orange-500 text-white'
                              : 'bg-[#0B0E14] border-white/[0.08] text-slate-300 hover:border-white/20'
                          }`}
                        >
                          <div className="text-xs font-semibold">{style.label}</div>
                          <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                            {style.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Finger Grip */}
                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">
                    Agarre en pantalla
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B0E14] rounded-xl border border-white/[0.06]">
                    {FINGER_GRIP_OPTIONS.map((grip) => (
                      <button
                        key={grip.id}
                        type="button"
                        onClick={() => {
                          setCustomConfig(null);
                          setPrefs((prev) => ({ ...prev, fingerGrip: grip.id }));
                        }}
                        className={`py-2 min-h-[38px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                          prefs.fingerGrip === grip.id
                            ? 'bg-white/10 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {grip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Computed Summary Preview */}
                <div className="pt-4 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                    <span>Vista previa actual</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('resultados')}
                      className="text-orange-400 hover:underline font-medium"
                    >
                      Ver tabla completa
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <div className="text-[11px] text-slate-400">General</div>
                      <div className="text-xl font-bold font-mono-nums text-white">
                        {activeConfig.general}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Punto Rojo</div>
                      <div className="text-xl font-bold font-mono-nums text-white">
                        {activeConfig.redDot}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Botón</div>
                      <div className="text-xl font-bold font-mono-nums text-orange-400">
                        {activeConfig.fireButtonSize}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </aside>

            {/* Right Interactive Drag Lab */}
            <div className="lg:col-span-8">
              <DragCalibrator
                initialTestSensitivity={baselineConfig.general}
                activeDpi={prefs.activeDpi}
                fireButtonSize={activeConfig.fireButtonSize}
                samples={samples}
                onAddSample={handleAddSample}
                onResetSamples={handleResetSamples}
                onCompleteCalibration={() => setActiveTab('resultados')}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Results */}
        {activeTab === 'resultados' && (
          <SensitivityResults
            config={activeConfig}
            device={selectedDevice}
            sampleCount={samples.length}
            onChangeConfig={(next) => setCustomConfig(next)}
            onSavePreset={handleSavePreset}
          />
        )}

        {/* Tab 3: Xiaomi Redmi Note 13 4G Hardware Guide */}
        {activeTab === 'dispositivo' && (
          <RedmiNote13Guide
            device={selectedDevice}
            activeDpi={prefs.activeDpi}
            onSelectDpi={handleDpiChange}
          />
        )}

        {/* Tab 4: In-Game Fine Tuner & Saved Profiles */}
        {activeTab === 'ajuste' && (
          <FineTuner
            config={activeConfig}
            presets={presets}
            onApplyConfig={(next) => setCustomConfig(next)}
            onLoadPreset={handleLoadPreset}
            onDeletePreset={handleDeletePreset}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone, <=15% sticky cap combined with top header) */}
      <nav
        aria-label="Menú inferior móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0B0E14]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => setActiveTab('calibrador')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'calibrador' ? 'text-orange-400' : 'text-slate-400'
          }`}
        >
          <Crosshair className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Calibrar</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('resultados')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'resultados' ? 'text-orange-400' : 'text-slate-400'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Valores</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dispositivo')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'dispositivo' ? 'text-orange-400' : 'text-slate-400'
          }`}
        >
          <Smartphone className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Note 13</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ajuste')}
          className={`flex flex-col items-center justify-center h-full transition-colors ${
            activeTab === 'ajuste' ? 'text-orange-400' : 'text-slate-400'
          }`}
        >
          <Wrench className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5 whitespace-nowrap">Ajuste</span>
        </button>
      </nav>
    </div>
  );
}
