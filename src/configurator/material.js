import * as THREE from 'three';
import { buildNormalMap } from './textures.js';

/* ==================================================================
 *  МАТЕРИАЛ КУБА
 * ================================================================== */

export function createMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x2ecc71,
    metalness: 0,
    clearcoat: 0,
    clearcoatRoughness: 0.0,
    roughness: 1,
  });
}

export function applyPreset(material, params) {
  const old = material.normalMap;
  material.normalMap = buildNormalMap(params);
  material.normalScale.set(1, 1);
  material.roughness = params.roughness;
  material.envMapIntensity = params.envIntensity ?? 1;
  // clearcoat только для глянцевых (roughness < 0.25)
  material.clearcoat = params.roughness < 0.25 ? 0.0 : 0.0;
  material.clearcoatRoughness = 0.0;
  material.needsUpdate = true;
  if (old) old.dispose();
}

export function applyColor(material, hex) {
  material.color.set(hex);
}