import * as THREE from 'three';

/* ==================================================================
 *  ОСВЕЩЕНИЕ — глобальное, не зависит от поверхности
 *
 *  amount — сколько источников каждого типа.
 *  Каждый элемент массива — конфиг одного источника.
 * ================================================================== */
export const LIGHTING = {
  // Минимальная база
  ambient: {
    color: 0xffffff,
    intensity: 0.8,
  },

  // Мягкая заливка сверху/снизу
  hemisphere: {
    skyColor: 0xffffff,
    groundColor: 0x3a3a3a,
    intensity: 0.8,
  },

  // Направленный — основа схемы
  directional: [
    // KEY: ключевой, сверху-слева-спереди — рисует форму и даёт основной блик
    {
      color: 0xfff6ec,
      intensity: 1.0,
      position: [-3, 4, 3],
      castShadow: true,
      shadow: {
        mapSize: 2048,
        camera: { near: 0.5, far: 30, left: -6, right: 6, top: 6, bottom: -6 },
        bias: -0.0005,
        normalBias: 0.02,
      },
    },
    // FILL: справа-спереди — смягчает тень, второй мягкий блик
    {
      color: 0xeaf2ff,
      intensity: 2.97,
      position: [4, 2, 3],
    },
    // RIM TOP: сверху-сзади — верхний блик по глянцу
    {
      color: 0xffffff,
      intensity: 1.5,
      position: [0, 5, -3],
    },
    // RIM SIDE: сбоку-сзади — боковой блик по контуру
    {
      color: 0xffffff,
      intensity: 1.1,
      position: [4, 2, -4],
    },
    // RIM SIDE LEFT — второй боковой блик (опционально)
    { color: 0xffffff, intensity: 2.9, position: [-4, 2, -4] },

  ],

  // Точечные не нужны — directional полностью закрывает задачу
  point: [],
};


export function setupLighting(scene) {
  const lights = [];

  if (LIGHTING.ambient) {
    const a = new THREE.AmbientLight(LIGHTING.ambient.color, LIGHTING.ambient.intensity);
    scene.add(a);
    lights.push(a);
  }

  for (const d of LIGHTING.directional) {
    const l = new THREE.DirectionalLight(d.color, d.intensity);
    l.position.set(...d.position);
    scene.add(l);
    lights.push(l);
  }

  if (LIGHTING.point) {
    for (const p of LIGHTING.point) {
      const l = new THREE.PointLight(p.color, p.intensity, p.distance, p.decay);
      l.position.set(...p.position);
      scene.add(l);
      lights.push(l);
    }
  }

  return lights;
}