/**
 * data.js
 * Configuración de cuadrícula (B-AN x 1-84, sin columna AO).
 * - Se agrega una fila adicional después de la fila 10 (Fila 11: C11:AN11) que se ocupa EXCLUSIVAMENTE
 *   como pasillo de tránsito transversal frontal (ni la fila 10 ni la 11 tienen butacas; todo el tránsito
 *   transversal de subida y bajada entre pasillos L/AE y escaleras C/AN circula por la fila 11).
 * - Las filas de platea comienzan en la fila 12 (4°A y 4°D), desplazadas +1 fila respecto al esquema previo.
 * - La mecánica del 4°D permanece completamente intacta (orden de subida, posiciones en escenario,
 *   descenso en dos oleadas y reubicación final).
 */
window.TheaterApp = window.TheaterApp || {};

(function (ns) {
  'use strict';

  const COL_MIN = 2;  // B
  const COL_MAX = 40; // AN (Columna AO eliminada completamente)
  const ROW_MIN = 1;
  const ROW_MAX = 84;
  const BASE_CELLS_PER_SEC = 18;

  function colToLetter(c) {
    let n = c;
    let s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function letterToCol(str) {
    let res = 0;
    for (let i = 0; i < str.length; i++) {
      res = res * 26 + (str.charCodeAt(i) - 64);
    }
    return res;
  }

  const COLS = {
    C:  letterToCol('C'),  // 3  (Escalera lateral izquierda / Borde izq platea)
    D:  letterToCol('D'),  // 4  (Borde izq pozo central)
    J:  letterToCol('J'),  // 10 (Primer asiento junto a pasillo L en sector izquierdo)
    K:  letterToCol('K'),  // 11
    L:  letterToCol('L'),  // 12 (Pasillo central izquierdo designado)
    N:  letterToCol('N'),  // 14
    O:  letterToCol('O'),  // 15
    U:  letterToCol('U'),  // 21 (Puesto central Docente U6)
    V:  letterToCol('V'),  // 22
    AB: letterToCol('AB'), // 28
    AC: letterToCol('AC'), // 29
    AE: letterToCol('AE'), // 31 (Pasillo central derecho designado)
    AG: letterToCol('AG'), // 33 (Primer asiento junto a pasillo AE en sector derecho)
    AH: letterToCol('AH'), // 34
    AL: letterToCol('AL'), // 38
    AM: letterToCol('AM'), // 39
    AN: letterToCol('AN')  // 40 (Escalera lateral derecha / Borde der platea)
  };

  const CLASS_PALETTES = {
    '4A': {
      label: '4°A',
      side: 'left',
      profeFill: '#7f1d1d',
      rows: ['#dc2626', '#ef4444', '#f87171', '#b91c1c', '#991b1b']
    },
    '4B': {
      label: '4°B',
      side: 'left',
      profeFill: '#78350f',
      rows: ['#d97706', '#f59e0b', '#fbbf24', '#b45309', '#92400e']
    },
    '4C': {
      label: '4°C',
      side: 'left',
      profeFill: '#064e3b',
      rows: ['#059669', '#10b981', '#34d399', '#047857', '#065f46']
    },
    '4D': {
      label: '4°D',
      side: 'right',
      profeFill: '#d92d20',
      rows: ['#2563eb', '#059669', '#d97706', '#9333ea', '#1e40af']
    },
    '4E': {
      label: '4°E',
      side: 'right',
      profeFill: '#4c1d95',
      rows: ['#7c3aed', '#8b5cf6', '#a78bfa', '#6d28d9', '#5b21b6']
    },
    '4F': {
      label: '4°F',
      side: 'right',
      profeFill: '#831843',
      rows: ['#db2777', '#ec4899', '#f472b6', '#be185d', '#9d174d']
    }
  };

  // =========================================================================
  // 4°D: NÓMINA Y MECÁNICA ORIGINAL INTACTA (FILA 11 COMO PASILLO EXCLUSIVO)
  // =========================================================================
  const STUDENTS_4D_RAW = [
    // Fila 1 (AE36:AE42 -> asientos en fila 12; frente a fila 12 está el pasillo exclusivo fila 11)
    { name: 'BRAVO',     group: 1, startRow: 36, stageCol: letterToCol('T'),  stageRow: 2, seat1Col: COLS.AN,     seat1Row: 12, seat2Col: COLS.AH,     seat2Row: 12 },
    { name: 'BARRERA',   group: 1, startRow: 37, stageCol: letterToCol('S'),  stageRow: 2, seat1Col: COLS.AN - 1, seat1Row: 12, seat2Col: COLS.AH + 1, seat2Row: 12 },
    { name: 'BALANTA',   group: 1, startRow: 38, stageCol: letterToCol('R'),  stageRow: 2, seat1Col: COLS.AN - 2, seat1Row: 12, seat2Col: COLS.AH + 2, seat2Row: 12 },
    { name: 'ARCE',      group: 1, startRow: 39, stageCol: letterToCol('Q'),  stageRow: 2, seat1Col: COLS.AN - 3, seat1Row: 12, seat2Col: COLS.AH + 3, seat2Row: 12 },
    { name: 'ALDEA',     group: 1, startRow: 40, stageCol: letterToCol('P'),  stageRow: 2, seat1Col: COLS.AN - 4, seat1Row: 12, seat2Col: COLS.AH + 4, seat2Row: 12 },
    { name: 'AEDO',      group: 1, startRow: 41, stageCol: letterToCol('O'),  stageRow: 2, seat1Col: COLS.AN - 5, seat1Row: 12, seat2Col: COLS.AH + 5, seat2Row: 12 },
    { name: 'ADASME',    group: 1, startRow: 42, stageCol: COLS.N,            stageRow: 2, seat1Col: COLS.AH,     seat1Row: 12, seat2Col: COLS.AN,     seat2Row: 12 },

    // Fila 2 (AE43:AE50 -> asientos en fila 14)
    { name: 'FUENTES',   group: 2, startRow: 43, stageCol: COLS.AC,           stageRow: 2, seat1Col: COLS.AN,     seat1Row: 14, seat2Col: COLS.AG,     seat2Row: 14 },
    { name: 'FERNANDEZ', group: 2, startRow: 44, stageCol: letterToCol('AB'), stageRow: 2, seat1Col: COLS.AN - 1, seat1Row: 14, seat2Col: COLS.AG + 1, seat2Row: 14 },
    { name: 'ESTRADA',   group: 2, startRow: 45, stageCol: letterToCol('AA'), stageRow: 2, seat1Col: COLS.AN - 2, seat1Row: 14, seat2Col: COLS.AG + 2, seat2Row: 14 },
    { name: 'CORTES',    group: 2, startRow: 46, stageCol: letterToCol('Z'),  stageRow: 2, seat1Col: COLS.AN - 3, seat1Row: 14, seat2Col: COLS.AG + 3, seat2Row: 14 },
    { name: 'CORTÉS',    group: 2, startRow: 47, stageCol: letterToCol('Y'),  stageRow: 2, seat1Col: COLS.AN - 4, seat1Row: 14, seat2Col: COLS.AG + 4, seat2Row: 14 },
    { name: 'CIFUENTES', group: 2, startRow: 48, stageCol: letterToCol('X'),  stageRow: 2, seat1Col: COLS.AN - 5, seat1Row: 14, seat2Col: COLS.AG + 5, seat2Row: 14 },
    { name: 'CERNA',     group: 2, startRow: 49, stageCol: letterToCol('W'),  stageRow: 2, seat1Col: COLS.AN - 6, seat1Row: 14, seat2Col: COLS.AG + 6, seat2Row: 14 },
    { name: 'CARRIZO',   group: 2, startRow: 50, stageCol: COLS.V,            stageRow: 2, seat1Col: COLS.AG,     seat1Row: 14, seat2Col: COLS.AN,     seat2Row: 14 },

    // Fila 3 (AE51:AE58 -> asientos en fila 16)
    { name: 'PONCE',     group: 3, startRow: 51, stageCol: letterToCol('V'),  stageRow: 4, seat1Col: COLS.AN,     seat1Row: 16, seat2Col: COLS.AG,     seat2Row: 16 },
    { name: 'PINTO',     group: 3, startRow: 52, stageCol: letterToCol('U'),  stageRow: 4, seat1Col: COLS.AN - 1, seat1Row: 16, seat2Col: COLS.AG + 1, seat2Row: 16 },
    { name: 'MOYA',      group: 3, startRow: 53, stageCol: letterToCol('T'),  stageRow: 4, seat1Col: COLS.AN - 2, seat1Row: 16, seat2Col: COLS.AG + 2, seat2Row: 16 },
    { name: 'MIRANDA',   group: 3, startRow: 54, stageCol: letterToCol('S'),  stageRow: 4, seat1Col: COLS.AN - 3, seat1Row: 16, seat2Col: COLS.AG + 3, seat2Row: 16 },
    { name: 'MARTINEZ',  group: 3, startRow: 55, stageCol: letterToCol('R'),  stageRow: 4, seat1Col: COLS.AN - 4, seat1Row: 16, seat2Col: COLS.AG + 4, seat2Row: 16 },
    { name: 'LIZAMA',    group: 3, startRow: 56, stageCol: letterToCol('Q'),  stageRow: 4, seat1Col: COLS.AN - 5, seat1Row: 16, seat2Col: COLS.AG + 5, seat2Row: 16 },
    { name: 'GONZALEZ',  group: 3, startRow: 57, stageCol: letterToCol('P'),  stageRow: 4, seat1Col: COLS.AN - 6, seat1Row: 16, seat2Col: COLS.AG + 6, seat2Row: 16 },
    { name: 'GALLARDO',  group: 3, startRow: 58, stageCol: COLS.O,            stageRow: 4, seat1Col: COLS.AG,     seat1Row: 16, seat2Col: COLS.AN,     seat2Row: 16 },

    // Fila 4 (AE59:AE64 -> asientos en fila 18)
    { name: 'RIFFO',     group: 4, startRow: 59, stageCol: COLS.AB,           stageRow: 4, seat1Col: COLS.AL,     seat1Row: 18, seat2Col: COLS.AG,     seat2Row: 18 },
    { name: 'URRA',      group: 4, startRow: 60, stageCol: letterToCol('AA'), stageRow: 4, seat1Col: COLS.AL - 1, seat1Row: 18, seat2Col: COLS.AG + 1, seat2Row: 18 },
    { name: 'VÉLIZ',     group: 4, startRow: 61, stageCol: letterToCol('Z'),  stageRow: 4, seat1Col: COLS.AL - 2, seat1Row: 18, seat2Col: COLS.AG + 2, seat2Row: 18 },
    { name: 'VELÁZQUEZ', group: 4, startRow: 62, stageCol: letterToCol('Y'),  stageRow: 4, seat1Col: COLS.AL - 3, seat1Row: 18, seat2Col: COLS.AG + 3, seat2Row: 18 },
    { name: 'SAYER',     group: 4, startRow: 63, stageCol: letterToCol('X'),  stageRow: 4, seat1Col: COLS.AL - 4, seat1Row: 18, seat2Col: COLS.AG + 4, seat2Row: 18 },
    { name: 'RUBIO',     group: 4, startRow: 64, stageCol: letterToCol('W'),  stageRow: 4, seat1Col: COLS.AG,     seat1Row: 18, seat2Col: COLS.AL,     seat2Row: 18 }
  ];

  const STAGE_ORDER_4D = [
    'ADASME', 'AEDO', 'ALDEA', 'ARCE', 'BALANTA', 'BARRERA', 'BRAVO',
    'CARRIZO', 'CERNA', 'CIFUENTES', 'CORTÉS', 'CORTES', 'ESTRADA', 'FERNANDEZ', 'FUENTES',
    'GALLARDO', 'GONZALEZ', 'LIZAMA', 'MARTINEZ', 'MIRANDA', 'MOYA', 'PINTO', 'PONCE',
    'RUBIO', 'SAYER', 'VELÁZQUEZ', 'VÉLIZ', 'URRA', 'RIFFO'
  ];

  const DESCENT_ORDER_4D = [
    'ADASME', 'AEDO', 'ALDEA', 'ARCE', 'BALANTA', 'BARRERA', 'BRAVO',
    'CARRIZO', 'CERNA', 'CIFUENTES', 'CORTÉS', 'CORTES', 'ESTRADA', 'FERNANDEZ', 'FUENTES',
    'GALLARDO', 'GONZALEZ', 'LIZAMA', 'MARTINEZ', 'MIRANDA', 'MOYA', 'PINTO', 'PONCE',
    'RUBIO', 'SAYER', 'VELÁZQUEZ', 'VÉLIZ', 'URRA', 'RIFFO'
  ];

  /**
   * Generación para 4°A, 4°B, 4°C, 4°E y 4°F:
   * - Primer alumno que sube al escenario se ubica al lado contrario de la escalera por la que subió
   *   (igual que 4°D).
   * - Descenso:
   *   1) Fila superior del escenario (stageLine === 1): baja primero desde el lado más alejado de la escalera
   *      dando la vuelta larga por el borde exterior del bloque hacia su escalera.
   *   2) Fila inferior del escenario (stageLine === 2, equivalente a fila 3 de platea): baja primero
   *      el más alejado de la escalera y sigue inmediatamente al último que pasó por su lado de la fila 1
   *      (stageLine === 1) frente al puesto central U5.
   */
  function buildGenericClassStudents(classId, side, seatRows, entryStartRow) {
    const isLeft = side === 'left';
    const rawList = [];
    let counter = 1;

    seatRows.forEach((rSeat, rIdx) => {
      const group = rIdx + 1;
      const count = group === 1 ? 7 : 8;

      for (let i = 0; i < count; i++) {
        const seat1Col = isLeft ? (COLS.C + i) : (COLS.AN - i);
        const numStr = String(counter).padStart(2, '0');
        rawList.push({
          name: `${classId}-${numStr}`,
          group,
          startRow: entryStartRow + (counter - 1),
          seat1Col,
          seat1Row: rSeat
        });
        counter++;
      }
    });

    const ascOrdered = [...rawList].sort((a, b) => {
      if (a.group !== b.group) return a.group - b.group;
      return isLeft ? (b.seat1Col - a.seat1Col) : (a.seat1Col - b.seat1Col);
    });

    const total = ascOrdered.length;
    const topCount = Math.ceil(total / 2);
    const botCount = total - topCount;

    const topStartCol = COLS.U - Math.floor(topCount / 2);
    const botStartCol = COLS.U - Math.floor(botCount / 2);

    const stageAssigned = ascOrdered.map((st, idx) => {
      const isTopRow = idx < topCount;
      const posInStageRow = isTopRow ? idx : (idx - topCount);
      const rowCount = isTopRow ? topCount : botCount;
      const baseStartCol = isTopRow ? topStartCol : botStartCol;

      // Primer alumno en lado contrario a la escalera por la que subió
      const stageCol = isLeft
        ? (baseStartCol + rowCount - 1 - posInStageRow)
        : (baseStartCol + posInStageRow);

      return {
        ...st,
        stageLine: isTopRow ? 1 : 2,
        stageCol,
        stageRow: isTopRow ? 2 : 4
      };
    });

    // Descenso de fila superior (stageLine === 1): desde el más alejado de la escalera
    const topDesc = stageAssigned
      .filter((s) => s.stageLine === 1)
      .sort((a, b) => isLeft ? (b.stageCol - a.stageCol) : (a.stageCol - b.stageCol));

    // Descenso de fila inferior / fila 3 (stageLine === 2):
    // También baja PRIMERO el más alejado de la escalera (misma dirección que topDesc)
    // para seguir al último de la fila superior cuando pasa por su lado.
    const botDesc = stageAssigned
      .filter((s) => s.stageLine === 2)
      .sort((a, b) => isLeft ? (b.stageCol - a.stageCol) : (a.stageCol - b.stageCol));

    const fullDescentOrder = [...topDesc, ...botDesc];

    const rowArrivalCounter = {};
    const seat2Map = new Map();

    fullDescentOrder.forEach((st) => {
      const grp = st.group;
      const arrivalIdx = rowArrivalCounter[grp] || 0;
      rowArrivalCounter[grp] = arrivalIdx + 1;

      const seat2Col = isLeft ? (COLS.C + arrivalIdx) : (COLS.AN - arrivalIdx);
      seat2Map.set(st.name, { seat2Col, seat2Row: st.seat1Row });
    });

    return stageAssigned.map((st) => ({
      ...st,
      seat2Col: seat2Map.get(st.name).seat2Col,
      seat2Row: seat2Map.get(st.name).seat2Row
    }));
  }

  const CLASSES_CONFIG = [
    {
      id: '4A',
      label: '4°A',
      side: 'left',
      aisleCol: COLS.L,
      stairCol: COLS.C,
      profeSeatCol: COLS.J,
      profeSeatRow: 12,
      seatRows: [12, 14, 16, 18, 20],
      entryStartRow: 38,
      students: buildGenericClassStudents('4A', 'left', [12, 14, 16, 18, 20], 39)
    },
    {
      id: '4B',
      label: '4°B',
      side: 'left',
      aisleCol: COLS.L,
      stairCol: COLS.C,
      profeSeatCol: COLS.J,
      profeSeatRow: 22,
      seatRows: [22, 24, 26, 28],
      entryStartRow: 78,
      students: buildGenericClassStudents('4B', 'left', [22, 24, 26, 28], 79)
    },
    {
      id: '4C',
      label: '4°C',
      side: 'left',
      aisleCol: COLS.L,
      stairCol: COLS.C,
      profeSeatCol: COLS.J,
      profeSeatRow: 30,
      seatRows: [30, 32, 34, 36],
      entryStartRow: 110,
      students: buildGenericClassStudents('4C', 'left', [30, 32, 34, 36], 111)
    },
    {
      id: '4D',
      label: '4°D',
      side: 'right',
      aisleCol: COLS.AE,
      stairCol: COLS.AN,
      profeSeatCol: COLS.AG,
      profeSeatRow: 12,
      seatRows: [12, 14, 16, 18],
      entryStartRow: 35,
      students: STUDENTS_4D_RAW
    },
    {
      id: '4E',
      label: '4°E',
      side: 'right',
      aisleCol: COLS.AE,
      stairCol: COLS.AN,
      profeSeatCol: COLS.AG,
      profeSeatRow: 20,
      seatRows: [20, 22, 26], // Fila 24 libre intermedia
      entryStartRow: 67,
      students: buildGenericClassStudents('4E', 'right', [20, 22, 26], 68)
    },
    {
      id: '4F',
      label: '4°F',
      side: 'right',
      aisleCol: COLS.AE,
      stairCol: COLS.AN,
      profeSeatCol: COLS.AG,
      profeSeatRow: 28,
      seatRows: [28, 30, 32, 34, 36],
      entryStartRow: 91,
      students: buildGenericClassStudents('4F', 'right', [28, 30, 32, 34, 36], 92)
    }
  ];

  const RESERVED_SEATS_MAP = new Map();
  CLASSES_CONFIG.forEach((cls) => {
    const pal = CLASS_PALETTES[cls.id];
    RESERVED_SEATS_MAP.set(`${cls.profeSeatCol},${cls.profeSeatRow}`, pal.profeFill);
    cls.students.forEach((st) => {
      RESERVED_SEATS_MAP.set(`${st.seat1Col},${st.seat1Row}`, pal.rows[st.group - 1]);
    });
  });

  function describeCell(c, r) {
    const coord = `${colToLetter(c)}${r}`;
    if (c >= COLS.C && c <= COLS.AN && r >= 2 && r <= 5) {
      return { coord, zone: 'Escenario principal (C2:AN5)' };
    }
    if (c === COLS.U && r === 6) {
      return { coord, zone: 'Puesto central de Docente sobre foso (U6)' };
    }
    if (c >= COLS.D && c <= COLS.AM && r >= 7 && r <= 9) {
      return { coord, zone: 'POZO CENTRAL DE ORQUESTA (D7:AM9)' };
    }
    if (c === COLS.C && r >= 5 && r <= 11) {
      return { coord, zone: 'Escalera lateral izquierda (C5:C11 · 4°A, 4°B, 4°C)' };
    }
    if (c === COLS.AN && r >= 5 && r <= 11) {
      return { coord, zone: 'Escalera lateral derecha (AN5:AN11 · 4°D, 4°E, 4°F)' };
    }
    if (r === 10 && c >= COLS.D && c <= COLS.AM) {
      return { coord, zone: 'Fila 10 · Separación frontal sin tránsito (D10:AM10)' };
    }
    if (r === 11 && c >= COLS.C && c <= COLS.AN) {
      return { coord, zone: 'Fila 11 · Pasillo exclusivo de tránsito transversal (C11:AN11)' };
    }
    if (c === COLS.L && r >= 11 && r <= ROW_MAX) {
      return { coord, zone: 'Pasillo central izquierdo designado (L11:L84 · 4°A, 4°B, 4°C)' };
    }
    if (c === COLS.AE && r >= 11 && r <= ROW_MAX) {
      return { coord, zone: 'Pasillo central derecho designado (AE11:AE84 · 4°D, 4°E, 4°F)' };
    }
    if (r === 24 && c >= COLS.AG && c <= COLS.AN) {
      return { coord, zone: 'Fila vacía intermedia (entre Fila 2 y Fila 3 de 4°E)' };
    }
    return { coord, zone: 'Platea / Área de sala' };
  }

  ns.DATA = {
    COL_MIN,
    COL_MAX,
    ROW_MIN,
    ROW_MAX,
    BASE_CELLS_PER_SEC,
    COLS,
    CLASS_PALETTES,
    CLASSES_CONFIG,
    STAGE_ORDER_4D,
    DESCENT_ORDER_4D,
    RESERVED_SEATS_MAP,
    colToLetter,
    letterToCol,
    describeCell
  };
})(window.TheaterApp);
