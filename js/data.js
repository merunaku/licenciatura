/**
 * data.js
 * Constantes de cuadrícula, utilidades de conversión de columnas (B-AO),
 * nómina de alumnos, posiciones de escenario/butacas y descripción de celdas.
 * Escaleras laterales en columnas C y AO; pozo central amplio en D7:AN9.
 */
window.TheaterApp = window.TheaterApp || {};

(function (ns) {
  'use strict';

  const COL_MIN = 2;  // B
  const COL_MAX = 41; // AO
  const ROW_MIN = 1;
  const ROW_MAX = 64;
  const BASE_CELLS_PER_SEC = 14;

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
    C:  letterToCol('C'),  // 3  (Escalera lateral izquierda)
    D:  letterToCol('D'),  // 4  (Borde izquierdo del pozo central)
    K:  letterToCol('K'),  // 11
    N:  letterToCol('N'),  // 14 (Bajada por columna N hasta fila 5 para ADASME..FUENTES)
    O:  letterToCol('O'),  // 15
    U:  letterToCol('U'),  // 21 (Puesto central de Profe U6)
    V:  letterToCol('V'),  // 22
    AB: letterToCol('AB'), // 28
    AC: letterToCol('AC'), // 29
    AE: letterToCol('AE'), // 31 (Pasillo derecho platea / entrada AE34:AE64)
    AG: letterToCol('AG'), // 33
    AH: letterToCol('AH'), // 34
    AL: letterToCol('AL'), // 38
    AN: letterToCol('AN'), // 40 (Borde derecho del pozo central)
    AO: letterToCol('AO')  // 41 (Escalera lateral derecha única en uso)
  };

  const ROW_META = [
    { row: 1, label: 'Fila 1', fill: '#2563eb', text: '#ffffff' },
    { row: 2, label: 'Fila 2', fill: '#059669', text: '#ffffff' },
    { row: 3, label: 'Fila 3', fill: '#d97706', text: '#ffffff' },
    { row: 4, label: 'Fila 4', fill: '#9333ea', text: '#ffffff' }
  ];

  // Formación inicial vertical en AE35:AE63 y coordenadas destino por etapa
  const INITIAL_STUDENTS = [
    // Fila 1 (AE35:AE41): BRAVO .. ADASME (en escenario: N2..T2)
    { name: 'BRAVO',     group: 1, startRow: 35, stageCol: letterToCol('T'),  stageRow: 2, seat1Col: COLS.AN,     seat1Row: 11, seat2Col: COLS.AH,     seat2Row: 11 },
    { name: 'BARRERA',   group: 1, startRow: 36, stageCol: letterToCol('S'),  stageRow: 2, seat1Col: COLS.AN - 1, seat1Row: 11, seat2Col: COLS.AH + 1, seat2Row: 11 },
    { name: 'BALANTA',   group: 1, startRow: 37, stageCol: letterToCol('R'),  stageRow: 2, seat1Col: COLS.AN - 2, seat1Row: 11, seat2Col: COLS.AH + 2, seat2Row: 11 },
    { name: 'ARCE',      group: 1, startRow: 38, stageCol: letterToCol('Q'),  stageRow: 2, seat1Col: COLS.AN - 3, seat1Row: 11, seat2Col: COLS.AH + 3, seat2Row: 11 },
    { name: 'ALDEA',     group: 1, startRow: 39, stageCol: letterToCol('P'),  stageRow: 2, seat1Col: COLS.AN - 4, seat1Row: 11, seat2Col: COLS.AH + 4, seat2Row: 11 },
    { name: 'AEDO',      group: 1, startRow: 40, stageCol: letterToCol('O'),  stageRow: 2, seat1Col: COLS.AN - 5, seat1Row: 11, seat2Col: COLS.AH + 5, seat2Row: 11 },
    { name: 'ADASME',    group: 1, startRow: 41, stageCol: COLS.N,            stageRow: 2, seat1Col: COLS.AH,     seat1Row: 11, seat2Col: COLS.AN,     seat2Row: 11 },

    // Fila 2 (AE42:AE49): FUENTES .. CARRIZO (en escenario: V2..AC2)
    { name: 'FUENTES',   group: 2, startRow: 42, stageCol: COLS.AC,           stageRow: 2, seat1Col: COLS.AN,     seat1Row: 13, seat2Col: COLS.AG,     seat2Row: 13 },
    { name: 'FERNANDEZ', group: 2, startRow: 43, stageCol: letterToCol('AB'), stageRow: 2, seat1Col: COLS.AN - 1, seat1Row: 13, seat2Col: COLS.AG + 1, seat2Row: 13 },
    { name: 'ESTRADA',   group: 2, startRow: 44, stageCol: letterToCol('AA'), stageRow: 2, seat1Col: COLS.AN - 2, seat1Row: 13, seat2Col: COLS.AG + 2, seat2Row: 13 },
    { name: 'CORTES',    group: 2, startRow: 45, stageCol: letterToCol('Z'),  stageRow: 2, seat1Col: COLS.AN - 3, seat1Row: 13, seat2Col: COLS.AG + 3, seat2Row: 13 },
    { name: 'CORTÉS',    group: 2, startRow: 46, stageCol: letterToCol('Y'),  stageRow: 2, seat1Col: COLS.AN - 4, seat1Row: 13, seat2Col: COLS.AG + 4, seat2Row: 13 },
    { name: 'CIFUENTES', group: 2, startRow: 47, stageCol: letterToCol('X'),  stageRow: 2, seat1Col: COLS.AN - 5, seat1Row: 13, seat2Col: COLS.AG + 5, seat2Row: 13 },
    { name: 'CERNA',     group: 2, startRow: 48, stageCol: letterToCol('W'),  stageRow: 2, seat1Col: COLS.AN - 6, seat1Row: 13, seat2Col: COLS.AG + 6, seat2Row: 13 },
    { name: 'CARRIZO',   group: 2, startRow: 49, stageCol: COLS.V,            stageRow: 2, seat1Col: COLS.AG,     seat1Row: 13, seat2Col: COLS.AN,     seat2Row: 13 },

    // Fila 3 (AE50:AE57): PONCE .. GALLARDO (en escenario: O4..V4)
    { name: 'PONCE',     group: 3, startRow: 50, stageCol: letterToCol('V'),  stageRow: 4, seat1Col: COLS.AN,     seat1Row: 15, seat2Col: COLS.AG,     seat2Row: 15 },
    { name: 'PINTO',     group: 3, startRow: 51, stageCol: letterToCol('U'),  stageRow: 4, seat1Col: COLS.AN - 1, seat1Row: 15, seat2Col: COLS.AG + 1, seat2Row: 15 },
    { name: 'MOYA',      group: 3, startRow: 52, stageCol: letterToCol('T'),  stageRow: 4, seat1Col: COLS.AN - 2, seat1Row: 15, seat2Col: COLS.AG + 2, seat2Row: 15 },
    { name: 'MIRANDA',   group: 3, startRow: 53, stageCol: letterToCol('S'),  stageRow: 4, seat1Col: COLS.AN - 3, seat1Row: 15, seat2Col: COLS.AG + 3, seat2Row: 15 },
    { name: 'MARTINEZ',  group: 3, startRow: 54, stageCol: letterToCol('R'),  stageRow: 4, seat1Col: COLS.AN - 4, seat1Row: 15, seat2Col: COLS.AG + 4, seat2Row: 15 },
    { name: 'LIZAMA',    group: 3, startRow: 55, stageCol: letterToCol('Q'),  stageRow: 4, seat1Col: COLS.AN - 5, seat1Row: 15, seat2Col: COLS.AG + 5, seat2Row: 15 },
    { name: 'GONZALEZ',  group: 3, startRow: 56, stageCol: letterToCol('P'),  stageRow: 4, seat1Col: COLS.AN - 6, seat1Row: 15, seat2Col: COLS.AG + 6, seat2Row: 15 },
    { name: 'GALLARDO',  group: 3, startRow: 57, stageCol: COLS.O,            stageRow: 4, seat1Col: COLS.AG,     seat1Row: 15, seat2Col: COLS.AN,     seat2Row: 15 },

    // Fila 4 (AE58:AE63): RIFFO .. RUBIO (en escenario: W4..AB4)
    { name: 'RIFFO',     group: 4, startRow: 58, stageCol: COLS.AB,           stageRow: 4, seat1Col: COLS.AL,     seat1Row: 17, seat2Col: COLS.AG,     seat2Row: 17 },
    { name: 'URRA',      group: 4, startRow: 59, stageCol: letterToCol('AA'), stageRow: 4, seat1Col: COLS.AL - 1, seat1Row: 17, seat2Col: COLS.AG + 1, seat2Row: 17 },
    { name: 'VÉLIZ',     group: 4, startRow: 60, stageCol: letterToCol('Z'),  stageRow: 4, seat1Col: COLS.AL - 2, seat1Row: 17, seat2Col: COLS.AG + 2, seat2Row: 17 },
    { name: 'VELÁZQUEZ', group: 4, startRow: 61, stageCol: letterToCol('Y'),  stageRow: 4, seat1Col: COLS.AL - 3, seat1Row: 17, seat2Col: COLS.AG + 3, seat2Row: 17 },
    { name: 'SAYER',     group: 4, startRow: 62, stageCol: letterToCol('X'),  stageRow: 4, seat1Col: COLS.AL - 4, seat1Row: 17, seat2Col: COLS.AG + 4, seat2Row: 17 },
    { name: 'RUBIO',     group: 4, startRow: 63, stageCol: letterToCol('W'),  stageRow: 4, seat1Col: COLS.AG,     seat1Row: 17, seat2Col: COLS.AL,     seat2Row: 17 }
  ];

  // Orden de subida al escenario (1..29)
  const STAGE_ORDER_NAMES = [
    'ADASME', 'AEDO', 'ALDEA', 'ARCE', 'BALANTA', 'BARRERA', 'BRAVO',
    'CARRIZO', 'CERNA', 'CIFUENTES', 'CORTÉS', 'CORTES', 'ESTRADA', 'FERNANDEZ', 'FUENTES',
    'GALLARDO', 'GONZALEZ', 'LIZAMA', 'MARTINEZ', 'MIRANDA', 'MOYA', 'PINTO', 'PONCE',
    'RUBIO', 'SAYER', 'VELÁZQUEZ', 'VÉLIZ', 'URRA', 'RIFFO'
  ];

  // Orden de bajada del escenario:
  // Onda 1 (fila superior N2..AC2): ADASME .. FUENTES (pasan por columna N hasta fila 5)
  // Onda 2 (fila media O4..AB4, en el orden exacto en que están en el escenario de izquierda a derecha O4 -> AB4):
  // GALLARDO (O4), GONZALEZ (P4), LIZAMA (Q4), MARTINEZ (R4), MIRANDA (S4), MOYA (T4), PINTO (U4), PONCE (V4),
  // RUBIO (W4), SAYER (X4), VELÁZQUEZ (Y4), VÉLIZ (Z4), URRA (AA4), RIFFO (AB4)
  const DESCENT_ORDER_NAMES = [
    'ADASME', 'AEDO', 'ALDEA', 'ARCE', 'BALANTA', 'BARRERA', 'BRAVO',
    'CARRIZO', 'CERNA', 'CIFUENTES', 'CORTÉS', 'CORTES', 'ESTRADA', 'FERNANDEZ', 'FUENTES',
    'GALLARDO', 'GONZALEZ', 'LIZAMA', 'MARTINEZ', 'MIRANDA', 'MOYA', 'PINTO', 'PONCE',
    'RUBIO', 'SAYER', 'VELÁZQUEZ', 'VÉLIZ', 'URRA', 'RIFFO'
  ];

  function describeCell(c, r) {
    const coord = `${colToLetter(c)}${r}`;
    if (c >= COLS.C && c <= COLS.AO && r >= 2 && r <= 5) {
      if (r === 2 && c >= COLS.N && c <= COLS.AC) return { coord, zone: 'Escenario · Fila superior (N2:AC2)' };
      if (r === 4 && c >= COLS.O && c <= COLS.AB) return { coord, zone: 'Escenario · Fila media (O4:AB4)' };
      if (r === 5) return { coord, zone: 'Escenario · Corredor frontal (C5:AO5)' };
      return { coord, zone: 'Escenario iluminado (C2:AO5)' };
    }
    if (c === COLS.U && r === 6) {
      return { coord, zone: 'Puesto central de Profe sobre el foso (U6)' };
    }
    if (c >= COLS.D && c <= COLS.AN && r >= 7 && r <= 9) {
      return { coord, zone: 'POZO CENTRAL DE ORQUESTA (D7:AN9 · foso hundido infranqueable)' };
    }
    if (c === COLS.C && r >= 5 && r <= 10) {
      return { coord, zone: `Escalera lateral izquierda · Peldaño ${r - 4} (C5:C10 · sin uso en coreografía)` };
    }
    if (c === COLS.AO && r >= 5 && r <= 10) {
      return { coord, zone: `Escalera lateral derecha única · Peldaño ${11 - r} (AO10↔AO5)` };
    }
    if (r === 10 && c >= COLS.C && c <= COLS.AO) {
      return { coord, zone: 'Pasillo transversal frontal de platea (C10:AO10)' };
    }
    if (c === COLS.K && r >= 11 && r <= 63) {
      return { coord, zone: 'Pasillo lateral izquierdo (K11:K63)' };
    }
    if (c === COLS.AE && r >= 11 && r <= 64) {
      return { coord, zone: r === 64 ? 'Acceso / Salida principal del teatro (AE64)' : 'Pasillo lateral derecho (AE11:AE64)' };
    }
    if (r >= 11 && r <= 33) {
      if (c >= 3 && c <= 10) return { coord, zone: 'Platea sector izquierdo · Butacas (C:J)' };
      if (c >= 11 && c <= 13) return { coord, zone: 'Pasillo izquierdo de platea (K:M)' };
      if (c >= 14 && c <= 29) return { coord, zone: 'Platea sector central · Butacas (N:AC)' };
      if (c >= 30 && c <= 32) return { coord, zone: 'Pasillo derecho de platea (AD:AF)' };
      if (c >= 33 && c <= 40) {
        if (r === 11 || r === 13 || r === 15 || r === 17) {
          return { coord, zone: 'Bloque derecho · Butacas reservadas del elenco (AG:AN)' };
        }
        return { coord, zone: 'Platea sector derecho · Butacas (AG:AN)' };
      }
    }
    return { coord, zone: 'Área perimetral de sala' };
  }

  ns.DATA = {
    COL_MIN,
    COL_MAX,
    ROW_MIN,
    ROW_MAX,
    BASE_CELLS_PER_SEC,
    COLS,
    ROW_META,
    INITIAL_STUDENTS,
    STAGE_ORDER_NAMES,
    DESCENT_ORDER_NAMES,
    colToLetter,
    letterToCol,
    describeCell
  };
})(window.TheaterApp);
