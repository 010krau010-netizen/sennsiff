import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  RotateCcw,
  Target,
  Smartphone,
  MousePointer2,
  CheckCircle2,
  ArrowUp,
} from 'lucide-react';
import {
  DragSample,
  ShotOutcome,
  TargetDistance,
} from '../types/calibration';
import {
  TARGET_DISTANCE_META,
  adaptSensitivityAfterShot,
  simulateDragShot,
} from '../utils/sensitivityEngine';

interface DragCalibratorProps {
  initialTestSensitivity: number;
  activeDpi: number;
  fireButtonSize: number;
  samples: DragSample[];
  onAddSample: (sample: DragSample) => void;
  onResetSamples: () => void;
  onCompleteCalibration: () => void;
}

const GUIDED_SEQUENCE: TargetDistance[] = [
  'corta',
  'corta',
  'media',
  'media',
  'larga',
  'larga',
];

export const DragCalibrator: React.FC<DragCalibratorProps> = ({
  initialTestSensitivity,
  activeDpi,
  fireButtonSize,
  samples,
  onAddSample,
  onResetSamples,
  onCompleteCalibration,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [freeMode, setFreeMode] = useState(false);
  const [manualDistance, setManualDistance] = useState<TargetDistance>('corta');
  const [testSensitivity, setTestSensitivity] = useState<number>(initialTestSensitivity);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPoints, setDragPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [dragWarning, setDragWarning] = useState<string | null>(null);
  const [lastPointerType, setLastPointerType] = useState<string>('touch');

  const activeDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    points: Array<{ x: number; y: number }>;
  } | null>(null);

  // Sync candidate sensitivity when external baseline resets and no samples exist yet
  useEffect(() => {
    if (samples.length === 0) {
      setTestSensitivity(initialTestSensitivity);
    }
  }, [initialTestSensitivity, samples.length]);

  const guidedIndex = samples.length;
  const isGuidedComplete = guidedIndex >= GUIDED_SEQUENCE.length;
  const activeDistance: TargetDistance =
    freeMode || isGuidedComplete ? manualDistance : GUIDED_SEQUENCE[guidedIndex];

  const distanceMeta = TARGET_DISTANCE_META[activeDistance];
  const lastSample = samples.length > 0 ? samples[samples.length - 1] : null;

  // Target visual scaling based on distance
  const dummyScale = useMemo(() => {
    if (activeDistance === 'corta') return 1.12;
    if (activeDistance === 'media') return 0.84;
    return 0.58;
  }, [activeDistance]);

  // Compute simulated crosshair landing Y inside the SVG target area (0 = top, 100 = chest center)
  const impactIndicator = useMemo(() => {
    if (!lastSample) return null;
    const ideal = TARGET_DISTANCE_META[lastSample.distance].idealLift;
    const progress = lastSample.simulatedLiftRatio / ideal;
    // Chest lock is at y=118, Head center is at y=58 in SVG coordinates
    const landingY = Math.max(12, Math.min(148, 118 - progress * 60));
    return {
      y: landingY,
      outcome: lastSample.outcome,
    };
  }, [lastSample]);

  const getRelativePoint = useCallback((clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow starting drag anywhere on the pad except explicit interactive controls
    if ((e.target as HTMLElement).closest('button[data-control="true"]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getRelativePoint(e.clientX, e.clientY);
    setDragWarning(null);
    setLastPointerType(e.pointerType || 'touch');
    setIsDragging(true);
    setDragPoints([pt]);

    activeDragRef.current = {
      pointerId: e.pointerId,
      startX: pt.x,
      startY: pt.y,
      startTime: performance.now(),
      points: [pt],
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const active = activeDragRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    const pt = getRelativePoint(e.clientX, e.clientY);
    active.points.push(pt);
    // Keep UI smooth with a capped copy
    setDragPoints([...active.points]);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const active = activeDragRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    activeDragRef.current = null;
    setIsDragging(false);

    const endPt = getRelativePoint(e.clientX, e.clientY);
    const durationMs = Math.max(16, performance.now() - active.startTime);
    const verticalPx = active.startY - endPt.y; // positive = dragged upward
    const horizontalDriftPx = Math.abs(endPt.x - active.startX);
    const distancePx = Math.hypot(verticalPx, horizontalDriftPx);

    if (verticalPx < 22) {
      setDragWarning(
        'Arrastra el botón hacia arriba en un solo movimiento rápido, igual que al levantar mira.'
      );
      setDragPoints([]);
      return;
    }

    const sim = simulateDragShot({
      verticalPx,
      durationMs,
      horizontalDriftPx,
      distance: activeDistance,
      testSensitivity,
      activeDpi,
      fireButtonSize,
    });

    const newSample: DragSample = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      distance: activeDistance,
      durationMs: Math.round(durationMs),
      distancePx: Math.round(distancePx),
      verticalPx: Math.round(verticalPx),
      horizontalDriftPx: Math.round(horizontalDriftPx),
      velocityPxPerMs: Number(sim.velocityPxPerMs.toFixed(2)),
      straightnessPct: sim.straightnessPct,
      pointerType: e.pointerType || 'touch',
      testSensitivityUsed: testSensitivity,
      simulatedLiftRatio: Number(sim.simulatedLiftRatio.toFixed(2)),
      outcome: sim.outcome,
      pathPoints: active.points.slice(-28),
    };

    onAddSample(newSample);

    // Adapt candidate sensitivity for the next test shot
    const nextTest = adaptSensitivityAfterShot(
      testSensitivity,
      sim.simulatedLiftRatio,
      activeDistance
    );
    setTestSensitivity(nextTest);
  };

  const outcomeText = (outcome: ShotOutcome) => {
    if (outcome === 'cabeza') return 'Impacto en la cabeza';
    if (outcome === 'pecho') return 'Se quedó en el pecho';
    return 'Se pasó sobre la cabeza';
  };

  const outcomeColorClass = (outcome: ShotOutcome) => {
    if (outcome === 'cabeza') return 'text-emerald-400';
    if (outcome === 'pecho') return 'text-sky-400';
    return 'text-orange-400';
  };

  const buttonSizePx = Math.round(52 + (fireButtonSize - 40) * 0.9);

  // Polyline string for current or last trajectory
  const displayedPoints = isDragging
    ? dragPoints
    : lastSample?.pathPoints ?? [];
  const polylineString = displayedPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="bg-[#121721] border border-white/[0.08] rounded-2xl overflow-hidden">
      {/* Header strip inside tool */}
      <div className="p-4 sm:p-5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Laboratorio táctil en vivo</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums text-slate-300">
              {isGuidedComplete
                ? `${samples.length} arrastres registrados`
                : `Prueba ${guidedIndex + 1} de ${GUIDED_SEQUENCE.length}`}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-white mt-0.5">
            {isGuidedComplete && !freeMode
              ? 'Calibración completada'
              : `Levanta mira: ${distanceMeta.label} (${distanceMeta.meters})`}
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-[#0B0E14] rounded-lg border border-white/[0.06]">
            <button
              type="button"
              data-control="true"
              onClick={() => setFreeMode(false)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !freeMode
                  ? 'bg-orange-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Secuencia guiada
            </button>
            <button
              type="button"
              data-control="true"
              onClick={() => setFreeMode(true)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                freeMode
                  ? 'bg-orange-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Práctica libre
            </button>
          </div>

          <button
            type="button"
            data-control="true"
            onClick={() => {
              setDragPoints([]);
              setDragWarning(null);
              onResetSamples();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-slate-300 hover:text-white bg-[#0B0E14] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
        </div>
      </div>

      {/* Progress dots for 6-step guided calibration */}
      <div className="px-4 sm:px-5 py-3 bg-[#0E131B] border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {GUIDED_SEQUENCE.map((dist, idx) => {
            const sample = samples[idx];
            const isCurrent = !freeMode && idx === guidedIndex;
            return (
              <div
                key={`${dist}-${idx}`}
                className={`h-2 flex-1 sm:w-10 rounded-full transition-colors ${
                  sample
                    ? sample.outcome === 'cabeza'
                      ? 'bg-emerald-500'
                      : 'bg-orange-500'
                    : isCurrent
                    ? 'bg-white/60'
                    : 'bg-white/10'
                }`}
                title={`Prueba ${idx + 1}: ${TARGET_DISTANCE_META[dist].label}`}
              />
            );
          })}
        </div>

        {(freeMode || isGuidedComplete) && (
          <div className="flex items-center gap-1.5">
            {(['corta', 'media', 'larga'] as TargetDistance[]).map((d) => (
              <button
                key={d}
                type="button"
                data-control="true"
                onClick={() => setManualDistance(d)}
                className={`px-2.5 py-1 min-h-[32px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  manualDistance === d
                    ? 'bg-white/10 border-orange-500/70 text-white'
                    : 'border-white/[0.08] text-slate-400 hover:text-white'
                }`}
              >
                {TARGET_DISTANCE_META[d].label.split(' ')[0]} ({TARGET_DISTANCE_META[d].meters})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Touch Arena */}
      <div
        ref={padRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative h-[430px] sm:h-[460px] w-full select-none touch-none bg-[radial-gradient(circle_at_50%_28%,rgba(249,115,22,0.08),transparent_58%)] bg-[#0B0E14] overflow-hidden cursor-crosshair"
      >
        {/* Subtle grid lines for spatial reference */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Top context bar inside arena */}
        <div className="absolute top-3 left-4 right-4 flex items-start justify-between gap-3 pointer-events-none z-10">
          <div className="text-xs text-slate-300 space-y-0.5 max-w-[260px]">
            <p className="font-medium text-white">{distanceMeta.weaponExamples}</p>
            <p className="text-slate-400 leading-snug">{distanceMeta.tip}</p>
          </div>
          <div className="text-right font-mono-nums text-xs">
            <div className="text-slate-400">Sensi de prueba</div>
            <div className="text-base font-semibold text-orange-400">
              {testSensitivity} / 200
            </div>
          </div>
        </div>

        {/* Simulated Target Silhouette (Top Center) */}
        <div className="absolute top-14 left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center">
          <svg
            width="150"
            height="190"
            viewBox="0 0 150 190"
            style={{ transform: `scale(${dummyScale})` }}
            className="transition-transform duration-200"
          >
            {/* Head hitbox ring */}
            <circle
              cx="75"
              cy="58"
              r="21"
              fill="rgba(249,115,22,0.12)"
              stroke="rgba(249,115,22,0.75)"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Head */}
            <circle
              cx="75"
              cy="58"
              r="14"
              fill="#1E293B"
              stroke="#94A3B8"
              strokeWidth="1.5"
            />
            {/* Torso / Chest lock zone */}
            <path
              d="M44 88 C44 79 54 75 75 75 C96 75 106 79 106 88 L101 155 L49 155 Z"
              fill="#182130"
              stroke="#64748B"
              strokeWidth="1.5"
            />
            {/* Defecto chest-lock reticle baseline */}
            <circle
              cx="75"
              cy="118"
              r="6"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
            />
            <line x1="65" y1="118" x2="85" y2="118" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
            <line x1="75" y1="108" x2="75" y2="128" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />

            {/* Impact marker from last drag */}
            {impactIndicator && (
              <g>
                <line
                  x1="75"
                  y1="118"
                  x2="75"
                  y2={impactIndicator.y}
                  stroke={
                    impactIndicator.outcome === 'cabeza'
                      ? '#34D399'
                      : impactIndicator.outcome === 'pecho'
                      ? '#38BDF8'
                      : '#FB923C'
                  }
                  strokeWidth="2"
                  strokeDasharray="3 3"
                />
                <circle
                  cx="75"
                  cy={impactIndicator.y}
                  r="6"
                  fill={
                    impactIndicator.outcome === 'cabeza'
                      ? '#10B981'
                      : impactIndicator.outcome === 'pecho'
                      ? '#0EA5E9'
                      : '#F97316'
                  }
                  stroke="#0B0E14"
                  strokeWidth="2"
                />
              </g>
            )}
          </svg>
        </div>

        {/* SVG Trajectory Path Overlay */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {displayedPoints.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke={isDragging ? '#F97316' : 'rgba(249,115,22,0.55)'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={polylineString}
              />
              <circle
                cx={displayedPoints[0].x}
                cy={displayedPoints[0].y}
                r="5"
                fill="#F97316"
              />
              <circle
                cx={displayedPoints[displayedPoints.length - 1].x}
                cy={displayedPoints[displayedPoints.length - 1].y}
                r="6"
                fill="#F3F5F8"
                stroke="#F97316"
                strokeWidth="2"
              />
            </>
          )}
        </svg>

        {/* Bottom Interactive Free Fire Fire Button Guide */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
          <div className="flex items-center gap-1 text-[11px] text-slate-400 mb-2">
            <ArrowUp className="w-3.5 h-3.5 text-orange-400" />
            <span>Toca y desliza hacia arriba desde aquí</span>
          </div>
          <div
            style={{ width: `${buttonSizePx}px`, height: `${buttonSizePx}px` }}
            className={`rounded-full border-2 flex items-center justify-center transition-transform duration-150 ${
              isDragging
                ? 'border-orange-400 bg-orange-500/25 scale-95'
                : 'border-white/35 bg-white/[0.06]'
            }`}
          >
            <Crosshair className="w-6 h-6 text-white/85" />
          </div>
          <span className="mt-1.5 text-[11px] font-mono-nums text-slate-500">
            Botón {fireButtonSize}%
          </span>
        </div>

        {/* Warning toast inside pad if tap too short */}
        {dragWarning && (
          <div className="absolute bottom-3 left-4 right-4 text-center pointer-events-none">
            <span className="inline-block px-3 py-1.5 rounded-lg bg-slate-900/95 border border-orange-500/40 text-xs text-orange-200">
              {dragWarning}
            </span>
          </div>
        )}
      </div>

      {/* Live Telemetry Footer Bar */}
      <div className="p-4 sm:p-5 bg-[#10151F] border-t border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4">
        {lastSample ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <Target className={`w-4 h-4 ${outcomeColorClass(lastSample.outcome)}`} />
              <span className={outcomeColorClass(lastSample.outcome)}>
                {outcomeText(lastSample.outcome)}
              </span>
            </div>
            <span className="text-slate-500" aria-hidden="true">|</span>
            <div className="text-slate-300 font-mono-nums">
              Velocidad: <span className="text-white font-semibold">{lastSample.velocityPxPerMs} px/ms</span>
            </div>
            <div className="text-slate-300 font-mono-nums">
              Recorrido: <span className="text-white font-semibold">{lastSample.verticalPx} px</span>
            </div>
            <div className="text-slate-300 font-mono-nums">
              Rectitud: <span className="text-white font-semibold">{lastSample.straightnessPct}%</span>
            </div>
            <div className="flex items-center gap-1 text-slate-400">
              {lastPointerType === 'touch' ? (
                <Smartphone className="w-3.5 h-3.5" />
              ) : (
                <MousePointer2 className="w-3.5 h-3.5" />
              )}
              <span>{lastPointerType === 'touch' ? 'Entrada táctil' : 'Entrada ratón'}</span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Realiza 6 arrastres hacia arriba (corta, media y larga distancia) para medir la velocidad real de tu dedo.
          </p>
        )}

        {isGuidedComplete && (
          <button
            type="button"
            onClick={onCompleteCalibration}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Ver sensibilidad calibrada</span>
          </button>
        )}
      </div>
    </div>
  );
};
