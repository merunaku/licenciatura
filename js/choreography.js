/**
 * choreography.js
 * Motor matemático de rutas Manhattan, interpolación por pasos de cuadrícula
 * y construcción determinista de las 5 etapas coreográficas:
 * 1. Escaleras laterales en C y AO; pozo central completo (D7:AN9).
 * 2. Uso exclusivo de la escalera lateral derecha en AO (AO10 <-> AO5).
 * 3. Bajada del escenario:
 *    - Inicia desde ADASME hasta FUENTES (fila 2 del escenario): avanzan por la fila 2
 *      hacia la columna N y bajan por la columna N hasta la fila 5 (N2 -> N5 -> AO5 -> AO10).
 *    - Apenas FUENTES llega al lado del profesor (U5, junto a U6), inicia la salida
 *      la fila de GALLARDO a RIFFO en el orden exacto en el que están en el escenario
 *      (O4, P4, Q4, R4, S4, T4, U4, V4, W4, X4, Y4, Z4, AA4, AB4).
 * 4. Salida final desde los asientos: cada fila espera a que el último alumno
 *    de la fila anterior salga al pasillo AE, y nadie se solapa al bajar hacia AE64.
 */
window.TheaterApp = window.TheaterApp || {};

(function (ns) {
  'use strict';

  const {
    COLS,
    ROW_META,
    INITIAL_STUDENTS,
    STAGE_ORDER_NAMES,
    DESCENT_ORDER_NAMES,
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
      const descentOrderIdx = DESCENT_ORDER_NAMES.indexOf(s.name);
      return {
        ...s,
        id: s.name,
        isProfe: false,
        fill: meta.fill,
        text: meta.text,
        stageOrderIdx,
        descentOrderIdx,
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

    // --- ETAPA 1: Entrada desde AE34:AE63 con Profe esperando en AE10 ---
    const tProfeAE10 = addSeg(
      profe,
      0,
      [{ c: COLS.AE, r: 34 }, { c: COLS.AE, r: 10 }],
      'Subiendo a AE10 para recibir filas'
    );

    let maxStage1End = tProfeAE10;
    students.forEach((st) => {
      const standRow = st.seat1Row - 1;
      const p = [
        { c: COLS.AE, r: st.startRow },
        { c: COLS.AE, r: standRow },
        { c: st.seat1Col, r: standRow }
      ];
      const endT = addSeg(st, 0, p, `Entrando a fila ${standRow} (${colToLetter(st.seat1Col)}${standRow})`);
      if (endT > maxStage1End) maxStage1End = endT;
    });

    const stage1End = Math.ceil(maxStage1End) + 4;

    // --- ETAPA 2: Profe pasa a AG10 y las 4 filas se sientan ---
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

    // --- ETAPA 3: Subida de a uno usando EXCLUSIVAMENTE escalera derecha AO10->AO5 ---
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
      'Subiendo por escalera derecha AO10→AO5 hacia puesto central U6'
    );

    const orderedStudents = [...students].sort((a, b) => a.stageOrderIdx - b.stageOrderIdx);
    let nextReleaseStep = tProfeU6 + 2;
    let maxStage3End = tProfeU6;

    orderedStudents.forEach((st) => {
      const aisleRow = st.seat1Row - 1;
      const ptsToU5 = buildPath([
        { c: st.seat1Col, r: st.seat1Row },
        { c: st.seat1Col, r: aisleRow },
        { c: COLS.AE, r: aisleRow },
        { c: COLS.AE, r: 10 },
        { c: COLS.AO, r: 10 },
        { c: COLS.AO, r: 5 },
        { c: COLS.U, r: 5 }
      ]);
      const distToU5 = pathLength(ptsToU5);

      const fullStagePts = buildPath([
        { c: st.seat1Col, r: st.seat1Row },
        { c: st.seat1Col, r: aisleRow },
        { c: COLS.AE, r: aisleRow },
        { c: COLS.AE, r: 10 },
        { c: COLS.AO, r: 10 },
        { c: COLS.AO, r: 5 },
        { c: COLS.U, r: 5 },
        { c: st.stageCol, r: 5 },
        { c: st.stageCol, r: st.stageRow }
      ]);

      const endT = addSeg(
        st,
        nextReleaseStep,
        fullStagePts,
        `Subiendo por escalera derecha AO10→AO5 hacia ${colToLetter(st.stageCol)}${st.stageRow}`
      );
      if (endT > maxStage3End) maxStage3End = endT;

      nextReleaseStep = nextReleaseStep + distToU5;
    });

    const stage3End = Math.ceil(maxStage3End) + 8;

    // --- ETAPA 4: Bajada por escalera derecha AO5 -> AO10 ---
    // 1) ADASME hasta FUENTES (fila 2: N2..AC2) pasan por la columna N hasta la fila 5 (N2 -> N5)
    //    y luego avanzan por la fila 5 hacia la escalera AO5 -> AO10.
    // 2) Al llegar FUENTES al lado del profesor (U5, junto a U6), inicia la salida la fila de
    //    GALLARDO a RIFFO en el orden exacto en el que están en el escenario (O4 -> AB4).
    const descentOrdered = [...students].sort((a, b) => a.descentOrderIdx - b.descentOrderIdx);
    const frontWave = descentOrdered.filter((s) => s.group === 1 || s.group === 2); // ADASME .. FUENTES
    const backWave = descentOrdered.filter((s) => s.group === 3 || s.group === 4);  // GALLARDO .. RIFFO (orden escenario O4..AB4)

    let descentCursor = stage3End;
    let fuentesAtProfeTime = stage3End;
    let maxStudentsStandingEnd = stage3End;

    frontWave.forEach((st) => {
      const standRow = st.seat2Row - 1;
      // Ruta pasando por la columna N hasta la fila 5 (N2 -> N5 -> U5 -> AO5 -> AO10)
      if (st.name === 'FUENTES') {
        const ptsToProfeSide = buildPath([
          { c: st.stageCol, r: st.stageRow },
          { c: COLS.N, r: st.stageRow },
          { c: COLS.N, r: 5 },
          { c: COLS.U, r: 5 }
        ]);
        fuentesAtProfeTime = descentCursor + pathLength(ptsToProfeSide);
      }

      const descentPts = buildPath([
        { c: st.stageCol, r: st.stageRow },
        { c: COLS.N, r: st.stageRow },
        { c: COLS.N, r: 5 },
        { c: COLS.AO, r: 5 },
        { c: COLS.AO, r: 10 },
        { c: COLS.AE, r: 10 },
        { c: COLS.AE, r: standRow },
        { c: st.seat2Col, r: standRow }
      ]);
      const endT = addSeg(
        st,
        descentCursor,
        descentPts,
        `Bajando por columna N→fila 5 y escalera AO5→AO10 hacia ${colToLetter(st.seat2Col)}${standRow}`
      );
      if (endT > maxStudentsStandingEnd) maxStudentsStandingEnd = endT;
      descentCursor += 2.2;
    });

    // Al llegar FUENTES al lado del profesor (U5), inicia la salida de GALLARDO a RIFFO
    // en el orden en que están en el escenario (O4, P4, ..., AB4).
    let backWaveCursor = Math.max(descentCursor, fuentesAtProfeTime);

    backWave.forEach((st) => {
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
        backWaveCursor,
        descentPts,
        `Bajando desde ${colToLetter(st.stageCol)}4 por escalera AO5→AO10 hacia ${colToLetter(st.seat2Col)}${standRow}`
      );
      if (endT > maxStudentsStandingEnd) maxStudentsStandingEnd = endT;
      backWaveCursor += 2.2;
    });

    // Profe baja también por la escalera derecha AO5 -> AO10 hacia AG10
    const tProfeReturnAG10 = addSeg(
      profe,
      maxStudentsStandingEnd + 2,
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

    // --- ETAPA 5: Salida desde los asientos hacia AE64 sin solapamiento ---
    // Cada fila espera a que el último alumno de la fila anterior salga al pasillo AE.
    const tProfeWaitExit = addSeg(
      profe,
      stage4End,
      [
        { c: COLS.AG, r: 11 },
        { c: COLS.AG, r: 10 },
        { c: COLS.AE, r: 10 }
      ],
      'Esperando en AE10 salida ordenada de las 4 filas'
    );

    let prevRowLastOutToAisleTime = tProfeWaitExit + 1;
    let maxStudentExitEnd = tProfeWaitExit;

    [1, 2, 3, 4].forEach((grp) => {
      const grpStudents = students
        .filter((s) => s.group === grp)
        .sort((a, b) => a.seat2Col - b.seat2Col);

      let rowStartBase = prevRowLastOutToAisleTime + 1.5;
      let prevStartInRow = -Infinity;
      let lastAEEntryInThisRow = rowStartBase;

      grpStudents.forEach((st) => {
        const standRow = st.seat2Row - 1;
        const distToAE = 1 + (st.seat2Col - COLS.AE);
        const startT = Math.max(rowStartBase, prevStartInRow + 1.5);
        const aeJunctionTime = startT + distToAE;

        prevStartInRow = startT;
        if (aeJunctionTime > lastAEEntryInThisRow) {
          lastAEEntryInThisRow = aeJunctionTime;
        }

        const exitPts = buildPath([
          { c: st.seat2Col, r: st.seat2Row },
          { c: st.seat2Col, r: standRow },
          { c: COLS.AE, r: standRow },
          { c: COLS.AE, r: 64 }
        ]);
        const endT = addSeg(st, startT, exitPts, 'Saliendo en fila india por pasillo AE hacia salida AE64');
        if (endT > maxStudentExitEnd) maxStudentExitEnd = endT;
      });

      prevRowLastOutToAisleTime = lastAEEntryInThisRow;
    });

    const tProfeExitEnd = addSeg(
      profe,
      maxStudentExitEnd + 1,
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
