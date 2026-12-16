import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { PRESETS, DEFAULT_PRESET_ID } from './presets.js';
import { setupLighting } from './lighting.js';
import { SWATCHES, RAL, resolveColor } from './colors.js';
import { createMaterial, applyPreset, applyColor } from './material.js';

/**
 * Монтирует конфигуратор владельца в блок страницы.
 * Сцена, материалы, текстуры, пресеты и логика кнопок — исходные.
 * Холст занимает переданный контейнер, выбранный цвет уходит в форму заявки.
 */
export function mountConfigurator(stage) {
  if (!stage || stage.dataset.mounted === '1') return;
  stage.dataset.mounted = '1';

  /* ==================================================================
   *  СЦЕНА
   * ================================================================== */
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  /* Фон сцены — тот же цвет, что у страницы (body), без градиента. */
  const pageColor = new THREE.Color(getComputedStyle(document.body).backgroundColor);
  scene.background = pageColor;
  renderer.setClearColor(pageColor, 1);

  const camera = new THREE.PerspectiveCamera(33, 1, 0.01, 10);
  camera.lookAt(0, 0, 0);

  setupLighting(scene);

  /* Радиус описанной сферы куба: половина пространственной диагонали.
     Камера отодвигается так, чтобы сфера влезла и в вертикальный, и в
     горизонтальный угол обзора — куб целиком виден при любом повороте. */
  const SIZE_CM = 0.10;
  const RADIUS  = 0.006;
  const BOUNDS_RADIUS = (SIZE_CM * Math.sqrt(3)) / 2;
  const FIT_PADDING = 1.025;

  function resize() {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;
    camera.aspect = w / h;
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5);
    const tanH = tanV * camera.aspect;
    const distance = (FIT_PADDING * BOUNDS_RADIUS) / Math.min(tanV, tanH);
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);

  /* ==================================================================
   *  КУБ
   * ================================================================== */
  const geometry = new RoundedBoxGeometry(SIZE_CM, SIZE_CM, SIZE_CM, 6, RADIUS);
  const material = createMaterial();
  const cube = new THREE.Mesh(geometry, material);
  scene.add(cube);

  /* ==================================================================
   *  ВРАЩЕНИЕ: МЕДЛЕННЫЙ ПОКОЙ + ЖЕСТ МЫШЬЮ
   *  Один оборот вокруг Y за 24 с и мягкое покачивание по X.
   *  Пока тянут куб и ещё 3 с после — автоповорот на паузе.
   * ================================================================== */
  const SPIN_PERIOD = 24;
  const TILT_PERIOD = 24;
  const TILT_AMP = 0.55;
  const RESUME_DELAY = 1000;
  const RESUME_RAMP = 1.15;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = motionQuery.matches;
  motionQuery.addEventListener?.('change', () => { reduceMotion = motionQuery.matches; });

  let isDown = false, prevX = 0, prevY = 0;
  let userX = 0, userY = 0;
  let spin = 0, tiltPhase = 0, ease = 0;
  let lastInteraction = 0;

  function applyPose() {
    cube.rotation.y = userY + spin;
    cube.rotation.x = userX + Math.sin(tiltPhase) * TILT_AMP;
    cube.rotation.z = 0;
  }

  function noteInteraction() {
    lastInteraction = performance.now();
    ease = 0;
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    isDown = true; prevX = e.clientX; prevY = e.clientY;
    noteInteraction();
    try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* старые браузеры */ }
  });
  addEventListener('pointerup', () => {
    if (!isDown) return;
    isDown = false;
    noteInteraction();
  });
  addEventListener('pointermove', (e) => {
    if (!isDown) return;
    userY += (e.clientX - prevX) * 0.008;
    userX += (e.clientY - prevY) * 0.008;
    prevX = e.clientX; prevY = e.clientY;
    noteInteraction();
    applyPose();
  });

  /* ==================================================================
   *  UI: ПРЕСЕТЫ
   * ================================================================== */
  const presetsEl = document.getElementById('presets');
  const presetButtons = new Map();

  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = preset.name;
    btn.addEventListener('click', () => selectPreset(preset.id));
    presetsEl.appendChild(btn);
    presetButtons.set(preset.id, btn);
  }

  function publishPreset(preset) {
    const detail = { id: preset.id, name: preset.name };
    window.__ruscolorPreset = detail;
    document.dispatchEvent(new CustomEvent('ruscolor:preset', { detail }));
  }

  function selectPreset(id) {
    const preset = PRESETS.find(p => p.id === id);
    if (!preset) return;
    for (const [pid, btn] of presetButtons) {
      btn.classList.toggle('active', pid === id);
    }
    applyPreset(material, preset.params);
    publishPreset(preset);
  }

  /* ==================================================================
   *  UI: ЦВЕТА — очередь из 5 кнопок (FIFO)
   * ================================================================== */
  const swatchesEl = document.getElementById('swatches');
  const ralInput = document.getElementById('ral');
  const applyBtn = document.getElementById('applyRal');

  const MAX_BUTTONS = 5;

  /* Очередь: [{ code, hex }, ...] — всегда <= 5 */
  const queue = [];

  /* Начальные 5 из SWATCHES (hex → подпись RAL, если найдём) */
  function hexToRalLabel(hex) {
    const h = hex.toLowerCase();
    for (const [code, value] of Object.entries(RAL)) {
      if (value.toLowerCase() === h) return `RAL ${code}`;
    }
    return hex.toUpperCase();
  }

  for (const hex of SWATCHES) {
    queue.push({ code: hexToRalLabel(hex), hex });
  }
  // обрезаем ровно до 5
  queue.length = Math.min(queue.length, MAX_BUTTONS);
  // если в SWATCHES меньше 5 — добьём дефолтными RAL
  const FALLBACK_RAL = ['RAL 9010', 'RAL 9005', 'RAL 1015', 'RAL 5015', 'RAL 3020'];
  for (const label of FALLBACK_RAL) {
    if (queue.length >= MAX_BUTTONS) break;
    const code = label.replace('RAL ', '');
    if (RAL[code]) queue.push({ code: label, hex: RAL[code] });
  }

  let activeIndex = -1;

  function publishColor(label, hex) {
    const detail = { label, hex };
    window.__ruscolorColor = detail;
    document.dispatchEvent(new CustomEvent('ruscolor:color', { detail }));
  }

  function renderSwatches() {
    swatchesEl.innerHTML = '';
    queue.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.title = item.hex;

      const codeEl = document.createElement('div');
      codeEl.className = 'code';
      codeEl.textContent = item.code;

      const fillEl = document.createElement('div');
      fillEl.className = 'fill';
      fillEl.style.background = item.hex;

      btn.appendChild(codeEl);
      btn.appendChild(fillEl);

      if (idx === activeIndex) btn.classList.add('active');

      btn.addEventListener('click', () => {
        activeIndex = idx;
        applyColor(material, item.hex);
        publishColor(item.code, item.hex);
        renderSwatches();
      });

      swatchesEl.appendChild(btn);
    });
  }

  /* Добавить цвет в очередь: если уже есть — просто активируем,
     иначе вытесняем первый (FIFO) и пушим в конец. */
  function pushColor(code, hex) {
    const existing = queue.findIndex(
      q => q.hex.toLowerCase() === hex.toLowerCase()
    );
    if (existing >= 0) {
      activeIndex = existing;
      applyColor(material, hex);
      publishColor(code, hex);
      renderSwatches();
      return;
    }
    if (queue.length >= MAX_BUTTONS) queue.shift();
    queue.push({ code, hex });
    activeIndex = queue.length - 1;
    applyColor(material, hex);
    publishColor(code, hex);
    renderSwatches();
  }

  function applyInput() {
    const { color, error } = resolveColor(ralInput.value);
    if (!color) {
      ralInput.classList.add('error');
      ralInput.placeholder = error;
      return;
    }
    ralInput.classList.remove('error');
    ralInput.placeholder = 'RAL 1015 или #2ecc71';

    /* Подпись: если это RAL — берём код, иначе hex */
    const rawValue = ralInput.value.trim().toUpperCase();
    let label;
    const codeOnly = rawValue.replace(/^RAL\s*/i, '').replace(/\s+/g, '');
    if (RAL[codeOnly]) label = `RAL ${codeOnly}`;
    else if (RAL[codeOnly.padStart(4, '0')]) label = `RAL ${codeOnly.padStart(4, '0')}`;
    else label = rawValue; // hex

    pushColor(label, color);
  }

  applyBtn.addEventListener('click', applyInput);
  ralInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applyInput();
  });

  /* ==================================================================
   *  СТАРТ
   * ================================================================== */
  selectPreset(DEFAULT_PRESET_ID);
  renderSwatches();
  applyColor(material, queue[0].hex);
  activeIndex = 0;
  renderSwatches();
  publishColor(queue[0].code, queue[0].hex);

  let prevTime = null;
  renderer.setAnimationLoop((time) => {
    const now = time / 1000;
    const dt = prevTime == null ? 0 : Math.min(0.05, now - prevTime);
    prevTime = now;

    const idle = !reduceMotion && !isDown && (performance.now() - lastInteraction) >= RESUME_DELAY;
    if (idle) {
      ease = Math.min(1, ease + dt / RESUME_RAMP);
      const k = ease * ease * (3 - 2 * ease);
      spin += (Math.PI * 2 / SPIN_PERIOD) * k * dt;
      tiltPhase += (Math.PI * 2 / TILT_PERIOD) * k * dt;
    } else {
      ease = 0;
    }
    applyPose();
    renderer.render(scene, camera);
  });
}
