/**
 * main.js
 * Controlador principal: estado de la simulación, persistencia en localStorage,
 * bucle requestAnimationFrame y eventos de controles/puntero.
 */
(function (ns) {
  'use strict';

  const { BASE_CELLS_PER_SEC, colToLetter, describeCell } = ns.DATA;
  const { createChoreography } = ns.CHOREO;
  const { screenToCell, renderFrame } = ns.RENDER;

  const STORAGE_KEY = 'teatro_coreografia_state_v5';
  const SIM = createChoreography();

  const state = {
    stageFilter: 'all',
    speed: 1.2,
    cameraPreset: 'full'
  };

  let isPlaying = true;
  let currentStep = 0;
  let lastTimestamp = 0;

  const camera = {
    panX: 0,
    panY: 0,
    zoom: 1,
    targetPanX: 0,
    targetPanY: 0,
    targetZoom: 1,
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOriginPanX: 0,
    dragOriginPanY: 0
  };

  let hoverCell = null;
  let hoverActor = null;

  // Referencias DOM
  const canvas = document.getElementById('theaterCanvas');
  const ctx = canvas.getContext('2d');
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnReset = document.getElementById('btnReset');
  const camFull = document.getElementById('camFull');
  const camStage = document.getElementById('camStage');
  const stageSelect = document.getElementById('stageSelect');
  const speedSlider = document.getElementById('speedSlider');
  const speedVal = document.getElementById('speedVal');
  const phaseBadge = document.getElementById('phaseBadge');
  const statusDot = document.getElementById('statusDot');
  const hudCoord = document.getElementById('hudCoord');
  const hudInfo = document.getElementById('hudInfo');

  function getStageRange(filter) {
    const m = SIM.milestones;
    if (filter === '1') return [m.stage1Start, m.stage1End];
    if (filter === '2') return [m.stage2Start, m.stage2End];
    if (filter === '3') return [m.stage3Start, m.stage3End];
    if (filter === '4') return [m.stage4Start, m.stage4End];
    if (filter === '5') return [m.stage5Start, m.stage5End];
    return [0, m.totalSteps];
  }

  function getPhaseTitle(step) {
    const m = SIM.milestones;
    if (step < m.stage1End) return 'Etapa 1 · Entrada con Profe en AE10';
    if (step < m.stage2End) return 'Etapa 2 · Sentarse en bloque derecho';
    if (step < m.stage3End) return 'Etapa 3 · Subida escalera derecha AO10→AO5';
    if (step < m.stage4End) return 'Etapa 4 · Bajada por columna N→fila 5 y AO5→AO10';
    return 'Etapa 5 · Salida por filas sin solapamiento por AE64';
  }

  function applyCameraPreset(preset, immediate) {
    if (preset === 'stage') {
      camera.targetZoom = 2.35;
      camera.targetPanX = 0;
      camera.targetPanY = 175;
    } else {
      camera.targetZoom = 1.0;
      camera.targetPanX = 0;
      camera.targetPanY = 0;
    }
    if (immediate) {
      camera.zoom = camera.targetZoom;
      camera.panX = camera.targetPanX;
      camera.panY = camera.targetPanY;
    }
  }

  function syncControlsFromState() {
    stageSelect.value = state.stageFilter;
    speedSlider.value = String(state.speed);
    if (speedVal) speedVal.textContent = state.speed.toFixed(1) + '×';

    const isFull = state.cameraPreset === 'full';
    camFull.classList.toggle('is-active', isFull);
    camFull.setAttribute('aria-selected', isFull ? 'true' : 'false');
    camFull.setAttribute('tabindex', isFull ? '0' : '-1');

    camStage.classList.toggle('is-active', !isFull);
    camStage.setAttribute('aria-selected', !isFull ? 'true' : 'false');
    camStage.setAttribute('tabindex', !isFull ? '0' : '-1');

    applyCameraPreset(state.cameraPreset, false);
  }

  function resetToStageStart() {
    const [rStart] = getStageRange(state.stageFilter);
    currentStep = rStart;
    if (phaseBadge) phaseBadge.textContent = getPhaseTitle(currentStep);
    renderFrame(canvas, ctx, SIM, currentStep, camera, hoverCell, hoverActor);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!raw || typeof raw !== 'object') return;
      if (['all', '1', '2', '3', '4', '5'].includes(raw.stageFilter)) {
        state.stageFilter = raw.stageFilter;
      }
      if (Number.isFinite(Number(raw.speed))) {
        state.speed = Math.min(3.0, Math.max(0.4, Number(raw.speed)));
      }
      if (['full', 'stage'].includes(raw.cameraPreset)) {
        state.cameraPreset = raw.cameraPreset;
      }
    } catch (_) {}
  }

  function tick(now) {
    if (!lastTimestamp) lastTimestamp = now;
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;

    camera.zoom += (camera.targetZoom - camera.zoom) * Math.min(1, dt * 10);
    camera.panX += (camera.targetPanX - camera.panX) * Math.min(1, dt * 10);
    camera.panY += (camera.targetPanY - camera.panY) * Math.min(1, dt * 10);

    if (isPlaying) {
      const [rStart, rEnd] = getStageRange(state.stageFilter);
      currentStep += dt * BASE_CELLS_PER_SEC * state.speed;
      if (currentStep > rEnd) {
        currentStep = rStart;
      }
      if (phaseBadge) phaseBadge.textContent = getPhaseTitle(currentStep);
    }

    renderFrame(canvas, ctx, SIM, currentStep, camera, hoverCell, hoverActor);
    requestAnimationFrame(tick);
  }

  // Eventos de UI
  btnPlayPause.addEventListener('click', () => {
    isPlaying = !isPlaying;
    btnPlayPause.textContent = isPlaying ? 'Pausar' : 'Reproducir';
    btnPlayPause.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    statusDot.classList.toggle('is-paused', !isPlaying);
  });

  btnReset.addEventListener('click', resetToStageStart);

  stageSelect.addEventListener('change', (e) => {
    state.stageFilter = e.target.value;
    saveState();
    resetToStageStart();
  });

  speedSlider.addEventListener('input', (e) => {
    state.speed = parseFloat(e.target.value);
    if (speedVal) speedVal.textContent = state.speed.toFixed(1) + '×';
    saveState();
  });

  [camFull, camStage].forEach((tab, idx, tabs) => {
    tab.addEventListener('click', () => {
      state.cameraPreset = idx === 0 ? 'full' : 'stage';
      syncControlsFromState();
      saveState();
    });
    tab.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const next = tabs[(idx + 1) % tabs.length];
      next.focus();
      next.click();
    });
  });

  // Eventos de Canvas (Pan, Zoom e Inspección)
  canvas.addEventListener('pointerdown', (e) => {
    camera.dragging = true;
    camera.dragStartX = e.clientX;
    camera.dragStartY = e.clientY;
    camera.dragOriginPanX = camera.targetPanX;
    camera.dragOriginPanY = camera.targetPanY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (camera.dragging) {
      camera.targetPanX = camera.dragOriginPanX + (e.clientX - camera.dragStartX);
      camera.targetPanY = camera.dragOriginPanY + (e.clientY - camera.dragStartY);
      return;
    }

    const m = canvas._lastMetrics;
    if (!m) return;

    let foundActor = null;
    const evalList = canvas._lastEvaluated || [];
    for (let i = evalList.length - 1; i >= 0; i--) {
      const it = evalList[i];
      if (Math.abs(sx - it.cx) <= Math.max(7, m.cellW * 0.6) && Math.abs(sy - it.cy) <= Math.max(7, m.cellH * 0.6)) {
        foundActor = it;
        break;
      }
    }

    if (foundActor) {
      hoverActor = foundActor.actor;
      const cc = Math.round(foundActor.c);
      const rr = Math.round(foundActor.r);
      hoverCell = { c: cc, r: rr };
      if (hudCoord) hudCoord.textContent = `${colToLetter(cc)}${rr}`;
      const grpLabel = foundActor.actor.isProfe ? 'Docente' : `Fila ${foundActor.actor.group}`;
      if (hudInfo) hudInfo.textContent = `${foundActor.actor.name} (${grpLabel}) · ${foundActor.label}`;
      return;
    }

    hoverActor = null;
    const cell = screenToCell(sx, sy, m);
    hoverCell = cell;
    if (cell) {
      const info = describeCell(cell.c, cell.r);
      if (hudCoord) hudCoord.textContent = info.coord;
      if (hudInfo) hudInfo.textContent = info.zone;
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    camera.dragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    camera.targetZoom = Math.min(4.0, Math.max(0.85, camera.targetZoom * factor));
  }, { passive: false });

  // Inicialización
  loadState();
  syncControlsFromState();
  applyCameraPreset(state.cameraPreset, true);
  resetToStageStart();
  requestAnimationFrame(tick);
})(window.TheaterApp);
