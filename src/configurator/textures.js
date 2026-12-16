import * as THREE from 'three';

/* ==================================================================
 *  ГЕНЕРАЦИЯ ТЕКСТУР ПО ПАРАМЕТРАМ ПРЕСЕТА
 * ================================================================== */

function mulberry32(seed) {
  let v = seed >>> 0;
  return () => {
    v = (v + 0x6d2b79f5) >>> 0;
    let t = Math.imul(v ^ (v >>> 15), 1 | v);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addBlobs(h, size, count, sMin, sMax, aMin, aMax, seed) {
  if (count <= 0) return;
  const rand = mulberry32(seed);
  for (let n = 0; n < count; n++) {
    const cx = rand() * size, cy = rand() * size;
    const sigma = sMin + rand() * (sMax - sMin);
    const amp = aMin + rand() * (aMax - aMin);
    const r = Math.ceil(sigma * 3);
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d2 = x*x + y*y;
        const px = Math.floor(cx + x + size) % size;
        const py = Math.floor(cy + y + size) % size;
        h[py * size + px] += amp * Math.exp(-d2 / (2 * sigma * sigma));
      }
    }
  }
}

function makeTexture(size, paint) {
  const data = new Uint8Array(size * size * 4);
  paint(data);
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function heightToNormal(h, size, bump) {
  return makeTexture(size, (data) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const l = h[y*size + ((x + size - 1) % size)];
        const r = h[y*size + ((x + 1) % size)];
        const d = h[((y + size - 1) % size)*size + x];
        const u = h[((y + 1) % size)*size + x];
        let nx = (l - r) * bump, ny = (d - u) * bump, nz = 1;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nx *= inv; ny *= inv; nz *= inv;
        const o = (y*size + x) * 4;
        data[o]   = (nx * 0.5 + 0.5) * 255;
        data[o+1] = (ny * 0.5 + 0.5) * 255;
        data[o+2] = (nz * 0.5 + 0.5) * 255;
        data[o+3] = 255;
      }
    }
  });
}

/* Главная функция: по params → normalMap */
export function buildNormalMap(params, size = 512) {
  const h = new Float32Array(size * size);
  addBlobs(h, size,
    params.coarseCount, params.coarseSigmaMin, params.coarseSigmaMax,
    params.coarseAmpMin, params.coarseAmpMax, 0x5a17c0de);
  addBlobs(h, size,
    params.fineCount, params.fineSigmaMin, params.fineSigmaMax,
    params.fineAmpMin, params.fineAmpMax, 0x5a17c0df);

  const normal = heightToNormal(h, size, params.bump);
  normal.repeat.set(params.repeat, params.repeat);
  return normal;
}