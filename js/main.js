/**
 * main.js
 * Controlador principal para la simulación de los 6 cursos (4°A a 4°F)
 * con soporte de velocidad hasta 20.0×.
 */
(function (ns) {
  'use strict';

  const { BASE_CELLS_PER_SEC, colToLetter, describeCell } = ns.DATA;
  const { createChoreography } = ns.CHOREO;
  const { screenToCell, renderFrame } = ns.RENDER;

  const STORAGE_KEY = 'teatro_coreografia_6cursos_v7';
  const SIM = createChoreography();
  const MIN_ZOOM = 0.85;
  const MAX_ZOOM = 6.5;
  const MAX_SPEED = 20.0;

  const state = {
    stageFilter: 'all',
    speed: 2.0,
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
    dragStartX: 0,
    dragStartY: 0,
    dragOriginPanX: 0,
    dragOriginPanY: 0
  };

  let hoverCell = null;
  let selectedActorId = null;

  const canvas = document.getElementById('theaterCanvas');
  const viewportZone = document.getElementById('viewport-zone');
  const ctx = canvas.getContext('2d');
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnReset = document.getElementById('btnReset');
  const btnZoomIn = document.getElementById('btnZoomIn');
  const btnZoomOut = document.getElementById('btnZoomOut');
  const camFull = document.getElementById('camFull');
  const camStage = document.getElementById('camStage');
  const stageSelect = document.getElementById('stageSelect');
  const speedSlider = document.getElementById('speedSlider');
  const speedVal = document.getElementById('speedVal');
  const phaseBadge = document.getElementById('phaseBadge');
  const statusDot = document.getElementById('statusDot');
  const hudCoord = document.getElementById('hudCoord');
  const hudInfo = document.getElementById('hudInfo');

  function clampZoom(z) {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
  }

  function zoomAtPoint(newZoom, focalX, focalY, immediate) {
    const w = canvas.clientWidth || 360;
    const h = canvas.clientHeight || 460;
    const clamped = clampZoom(newZoom);
    const oldZ = camera.targetZoom;
    if (Math.abs(clamped - oldZ) < 0.0001) return;

    const ratio = clamped / oldZ;
    const cx = w / 2;
    const cy = h / 2;

    camera.targetPanX = (focalX - cx) * (1 - ratio) + camera.targetPanX * ratio;
    camera.targetPanY = (focalY - cy) * (1 - ratio) + camera.targetPanY * ratio;
    camera.targetZoom = clamped;

    if (immediate) {
      camera.zoom = camera.targetZoom;
      camera.panX = camera.targetPanX;
      camera.panY = camera.targetPanY;
    }
  }

  function getStageRange(filter) {
    const m = SIM.milestones;
    if (filter === '1') return [m.phase1Start, m.phase1End];
    if (filter.startsWith('2')) {
      const clsId = '4' + filter.slice(1);
      const win = m.classStageWindows[clsId];
      if (win) return [win.start, win.end];
    }
    if (filter === '3') return [m.phase3Start, m.phase3End];
    return [0, m.totalSteps];
  }

  function getPhaseTitle(step) {
    const m = SIM.milestones;
    if (step < m.phase1End) return 'Fase 1 · Entrada simultánea de 4°A a 4°F';
    if (step < m.phase2End) {
      for (const [clsId, win] of Object.entries(m.classStageWindows)) {
        if (step >= win.start && step <= win.end) {
          return `Fase 2 · Escenario 4°${clsId.slice(1)} (Orden alfabético)`;
        }
      }
      return 'Fase 2 · Transición entre cursos al escenario';
    }
    return 'Fase 3 · Salida ordenada tras regreso de 4°F';
  }

  function applyCameraPreset(preset, immediate) {
    const w = canvas.clientWidth || 360;
    const h = canvas.clientHeight || 460;
    if (preset === 'stage') {
      const stageZoom = w < 480 ? 3.2 : 2.45;
      camera.targetZoom = stageZoom;
      camera.targetPanX = 0;
      camera.targetPanY = (h * 0.38) * (stageZoom / 2.35);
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
    const activeActor = selectedActorId ? SIM.actors.find((a) => a.id === selectedActorId) || null : null;
    renderFrame(canvas, ctx, SIM, currentStep, camera, hoverCell, activeActor);
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!raw || typeof raw !== 'object') return;
      if (['all', '1', '2A', '2B', '2C', '2D', '2E', '2F', '3'].includes(raw.stageFilter)) {
        state.stageFilter = raw.stageFilter;
      }
      if (Number.isFinite(Number(raw.speed))) {
        state.speed = Math.min(MAX_SPEED, Math.max(0.5, Number(raw.speed)));
      }
      if (['full', 'stage'].includes(raw.cameraPreset)) {
        state.cameraPreset = raw.cameraPreset;
      }
    } catch (_) {}
  }

  function updateHudForSelectedActor() {
    if (!selectedActorId || !canvas._lastEvaluated) return;
    const item = canvas._lastEvaluated.find((it) => it.actor.id === selectedActorId);
    if (!item) return;
    const cc = Math.round(item.c);
    const rr = Math.round(item.r);
    hoverCell = { c: cc, r: rr };
    if (hudCoord) hudCoord.textContent = `${colToLetter(cc)}${rr}`;
    const grpLabel = item.actor.isProfe ? `Docente ${item.actor.classLabel}` : `${item.actor.classLabel} · Fila ${item.actor.group}`;
    if (hudInfo) hudInfo.textContent = `${item.actor.name} (${grpLabel}) · ${item.label}`;
  }

  function inspectScreenPoint(sx, sy) {
    const m = canvas._lastMetrics;
    if (!m) return;

    let foundActor = null;
    let bestDist = Infinity;
    const evalList = canvas._lastEvaluated || [];
    const hitRadius = Math.max(14, Math.max(m.cellW, m.cellH) * 0.95);

    for (let i = evalList.length - 1; i >= 0; i--) {
      const it = evalList[i];
      const d = Math.hypot(sx - it.cx, sy - it.cy);
      if (d <= hitRadius && d < bestDist) {
        bestDist = d;
        foundActor = it;
      }
    }

    if (foundActor) {
      selectedActorId = foundActor.actor.id;
      updateHudForSelectedActor();
      return;
    }

    selectedActorId = null;
    const cell = screenToCell(sx, sy, m);
    hoverCell = cell;
    if (cell) {
      const info = describeCell(cell.c, cell.r);
      if (hudCoord) hudCoord.textContent = info.coord;
      if (hudInfo) hudInfo.textContent = info.zone;
    }
  }

  function tick(now) {
    if (!lastTimestamp) lastTimestamp = now;
    const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;

    camera.zoom += (camera.targetZoom - camera.zoom) * Math.min(1, dt * 16);
    camera.panX += (camera.targetPanX - camera.panX) * Math.min(1, dt * 16);
    camera.panY += (camera.targetPanY - camera.panY) * Math.min(1, dt * 16);

    if (isPlaying) {
      const [rStart, rEnd] = getStageRange(state.stageFilter);
      currentStep += dt * BASE_CELLS_PER_SEC * state.speed;
      if (currentStep > rEnd) {
        currentStep = rStart;
      }
      if (phaseBadge) phaseBadge.textContent = getPhaseTitle(currentStep);
    }

    const activeActor = selectedActorId ? SIM.actors.find((a) => a.id === selectedActorId) || null : null;
    renderFrame(canvas, ctx, SIM, currentStep, camera, hoverCell, activeActor);
    if (selectedActorId) updateHudForSelectedActor();
    requestAnimationFrame(tick);
  }

  btnPlayPause.addEventListener('click', () => {
    isPlaying = !isPlaying;
    btnPlayPause.textContent = isPlaying ? 'Pausar' : 'Reproducir';
    btnPlayPause.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    statusDot.classList.toggle('is-paused', !isPlaying);
  });

  btnReset.addEventListener('click', resetToStageStart);

  function handleZoomButton(e, factor) {
    e.preventDefault();
    e.stopPropagation();
    const w = canvas.clientWidth || 360;
    const h = canvas.clientHeight || 460;
    zoomAtPoint(camera.targetZoom * factor, w / 2, h / 2, false);
  }

  if (btnZoomIn) {
    btnZoomIn.addEventListener('click', (e) => handleZoomButton(e, 1.45));
    btnZoomIn.addEventListener('touchend', (e) => handleZoomButton(e, 1.45), { passive: false });
  }
  if (btnZoomOut) {
    btnZoomOut.addEventListener('click', (e) => handleZoomButton(e, 1 / 1.45));
    btnZoomOut.addEventListener('touchend', (e) => handleZoomButton(e, 1 / 1.45), { passive: false });
  }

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

  [camFull, camStage].forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      state.cameraPreset = idx === 0 ? 'full' : 'stage';
      syncControlsFromState();
      saveState();
    });
  });

  let touchMode = 'none';
  let touchStartPos = { x: 0, y: 0 };
  let touchMoved = false;
  let lastTapTime = 0;
  let pinchInitDist = 0;
  let pinchInitZoom = 1;
  let pinchLastMid = { x: 0, y: 0 };

  const touchTarget = viewportZone || canvas;

  touchTarget.addEventListener('touchstart', (e) => {
    if (e.target && e.target.closest && e.target.closest('.zoom-fab')) return;
    if (e.cancelable) e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchMode = 'pan';
      touchMoved = false;
      touchStartPos = { x: t.clientX, y: t.clientY };
      camera.dragStartX = t.clientX;
      camera.dragStartY = t.clientY;
      camera.dragOriginPanX = camera.targetPanX;
      camera.dragOriginPanY = camera.targetPanY;
    } else if (e.touches.length >= 2) {
      touchMode = 'pinch';
      touchMoved = true;
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      pinchInitDist = Math.max(10, Math.hypot(dx, dy));
      pinchInitZoom = camera.targetZoom;
      pinchLastMid = {
        x: ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) - rect.left,
        y: ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) - rect.top
      };
    }
  }, { passive: false });

  touchTarget.addEventListener('touchmove', (e) => {
    if (e.target && e.target.closest && e.target.closest('.zoom-fab')) return;
    if (e.cancelable) e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    if (e.touches.length >= 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      const dist = Math.max(10, Math.hypot(dx, dy));
      const midX = ((e.touches[0].clientX + e.touches[1].clientX) * 0.5) - rect.left;
      const midY = ((e.touches[0].clientY + e.touches[1].clientY) * 0.5) - rect.top;
      camera.targetPanX += (midX - pinchLastMid.x);
      camera.targetPanY += (midY - pinchLastMid.y);
      pinchLastMid = { x: midX, y: midY };
      zoomAtPoint(pinchInitZoom * (dist / pinchInitDist), midX, midY, true);
    } else if (e.touches.length === 1 && touchMode === 'pan') {
      const t = e.touches[0];
      if (Math.hypot(t.clientX - touchStartPos.x, t.clientY - touchStartPos.y) > 6) touchMoved = true;
      camera.targetPanX = camera.dragOriginPanX + (t.clientX - camera.dragStartX);
      camera.targetPanY = camera.dragOriginPanY + (t.clientY - camera.dragStartY);
      camera.panX = camera.targetPanX;
      camera.panY = camera.targetPanY;
    }
  }, { passive: false });

  touchTarget.addEventListener('touchend', (e) => {
    if (e.target && e.target.closest && e.target.closest('.zoom-fab')) return;
    if (e.cancelable) e.preventDefault();
    if (e.touches.length === 0) {
      const wasTap = !touchMoved && touchMode === 'pan';
      touchMode = 'none';
      if (wasTap && e.changedTouches && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        const rect = canvas.getBoundingClientRect();
        const sx = t.clientX - rect.left;
        const sy = t.clientY - rect.top;
        const now = Date.now();
        if (now - lastTapTime < 300) {
          if (camera.targetZoom >= 2.0) {
            camera.targetZoom = 1.0;
            camera.targetPanX = 0;
            camera.targetPanY = 0;
          } else {
            zoomAtPoint(3.2, sx, sy, false);
          }
          lastTapTime = 0;
        } else {
          lastTapTime = now;
          inspectScreenPoint(sx, sy);
        }
      }
    }
  }, { passive: false });

  let mouseDragging = false;
  let mouseMoved = false;
  let mouseDownPos = { x: 0, y: 0 };

  canvas.addEventListener('mousedown', (e) => {
    mouseDragging = true;
    mouseMoved = false;
    mouseDownPos = { x: e.clientX, y: e.clientY };
    camera.dragStartX = e.clientX;
    camera.dragStartY = e.clientY;
    camera.dragOriginPanX = camera.targetPanX;
    camera.dragOriginPanY = camera.targetPanY;
  });

  window.addEventListener('mousemove', (e) => {
    if (mouseDragging) {
      if (Math.hypot(e.clientX - mouseDownPos.x, e.clientY - mouseDownPos.y) > 4) mouseMoved = true;
      camera.targetPanX = camera.dragOriginPanX + (e.clientX - camera.dragStartX);
      camera.targetPanY = camera.dragOriginPanY + (e.clientY - camera.dragStartY);
      camera.panX = camera.targetPanX;
      camera.panY = camera.targetPanY;
      return;
    }
    if (e.target === canvas) {
      const rect = canvas.getBoundingClientRect();
      inspectScreenPoint(e.clientX - rect.left, e.clientY - rect.top);
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (mouseDragging && !mouseMoved && e.target === canvas) {
      const rect = canvas.getBoundingClientRect();
      inspectScreenPoint(e.clientX - rect.left, e.clientY - rect.top);
    }
    mouseDragging = false;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    zoomAtPoint(camera.targetZoom * factor, e.clientX - rect.left, e.clientY - rect.top, false);
  }, { passive: false });

  loadState();
  syncControlsFromState();
  applyCameraPreset(state.cameraPreset, true);
  resetToStageStart();
  requestAnimationFrame(tick);
})(window.TheaterApp);
