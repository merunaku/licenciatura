/**
 * renderer.js
 * Renderizado en HTML5 Canvas 2D para los 6 cursos (4°A a 4°F).
 * - Fila 10 queda como fila de separación sin tránsito.
 * - Fila 11 (nueva fila agregada después de la 10) se resalta y utiliza exclusivamente como pasillo de tránsito.
 */
window.TheaterApp = window.TheaterApp || {};

(function (ns) {
  'use strict';

  const {
    COL_MIN,
    COL_MAX,
    ROW_MIN,
    ROW_MAX,
    COLS,
    RESERVED_SEATS_MAP,
    colToLetter
  } = ns.DATA;
  const { evaluateActor } = ns.CHOREO;

  function getGridMetrics(w, h, camera) {
    const totalCols = COL_MAX - COL_MIN + 2;
    const totalRows = ROW_MAX - ROW_MIN + 2;
    const baseCellW = (w - 16) / totalCols;
    const baseCellH = (h - 16) / totalRows;
    const cellW = baseCellW * camera.zoom;
    const cellH = baseCellH * camera.zoom;
    const gridW = totalCols * cellW;
    const gridH = totalRows * cellH;
    const originX = (w - gridW) / 2 + camera.panX;
    const originY = (h - gridH) / 2 + camera.panY;
    return { cellW, cellH, originX, originY, totalCols, totalRows, baseCellW, baseCellH };
  }

  function cellToScreen(c, r, m) {
    return {
      x: m.originX + (c - COL_MIN + 1) * m.cellW,
      y: m.originY + (r - ROW_MIN + 1) * m.cellH
    };
  }

  function screenToCell(sx, sy, m) {
    const colIdx = Math.floor((sx - m.originX) / m.cellW);
    const rowIdx = Math.floor((sy - m.originY) / m.cellH);
    const c = COL_MIN + colIdx - 1;
    const r = ROW_MIN + rowIdx - 1;
    if (c < COL_MIN || c > COL_MAX || r < ROW_MIN || r > ROW_MAX) return null;
    return { c, r };
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function renderFrame(canvas, ctx, sim, currentStep, camera, hoverCell, hoverActor) {
    const w = canvas.clientWidth || 676;
    const h = canvas.clientHeight || 460;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const bgCanvas = isDark ? '#121316' : '#f4f2ef';
    const gridLine = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    const headerBg = isDark ? '#1e2025' : '#e6e3de';
    const headerText = isDark ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.62)';
    const stageFill = isDark ? '#2a2419' : '#fff8e6';
    const stageStroke = isDark ? '#b48a3e' : '#d4a74a';
    const pitFill = isDark ? '#1c1926' : '#e4e0ec';
    const pitStroke = isDark ? '#7c6fa0' : '#8b7fb0';
    const stairFill = isDark ? '#322b22' : '#f3e5c8';
    const aisleFill = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.028)';
    const activeAisleFill = isDark ? 'rgba(56,189,248,0.12)' : 'rgba(2,132,199,0.09)';
    const seatFill = isDark ? '#262930' : '#e7e4df';

    ctx.fillStyle = bgCanvas;
    ctx.fillRect(0, 0, w, h);

    const m = getGridMetrics(w, h, camera);

    // Platea: filas 12 a 38
    for (let r = 12; r <= 38; r++) {
      for (let c = COLS.C; c <= COLS.AN; c++) {
        const pos = cellToScreen(c, r, m);
        if ((c >= 11 && c <= 13) || (c >= 30 && c <= 32)) {
          ctx.fillStyle = aisleFill;
          ctx.fillRect(pos.x, pos.y, m.cellW, m.cellH);
        } else {
          const reservedHex = RESERVED_SEATS_MAP.get(`${c},${r}`);
          ctx.fillStyle = reservedHex
            ? hexToRgba(reservedHex, isDark ? 0.34 : 0.24)
            : seatFill;
          const pad = Math.max(0.4, m.cellW * 0.1);
          ctx.fillRect(pos.x + pad, pos.y + pad, m.cellW - pad * 2, m.cellH - pad * 2);
        }
      }
    }

    // Fila 10: Fila de separación sin tránsito (D10:AM10)
    const pRow10 = cellToScreen(COLS.D, 10, m);
    ctx.fillStyle = aisleFill;
    ctx.fillRect(pRow10.x, pRow10.y, (COLS.AM - COLS.D + 1) * m.cellW, m.cellH);

    // Fila 11 (nueva fila después de la 10): Pasillo exclusivo de tránsito transversal (C11:AN11)
    const pAisle11 = cellToScreen(COLS.C, 11, m);
    ctx.fillStyle = activeAisleFill;
    ctx.fillRect(pAisle11.x, pAisle11.y, (COLS.AN - COLS.C + 1) * m.cellW, m.cellH);

    // Pasillos verticales designados L y AE (desde fila 11 hacia el fondo)
    const pAisleL = cellToScreen(COLS.L, 11, m);
    ctx.fillStyle = activeAisleFill;
    ctx.fillRect(pAisleL.x, pAisleL.y, m.cellW, (ROW_MAX - 10) * m.cellH);

    const pAisleAE = cellToScreen(COLS.AE, 11, m);
    ctx.fillRect(pAisleAE.x, pAisleAE.y, m.cellW, (ROW_MAX - 10) * m.cellH);

    // Escenario principal (C2:AN5)
    const pStage = cellToScreen(COLS.C, 2, m);
    ctx.fillStyle = stageFill;
    ctx.fillRect(pStage.x, pStage.y, (COLS.AN - COLS.C + 1) * m.cellW, 4 * m.cellH);
    ctx.strokeStyle = stageStroke;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pStage.x, pStage.y, (COLS.AN - COLS.C + 1) * m.cellW, 4 * m.cellH);

    // Puesto central Docente U6
    const pU6 = cellToScreen(COLS.U, 6, m);
    ctx.fillStyle = stageFill;
    ctx.fillRect(pU6.x, pU6.y, m.cellW, m.cellH);
    ctx.strokeRect(pU6.x, pU6.y, m.cellW, m.cellH);

    // Pozo central de orquesta (D7:AM9)
    const pPit = cellToScreen(COLS.D, 7, m);
    const pitW = (COLS.AM - COLS.D + 1) * m.cellW;
    const pitH = 3 * m.cellH;
    ctx.fillStyle = pitFill;
    ctx.fillRect(pPit.x, pPit.y, pitW, pitH);
    ctx.strokeStyle = pitStroke;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(pPit.x, pPit.y, pitW, pitH);

    ctx.fillStyle = isDark ? '#c4b5fd' : '#5b21b6';
    ctx.font = `bold ${Math.max(8, Math.min(13, m.cellH * 1.4))}px 'Google Sans Code', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POZO CENTRAL DE ORQUESTA', pPit.x + pitW / 2, pPit.y + pitH / 2);

    // Escaleras laterales en columnas C y AN (filas 5 a 11)
    [COLS.C, COLS.AN].forEach((stairCol) => {
      for (let r = 5; r <= 11; r++) {
        const ps = cellToScreen(stairCol, r, m);
        ctx.fillStyle = stairFill;
        ctx.fillRect(ps.x, ps.y, m.cellW, m.cellH);
        ctx.strokeStyle = stageStroke;
        ctx.lineWidth = 0.9;
        ctx.strokeRect(ps.x, ps.y, m.cellW, m.cellH);
      }
    });

    // Líneas de cuadrícula
    ctx.strokeStyle = gridLine;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let c = COL_MIN; c <= COL_MAX + 1; c++) {
      const x = m.originX + (c - COL_MIN + 1) * m.cellW;
      ctx.moveTo(x, m.originY + m.cellH);
      ctx.lineTo(x, m.originY + m.totalRows * m.cellH);
    }
    for (let r = ROW_MIN; r <= ROW_MAX + 1; r++) {
      const y = m.originY + (r - ROW_MIN + 1) * m.cellH;
      ctx.moveTo(m.originX + m.cellW, y);
      ctx.lineTo(m.originX + m.totalCols * m.cellW, y);
    }
    ctx.stroke();

    if (hoverCell) {
      const ph = cellToScreen(hoverCell.c, hoverCell.r, m);
      ctx.strokeStyle = isDark ? '#9dd2ff' : '#2563eb';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(ph.x, ph.y, m.cellW, m.cellH);
    }

    const evaluated = sim.actors.map((actor) => {
      const pos = evaluateActor(actor, currentStep);
      const scr = cellToScreen(pos.c, pos.r, m);
      return {
        actor,
        c: pos.c,
        r: pos.r,
        label: pos.label,
        cx: scr.x + m.cellW / 2,
        cy: scr.y + m.cellH / 2
      };
    });

    evaluated.forEach((item) => {
      const { actor, r, cx, cy } = item;
      if (r > ROW_MAX + 0.5) return;
      const isHovered = hoverActor && hoverActor.id === actor.id;
      const rx = Math.max(2.6, m.cellW * (actor.isProfe ? 0.54 : 0.46));
      const ry = Math.max(2.2, m.cellH * (actor.isProfe ? 0.54 : 0.46));

      ctx.save();
      ctx.fillStyle = actor.fill;
      ctx.beginPath();
      ctx.roundRect(cx - rx, cy - ry, rx * 2, ry * 2, Math.min(4, ry * 0.6));
      ctx.fill();

      ctx.strokeStyle = isHovered ? '#ffffff' : (actor.isProfe ? '#fef08a' : 'rgba(255,255,255,0.45)');
      ctx.lineWidth = isHovered ? 1.8 : (actor.isProfe ? 1.1 : 0.6);
      ctx.stroke();

      if (m.cellW >= 9.5) {
        ctx.fillStyle = actor.text;
        const fontSize = Math.max(5.8, Math.min(10, m.cellW * 0.27));
        ctx.font = `bold ${fontSize}px 'Google Sans Code', monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const shortName = actor.isProfe
          ? `P.${actor.classId}`
          : (m.cellW >= 18 ? actor.name.slice(0, 6) : actor.classId);
        ctx.fillText(shortName, cx, cy);
      }
      ctx.restore();
    });

    // Encabezados de columnas y filas
    ctx.fillStyle = headerBg;
    ctx.fillRect(m.originX, m.originY, m.totalCols * m.cellW, m.cellH);
    ctx.fillRect(m.originX, m.originY, m.cellW, m.totalRows * m.cellH);

    ctx.fillStyle = headerText;
    const hdrFont = Math.max(6, Math.min(9.5, Math.min(m.cellW * 0.42, m.cellH * 0.68)));
    ctx.font = `600 ${hdrFont}px 'Google Sans Code', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let c = COL_MIN; c <= COL_MAX; c++) {
      if (m.cellW < 10 && c % 2 !== 0 && c !== COLS.C && c !== COLS.L && c !== COLS.U && c !== COLS.AE && c !== COLS.AN) continue;
      const x = m.originX + (c - COL_MIN + 1.5) * m.cellW;
      ctx.fillText(colToLetter(c), x, m.originY + m.cellH / 2);
    }

    for (let r = ROW_MIN; r <= ROW_MAX; r++) {
      if (m.cellH < 7 && r % 2 !== 0 && r !== 5 && r !== 10 && r !== 11) continue;
      const y = m.originY + (r - ROW_MIN + 1.5) * m.cellH;
      ctx.fillText(String(r), m.originX + m.cellW / 2, y);
    }

    canvas._lastEvaluated = evaluated;
    canvas._lastMetrics = m;
  }

  ns.RENDER = {
    getGridMetrics,
    screenToCell,
    renderFrame
  };
})(window.TheaterApp);
