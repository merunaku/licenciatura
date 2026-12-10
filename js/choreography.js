/**
 * choreography.js
 * Motor matemático de rutas Manhattan y planificación estrictamente secuencial
 * por fila/alumno para garantizar cero solapamiento en pasillos, escalera AO
 * (única escalera usada), escenario y salida del teatro.
 */
window.TheaterApp = window.TheaterApp || {};

(function (ns) {
  'use strict';

  const {
    COLS,
    ROW_META,
    INITIAL_STUDENTS,
    STAGE_ORDER_NAMES,
    colToLetter
  } = ns.DATA;

  function buildPath(pts) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const prev = out[out.length - 1];
      const next = pts[i];
      if (prev.c === next.c && prev.r === next.r) continue;
      if (prev.c !== next.c && prev.r !== next.r) {
        out.push({ c: next.c, r: prev.r });
      }
      out.push(next);
    }
    return out;
  }

  function pathLength(pts) {
    let len = 0;
    for (let i = 1; i < pts.length; i++) {
      len += Math.abs(pts[i].c - pts[i - 1].c) + Math.abs(pts[i].r - pts[i - 1].r);
    }
    return len;
  }

  function samplePath(pts, dist) {
    if (dist <= 0) return { c: pts[0].c, r: pts[0].r };
    let rem = dist;
    for (let i = 1; i < pts.length; i++) {
      const seg = Math.abs(pts[i].c - pts[i - 1].c) + Math.abs(pts[i].r - pts[i - 1].r);
      if (rem <= seg) {
        const t = seg === 0 ? 0 : rem / seg;
        return {
          c: pts[i - 1].c + (pts[i].c - pts[i - 1].c) * t,
          r: pts[i - 1].r + (pts[i].r - pts[i - 1].r) * t
        };
      }
      rem -= seg;
    }
    const last = pts[pts.length - 1];
    return { c: last.c, r: last.r };
  }

  function createChoreography() {
    const actors = [];

    const profe = {
      id: 'PROFE',
      name: 'PROFE',
      isProfe: true,
      group: 0,
      fill: '#d92d20',
      text: '#ffffff',
      segments: []
    };

    const students = INITIAL_STUDENTS.map((s) => {
      const meta = ROW_META[s.group - 1];
      const stageOrderIdx = STAGE_ORDER_NAMES.indexOf(s.name);
      return {
        ...s,
        id: s.name,
        isProfe: false,
        fill: meta.fill,
        text: meta.text,
        stageOrderIdx,
        segments: []
      };
    });

    function addSeg(actor, startStep, pts, label) {
      const p = buildPath(pts);
      const len = pathLength(p);
      const endStep = startStep + len;
      actor.segments.push({ startStep, endStep, pts: p, len, label });
      return endStep;
    }

    // =========================================================================
    // ETAPA 1: Entrada secuencial por fila (cada fila espera a que termine la
    // anterior antes de moverse para evitar cualquier cruce en pasillo AE)
    // =========================================================================
    const tProfeAE10 = addSeg(
      profe,
      0,
      [{ c: COLS.AE, r: 34 }, { c: COLS.AE, r: 10 }],
      'Subiendo a AE10 para recibir las filas'
    );

    let rowEntryCursor = tProfeAE10 + 1;

    [1, 2, 3, 4].forEach((grp) => {
      // Dentro de cada fila van ordenados de arriba hacia abajo (startRow ascendente)
      // para que avancen en caravana sin adelantarse ni solaparse.
      const grpStudents = students
        .filter((s) => s.group === grp)
        .sort((a, b) => a.startRow - b.startRow);

      let maxThisRowEnd = rowEntryCursor;

      grpStudents.forEach((st, idx) => {
        const standRow = st.seat1Row - 1;
        const p = [
          { c: COLS.AE, r: st.startRow },
          { c: COLS.AE, r: standRow },
          { c: st.seat1Col, r: standRow }
        ];
        // Escalonamiento de 1.15 pasos entre alumnos consecutivos de la misma fila
        const startT = rowEntryCursor + idx * 1.15;
        const endT = addSeg(
          st,
          startT,
          p,
          `Fila ${grp} entrando hacia ${colToLetter(st.seat1Col)}${standRow}`
        );
        if (endT > maxThisRowEnd) maxThisRowEnd = endT;
      });

      // La siguiente fila espera a que toda la fila anterior llegue a su posición
      rowEntryCursor = Math.ceil(maxThisRowEnd) + 2;
    });

    const stage1End = rowEntryCursor + 2;

    // =========================================================================
    // ETAPA 2: Profe pasa a AG10 y las 4 filas se sientan simultáneamente
    // =========================================================================
    const tProfeAG10 = addSeg(profe, stage1End, [{ c: COLS.AE, r: 10 }, { c: COLS.AG, r: 10 }], 'Pasando a AG10');
    const sit1Start = tProfeAG10 + 2;
    addSeg(profe, sit1Start, [{ c: COLS.AG, r: 10 }, { c: COLS.AG, r: 11 }], 'Sentado en AG11');
    students.forEach((st) => {
      const standRow = st.seat1Row - 1;
      addSeg(
        st,
        sit1Start,
        [{ c: st.seat1Col, r: standRow }, { c: st.seat1Col, r: st.seat1Row }],
        `Sentado en ${colToLetter(st.seat1Col)}${st.seat1Row}`
      );
    });
    const stage2End = sit1Start + 10;

    // =========================================================================
    // ETAPA 3: Subida al escenario SOLO por la escalera derecha en AO (AO10->AO5),
    // esperando cada fila a que la fila anterior complete su ubicación en escena
    // =========================================================================
    const tProfeU6 = addSeg(
      profe,
      stage2End,
      [
        { c: COLS.AG, r: 11 },
        { c: COLS.AG, r: 10 },
        { c: COLS.AO, r: 10 },
        { c: COLS.AO, r: 5 },
        { c: COLS.U, r: 5 },
        { c: COLS.U, r: 6 }
      ],
      'Subiendo por escalera derecha AO10→AO5 hacia puesto U6'
    );

    let stageAscentRowCursor = tProfeU6 + 2;

    [1, 2, 3, 4].forEach((grp) => {
      const grpStudents = students
        .filter((s) => s.group === grp)
        .sort((a, b) => a.stageOrderIdx - b.stageOrderIdx);

      let maxRowAscentEnd = stageAscentRowCursor;
      let studentCursor = stageAscentRowCursor;

      grpStudents.forEach((st) => {
        const aisleRow = st.seat1Row - 1;
        // Ruta usando exclusivamente el pasillo derecho hasta AO10 y escalera AO10->AO5
        const fullStagePts = buildPath([
          { c: st.seat1Col, r: st.seat1Row },
          { c: st.seat1Col, r: aisleRow },
          { c: COLS.AE, r: aisleRow },
          { c: COLS.AE, r: 10 },
          { c: COLS.AO, r: 10 },
          { c: COLS.AO, r: 5 },
          { c: st.stageCol, r: 5 },
          { c: st.stageCol, r: st.stageRow }
        ]);

        const endT = addSeg(
          st,
          studentCursor,
          fullStagePts,
          `Subiendo por escalera AO10→AO5 hacia ${colToLetter(st.stageCol)}${st.stageRow}`
        );
        if (endT > maxRowAscentEnd) maxRowAscentEnd = endT;

        // Separación de seguridad de 4.5 celdas entre alumnos para evitar solapamiento en AO
        studentCursor += 4.5;
      });

      // La fila siguiente espera a que toda la fila anterior termine de subir y acomodarse
      stageAscentRowCursor = Math.ceil(maxRowAscentEnd) + 2;
    });

    const stage3End = stageAscentRowCursor + 4;

    // =========================================================================
    // ETAPA 4: Bajada del escenario SOLO por la escalera derecha en AO (AO5->AO10).
    // Cada fila espera a que la fila anterior termine de bajar y llegar a su
    // pasillo de butacas antes de iniciar su movimiento (cero solapamiento).
    // =========================================================================
    let stageDescentRowCursor = stage3End;

    // Bajan en orden inverso de profundidad en escenario (filas delanteras 3 y 4 primero,
    // luego filas traseras 2 y 1) para no cruzarse nunca dentro del escenario
    [3, 4, 2, 1].forEach((grp) => {
      const grpStudents = students
        .filter((s) => s.group === grp)
        // Dentro de cada fila sale primero el más cercano a AO (stageCol descendente)
        .sort((a, b) => b.stageCol - a.stageCol);

      let maxRowDescentEnd = stageDescentRowCursor;
      let studentCursor = stageDescentRowCursor;

      grpStudents.forEach((st) => {
        const standRow = st.seat2Row - 1;
        const descentPts = buildPath([
          { c: st.stageCol, r: st.stageRow },
          { c: st.stageCol, r: 5 },
          { c: COLS.AO, r: 5 },
          { c: COLS.AO, r: 10 },
          { c: COLS.AE, r: 10 },
          { c: COLS.AE, r: standRow },
          { c: st.seat2Col, r: standRow }
        ]);

        const endT = addSeg(
          st,
          studentCursor,
          descentPts,
          `Bajando por escalera AO5→AO10 hacia ${colToLetter(st.seat2Col)}${standRow}`
        );
        if (endT > maxRowDescentEnd) maxRowDescentEnd = endT;

        // Separación de 4.5 celdas para que nunca se alcancen ni solapen en AO5:AO10 ni en el pasillo
        studentCursor += 4.5;
      });

      // La fila siguiente espera a que toda la fila anterior haya bajado y liberado el recorrido
      stageDescentRowCursor = Math.ceil(maxRowDescentEnd) + 2;
    });

    // Profe baja último por la escalera derecha AO5->AO10 hacia AG10
    const tProfeReturnAG10 = addSeg(
      profe,
      stageDescentRowCursor,
      [
        { c: COLS.U, r: 6 },
        { c: COLS.U, r: 5 },
        { c: COLS.AO, r: 5 },
        { c: COLS.AO, r: 10 },
        { c: COLS.AG, r: 10 }
      ],
      'Bajando por escalera derecha AO5→AO10 hacia AG10'
    );

    const simultaneousSitStart = tProfeReturnAG10 + 3;
    addSeg(profe, simultaneousSitStart, [{ c: COLS.AG, r: 10 }, { c: COLS.AG, r: 11 }], 'Sentado en AG11');
    students.forEach((st) => {
      const standRow = st.seat2Row - 1;
      addSeg(
        st,
        simultaneousSitStart,
        [{ c: st.seat2Col, r: standRow }, { c: st.seat2Col, r: st.seat2Row }],
        `Sentado en ${colToLetter(st.seat2Col)}${st.seat2Row}`
      );
    });
    const stage4End = simultaneousSitStart + 10;

    // =========================================================================
    // ETAPA 5: Salida del teatro por AE64. Cada fila espera a que la fila
    // anterior haya salido completamente por AE64 antes de moverse.
    // =========================================================================
    const tProfeWaitExit = addSeg(
      profe,
      stage4End,
      [
        { c: COLS.AG, r: 11 },
        { c: COLS.AG, r: 10 },
        { c: COLS.AE, r: 10 }
      ],
      'Esperando en AE10 salida secuencial de las 4 filas'
    );

    let exitRowCursor = tProfeWaitExit + 2;

    [1, 2, 3, 4].forEach((grp) => {
      // Ordenados por cercanía al pasillo AE (seat2Col ascendente: AG primero, AN último)
      const grpStudents = students
        .filter((s) => s.group === grp)
        .sort((a, b) => a.seat2Col - b.seat2Col);

      let maxRowExitEnd = exitRowCursor;
      let studentCursor = exitRowCursor;

      grpStudents.forEach((st) => {
        const standRow = st.seat2Row - 1;
        const exitPts = buildPath([
          { c: st.seat2Col, r: st.seat2Row },
          { c: st.seat2Col, r: standRow },
          { c: COLS.AE, r: standRow },
          { c: COLS.AE, r: 64 }
        ]);
        const endT = addSeg(
          st,
          studentCursor,
          exitPts,
          `Fila ${grp} saliendo por pasillo AE hacia salida AE64`
        );
        if (endT > maxRowExitEnd) maxRowExitEnd = endT;

        // Separación de 2.2 celdas entre alumnos de la fila para que no se solapen al salir
        studentCursor += 2.2;
      });

      // La fila siguiente espera a que la fila anterior cruce completa la salida AE64
      exitRowCursor = Math.ceil(maxRowExitEnd) + 2;
    });

    const tProfeExitEnd = addSeg(
      profe,
      exitRowCursor,
      [
        { c: COLS.AE, r: 10 },
        { c: COLS.AE, r: 64 }
      ],
      'Saliendo del teatro por AE64'
    );

    const totalSteps = Math.ceil(tProfeExitEnd) + 6;
    actors.push(profe, ...students);

    return {
      actors,
      profe,
      students,
      milestones: {
        stage1Start: 0,
        stage1End,
        stage2Start: stage1End,
        stage2End,
        stage3Start: stage2End,
        stage3End,
        stage4Start: stage3End,
        stage4End,
        stage5Start: stage4End,
        stage5End: totalSteps,
        totalSteps
      }
    };
  }

  function evaluateActor(actor, step) {
    const segs = actor.segments;
    if (!segs.length) return { c: COLS.AE, r: 34, label: 'En espera' };
    if (step <= segs[0].startStep) {
      const p = segs[0].pts[0];
      return { c: p.c, r: p.r, label: 'En posición inicial' };
    }
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (step >= seg.startStep && step <= seg.endStep) {
        const pos = samplePath(seg.pts, step - seg.startStep);
        return { c: pos.c, r: pos.r, label: seg.label };
      }
      if (i < segs.length - 1 && step > seg.endStep && step < segs[i + 1].startStep) {
        const last = seg.pts[seg.pts.length - 1];
        return { c: last.c, r: last.r, label: seg.label };
      }
    }
    const lastSeg = segs[segs.length - 1];
    const lastPt = lastSeg.pts[lastSeg.pts.length - 1];
    return { c: lastPt.c, r: lastPt.r, label: lastSeg.label };
  }

  ns.CHOREO = {
    createChoreography,
    evaluateActor
  };
})(window.TheaterApp);
