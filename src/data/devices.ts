import { DeviceProfile } from '../types/calibration';

export const DEVICES: DeviceProfile[] = [
  {
    id: 'redmi-note-13-4g',
    name: 'Xiaomi Redmi Note 13 4G',
    brand: 'Xiaomi',
    screenInches: 6.67,
    resolution: '2400 × 1080 px (FHD+ AMOLED)',
    refreshRateHz: 120,
    touchSamplingHz: 240,
    stockDpi: 392,
    maxSafeDpi: 720,
    recommendedDpis: [
      {
        label: 'Original (Sin modificar)',
        dpi: 392,
        note: 'Ideal si no quieres achicar la letra ni los íconos de HyperOS/MIUI. Se compensa subiendo la sensibilidad del juego.',
      },
      {
        label: 'Equilibrado (Recomendado)',
        dpi: 480,
        note: 'Punto dulce para el Note 13 4G: mejora el arranque al levantar mira sin deformar WhatsApp ni menús.',
      },
      {
        label: 'Competitivo Rápido',
        dpi: 580,
        note: 'Arrastre muy ligero para escopetas (M1887) y SMG a corta distancia. Requiere bajar un poco la General.',
      },
    ],
    chipset: 'Snapdragon 685 (6 nm)',
    recommendedGraphics: 'Estándar (o Suave en clasificatoria final)',
    recommendedFps: 'Alto (60 FPS constantes)',
    gameTurboTips: [
      'Respuesta táctil: 100% (máximo) para aprovechar los 240 Hz de muestreo del panel.',
      'Sensibilidad a toques continuos: 80%–90% para evitar saltos al mover cámara y disparar a la vez.',
      'Área resistente al tacto: Desactivada o Mínimo para que no bloquee tu pulgar cerca del borde inferior.',
      'Tasa de refresco del sistema: Fijar en 120 Hz en Pantalla, aunque el juego corra a 60 FPS (reduce latencia táctil).',
    ],
  },
  {
    id: 'redmi-note-13-pro',
    name: 'Xiaomi Redmi Note 13 Pro / 5G',
    brand: 'Xiaomi',
    screenInches: 6.67,
    resolution: '2712 × 1220 px (1.5K AMOLED)',
    refreshRateHz: 120,
    touchSamplingHz: 240,
    stockDpi: 440,
    maxSafeDpi: 760,
    recommendedDpis: [
      {
        label: 'Original',
        dpi: 440,
        note: 'Densidad nativa alta en el panel 1.5K.',
      },
      {
        label: 'Equilibrado',
        dpi: 520,
        note: 'Fluidez extra en disparos rápidos sin pérdida de control.',
      },
      {
        label: 'Competitivo',
        dpi: 620,
        note: 'Para un tiro con Desert Eagle y M1887.',
      },
    ],
    chipset: 'Snapdragon 7s Gen 2 / Dimensity 7200',
    recommendedGraphics: 'Estándar o Ultra (Sombras desactivadas)',
    recommendedFps: 'Alto',
    gameTurboTips: [
      'Respuesta táctil al máximo y Área resistente al tacto en Mínimo.',
      'Desactivar optimización de batería para Free Fire en HyperOS.',
    ],
  },
  {
    id: 'xiaomi-poco-generic',
    name: 'Otro Xiaomi / Redmi / POCO',
    brand: 'Xiaomi',
    screenInches: 6.67,
    resolution: '2400 × 1080 px',
    refreshRateHz: 120,
    touchSamplingHz: 240,
    stockDpi: 392,
    maxSafeDpi: 700,
    recommendedDpis: [
      { label: 'Original', dpi: 392, note: 'Valor estándar en pantallas 1080p de Xiaomi.' },
      { label: 'Equilibrado', dpi: 480, note: 'Mejora respuesta de arrastre vertical.' },
      { label: 'Alto', dpi: 560, note: 'Mayor velocidad en giros de 180° y escopetas.' },
    ],
    chipset: 'MediaTek / Snapdragon gama media',
    recommendedGraphics: 'Suave o Estándar',
    recommendedFps: 'Alto',
    gameTurboTips: [
      'Activar Game Turbo y subir Respuesta táctil al 85%–100%.',
      'Velocidad del puntero en Ajustes adicionales al máximo.',
    ],
  },
  {
    id: 'android-generic',
    name: 'Otro Android (Samsung / Motorola / Realme)',
    brand: 'Android',
    screenInches: 6.6,
    resolution: 'FHD+ / HD+',
    refreshRateHz: 90,
    touchSamplingHz: 180,
    stockDpi: 411,
    maxSafeDpi: 680,
    recommendedDpis: [
      { label: 'Original', dpi: 411, note: 'Estándar en la mayoría de Android.' },
      { label: 'Equilibrado', dpi: 500, note: 'Buen balance para AR y SMG.' },
      { label: 'Alto', dpi: 600, note: 'Para levantamiento rápido a corta distancia.' },
    ],
    chipset: 'Estándar',
    recommendedGraphics: 'Suave o Estándar',
    recommendedFps: 'Alto',
    gameTurboTips: [
      'Desactivar la protección contra toques accidentales en los bordes.',
      'Mantener la pantalla limpia y sin protector de vidrio grueso agrietado.',
    ],
  },
];

export function getDeviceById(id: string): DeviceProfile {
  return DEVICES.find((d) => d.id === id) ?? DEVICES[0];
}
