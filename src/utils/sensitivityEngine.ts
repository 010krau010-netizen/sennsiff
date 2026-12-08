import {
  CalibrationPreferences,
  DeviceProfile,
  DragSample,
  SensitivityConfig,
  ShotOutcome,
  SymptomId,
  TargetDistance,
} from '../types/calibration';

export const TARGET_DISTANCE_META: Record<
  TargetDistance,
  {
    label: string;
    meters: string;
    weaponExamples: string;
    idealLift: number;
    tolerance: number;
    tip: string;
  }
> = {
  corta: {
    label: 'Corta distancia',
    meters: '6–10 m',
    weaponExamples: 'MP40, M1887, UMP',
    idealLift: 1.32,
    tolerance: 0.22,
    tip: 'Arrastre rápido y decidido hacia arriba desde la base del botón.',
  },
  media: {
    label: 'Media distancia',
    meters: '18–26 m',
    weaponExamples: 'SCAR, XM8, MP5, M4A1',
    idealLift: 1.0,
    tolerance: 0.17,
    tip: 'Arrastre fluido y constante; controla el último tramo antes de soltar.',
  },
  larga: {
    label: 'Larga distancia',
    meters: '38–55 m',
    weaponExamples: 'Woodpecker, AC80, Mira x2/x4',
    idealLift: 0.68,
    tolerance: 0.14,
    tip: 'Movimiento corto y recto; si jalas fuerte se pasará sobre la cabeza.',
  },
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Computes baseline OB44+ (0-200) sensitivity from device specs, DPI, grip, and style.
 */
export function computeBaselineSensitivity(
  device: DeviceProfile,
  prefs: CalibrationPreferences
): SensitivityConfig {
  const dpiRatio = prefs.activeDpi / 392;
  // Higher DPI reduces needed in-game General number proportionally (damped by 0.52 so it feels natural)
  const dpiCompensation = 1 / (1 + (dpiRatio - 1) * 0.52);

  // 120Hz + 240Hz touch sampling on Note 13 4G handles slightly higher precision without stutter
  const refreshAdjustment = device.refreshRateHz >= 120 ? 1.02 : 0.96;

  let baseGeneral = 178;
  let baseRedDot = 166;
  let base2x = 152;
  let base4x = 136;
  let baseSniper = 88;
  let baseFreeLook = 138;
  let fireButton = 52;

  if (prefs.playStyle === 'rush_smg') {
    baseGeneral = 188;
    baseRedDot = 174;
    base2x = 154;
    base4x = 134;
    fireButton = 48;
  } else if (prefs.playStyle === 'preciso_larga') {
    baseGeneral = 162;
    baseRedDot = 152;
    base2x = 144;
    base4x = 130;
    baseSniper = 82;
    fireButton = 56;
  } else if (prefs.playStyle === 'un_tiro') {
    baseGeneral = 192;
    baseRedDot = 180;
    base2x = 158;
    base4x = 140;
    fireButton = 45;
  }

  if (prefs.fingerGrip === 'cuatro_dedos') {
    baseGeneral += 4;
    fireButton = Math.max(42, fireButton - 3);
  } else if (prefs.fingerGrip === 'tres_dedos') {
    baseGeneral += 2;
  }

  const general = clamp(baseGeneral * dpiCompensation * refreshAdjustment, 85, 200);
  const redDot = clamp(baseRedDot * dpiCompensation * refreshAdjustment, 80, 198);
  const scope2x = clamp(base2x * (1 / (1 + (dpiRatio - 1) * 0.38)), 70, 195);
  const scope4x = clamp(base4x * (1 / (1 + (dpiRatio - 1) * 0.34)), 65, 190);
  const sniper = clamp(baseSniper * (1 / (1 + (dpiRatio - 1) * 0.25)), 40, 150);
  const freeLook = clamp(baseFreeLook * dpiCompensation, 80, 195);

  return {
    general,
    redDot,
    scope2x,
    scope4x,
    sniper,
    freeLook,
    fireButtonSize: clamp(fireButton, 38, 72),
    fireButtonPlacementNote:
      'Colócalo en el tercio inferior derecho, dejando al menos 1.5 cm libres debajo del borde para apoyar el pulgar.',
    recommendedDpi: prefs.activeDpi,
    pointerSpeedAndroid: 100,
    confidenceLabel: 'Base teórica (falta prueba táctil)',
    measuredVelocityPxMs: 0,
    measuredStrokePx: 0,
    measuredStraightnessPct: 0,
  };
}

/**
 * Simulates Free Fire reticle vertical climb during a real finger drag on screen.
 */
export function simulateDragShot(params: {
  verticalPx: number;
  durationMs: number;
  horizontalDriftPx: number;
  distance: TargetDistance;
  testSensitivity: number;
  activeDpi: number;
  fireButtonSize: number;
}): {
  velocityPxPerMs: number;
  straightnessPct: number;
  simulatedLiftRatio: number;
  outcome: ShotOutcome;
} {
  const safeDuration = Math.max(25, params.durationMs);
  const velocityPxPerMs = params.verticalPx / safeDuration;
  const totalVec = Math.hypot(params.verticalPx, params.horizontalDriftPx);
  const straightnessPct =
    totalVec > 4 ? Math.round((Math.max(0, params.verticalPx) / totalVec) * 100) : 0;

  const dpiFactor = params.activeDpi / 392;
  const buttonFactor = 1 + (52 - params.fireButtonSize) * 0.004;
  // Scale 0-200 relative to 150 baseline
  const sensiFactor = (params.testSensitivity / 150) * (1 + (dpiFactor - 1) * 0.52) * buttonFactor;

  // Faster thumb impulse overcomes chest magnetism more effectively
  const impulseBonus = Math.min(1.42, Math.max(0.68, 0.72 + velocityPxPerMs * 0.34));
  const simulatedLiftRatio = (params.verticalPx / 155) * sensiFactor * impulseBonus;

  const meta = TARGET_DISTANCE_META[params.distance];
  let outcome: ShotOutcome = 'cabeza';
  if (simulatedLiftRatio < meta.idealLift - meta.tolerance) {
    outcome = 'pecho';
  } else if (simulatedLiftRatio > meta.idealLift + meta.tolerance) {
    outcome = 'arriba';
  }

  return {
    velocityPxPerMs,
    straightnessPct,
    simulatedLiftRatio,
    outcome,
  };
}

/**
 * Updates candidate test sensitivity after a single guided drag shot.
 */
export function adaptSensitivityAfterShot(
  currentSensi: number,
  simulatedLiftRatio: number,
  distance: TargetDistance
): number {
  const ideal = TARGET_DISTANCE_META[distance].idealLift;
  const ratioError = ideal - simulatedLiftRatio;
  // Damped proportional step so 6 shots converge cleanly without wild oscillation
  const delta = ratioError * 36;
  return clamp(currentSensi + delta, 85, 200);
}

/**
 * Computes final calibrated 0-200 sensitivity profile from real collected DragSamples.
 */
export function finalizeCalibratedSensitivity(
  samples: DragSample[],
  device: DeviceProfile,
  prefs: CalibrationPreferences,
  currentFireButtonSize: number
): SensitivityConfig {
  const baseline = computeBaselineSensitivity(device, prefs);
  if (samples.length === 0) {
    return baseline;
  }

  const avgVelocity =
    samples.reduce((acc, s) => acc + s.velocityPxPerMs, 0) / samples.length;
  const avgStroke =
    samples.reduce((acc, s) => acc + s.verticalPx, 0) / samples.length;
  const avgStraightness =
    samples.reduce((acc, s) => acc + s.straightnessPct, 0) / samples.length;

  // Weighted average of ideal-corrected sensitivity implied by each real sample
  let impliedGeneralSum = 0;
  let weightSum = 0;

  samples.forEach((sample) => {
    const ideal = TARGET_DISTANCE_META[sample.distance].idealLift;
    const safeLift = Math.max(0.25, sample.simulatedLiftRatio);
    const correctionFactor = Math.min(1.45, Math.max(0.65, ideal / safeLift));
    const implied = sample.testSensitivityUsed * correctionFactor;
    const weight = sample.distance === 'corta' ? 1.25 : sample.distance === 'media' ? 1.15 : 0.9;
    impliedGeneralSum += implied * weight;
    weightSum += weight;
  });

  const calibratedGeneral = clamp(impliedGeneralSum / weightSum, 88, 200);

  // Long-range samples inform Red Dot & 2x/4x stability
  const longSamples = samples.filter((s) => s.distance === 'larga' || s.distance === 'media');
  let scopeBias = 0;
  if (longSamples.length > 0) {
    const avgLongRatio =
      longSamples.reduce(
        (acc, s) => acc + (TARGET_DISTANCE_META[s.distance].idealLift - s.simulatedLiftRatio),
        0
      ) / longSamples.length;
    scopeBias = avgLongRatio * 14;
  }

  // Fire button sizing based on natural thumb stroke:
  // Short fast swipes (<120px) benefit from slightly smaller button (44-48%) for quicker acceleration.
  // Long heavy swipes (>175px) benefit from slightly larger button (54-60%) for stability.
  let optimalFireButton = currentFireButtonSize;
  if (avgStroke < 115 && avgVelocity > 0.75) {
    optimalFireButton = 46;
  } else if (avgStroke < 145) {
    optimalFireButton = 50;
  } else if (avgStroke > 180) {
    optimalFireButton = 57;
  } else {
    optimalFireButton = 53;
  }

  if (prefs.playStyle === 'un_tiro') {
    optimalFireButton = Math.max(42, optimalFireButton - 3);
  }

  // Slight damping if straightness is below 82% (diagonal drift can cause overshoots at high sensi)
  const stabilityDamp = avgStraightness < 80 ? -5 : 0;

  const general = clamp(calibratedGeneral + stabilityDamp, 88, 200);
  const redDot = clamp(general * 0.93 + scopeBias, 80, 198);
  const scope2x = clamp(general * 0.84 + scopeBias * 0.85, 72, 192);
  const scope4x = clamp(general * 0.76 + scopeBias * 0.7, 65, 185);
  const sniper = clamp(baseline.sniper + scopeBias * 0.4, 42, 145);
  const freeLook = clamp(general * 0.78, 80, 195);

  const placementNote =
    avgStraightness < 82
      ? 'Tu dedo tiende a desviarse en diagonal: sube 3 mm el botón de disparo y practica el movimiento en "J" invertida.'
      : avgStroke < 120
      ? 'Arrastre corto y explosivo: deja espacio arriba del botón y mantén el tamaño entre 45% y 50%.'
      : 'Recorrido amplio y recto: coloca el botón en la zona baja estándar (52%–57%) para mantener precisión a media distancia.';

  return {
    general,
    redDot,
    scope2x,
    scope4x,
    sniper,
    freeLook,
    fireButtonSize: clamp(optimalFireButton, 40, 68),
    fireButtonPlacementNote: placementNote,
    recommendedDpi: prefs.activeDpi,
    pointerSpeedAndroid: 100,
    confidenceLabel:
      samples.length >= 6
        ? `Calibración completa (${samples.length} arrastres reales)`
        : `Calibración parcial (${samples.length} arrastres)`,
    measuredVelocityPxMs: Number(avgVelocity.toFixed(2)),
    measuredStrokePx: Math.round(avgStroke),
    measuredStraightnessPct: Math.round(avgStraightness),
  };
}

/**
 * Applies real in-game symptom adjustments reported by the player after Training Mode.
 */
export function applyInGameSymptom(
  config: SensitivityConfig,
  symptom: SymptomId
): { nextConfig: SensitivityConfig; explanation: string } {
  const next = { ...config };
  let explanation = '';

  switch (symptom) {
    case 'chest_lock':
      next.general = clamp(next.general + 7, 60, 200);
      next.redDot = clamp(next.redDot + 6, 60, 200);
      next.fireButtonSize = clamp(next.fireButtonSize - 2, 38, 70);
      explanation =
        'Se subió General (+7) y Punto Rojo (+6) y se redujo 2% el botón de disparo para romper más rápido el defecto del pecho.';
      break;
    case 'overshoot_head':
      next.general = clamp(next.general - 7, 60, 200);
      next.redDot = clamp(next.redDot - 6, 60, 200);
      next.fireButtonSize = clamp(next.fireButtonSize + 2, 38, 70);
      explanation =
        'Se bajó General (-7) y Punto Rojo (-6) y se amplió 2% el botón para frenar la mira justo en la cabeza.';
      break;
    case 'shaky_camera':
      next.general = clamp(next.general - 9, 60, 200);
      next.freeLook = clamp(next.freeLook - 8, 50, 200);
      explanation =
        'Se estabilizó General (-9) y Cámara (-8). Si usas DPI mayor a 550 en tu Note 13, prueba bajarlo a 480 dp.';
      break;
    case 'close_range_fail':
      next.general = clamp(next.general + 9, 60, 200);
      next.fireButtonSize = clamp(next.fireButtonSize - 3, 38, 70);
      explanation =
        'Se potenció General (+9) y se afinó el botón (-3%) para facilitar el levantamiento explosivo con MP40 y M1887.';
      break;
    case 'scopes_heavy':
      next.scope2x = clamp(next.scope2x + 10, 50, 200);
      next.scope4x = clamp(next.scope4x + 12, 50, 200);
      explanation =
        'Se aceleraron Mira x2 (+10) y Mira x4 (+12) para levantar mira sin esfuerzo a larga distancia.';
      break;
    case 'scopes_loose':
      next.scope2x = clamp(next.scope2x - 9, 50, 200);
      next.scope4x = clamp(next.scope4x - 10, 50, 200);
      next.sniper = clamp(next.sniper - 6, 30, 180);
      explanation =
        'Se bajaron Mira x2 (-9), Mira x4 (-10) y Francotirador (-6) para evitar que la mira brinque sobre el objetivo.';
      break;
  }

  return { nextConfig: next, explanation };
}
