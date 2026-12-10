/**
 * main.js
 * Controlador principal: estado de la simulación, persistencia en localStorage,
 * bucle requestAnimationFrame y soporte táctil nativo (Touch Events + Pointer Events)
 * para Android e iOS Safari: pellizco con dos dedos, arrastre con un dedo, doble toque
 * y botones flotantes + / -.
 */
(function (ns) {
  'use strict';

  const { BASE_CELLS_PER_SEC, colToLetter, describeCell } = ns.DATA;
  const { createChoreography } = ns.CHOREO;
  const { screenToCell, renderFrame } = ns.RENDER;

  const STORAGE_KEY = 'teatro_coreografia_state_v7';
  const SIM = createChoreography();
  const MIN_ZOOM = 0.85;
  const MAX_ZOOM = 6.5;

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
  let selectedActorId = null;

  // Referencias DOM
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

  function updateHudForSelectedActor() {
    if (!selectedActorId || !canvas._lastEvaluated) return;
    const item = canvas._lastEvaluated.find((it) => it.actor.id === selectedActorId);
    if (!item) return;
    const cc = Math.round(item.c);
    const rr = Math.round(item.r);
    hoverCell = { c: cc, r: rr };
    if (hudCoord) hudCoord.textContent = `${colToLetter(cc)}${rr}`;
    const grpLabel = item.actor.isProfe ? 'Docente' : `Fila ${item.actor.group}`;
    if (hudInfo) hudInfo.textContent = `${item.actor.name} (${grpLabel}) · ${item.label}`;
  }

  function inspectScreenPoint(sx, sy) {
    const m = canvas._lastMetrics;
    if (!m) return;

    let foundActor = null;
    let bestDist = Infinity;
    const evalList = canvas._lastEvaluated || [];
    const hitRadius = Math.max(16, Math.max(m.cellW, m.cellH) * 0.95);

    for (let i = evalList.length - 1; i >= 0; i--) {
      const it = evalList[i];
      const dx = sx - it.cx;
      const dy = sy - it.cy;
      const d = Math.hypot(dx, dy);
      if (d <= hitRadius && d < bestDist) {
        bestDist = d;
        foundActor = it;
      }
    }

    if (foundActor) {
      selectedActorId = foundActor.actor.id;
      const cc = Math.round(foundActor.c);
      const rr = Math.round(foundActor.r);
      hoverCell = { c: cc, r: rr };
      if (hudCoord) hudCoord.textContent = `${colToLetter(cc)}${rr}`;
      const grpLabel = foundActor.actor.isProfe ? 'Docente' : `Fila ${foundActor.actor.group}`;
      if (hudInfo) hudInfo.textContent = `${foundActor.actor.name} (${grpLabel}) · ${foundActor.label}`;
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
    if (selectedActorId) {
      updateHudForSelectedActor();
    }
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

  // =========================================================================
  // 1. TOUCH EVENTS NATIVOS (Android / iOS Safari - máxima compatibilidad)
  // =========================================================================
  let touchMode = 'none'; // 'none' | 'pan' | 'pinch'
  let touchStartPos = { x: 0, y: 0 };
  let touchMoved = false;
  let lastTapTime = 0;
  let pinchInitDist = 0;
  let pinchInitZoom = 1;
  let pinchLastMid = { x: 0, y: 0 };

  function getTouchDistAndMid(t1, t2, rect) {
    const dx = t2.clientX - t1.clientX;
    const dy = t2.clientY - t1.clientY;
    const dist = Math.max(10, Math.hypot(dx, dy));
    const midX = ((t1.clientX + t2.clientX) * 0.5) - rect.left;
    const midY = ((t1.clientY + t2.clientY) * 0.5) - rect.top;
    return { dist, midX, midY };
  }

  const touchTarget = viewportZone || canvas;

  touchTarget.addEventListener('touchstart', (e) => {
    // Si tocó un botón de zoom (+ o -), no interceptar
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
      const { dist, midX, midY } = getTouchDistAndMid(e.touches[0], e.touches[1], rect);
      pinchInitDist = dist;
      pinchInitZoom = camera.targetZoom;
      pinchLastMid = { x: midX, y: midY };
    }
  }, { passive: false });

  touchTarget.addEventListener('touchmove', (e) => {
    if (e.target && e.target.closest && e.target.closest('.zoom-fab')) return;
    if (e.cancelable) e.preventDefault();

    const rect = canvas.getBoundingClientRect();
    if (e.touches.length >= 2) {
      const { dist, midX, midY } = getTouchDistAndMid(e.touches[0], e.touches[1], rect);
      if (touchMode !== 'pinch') {
        touchMode = 'pinch';
        pinchInitDist = dist;
        pinchInitZoom = camera.targetZoom;
        pinchLastMid = { x: midX, y: midY };
        return;
      }
      camera.targetPanX += (midX - pinchLastMid.x);
      camera.targetPanY += (midY - pinchLastMid.y);
      pinchLastMid = { x: midX, y: midY };

      const desiredZoom = pinchInitZoom * (dist / pinchInitDist);
      zoomAtPoint(desiredZoom, midX, midY, true);
    } else if (e.touches.length === 1 && touchMode === 'pan') {
      const t = e.touches[0];
      const dx = t.clientX - camera.dragStartX;
      const dy = t.clientY - camera.dragStartY;
      if (Math.hypot(t.clientX - touchStartPos.x, t.clientY - touchStartPos.y) > 6) {
        touchMoved = true;
      }
      camera.targetPanX = camera.dragOriginPanX + dx;
      camera.targetPanY = camera.dragOriginPanY + dy;
      camera.panX = camera.targetPanX;
      camera.panY = camera.targetPanY;
    }
  }, { passive: false });

  touchTarget.addEventListener('touchend', (e) => {
    if (e.target && e.target.closest && e.target.closest('.zoom-fab')) return;
    if (e.cancelable) e.preventDefault();

    if (e.touches.length === 1) {
      // Queda un dedo apoyado tras soltar el pellizco: continuar paneando sin salto
      const t = e.touches[0];
      touchMode = 'pan';
      camera.dragStartX = t.clientX;
      camera.dragStartY = t.clientY;
      camera.dragOriginPanX = camera.targetPanX;
      camera.dragOriginPanY = camera.targetPanY;
      return;
    }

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
          const targetZ = camera.targetZoom < 2.0 ? 3.2 : 1.0;
          if (targetZ === 1.0) {
            camera.targetZoom = 1.0;
            camera.targetPanX = 0;
            camera.targetPanY = 0;
          } else {
            zoomAtPoint(targetZ, sx, sy, false);
          }
          lastTapTime = 0;
        } else {
          lastTapTime = now;
          inspectScreenPoint(sx, sy);
        }
      }
    }
  }, { passive: false });

  touchTarget.addEventListener('touchcancel', () => {
    touchMode = 'none';
  });

  // =========================================================================
  // 2. RATÓN EN ESCRITORIO (Arrastre, hover y rueda)
  // =========================================================================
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
      const dx = e.clientX - camera.dragStartX;
      const dy = e.clientY - camera.dragStartY;
      if (Math.hypot(e.clientX - mouseDownPos.x, e.clientY - mouseDownPos.y) > 4) {
        mouseMoved = true;
      }
      camera.targetPanX = camera.dragOriginPanX + dx;
      camera.targetPanY = camera.dragOriginPanY + dy;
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
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    zoomAtPoint(camera.targetZoom * factor, sx, sy, false);
  }, { passive: false });

  // Inicialización
  loadState();
  syncControlsFromState();
  applyCameraPreset(state.cameraPreset, true);
  resetToStageStart();
  requestAnimationFrame(tick);
})(window.TheaterApp);
