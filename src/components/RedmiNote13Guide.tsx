import React from 'react';
import { Smartphone, Cpu, Gauge, ShieldAlert, Check } from 'lucide-react';
import { DeviceProfile } from '../types/calibration';

interface RedmiNote13GuideProps {
  device: DeviceProfile;
  activeDpi: number;
  onSelectDpi: (dpi: number) => void;
}

export const RedmiNote13Guide: React.FC<RedmiNote13GuideProps> = ({
  device,
  activeDpi,
  onSelectDpi,
}) => {
  return (
    <div className="space-y-6">
      {/* Device Hardware Overview */}
      <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-white/[0.08]">
          <div>
            <div className="text-xs text-slate-400">Perfil de hardware activo</div>
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-0.5 flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-orange-400 shrink-0" />
              <span>{device.name}</span>
            </h2>
          </div>
          <div className="text-xs font-mono-nums text-slate-300">
            {device.screenInches}&quot; · {device.refreshRateHz} Hz · Muestreo táctil{' '}
            {device.touchSamplingHz} Hz
          </div>
        </div>

        {/* Key Specs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 py-5 border-b border-white/[0.08]">
          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
              <Cpu className="w-3.5 h-3.5 text-slate-400" />
              <span>Procesador y gráficos</span>
            </div>
            <div className="text-sm font-medium text-white">{device.chipset}</div>
            <p className="text-xs text-slate-400 mt-1">
              Usa <span className="text-slate-200">{device.recommendedGraphics}</span> +{' '}
              <span className="text-slate-200">FPS {device.recommendedFps}</span>. Evita Sombras en
              Ultra para no perder fluidez al girar rápido.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
              <Gauge className="w-3.5 h-3.5 text-slate-400" />
              <span>DPI de fábrica (Ancho más pequeño)</span>
            </div>
            <div className="text-sm font-medium font-mono-nums text-white">
              {device.stockDpi} dp
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Límite seguro recomendado en HyperOS/MIUI:{' '}
              <span className="font-mono-nums text-slate-200">{device.maxSafeDpi} dp</span>.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
              <Smartphone className="w-3.5 h-3.5 text-slate-400" />
              <span>Velocidad del puntero Android</span>
            </div>
            <div className="text-sm font-medium text-white">100% (Al máximo)</div>
            <p className="text-xs text-slate-400 mt-1">
              Ajustes &gt; Ajustes adicionales &gt; Idioma y entrada &gt; Velocidad del puntero.
            </p>
          </div>
        </div>

        {/* DPI Selector Tiers */}
        <div className="pt-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-white">
                Elige tu DPI (Ancho más pequeño)
              </h3>
              <p className="text-xs text-slate-400">
                Al cambiar el DPI aquí, el calibrador ajusta automáticamente la escala 0–200 de Free Fire.
              </p>
            </div>
            <span className="text-xs font-mono-nums text-orange-400">
              Activo: {activeDpi} dp
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {device.recommendedDpis.map((tier) => {
              const selected = activeDpi === tier.dpi;
              return (
                <button
                  key={tier.dpi}
                  type="button"
                  onClick={() => onSelectDpi(tier.dpi)}
                  className={`text-left p-4 rounded-xl border transition-colors min-h-[44px] ${
                    selected
                      ? 'bg-orange-500/10 border-orange-500/60'
                      : 'bg-[#0B0E14] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{tier.label}</span>
                    <span className="font-mono-nums text-sm font-semibold text-orange-400">
                      {tier.dpi} dp
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{tier.note}</p>
                </button>
              );
            })}
          </div>

          {/* Custom DPI Slider */}
          <div className="mt-4 p-4 rounded-xl bg-[#0B0E14] border border-white/[0.06]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-slate-300 font-medium">
                Ajuste manual de DPI si ya usas otro valor en Opciones de desarrollador
              </span>
              <span className="font-mono-nums text-sm font-semibold text-white">
                {activeDpi} dp
              </span>
            </div>
            <input
              type="range"
              min={360}
              max={device.maxSafeDpi}
              step={4}
              value={activeDpi}
              onChange={(e) => onSelectDpi(Number(e.target.value))}
              className="w-full sensi-slider"
            />
          </div>
        </div>
      </div>

      {/* HyperOS / Game Turbo Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold text-white mb-3">
            Ajustes exactos en Xiaomi Game Turbo
          </h3>
          <ul className="space-y-3">
            {device.gameTurboTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-[#121721] border border-white/[0.08] rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-orange-400 shrink-0" />
            <span>Cómo activar DPI sin errores en HyperOS / MIUI</span>
          </h3>
          <ol className="space-y-2.5 text-sm text-slate-300 list-decimal list-inside">
            <li>Ve a Ajustes &gt; Sobre el teléfono y toca 7 veces en Versión del SO (o Versión de MIUI).</li>
            <li>Entra a Ajustes adicionales &gt; Opciones de desarrollador.</li>
            <li>Busca &quot;Ancho más pequeño&quot; (anota el número original: {device.stockDpi}).</li>
            <li>Cámbialo por el DPI elegido (ej. 480) y no pases de {device.maxSafeDpi} dp para evitar fallos del sistema.</li>
          </ol>
        </div>
      </div>
    </div>
  );
};
