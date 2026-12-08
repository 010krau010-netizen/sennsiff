export type TargetDistance = 'corta' | 'media' | 'larga';

export type PlayStyle = 'equilibrado' | 'rush_smg' | 'preciso_larga' | 'un_tiro';

export type FingerGrip = 'dos_dedos' | 'tres_dedos' | 'cuatro_dedos';

export type ShotOutcome = 'pecho' | 'cabeza' | 'arriba';

export type SymptomId =
  | 'chest_lock'
  | 'overshoot_head'
  | 'shaky_camera'
  | 'close_range_fail'
  | 'scopes_heavy'
  | 'scopes_loose';

export interface DeviceProfile {
  id: string;
  name: string;
  brand: string;
  screenInches: number;
  resolution: string;
  refreshRateHz: number;
  touchSamplingHz: number;
  stockDpi: number;
  recommendedDpis: {
    label: string;
    dpi: number;
    note: string;
  }[];
  maxSafeDpi: number;
  chipset: string;
  recommendedGraphics: string;
  recommendedFps: string;
  gameTurboTips: string[];
}

export interface CalibrationPreferences {
  deviceId: string;
  activeDpi: number;
  playStyle: PlayStyle;
  fingerGrip: FingerGrip;
  usesCustomDpi: boolean;
}

export interface DragSample {
  id: string;
  timestamp: number;
  distance: TargetDistance;
  durationMs: number;
  distancePx: number;
  verticalPx: number;
  horizontalDriftPx: number;
  velocityPxPerMs: number;
  straightnessPct: number;
  pointerType: string;
  testSensitivityUsed: number;
  simulatedLiftRatio: number;
  outcome: ShotOutcome;
  pathPoints: Array<{ x: number; y: number }>;
}

export interface SensitivityConfig {
  general: number;
  redDot: number;
  scope2x: number;
  scope4x: number;
  sniper: number;
  freeLook: number;
  fireButtonSize: number;
  fireButtonPlacementNote: string;
  recommendedDpi: number;
  pointerSpeedAndroid: number;
  confidenceLabel: string;
  measuredVelocityPxMs: number;
  measuredStrokePx: number;
  measuredStraightnessPct: number;
}

export interface SavedPreset {
  id: string;
  name: string;
  createdAt: string;
  deviceName: string;
  dpi: number;
  config: SensitivityConfig;
  notes: string[];
}
