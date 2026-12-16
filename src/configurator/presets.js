/* ==================================================================
 *  ПРЕСЕТЫ ПОВЕРХНОСТЕЙ
 *
 *  Порядок в массиве = порядок кнопок в UI.
 *  name — любое (ru/en), отображается как есть.
 *  params — всё, что читает textures.js.
 * ================================================================== */
export const PRESETS = [
  {
    id: 'glossy',
    name: 'Глянец',
    params: {
      coarseCount: 0, coarseSigmaMin: 0, coarseSigmaMax: 0,
      coarseAmpMin: 0.0, coarseAmpMax: 0.0,
      fineCount: 0, fineSigmaMin: 0.0, fineSigmaMax: 0.0,
      fineAmpMin: 0, fineAmpMax: 0,
      bump: 0.0, repeat: 1.75,
      roughness: 0.08, envIntensity: 1.5,
    },
  },
  {
    id: 'matte',
    name: 'Мат',
    params: {
      coarseCount: 0, coarseSigmaMin: 0, coarseSigmaMax: 0,
      coarseAmpMin: 0.0, coarseAmpMax: 0.0,
      fineCount: 0, fineSigmaMin: 0.0, fineSigmaMax: 0.0,
      fineAmpMin: 0, fineAmpMax: 0,
      bump: 0.0, repeat: 1,
      roughness: 0.55, envIntensity: 1,
    },
  },
  {
    id: 'shagreen',
    name: 'Шагрень',
    params: {
      coarseCount: 2000, coarseSigmaMin: 6, coarseSigmaMax: 7,
      coarseAmpMin: 0.45, coarseAmpMax: 0.45,
      fineCount: 0, fineSigmaMin: 0.3, fineSigmaMax: 0.3,
      fineAmpMin: 0, fineAmpMax: 0,
      bump: 0.65, repeat: 4.5,
      roughness: 0.08, envIntensity: 1.5,
    },
  },
  {
    id: 'matte_shagreen',
    name: 'Матовая шагрень',
    params: {
      coarseCount: 2000, coarseSigmaMin: 6, coarseSigmaMax: 7,
      coarseAmpMin: 0.45, coarseAmpMax: 0.45,
      fineCount: 0, fineSigmaMin: 0.3, fineSigmaMax: 0.3,
      fineAmpMin: 0, fineAmpMax: 0,
      bump: 0.65, repeat: 4.5,
      roughness: 0.55, envIntensity: 1,
    },
  },
  {
    id: 'muar',
    name: 'Муар',
    params: {
      coarseCount: 0, coarseSigmaMin: 0, coarseSigmaMax: 0,
      coarseAmpMin: 0.0, coarseAmpMax: 0.0,
      fineCount: 10000, fineSigmaMin: 3.0, fineSigmaMax: 3.0,
      fineAmpMin: 0.2, fineAmpMax: 0.2,
      bump: 0.4, repeat: 5,
      roughness: 0.7, envIntensity: 0.8 ,
    },
  },
];

/* Значение по умолчанию — id первого пресета */
export const DEFAULT_PRESET_ID = PRESETS[0].id;