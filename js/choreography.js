/**
 * choreography.js
 * Motor coreográfico maestro:
 * - Fila 11 (nueva fila agregada después de la 10) funciona exclusivamente como pasillo de tránsito
 *   transversal frontal (la fila 10 queda libre sin tránsito; todo el flujo horizontal circula por fila 11).
 * - Cuando baja la fila 3 (segunda línea del escenario), baja primero el alumno más alejado de la escalera
 *   y sigue inmediatamente al último alumno que pasa por su lado de la fila 1 (línea superior del escenario).
 * - La mecánica del 4°D permanece completamente intacta.
 */
window.TheaterApp = window.TheaterApp || {};

(function (ns) {
  'use strict';

  const {
    COLS,
    ROW_MAX,
    CLASS_PALETTES,
    CLASSES_CONFIG,
    STAGE_ORDER_4D,
    DESCENT_ORDER_4D,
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

  function addSeg(actor, startStep, pts, label) {
    const p = buildPath(pts);
    const len = pathLength(p);
    const endStep = startStep + len;
    actor.segments.push({ startStep, endStep, pts: p, len, label });
    return endStep;
  }

  function createChoreography() {
    const allActors = [];
    const classBundles = [];

    CLASSES_CONFIG.forEach((cls) => {
      const pal = CLASS_PALETTES[cls.id];
      const profe = {
        id: `PROFE_${cls.id}`,
        name: cls.id === '4D' ? 'PROFE' : `PROFE ${cls.label}`,
        classId: cls.id,
        classLabel: cls.label,
        side: cls.side,
        isProfe: true,
        group: 0,
        fill: pal.profeFill,
        text: '#ffffff',
        segments: []
      };

      const students = cls.students.map((s) => ({
        ...s,
        id: `${cls.id}_${s.name}`,
        classId: cls.id,
        classLabel: cls.label,
        side: cls.side,
        isProfe: false,
        fill: pal.rows[s.group - 1],
        text: '#ffffff',
        segments: []
      }));

      allActors.push(profe, ...students);
      classBundles.push({ cls, profe, students });
    });

    // =========================================================================
    // FASE 1: ENTRADA SIMULTÁNEA DE LOS 6 CURSOS Y UBICACIÓN EN PLATEA
    // =========================================================================
    let globalMaxAllStudentsAtRowEnd = 0;

    classBundles.forEach(({ cls, profe, students }) => {
      const aisleCol = cls.aisleCol;
      const waitAisleRow = cls.profeSeatRow - 1; // Fila 11 (pasillo exclusivo de tránsito) para 4°A y 4°D

      const tProfeWait = addSeg(
        profe,
        0,
        [
          { c: aisleCol, r: cls.entryStartRow },
          { c: aisleCol, r: waitAisleRow }
        ],
        `${cls.label}: Docente guiando entrada por pasillo ${colToLetter(aisleCol)}`
      );

      if (tProfeWait > globalMaxAllStudentsAtRowEnd) {
        globalMaxAllStudentsAtRowEnd = tProfeWait;
      }

      students.forEach((st) => {
        const standRow = st.seat1Row - 1;
        const endT = addSeg(
          st,
          0,
          [
            { c: aisleCol, r: st.startRow },
            { c: aisleCol, r: standRow },
            { c: st.seat1Col, r: standRow }
          ],
          `${cls.label} · Fila ${st.group}: En posición frente a ${colToLetter(st.seat1Col)}${st.seat1Row}`
        );
        if (endT > globalMaxAllStudentsAtRowEnd) {
          globalMaxAllStudentsAtRowEnd = endT;
        }
      });
    });

    let maxAllProfesBeforeSeat = 0;
    const profePassStart = Math.ceil(globalMaxAllStudentsAtRowEnd) + 1;

    classBundles.forEach(({ cls, profe }) => {
      const aisleCol = cls.aisleCol;
      const waitAisleRow = cls.profeSeatRow - 1;
      const tProfeBeforeSeat = addSeg(
        profe,
        profePassStart,
        [
          { c: aisleCol, r: waitAisleRow },
          { c: cls.profeSeatCol, r: waitAisleRow }
        ],
        `${cls.label}: Docente pasando a ${colToLetter(cls.profeSeatCol)}${waitAisleRow}`
      );
      if (tProfeBeforeSeat > maxAllProfesBeforeSeat) {
        maxAllProfesBeforeSeat = tProfeBeforeSeat;
      }
    });

    const globalSimultaneousSitTime = maxAllProfesBeforeSeat + 2;

    classBundles.forEach(({ cls, profe, students }) => {
      const waitAisleRow = cls.profeSeatRow - 1;
      addSeg(
        profe,
        globalSimultaneousSitTime,
        [
          { c: cls.profeSeatCol, r: waitAisleRow },
          { c: cls.profeSeatCol, r: cls.profeSeatRow }
        ],
        `${cls.label}: Docente sentado en ${colToLetter(cls.profeSeatCol)}${cls.profeSeatRow}`
      );

      students.forEach((st) => {
        const standRow = st.seat1Row - 1;
        addSeg(
          st,
          globalSimultaneousSitTime,
          [
            { c: st.seat1Col, r: standRow },
            { c: st.seat1Col, r: st.seat1Row }
          ],
          `${cls.label} · Fila ${st.group}: Sentado en ${colToLetter(st.seat1Col)}${st.seat1Row}`
        );
      });
    });

    const phase1End = globalSimultaneousSitTime + 8;

    // =========================================================================
    // FASE 2: SUBIDA AL ESCENARIO Y REGRESO POR CURSO (4°A → 4°B → 4°C → 4°D → 4°E → 4°F)
    // =========================================================================
    let stageCursor = phase1End;
    const classStageWindows = {};

    classBundles.forEach(({ cls, profe, students }) => {
      const clsStart = stageCursor;

      // 4°D: Mecánica original completamente intacta
      if (cls.id === '4D') {
        const tProfeU6 = addSeg(
          profe,
          clsStart,
          [
            { c: COLS.AG, r: 12 },
            { c: COLS.AG, r: 11 },
            { c: COLS.AN, r: 11 },
            { c: COLS.AN, r: 5 },
            { c: COLS.U, r: 5 },
            { c: COLS.U, r: 6 }
          ],
          '4°D: Profe subiendo por escalera derecha AN11→AN5 hacia U6'
        );

        const orderedStudents = [...students].sort(
          (a, b) => STAGE_ORDER_4D.indexOf(a.name) - STAGE_ORDER_4D.indexOf(b.name)
        );
        let nextReleaseStep = tProfeU6 + 2;
        let maxStage3End = tProfeU6;

        orderedStudents.forEach((st) => {
          const aisleRow = st.seat1Row - 1;
          const baseWaypoints = st.group === 1
            ? [
                { c: st.seat1Col, r: st.seat1Row },
                { c: st.seat1Col, r: 11 },
                { c: COLS.AN, r: 11 },
                { c: COLS.AN, r: 5 },
                { c: COLS.U, r: 5 }
              ]
            : [
                { c: st.seat1Col, r: st.seat1Row },
                { c: st.seat1Col, r: aisleRow },
                { c: COLS.AE, r: aisleRow },
                { c: COLS.AE, r: 11 },
                { c: COLS.AN, r: 11 },
                { c: COLS.AN, r: 5 },
                { c: COLS.U, r: 5 }
              ];

          const ptsToU5 = buildPath(baseWaypoints);
          const distToU5 = pathLength(ptsToU5);

          const fullStagePts = buildPath([
            ...baseWaypoints,
            { c: st.stageCol, r: 5 },
            { c: st.stageCol, r: st.stageRow }
          ]);

          const endT = addSeg(
            st,
            nextReleaseStep,
            fullStagePts,
            `4°D · ${st.name}: Subiendo por escalera derecha AN11→AN5 hacia ${colToLetter(st.stageCol)}${st.stageRow}`
          );
          if (endT > maxStage3End) maxStage3End = endT;
          nextReleaseStep = nextReleaseStep + distToU5;
        });

        const stage3End = Math.ceil(maxStage3End) + 8;

        const descentOrdered = [...students].sort(
          (a, b) => DESCENT_ORDER_4D.indexOf(a.name) - DESCENT_ORDER_4D.indexOf(b.name)
        );
        const frontWave = descentOrdered.filter((s) => s.group === 1 || s.group === 2);
        const backWave = descentOrdered.filter((s) => s.group === 3 || s.group === 4);

        let descentCursor = stage3End;
        let fuentesAtProfeTime = stage3End;
        let maxStudentsStandingEnd = stage3End;

        frontWave.forEach((st) => {
          const standRow = st.seat2Row - 1;
          if (st.name === 'FUENTES') {
            const ptsToProfeSide = buildPath([
              { c: st.stageCol, r: st.stageRow },
              { c: COLS.N, r: st.stageRow },
              { c: COLS.N, r: 5 },
              { c: COLS.U, r: 5 }
            ]);
            fuentesAtProfeTime = descentCursor + pathLength(ptsToProfeSide);
          }

          const descentPts = st.group === 1
            ? buildPath([
                { c: st.stageCol, r: st.stageRow },
                { c: COLS.N, r: st.stageRow },
                { c: COLS.N, r: 5 },
                { c: COLS.AN, r: 5 },
                { c: COLS.AN, r: 11 },
                { c: st.seat2Col, r: 11 }
              ])
            : buildPath([
                { c: st.stageCol, r: st.stageRow },
                { c: COLS.N, r: st.stageRow },
                { c: COLS.N, r: 5 },
                { c: COLS.AN, r: 5 },
                { c: COLS.AN, r: 11 },
                { c: COLS.AE, r: 11 },
                { c: COLS.AE, r: standRow },
                { c: st.seat2Col, r: standRow }
              ]);

          const endT = addSeg(
            st,
            descentCursor,
            descentPts,
            `4°D · ${st.name}: Bajando por columna N→fila 5 y escalera AN5→AN11 hacia ${colToLetter(st.seat2Col)}${standRow}`
          );
          if (endT > maxStudentsStandingEnd) maxStudentsStandingEnd = endT;
          descentCursor += 2.2;
        });

        let backWaveCursor = Math.max(descentCursor, fuentesAtProfeTime);

        backWave.forEach((st) => {
          const standRow = st.seat2Row - 1;
          const descentPts = buildPath([
            { c: st.stageCol, r: st.stageRow },
            { c: st.stageCol, r: 5 },
            { c: COLS.AN, r: 5 },
            { c: COLS.AN, r: 11 },
            { c: COLS.AE, r: 11 },
            { c: COLS.AE, r: standRow },
            { c: st.seat2Col, r: standRow }
          ]);
          const endT = addSeg(
            st,
            backWaveCursor,
            descentPts,
            `4°D · ${st.name}: Bajando desde ${colToLetter(st.stageCol)}4 por escalera AN5→AN11 hacia ${colToLetter(st.seat2Col)}${standRow}`
          );
          if (endT > maxStudentsStandingEnd) maxStudentsStandingEnd = endT;
          backWaveCursor += 2.2;
        });

        const tProfeReturnAG11 = addSeg(
          profe,
          maxStudentsStandingEnd + 2,
          [
            { c: COLS.U, r: 6 },
            { c: COLS.U, r: 5 },
            { c: COLS.AN, r: 5 },
            { c: COLS.AN, r: 11 },
            { c: COLS.AG, r: 11 }
          ],
          '4°D: Profe bajando por escalera derecha AN5→AN11 hacia AG11'
        );

        const simultaneousSitStart = tProfeReturnAG11 + 3;
        addSeg(profe, simultaneousSitStart, [{ c: COLS.AG, r: 11 }, { c: COLS.AG, r: 12 }], '4°D: Profe sentado en AG12');
        students.forEach((st) => {
          const standRow = st.seat2Row - 1;
          addSeg(
            st,
            simultaneousSitStart,
            [{ c: st.seat2Col, r: standRow }, { c: st.seat2Col, r: st.seat2Row }],
            `4°D · ${st.name}: Sentado en ${colToLetter(st.seat2Col)}${st.seat2Row}`
          );
        });

        const clsEnd = simultaneousSitStart + 8;
        classStageWindows[cls.id] = { start: clsStart, end: clsEnd };
        stageCursor = clsEnd + 4;
        return;
      }

      // 4°A, 4°B, 4°C, 4°E, 4°F:
      const isLeft = cls.side === 'left';
      const aisleCol = cls.aisleCol;
      const stairCol = cls.stairCol;
      const profeRow = cls.profeSeatRow;
      const profeAisleRow = profeRow - 1;

      const tProfeU6 = addSeg(
        profe,
        clsStart,
        [
          { c: cls.profeSeatCol, r: profeRow },
          { c: cls.profeSeatCol, r: profeAisleRow },
          { c: aisleCol, r: profeAisleRow },
          { c: aisleCol, r: 11 },
          { c: stairCol, r: 11 },
          { c: stairCol, r: 5 },
          { c: COLS.U, r: 5 },
          { c: COLS.U, r: 6 }
        ],
        `${cls.label}: Docente por pasillo ${colToLetter(aisleCol)} y pasillo transversal 11 hacia U6`
      );

      const ascStudents = [...students].sort((a, b) => {
        if (a.group !== b.group) return a.group - b.group;
        return isLeft ? (b.seat1Col - a.seat1Col) : (a.seat1Col - b.seat1Col);
      });

      let nextReleaseStep = tProfeU6 + 2;
      let maxAscEnd = tProfeU6;

      ascStudents.forEach((st) => {
        const standRow = st.seat1Row - 1;
        const baseWaypoints = [
          { c: st.seat1Col, r: st.seat1Row },
          { c: st.seat1Col, r: standRow },
          { c: aisleCol, r: standRow },
          { c: aisleCol, r: 11 },
          { c: stairCol, r: 11 },
          { c: stairCol, r: 5 },
          { c: COLS.U, r: 5 }
        ];

        const ptsToU5 = buildPath(baseWaypoints);
        const distToU5 = pathLength(ptsToU5);

        const fullAscPts = buildPath([
          ...baseWaypoints,
          { c: st.stageCol, r: 5 },
          { c: st.stageCol, r: st.stageRow }
        ]);

        const endT = addSeg(
          st,
          nextReleaseStep,
          fullAscPts,
          `${cls.label} · ${st.name}: Por pasillo ${colToLetter(aisleCol)}, pasillo 11 y escalera ${colToLetter(stairCol)} hacia ${colToLetter(st.stageCol)}${st.stageRow}`
        );
        if (endT > maxAscEnd) maxAscEnd = endT;
        nextReleaseStep = nextReleaseStep + distToU5;
      });

      const stageReadyEnd = Math.ceil(maxAscEnd) + 8;

      // Descenso ordenado:
      // 1) TopWave (fila superior del escenario, stageLine === 1):
      //    Baja primero desde el extremo más alejado de la escalera dando la vuelta por outerLoopCol -> fila 5 -> escalera.
      // 2) BottomWave (fila inferior del escenario / fila 3, stageLine === 2):
      //    Baja PRIMERO el alumno más alejado de la escalera (mismo orden que TopWave) y se incorpora
      //    justo detrás del último alumno de TopWave cuando este pasa por su lado (fila 5) hacia la escalera.
      const topWave = students
        .filter((s) => s.stageLine === 1)
        .sort((a, b) => isLeft ? (b.stageCol - a.stageCol) : (a.stageCol - b.stageCol));

      const bottomWave = students
        .filter((s) => s.stageLine === 2)
        .sort((a, b) => isLeft ? (b.stageCol - a.stageCol) : (a.stageCol - b.stageCol));

      const allStageCols = students.map((s) => s.stageCol);
      const outerLoopCol = isLeft
        ? Math.max(...allStageCols) + 1
        : Math.min(...allStageCols) - 1;

      let descentCursor = stageReadyEnd;
      let lastTopPassOverFirstBottomTime = stageReadyEnd;
      let maxStudentsStandingEnd = stageReadyEnd;

      const firstBottomStudent = bottomWave[0];

      topWave.forEach((st, idx) => {
        const standRow = st.seat2Row - 1;

        // Momento exacto en que el último alumno de la fila superior pasa por fila 5
        // a la altura de la columna del primer alumno (más alejado) de la fila 3/inferior
        if (idx === topWave.length - 1 && firstBottomStudent) {
          const ptsToFirstBottomCol = buildPath([
            { c: st.stageCol, r: st.stageRow },
            { c: outerLoopCol, r: st.stageRow },
            { c: outerLoopCol, r: 5 },
            { c: firstBottomStudent.stageCol, r: 5 }
          ]);
          // Sale inmediatamente detrás del último de la fila 1 (+2.2 pasos de separación)
          lastTopPassOverFirstBottomTime = descentCursor + pathLength(ptsToFirstBottomCol) + 1.2;
        }

        const descentPts = buildPath([
          { c: st.stageCol, r: st.stageRow },
          { c: outerLoopCol, r: st.stageRow },
          { c: outerLoopCol, r: 5 },
          { c: stairCol, r: 5 },
          { c: stairCol, r: 11 },
          { c: aisleCol, r: 11 },
          { c: aisleCol, r: standRow },
          { c: st.seat2Col, r: standRow }
        ]);

        const endT = addSeg(
          st,
          descentCursor,
          descentPts,
          `${cls.label} · ${st.name}: Vuelta por ${colToLetter(outerLoopCol)}→fila 5, escalera ${colToLetter(stairCol)} y pasillo 11 hacia ${colToLetter(st.seat2Col)}${standRow}`
        );
        if (endT > maxStudentsStandingEnd) maxStudentsStandingEnd = endT;
        descentCursor += 2.4;
      });

      // El primer alumno de la fila 3 (más alejado de la escalera) baja en fila 5 siguiendo al último de la fila 1
      let bottomWaveCursor = lastTopPassOverFirstBottomTime;

      bottomWave.forEach((st, idx) => {
        const standRow = st.seat2Row - 1;
        const descentPts = buildPath([
          { c: st.stageCol, r: st.stageRow },
          { c: st.stageCol, r: 5 },
          { c: stairCol, r: 5 },
          { c: stairCol, r: 11 },
          { c: aisleCol, r: 11 },
          { c: aisleCol, r: standRow },
          { c: st.seat2Col, r: standRow }
        ]);

        const endT = addSeg(
          st,
          bottomWaveCursor,
          descentPts,
          `${cls.label} · ${st.name}: Bajando desde ${colToLetter(st.stageCol)}4 siguiendo fila 1 hacia ${colToLetter(st.seat2Col)}${standRow}`
        );
        if (endT > maxStudentsStandingEnd) maxStudentsStandingEnd = endT;

        // El siguiente en bottomWave está 1 columna más cerca de la escalera;
        // como el anterior avanza 1 columna por paso hacia la escalera, esperar 3.4 pasos mantiene 2.4 celdas libres entre ellos.
        if (idx < bottomWave.length - 1) {
          const colStepDiff = Math.abs(bottomWave[idx + 1].stageCol - st.stageCol);
          bottomWaveCursor += colStepDiff + 2.4;
        }
      });

      const tProfeReturn = addSeg(
        profe,
        maxStudentsStandingEnd + 2,
        [
          { c: COLS.U, r: 6 },
          { c: COLS.U, r: 5 },
          { c: stairCol, r: 5 },
          { c: stairCol, r: 11 },
          { c: aisleCol, r: 11 },
          { c: aisleCol, r: profeAisleRow },
          { c: cls.profeSeatCol, r: profeAisleRow }
        ],
        `${cls.label}: Docente regresando por escalera ${colToLetter(stairCol)} y pasillo 11 a ${colToLetter(cls.profeSeatCol)}${profeAisleRow}`
      );

      const reSitStart = tProfeReturn + 3;
      addSeg(
        profe,
        reSitStart,
        [
          { c: cls.profeSeatCol, r: profeAisleRow },
          { c: cls.profeSeatCol, r: cls.profeSeatRow }
        ],
        `${cls.label}: Docente sentado en ${colToLetter(cls.profeSeatCol)}${cls.profeSeatRow}`
      );

      students.forEach((st) => {
        const standRow = st.seat2Row - 1;
        addSeg(
          st,
          reSitStart,
          [
            { c: st.seat2Col, r: standRow },
            { c: st.seat2Col, r: st.seat2Row }
          ],
          `${cls.label} · ${st.name}: Sentado en ${colToLetter(st.seat2Col)}${st.seat2Row}`
        );
      });

      const clsEnd = reSitStart + 8;
      classStageWindows[cls.id] = { start: clsStart, end: clsEnd };
      stageCursor = clsEnd + 4;
    });

    const phase2End = stageCursor;

    // =========================================================================
    // FASE 3: SALIDA ORDENADA DE LOS 6 CURSOS TRAS REGRESO DE 4°F
    // =========================================================================
    const leftExitOrder = ['4C', '4B', '4A'];
    const rightExitOrder = ['4F', '4E', '4D'];
    let maxPhase3End = phase2End;

    [leftExitOrder, rightExitOrder].forEach((sideOrder) => {
      let sideAisleCursor = phase2End + 2;

      sideOrder.forEach((clsId) => {
        const bundle = classBundles.find((b) => b.cls.id === clsId);
        const { cls, profe, students } = bundle;
        const isLeft = cls.side === 'left';
        const aisleCol = cls.aisleCol;

        const descGroups = [...new Set(students.map((s) => s.group))].sort((a, b) => b - a);

        descGroups.forEach((grp) => {
          const grpStudents = students
            .filter((s) => s.group === grp)
            .sort((a, b) => isLeft ? (b.seat2Col - a.seat2Col) : (a.seat2Col - b.seat2Col));

          let rowBase = sideAisleCursor;
          let prevStart = -Infinity;
          let lastJunction = rowBase;

          grpStudents.forEach((st) => {
            const standRow = st.seat2Row - 1;
            const distToAisle = 1 + Math.abs(st.seat2Col - aisleCol);
            const startT = Math.max(rowBase, prevStart + 1.5);
            prevStart = startT;

            const junctionT = startT + distToAisle;
            if (junctionT > lastJunction) lastJunction = junctionT;

            const endT = addSeg(
              st,
              startT,
              [
                { c: st.seat2Col, r: st.seat2Row },
                { c: st.seat2Col, r: standRow },
                { c: aisleCol, r: standRow },
                { c: aisleCol, r: ROW_MAX + 2 }
              ],
              `${cls.label} · ${st.name}: Saliendo por pasillo designado ${colToLetter(aisleCol)}`
            );
            if (endT > maxPhase3End) maxPhase3End = endT;
          });

          sideAisleCursor = lastJunction + 1.5;
        });

        const profeStandRow = cls.profeSeatRow - 1;
        const profeExitEnd = addSeg(
          profe,
          sideAisleCursor + 1,
          [
            { c: cls.profeSeatCol, r: cls.profeSeatRow },
            { c: cls.profeSeatCol, r: profeStandRow },
            { c: aisleCol, r: profeStandRow },
            { c: aisleCol, r: ROW_MAX + 2 }
          ],
          `${cls.label}: Docente cerrando salida por pasillo designado ${colToLetter(aisleCol)}`
        );
        if (profeExitEnd > maxPhase3End) maxPhase3End = profeExitEnd;
        sideAisleCursor += 4;
      });
    });

    const totalSteps = Math.ceil(maxPhase3End) + 6;

    return {
      actors: allActors,
      milestones: {
        phase1Start: 0,
        phase1End,
        classStageWindows,
        phase2Start: phase1End,
        phase2End,
        phase3Start: phase2End,
        phase3End: totalSteps,
        totalSteps
      }
    };
  }

  function evaluateActor(actor, step) {
    const segs = actor.segments;
    if (!segs.length) return { c: COLS.AE, r: 40, label: 'En espera' };
    if (step <= segs[0].startStep) {
      const p = segs[0].pts[0];
      return { c: p.c, r: p.r, label: 'En acceso de entrada' };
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
