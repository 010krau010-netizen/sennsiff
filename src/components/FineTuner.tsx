import React, { useState } from 'react';
import { Sliders, Trash2, Upload, History } from 'lucide-react';
import { SavedPreset, SensitivityConfig, SymptomId } from '../types/calibration';
import { applyInGameSymptom } from '../utils/sensitivityEngine';

interface FineTunerProps {
  config: SensitivityConfig;
  presets: SavedPreset[];
  onApplyConfig: (next: SensitivityConfig) => void;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
}

const SYMPTOMS: Array<{
  id: SymptomId;
  title: string;
  detail: string;
  effectLabel: string;
}> = [
  {
    id: 'chest_lock',
    title: 'La mira se queda pegada en el pecho',
    detail: 'Arrastras hacia arriba pero los disparos dan puro amarillo o se frenan en el torso.',
    effectLabel: '+7 General · +6 Punto Rojo · -2% Botón',
  },
  {
    id: 'overshoot_head',
    title: 'La mira se pasa arriba de la cabeza',
    detail: 'Los tiros salen sobre el casco del enemigo o pierdes el primer impacto.',
    effectLabel: '-7 General · -6 Punto Rojo · +2% Botón',
  },
  {
    id: 'close_range_fail',
    title: 'Falla a corta distancia (MP40 / M1887)',
    detail: 'A media distancia pega bien, pero de cerca cuesta levantar mira rápido.',
    effectLabel: '+9 General · -3% Botón',
  },
  {
    id: 'shaky_camera',
    title: 'La cámara tiembla o gira demasiado rápido',
    detail: 'Sientes inestabilidad al mover la pantalla o hacer giros rápidos.',
    effectLabel: '-9 General · -8 Cámara',
  },
  {
    id: 'scopes_heavy',
    title: 'Mira x2 y x4 se sienten muy pesadas',
    detail: 'Al apuntar con mira cuesta subir al casco del enemigo.',
    effectLabel: '+10 Mira x2 · +12 Mira x4',
  },
  {
    id: 'scopes_loose',
    title: 'Mira x2 y x4 brincan demasiado',
    detail: 'Al disparar apuntando, la mira salta por encima del objetivo.',
    effectLabel: '-9 Mira x2 · -10 Mira x4 · -6 Franco',
  },
];

export const FineTuner: React.FC<FineTunerProps> = ({
  config,
  presets,
  onApplyConfig,
  onLoadPreset,
  onDeletePreset,
}) => {
  const [adjustmentLog, setAdjustmentLog] = useState<string[]>([]);

  const handleSymptomClick = (symptomId: SymptomId) => {
    const { nextConfig, explanation } = applyInGameSymptom(config, symptomId);
    onApplyConfig(nextConfig);
    setAdjustmentLog((prev) => [explanation, ...prev].slice(0, 5));
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
        <div className="pb-4 border-b border-white/[0.08]">
          <div className="text-xs text-slate-400">Calibración final en modo Entrenamiento</div>
          <h2 className="text-xl sm:text-2xl font-semibold text-white mt-0.5 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-orange-400 shrink-0" />
            <span>Ajuste fino según lo que pase en partida</span>
          </h2>
          <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
            Prueba tus valores en el modo Entrenamiento de Free Fire durante 3 minutos. Si notas uno de estos comportamientos exactos, tócalo para recalibrar sin adivinar números.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-5">
          {SYMPTOMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSymptomClick(item.id)}
              className="text-left p-4 rounded-xl bg-[#0B0E14] border border-white/[0.08] hover:border-orange-500/60 transition-colors min-h-[44px]"
            >
              <div className="text-sm font-semibold text-white">{item.title}</div>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.detail}</p>
              <div className="text-xs font-mono-nums text-orange-400 mt-2.5">
                {item.effectLabel}
              </div>
            </button>
          ))}
        </div>

        {adjustmentLog.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/[0.06]">
            <div className="text-xs font-medium text-slate-300 mb-2">
              Últimos ajustes aplicados
            </div>
            <ul className="space-y-1.5">
              {adjustmentLog.map((entry, idx) => (
                <li key={idx} className="text-xs text-emerald-400 leading-relaxed">
                  • {entry}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Saved Presets History */}
      <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-orange-400" />
              <span>Perfiles guardados</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Almacenados localmente en tu navegador para comparar sensibilidades.
            </p>
          </div>
          <span className="text-xs font-mono-nums text-slate-400">
            {presets.length} guardados
          </span>
        </div>

        {presets.length === 0 ? (
          <p className="text-sm text-slate-400 py-6">
            Aún no guardas ningún perfil. Calibra tus valores y usa el botón &quot;Guardar&quot; en la sección de Resultados.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{preset.name}</div>
                  <div className="text-xs text-slate-400 font-mono-nums mt-1">
                    General {preset.config.general} · Punto Rojo {preset.config.redDot} · x2{' '}
                    {preset.config.scope2x} · x4 {preset.config.scope4x} · DPI {preset.dpi} · Botón{' '}
                    {preset.config.fireButtonSize}%
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadPreset(preset)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Cargar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePreset(preset.id)}
                    aria-label={`Eliminar perfil ${preset.name}`}
                    className="inline-flex items-center justify-center p-2 min-h-[40px] min-w-[40px] rounded-lg bg-[#0B0E14] border border-white/[0.08] hover:border-red-500/50 text-slate-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
