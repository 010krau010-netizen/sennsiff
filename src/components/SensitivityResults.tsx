import React, { useState } from 'react';
import { Copy, Check, BookmarkPlus, SlidersHorizontal } from 'lucide-react';
import { DeviceProfile, SensitivityConfig } from '../types/calibration';

interface SensitivityResultsProps {
  config: SensitivityConfig;
  device: DeviceProfile;
  sampleCount: number;
  onChangeConfig: (next: SensitivityConfig) => void;
  onSavePreset: (name: string) => void;
}

const SLIDER_FIELDS: Array<{
  key: keyof Pick<
    SensitivityConfig,
    'general' | 'redDot' | 'scope2x' | 'scope4x' | 'sniper' | 'freeLook'
  >;
  label: string;
  hint: string;
  max: number;
}> = [
  {
    key: 'general',
    label: 'General',
    hint: 'Giro de cámara y levantamiento de mira sin apuntar (MP40, M1887, Desert Eagle).',
    max: 200,
  },
  {
    key: 'redDot',
    label: 'Mira de Punto Rojo',
    hint: 'Precisión al abrir mira 1x con rifles AR (SCAR, XM8, AK).',
    max: 200,
  },
  {
    key: 'scope2x',
    label: 'Mira x2',
    hint: 'Media distancia; evita que brinque sobre la cabeza al disparar en ráfaga.',
    max: 200,
  },
  {
    key: 'scope4x',
    label: 'Mira x4',
    hint: 'Larga distancia con AC80, Woodpecker o rifles con mira x4.',
    max: 200,
  },
  {
    key: 'sniper',
    label: 'Mira de Francotirador',
    hint: 'AWM / M82B; velocidad controlada para no fallar tiros rápidos.',
    max: 200,
  },
  {
    key: 'freeLook',
    label: 'Cámara / Vista libre',
    hint: 'Velocidad del ícono del ojo para vigilar la espalda al correr.',
    max: 200,
  },
];

export const SensitivityResults: React.FC<SensitivityResultsProps> = ({
  config,
  device,
  sampleCount,
  onChangeConfig,
  onSavePreset,
}) => {
  const [copied, setCopied] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleCopy = async () => {
    const text = [
      `Sensibilidad Free Fire (Escala 0-200) — ${device.name}`,
      `DPI (Ancho más pequeño): ${config.recommendedDpi} dp`,
      `General: ${config.general}`,
      `Punto Rojo: ${config.redDot}`,
      `Mira x2: ${config.scope2x}`,
      `Mira x4: ${config.scope4x}`,
      `Francotirador: ${config.sniper}`,
      `Cámara: ${config.freeLook}`,
      `Botón de disparo: ${config.fireButtonSize}%`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      presetName.trim() ||
      `${device.name.replace('Xiaomi ', '')} · DPI ${config.recommendedDpi}`;
    onSavePreset(label);
    setPresetName('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="space-y-6">
      {/* Main calibrated sensitivity card */}
      <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{device.name}</span>
              <span aria-hidden="true">·</span>
              <span>DPI {config.recommendedDpi} dp</span>
              <span aria-hidden="true">·</span>
              <span className="text-orange-400 font-medium">{config.confidenceLabel}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-1">
              Tu configuración recomendada (0–200)
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copiar valores</span>
              </>
            )}
          </button>
        </div>

        {/* Measured finger stats summary if calibrated */}
        {sampleCount > 0 && (
          <div className="grid grid-cols-3 gap-4 py-4 border-b border-white/[0.06]">
            <div>
              <div className="text-xs text-slate-400">Velocidad de dedo</div>
              <div className="text-lg sm:text-xl font-semibold font-mono-nums text-white mt-0.5">
                {config.measuredVelocityPxMs} <span className="text-xs font-normal text-slate-400">px/ms</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Arrastre promedio</div>
              <div className="text-lg sm:text-xl font-semibold font-mono-nums text-white mt-0.5">
                {config.measuredStrokePx} <span className="text-xs font-normal text-slate-400">px</span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Rectitud vertical</div>
              <div className="text-lg sm:text-xl font-semibold font-mono-nums text-white mt-0.5">
                {config.measuredStraightnessPct}%
              </div>
            </div>
          </div>
        )}

        {/* 6 Sensitivity Sliders */}
        <div className="divide-y divide-white/[0.06]">
          {SLIDER_FIELDS.map((field) => {
            const val = config[field.key];
            return (
              <div key={field.key} className="py-4 first:pt-5 last:pb-2">
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <div>
                    <label
                      htmlFor={`slider-${field.key}`}
                      className="text-sm sm:text-base font-medium text-white"
                    >
                      {field.label}
                    </label>
                    <p className="text-xs text-slate-400 mt-0.5">{field.hint}</p>
                  </div>
                  <div className="font-mono-nums text-xl sm:text-2xl font-semibold text-orange-400 shrink-0">
                    {val}
                  </div>
                </div>
                <input
                  id={`slider-${field.key}`}
                  type="range"
                  min={0}
                  max={field.max}
                  value={val}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      [field.key]: Number(e.target.value),
                    })
                  }
                  className="w-full sensi-slider"
                />
              </div>
            );
          })}
        </div>

        {/* Fire Button Size & Placement */}
        <div className="mt-5 pt-5 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <label
                htmlFor="slider-fire-btn"
                className="text-sm font-medium text-white flex items-center gap-2"
              >
                <SlidersHorizontal className="w-4 h-4 text-orange-400" />
                <span>Tamaño del botón de disparo</span>
              </label>
              <span className="font-mono-nums text-lg font-semibold text-white">
                {config.fireButtonSize}%
              </span>
            </div>
            <input
              id="slider-fire-btn"
              type="range"
              min={35}
              max={75}
              value={config.fireButtonSize}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  fireButtonSize: Number(e.target.value),
                })
              }
              className="w-full sensi-slider"
            />
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              {config.fireButtonPlacementNote}
            </p>
          </div>

          {/* Save Preset Form */}
          <form onSubmit={handleSave} className="flex flex-col justify-between gap-3">
            <div>
              <label htmlFor="preset-name" className="text-sm font-medium text-white block mb-1.5">
                Guardar esta configuración en tu historial
              </label>
              <div className="flex gap-2">
                <input
                  id="preset-name"
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Ej. Note 13 MP40 DPI 480"
                  className="flex-1 min-w-0 px-3 py-2.5 min-h-[44px] rounded-xl bg-[#0B0E14] border border-white/[0.1] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>Guardar</span>
                </button>
              </div>
            </div>
            {savedNotice && (
              <p className="text-xs text-emerald-400">
                Configuración guardada en este dispositivo.
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
