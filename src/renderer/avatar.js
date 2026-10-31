// Personaje pixelado por piezas, dibujado en una rejilla de 32×32 (más 2 de
// marco): cabeza, orejas, ojos (con color de iris), cejas, nariz, boca,
// detalles de la cara, pelo, gorro, ropa, accesorio, mascota y trajes.
// Las formas grandes (cabezas, pelo, gorros, ropa) se generan con funciones;
// los detalles pequeños (ojos, bocas…) son dibujos de píxeles. Al final se
// añade un contorno automático y un sombreado de luz arriba a la izquierda.
//
// Letras: K contorno · S piel · s sombra de piel · I iris · W blanco · M boca ·
// H pelo · E pelo oscuro · h brillo del pelo · A gorro · a gorro oscuro ·
// B ropa · b sombra de ropa · D ropa secundaria · X negro mate · R rojo ·
// r rojo oscuro · P rosa · Y oro · y oro oscuro · C cian · G verde · g verde
// oscuro · O naranja · o naranja oscuro · N marrón · n marrón oscuro ·
// L metal · l metal oscuro · T tostada · V violeta.

const AVN = 32;
const pxc = (v) => v + 0.5;
const ell = (x, y, cx, cy, rx, ry) => ((pxc(x) - cx) / rx) ** 2 + ((pxc(y) - cy) / ry) ** 2 <= 1;
const hash2 = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

// --- Cabezas ----------------------------------------------------------------
// inside(x, y) devuelve la letra de ese píxel (o nada). rx: anchura para el pelo.
// ex: cuánto se acercan los ojos al centro en cabezas estrechas.
function headRound(rx, ry, cy = 14) {
  return (x, y) => (ell(x, y, 16, cy, rx, ry) ? 'S' : null);
}
function roundRect(x, y, x0, x1, y0, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x;
  const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5;
}
const AV_HEADS = {
  round: { label: 'REDONDA', rx: 9, ears: true, inside: headRound(9, 10) },
  oval: { label: 'OVALADA', rx: 8.2, ex: 1, ears: true, inside: headRound(8.2, 10.4, 13.8) },
  square: { label: 'CUADRADA', rx: 9.5, ears: true, inside: (x, y) => (roundRect(x, y, 7, 24, 4, 23, 3) ? 'S' : null) },
  long: { label: 'ALARGADA', rx: 7.8, ex: 1, ears: true, inside: headRound(7.6, 11, 13.5) },
  wide: { label: 'ANCHA', rx: 10.6, ears: true, inside: headRound(10.6, 9.2, 14.5) },
  heart: { label: 'CORAZÓN', rx: 9.5, ears: true, inside: (x, y) => (y < 15 ? ell(x, y, 16, 13.5, 9.5, 9.5) : y <= 23 && Math.abs(pxc(x) - 16) <= Math.max(1.6, 9.5 - (pxc(y) - 15) * 0.95)) ? 'S' : null },
  mewing: {
    label: 'MANDÍBULA', rx: 9.2, ears: true,
    // Mandíbula ancha y recta con ángulo marcado y barbilla cuadrada.
    inside: (x, y) => {
      const adx = Math.abs(pxc(x) - 16);
      if (y <= 15) return ell(x, y, 16, 14, 9.2, 10.2) ? 'S' : null;
      if (y <= 20) return adx <= 9.2 ? 'S' : null;
      if (y <= 23) return adx <= Math.max(3.2, 9.2 - (pxc(y) - 20) * 2.1) ? 'S' : null;
      return null;
    },
  },
  egg: { label: 'HUEVO', rx: 9, ex: 1, ears: true, inside: (x, y) => (ell(x, y, 16, 14.5, 9.2, 10) && Math.abs(pxc(x) - 16) <= 5.6 + (pxc(y) - 3) * 0.36 ? 'S' : null) },
  alien: { label: 'ALIEN', rx: 10.6, inside: (x, y) => (y < 14 ? ell(x, y, 16, 11.5, 10.6, 8.6) : y <= 23 && Math.abs(pxc(x) - 16) <= Math.max(2.2, 10.2 - (pxc(y) - 14) * 0.95)) ? 'S' : null },
  slime: { label: 'BLANDI', rx: 10.8, inside: (x, y) => (ell(x, y, 16, 16.5, 10.8, 8.6) || (y >= 16 && y <= 23 && Math.abs(pxc(x) - 16) <= 10.5) ? 'S' : null) },
  cat: {
    label: 'GATO', rx: 9,
    inside: (x, y) => {
      if (ell(x, y, 16, 14, 9, 10)) return 'S';
      // Orejas triangulares con el interior rosa.
      for (const s of [-1, 1]) {
        const ax = 16 + s * 6.5;
        const t = (pxc(y) - 0.5) / 7.5;
        if (y >= 0 && y <= 8 && Math.abs(pxc(x) - ax) <= t * 3.2) return Math.abs(pxc(x) - ax) <= t * 1.6 && y >= 3 ? 'P' : 'S';
      }
      return null;
    },
  },
  bear: {
    label: 'OSITO', rx: 9,
    inside: (x, y) => {
      if (ell(x, y, 16, 14, 9, 10)) return 'S';
      for (const cx of [8.5, 23.5]) {
        if (ell(x, y, cx, 5.5, 1.6, 1.6)) return 's';
        if (ell(x, y, cx, 5.5, 3.3, 3.3)) return 'S';
      }
      return null;
    },
  },
  robot: {
    label: 'ROBOT', rx: 9.5,
    inside: (x, y) => {
      if (roundRect(x, y, 7, 24, 5, 23, 1)) return 'S';
      if ((x === 5 || x === 6 || x === 25 || x === 26) && y >= 11 && y <= 15) return 'L';
      if (x >= 15 && x <= 16 && y >= 2 && y <= 4) return 'X';
      if (x >= 14 && x <= 17 && y >= 0 && y <= 1) return 'R';
      return null;
    },
  },
};

// --- Ojos (patrones de 6 de ancho; el derecho se copia, salvo rowsR) --------------
const AV_EYES = {
  normal: { label: 'NORMALES', y: 12, rows: ['.KKKK.', 'KWWIWK', 'KWKKWK', 'KWIIWK', '.KKKK.'] },
  big: { label: 'ANIME', y: 11, rows: ['.KKKK.', 'KIWWIK', 'KIIIIK', 'KIKKIK', 'KIKKIK', '.KIIK.'] },
  dots: { label: 'PUNTOS', y: 13, rows: ['..KK..', '..KK..'] },
  cute: { label: 'BRILLANTES', y: 12, rows: ['.KKKK.', 'KWWKKK', 'KWKKKK', 'KKKKWK', '.KKKK.'] },
  happy: { label: 'FELIZ', y: 13, rows: ['..KK..', '.K..K.', 'K....K'] },
  closed: { label: 'CERRADOS', y: 14, rows: ['.KKKK.', 'K....K'] },
  angry: { label: 'SERIOS', y: 13, rows: ['KKKKKK', 'KWKKWK', '.KWWK.'] },
  hunter: { label: 'HUNTER', y: 13, rows: ['KKKKK.', 'KWIKWK', '.KKKKK'], rowsR: ['.KKKKK', 'KWKIWK', 'KKKKK.'] },
  manface: { label: 'MAN FACE', y: 12, rows: ['.KKKK.', 'KKWWKK', 'KKWKKK', '.KKKK.'] },
  sideeye: { label: 'DE REOJO', y: 12, rows: ['.KKKK.', 'KWWWKK', 'KWWWKK', '.KKKK.'] },
  surprised: { label: 'SORPRESA', y: 12, rows: ['.KKKK.', 'KWWWWK', 'KWKKWK', 'KWWWWK', '.KKKK.'] },
  lashes: { label: 'PESTAÑAS', y: 11, rows: ['K.K.K.', '.KKKK.', 'KWWIWK', 'KWKKWK', 'KWIIWK', '.KKKK.'], rowsR: ['.K.K.K', '.KKKK.', 'KWWIWK', 'KWKKWK', 'KWIIWK', '.KKKK.'] },
  sleepy: { label: 'DORMIDO', y: 14, rows: ['KKKKKK', '.K.K.K'] },
  wink: { label: 'GUIÑO', y: 12, rows: ['.KKKK.', 'KWWIWK', 'KWKKWK', 'KWIIWK', '.KKKK.'], rowsR: ['......', '......', 'K....K', '.KKKK.'] },
  tired: { label: 'OJERAS', y: 12, rows: ['.KKKK.', 'KWWIWK', 'KWKKWK', 'KWIIWK', '.KKKK.', '.ssss.'] },
  cry: { label: 'LLORANDO', y: 12, rows: ['.KKKK.', 'KWWIWK', 'KWKKWK', 'KWIIWK', '.KCCK.', '..CC..', '..C...'] },
  derp: { label: 'BIZCO', y: 12, rows: ['.KKKK.', 'KWKKWK', 'KWWWWK', '.KKKK.'], rowsR: ['.KKKK.', 'KWWWWK', 'KWKKWK', '.KKKK.'] },
  angry2: { label: 'ENFADO', y: 12, rows: ['K.....', 'KKK...', 'KWKKK.', '.KWWK.'], rowsR: ['.....K', '...KKK', '.KKKWK', '.KWWK.'] },
  shades: { label: 'GAFAS DE SOL', y: 12, full: 7, rows: ['KKKKKKKKKKKKKKKKKK', 'KXWXXXXK..KXWXXXXK', 'KXXXXXXK..KXXXXXXK', '.KXXXXK....KXXXXK.'] },
  visor: { label: 'VISOR', y: 12, full: 7, rows: ['KKKKKKKKKKKKKKKKKK', 'KRRRRRRRRRRRRRRRRK', 'KRWWRRRRRRRRRRRRRK', 'KKKKKKKKKKKKKKKKKK'] },
  cyclops: { label: 'CÍCLOPE', y: 11, full: 12, rows: ['.KKKKKK.', 'KWWIIWWK', 'KWIKKIWK', 'KWIKKIWK', 'KWWIIWWK', '.KKKKKK.'] },
  hearts: { label: 'ENAMORADO', y: 12, rows: ['RR..RR', 'RWRRRR', 'RRRRRR', '.RRRR.', '..RR..'] },
  stars: { label: 'ESTRELLAS', y: 12, rows: ['..YY..', 'YYYYYY', '.YYYY.', '.YYYY.', 'YY..YY'] },
  ko: { label: 'K.O.', y: 12, rows: ['K....K', '.K..K.', '..KK..', '.K..K.', 'K....K'] },
  money: { label: 'CODICIA', y: 11, rows: ['..GG..', '.GGGG.', '.GG...', '..GGG.', '...GG.', '.GGGG.'] },
  spiral: { label: 'MAREADO', y: 12, rows: ['.KKKK.', 'K....K', 'K.KK.K', 'K.K..K', '.KKKK.'] },
  laser: { label: 'LÁSER', y: 13, rows: ['RRRRRR', 'RWWWWR', 'RRRRRR'] },
  glow: { label: 'BRILLO CIAN', y: 12, rows: ['.CCCC.', 'CWWWWC', 'CWWWWC', '.CCCC.'] },
};

// --- Cejas -------------------------------------------------------------------
const AV_BROWS = {
  none: { label: 'SIN CEJAS', y: 10, rows: [] },
  normal: { label: 'NORMALES', y: 10, rows: ['.EEEE.'] },
  thin: { label: 'FINAS', y: 10, rows: ['..EEE.'], mirror: true },
  thick: { label: 'GRUESAS', y: 9, rows: ['EEEEEE', '.EEEE.'] },
  arched: { label: 'ARQUEADAS', y: 9, rows: ['.EEEE.', 'E....E'] },
  angry: { label: 'ENFADADAS', y: 9, rows: ['EEE...', '..EEEE'], mirror: true },
  sad: { label: 'TRISTES', y: 9, rows: ['..EEEE', 'EEE...'], mirror: true },
  raised: { label: 'ALZADAS', y: 8, rows: ['.EEEE.'] },
  manface: { label: 'MAN FACE', y: 8, rows: ['..EEEE', 'EEEE..', 'E.....'], mirror: true },
  mewing: { label: 'MEWING', y: 10, rows: ['EEEE..', '..EEEE'], mirror: true },
  bushy: { label: 'POBLADAS', y: 8, rows: ['E.E.E.', 'EEEEEE', '.EEEE.'] },
  cut: { label: 'CON CORTE', y: 10, rows: ['.EE.EE'] },
  unibrow: { label: 'UNICEJA', y: 9, full: 8, rows: ['EEEEEEEEEEEEEEEE', '.EEEEE....EEEEE.'] },
};

// --- Narices -------------------------------------------------------------------
const AV_NOSES = {
  none: { label: 'SIN NARIZ', x: 14, y: 17, rows: [] },
  small: { label: 'PEQUEÑA', x: 14, y: 17, rows: ['.ss.'] },
  button: { label: 'BOTÓN', x: 14, y: 16, rows: ['.ss.', '.ss.'] },
  dot: { label: 'PUNTO', x: 14, y: 17, rows: ['.KK.'] },
  long: { label: 'LARGA', x: 14, y: 14, rows: ['..s.', '..s.', '..s.', '.ss.'] },
  sharp: { label: 'MARCADA', x: 14, y: 15, rows: ['..s.', '..s.', '.sss'] },
  wide: { label: 'ANCHA', x: 14, y: 16, rows: ['.ss.', 'ssss'] },
  pig: { label: 'CERDITO', x: 13, y: 16, rows: ['.PPPP.', 'PKPPKP'] },
  clown: { label: 'PAYASO', x: 14, y: 15, rows: ['.RR.', 'RWRR', 'RRRR', '.RR.'] },
};

// --- Bocas (x por defecto 12, 8 de ancho) ---------------------------------------
const AV_MOUTHS = {
  smile: { label: 'SONRISA', y: 19, rows: ['K......K', '.KKKKKK.'] },
  grin: { label: 'DIENTES', y: 19, rows: ['KKKKKKKK', 'KWWWWWWK', '.KKKKKK.'] },
  bigsmile: { label: 'CARCAJADA', y: 19, rows: ['KKKKKKKK', 'KWWWWWWK', 'KMMMMMMK', '.KMRRMK.', '..KKKK..'] },
  open: { label: 'GRITO', y: 19, rows: ['KKKKKKKK', 'KMMMMMMK', '.KMRRMK.', '..KKKK..'] },
  manface: { label: 'MAN FACE', x: 10, y: 18, rows: ['K..........K', 'KK........KK', '.KKKKKKKKKK.', '.KWWKWWKWWK.', '..KWWKKWWK..', '...KKKKKK...'] },
  flat: { label: 'SERIO', y: 20, rows: ['.KKKKKK.'] },
  frown: { label: 'TRISTE', y: 20, rows: ['..KKKK..', '.K....K.'] },
  sadopen: { label: 'LLANTO', y: 20, rows: ['.KKKKKK.', 'KMMMMMMK', 'KKKKKKKK'] },
  smirk: { label: 'PILLO', y: 19, rows: ['.......K', '..KKKKK.'] },
  tongue: { label: 'LENGUA', y: 19, rows: ['KKKKKKKK', '.KRRRRK.', '..KRRK..'] },
  vampire: { label: 'VAMPIRO', y: 19, rows: ['KKKKKKKK', '.W....W.'] },
  oh: { label: '¡OH!', x: 14, y: 19, rows: ['.KK.', 'KMMK', 'KMMK', '.KK.'] },
  whistle: { label: 'SILBANDO', x: 16, y: 19, rows: ['.KK.', 'K..K', '.KK.'] },
  kiss: { label: 'BESITO', x: 14, y: 19, rows: ['.RR.', 'RRRR', '.RR.'] },
  uwu: { label: 'UWU', y: 19, rows: ['K..KK..K', '.KK..KK.'] },
  zigzag: { label: 'NERVIOS', y: 20, rows: ['K.K..K.K', '.K.KK.K.'] },
  braces: { label: 'BRACKETS', y: 19, rows: ['KKKKKKKK', 'KWLWWLWK', '.KKKKKK.'] },
  bucktooth: { label: 'PALETAS', y: 19, rows: ['KKKKKKKK', '..KWWK..', '..KWWK..', '...KK...'] },
  drool: { label: 'BABA', y: 19, rows: ['K......K', '.KKKKKK.', '.....C..', '.....C..'] },
  mustache: { label: 'BIGOTE', x: 11, y: 18, rows: ['.HHHHHHHH.', 'HHHHHHHHHH', 'HH.KKKK.HH', 'H........H'] },
  beard: { label: 'BARBA', x: 9, y: 18, rows: ['HHH........HHH', 'HHHH.KKKK.HHHH', 'HHHHHHHHHHHHHH', '.HHHHHHHHHHHH.', '..HHHHHHHHHH..', '....HHHHHH....'] },
  none: { label: 'NADA', y: 20, rows: [] },
};

// --- Detalles de la cara ------------------------------------------------------------
// paint(set, inHead): set(x, y, letra). Se pintan antes que ojos y boca.
const AV_FX = {
  none: { label: 'NADA' },
  jawline: {
    label: 'MANDÍBULA MARCADA',
    paint: (set, inHead) => {
      for (let y = 15; y < 24; y++) for (let x = 0; x < AVN; x++) if (inHead(x, y) && (!inHead(x, y + 1) || !inHead(x - 1, y) || !inHead(x + 1, y))) set(x, y, 's');
      for (const [x, y] of [[9, 16], [10, 17], [11, 18], [22, 16], [21, 17], [20, 18]]) set(x, y, 's');
    },
  },
  stubble: {
    label: 'BARBA DE 3 DÍAS',
    paint: (set, inHead) => {
      for (let y = 18; y < 24; y++) for (let x = 8; x < 24; x++) if (inHead(x, y) && hash2(x, y) % 3 === 0) set(x, y, 's');
    },
  },
  bags: { label: 'OJERAS', paint: (set) => [9, 10, 11, 12, 19, 20, 21, 22].forEach((x) => set(x, 17, 's')) },
  rosy: {
    label: 'COLORETES',
    paint: (set) => {
      for (let y = 16; y < 20; y++) for (let x = 6; x < 26; x++) if (ell(x, y, 9.5, 18, 2.2, 1.3) || ell(x, y, 22.5, 18, 2.2, 1.3)) set(x, y, 'P');
    },
  },
  whiskers: {
    label: 'BIGOTES DE GATO',
    paint: (set) => {
      for (const [x, y] of [[4, 17], [5, 17], [6, 18], [7, 18], [4, 20], [5, 20], [6, 19], [7, 19]]) set(x, y, 'K'), set(31 - x, y, 'K');
    },
  },
  warpaint: {
    label: 'PINTURA DE GUERRA',
    paint: (set) => {
      for (let x = 8; x <= 12; x++) set(x, 17, 'R'), set(x + 11, 17, 'R');
      for (let x = 9; x <= 11; x++) set(x, 18, 'R'), set(x + 11, 18, 'R');
    },
  },
  beautymark: { label: 'LUNAR', paint: (set) => set(21, 19, 'K') },
  teardrop: { label: 'TATUAJE LÁGRIMA', paint: (set) => (set(22, 17, 'K'), set(22, 18, 'K'), set(21, 18, 'K')) },
  glitter: { label: 'PURPURINA', paint: (set) => [[7, 11, 'Y'], [24, 15, 'W'], [8, 17, 'W'], [23, 10, 'Y'], [25, 18, 'Y']].forEach(([x, y, c]) => set(x, y, c)) },
  nosebandage: { label: 'TIRITA EN LA NARIZ', paint: (set) => { for (let x = 13; x <= 18; x++) set(x, 16, 'T'), set(x, 17, x === 15 || x === 16 ? 'W' : 'T'); } },
  heart: { label: 'CORAZÓN EN LA MEJILLA', paint: (set) => [[21, 17], [23, 17], [21, 18], [22, 18], [23, 18], [22, 19]].forEach(([x, y]) => set(x, y, 'R')) },
};

// --- Pelo -------------------------------------------------------------------------
// back y front reciben (x, y, h) con h = cabeza. Devuelven true si hay pelo.
const capOf = (h, extra = 1.2) => (x, y) => ell(x, y, 16, 13.6, (h.rx || 9) + extra, 10.6);
const adxOf = (x) => Math.abs(pxc(x) - 16);
function shortFront(x, y, h, line = 8) {
  if (!capOf(h)(x, y)) return false;
  const adx = adxOf(x);
  if (adx >= (h.rx || 9) - 1.5) return y <= 13;
  return y <= line || (y === line + 1 && x % 3 === 1 && adx < 6);
}
const AV_HAIR = {
  none: { label: 'CALVO' },
  short: { label: 'CORTO', front: (x, y, h) => shortFront(x, y, h) },
  buzz: { label: 'RAPADO', tex: 'stipple', front: (x, y, h) => ell(x, y, 16, 13.6, (h.rx || 9) + 0.6, 10.2) && (adxOf(x) >= (h.rx || 9) - 1.5 ? y <= 12 : y <= 7) },
  sidepart: { label: 'RAYA AL LADO', part: 12, front: (x, y, h) => shortFront(x, y, h, 7) || (ell(x, y, 18, 6, 8, 3.4) && y <= 8) },
  slick: { label: 'ENGOMINADO', tex: 'shine', front: (x, y, h) => capOf(h, 1)(x, y) && (adxOf(x) >= (h.rx || 9) - 1.5 ? y <= 12 : y <= 7) },
  quiff: { label: 'TUPÉ', front: (x, y, h) => shortFront(x, y, h, 7) || ell(x, y, 14.5, 4.2, 7.5, 3.6) },
  spiky: {
    label: 'PINCHOS',
    front: (x, y, h) => shortFront(x, y, h) || [-7.5, -3.8, 0, 3.8, 7.5].some((c) => y >= 0 && y <= 5 && Math.abs(pxc(x) - 16 - c) <= (pxc(y) - 0.3) * 0.42),
  },
  messy: {
    label: 'DESPEINADO',
    front: (x, y, h) => shortFront(x, y, h) || (y >= 1 && y <= 4 && capOf(h, 2.2)(x, y + 2) && hash2(x, 7) % 3 !== 0 && hash2(x, y) % 2 === 0),
  },
  bowl: { label: 'TAZÓN', front: (x, y, h) => capOf(h, 1.4)(x, y) && y <= 11 },
  fringe: { label: 'FLEQUILLO', front: (x, y, h) => capOf(h)(x, y) && (adxOf(x) >= (h.rx || 9) - 1.5 ? y <= 13 : y <= 12 - (pxc(x) - 6) * 0.33) },
  emo: { label: 'EMO', front: (x, y, h) => shortFront(x, y, h) || (x >= 6 && y >= 7 && y <= 16 && x <= 17 - (y - 7) * 0.7 && capOf(h, 1.5)(x, Math.min(y, 13))) },
  bob: { label: 'MEDIA MELENA', front: (x, y, h) => capOf(h, 1.6)(x, y) && (adxOf(x) >= (h.rx || 9) - 1.5 ? y <= 20 : y <= 9) || (y >= 13 && y <= 20 && adxOf(x) >= (h.rx || 9) - 0.6 && adxOf(x) <= (h.rx || 9) + 2.4) },
  long: {
    label: 'MELENA',
    back: (x, y, h) => y >= 8 && y <= 29 && adxOf(x) <= (h.rx || 9) + 2.2,
    front: (x, y, h) => shortFront(x, y, h, 9) || (y >= 12 && y <= 21 && adxOf(x) >= (h.rx || 9) - 0.8 && adxOf(x) <= (h.rx || 9) + 2.2),
  },
  wavy: {
    label: 'ONDULADO',
    back: (x, y, h) => y >= 8 && y <= 29 && adxOf(x) <= (h.rx || 9) + 2 + Math.sin(y * 0.9) * 0.9,
    front: (x, y, h) => shortFront(x, y, h, 8) || (y >= 12 && y <= 22 && adxOf(x) >= (h.rx || 9) - 0.8 && adxOf(x) <= (h.rx || 9) + 2 + Math.sin(y * 0.9) * 0.9),
  },
  ponytail: { label: 'COLETA', front: (x, y, h) => shortFront(x, y, h), back: (x, y) => ell(x, y, 27, 16, 2.6, 8) || ell(x, y, 26, 9, 2.6, 2.6), tie: [[25, 11], [26, 11], [27, 11]] },
  pigtails: { label: 'COLETAS', front: (x, y, h) => shortFront(x, y, h), back: (x, y) => ell(x, y, 4.5, 17, 2.6, 6.5) || ell(x, y, 27.5, 17, 2.6, 6.5), tie: [[4, 11], [5, 11], [27, 11], [28, 11]] },
  braids: {
    label: 'TRENZAS',
    front: (x, y, h) => shortFront(x, y, h),
    back: (x, y) => y >= 13 && y <= 29 && ((x >= 4 && x <= 6) || (x >= 25 && x <= 27)),
    braid: true,
  },
  bun: { label: 'MOÑO', front: (x, y, h) => shortFront(x, y, h, 7) || ell(x, y, 16, 2.6, 3.8, 3) },
  manbun: { label: 'MOÑO SAMURÁI', tex: 'shine', front: (x, y, h) => (capOf(h, 1)(x, y) && (adxOf(x) >= (h.rx || 9) - 1.5 ? y <= 12 : y <= 7)) || ell(x, y, 16, 2.2, 2.8, 2.2) },
  spacebuns: { label: 'DOS MOÑOS', front: (x, y, h) => shortFront(x, y, h) || ell(x, y, 8.5, 4, 3.2, 3.2) || ell(x, y, 23.5, 4, 3.2, 3.2) },
  curly: {
    label: 'RIZOS', tex: 'curl',
    front: (x, y, h) => {
      const a = Math.atan2(pxc(y) - 12, pxc(x) - 16);
      const r = (h.rx || 9) + 2 + Math.sin(a * 9) * 0.8;
      return ((pxc(x) - 16) / r) ** 2 + ((pxc(y) - 12.5) / 10.8) ** 2 <= 1 && (adxOf(x) >= (h.rx || 9) - 1.2 ? y <= 16 : y <= 9);
    },
  },
  afro: {
    label: 'AFRO', tex: 'curl',
    back: (x, y) => {
      const a = Math.atan2(pxc(y) - 10, pxc(x) - 16);
      const r = 13.2 + Math.sin(a * 11) * 0.7;
      return ((pxc(x) - 16) / r) ** 2 + ((pxc(y) - 10) / (r - 1.2)) ** 2 <= 1 && y <= 19;
    },
    front: (x, y, h) => shortFront(x, y, h, 8),
  },
  dreads: {
    label: 'RASTAS',
    front: (x, y, h) => shortFront(x, y, h),
    back: (x, y, h) => y >= 9 && y <= 27 && adxOf(x) <= (h.rx || 9) + 2.4 && x % 2 === 0,
  },
  mullet: { label: 'MULLET', front: (x, y, h) => shortFront(x, y, h), back: (x, y) => y >= 12 && y <= 27 && adxOf(x) <= 8.8 },
  mohawk: { label: 'CRESTA', front: (x, y, h) => (adxOf(x) <= 2.2 && y >= 0 && y <= 9) || (capOf(h, 0.4)(x, y) && y <= 11 && adxOf(x) > 2.2 && (x + y) % 2 === 0) },
  undercut: { label: 'UNDERCUT', front: (x, y, h) => (capOf(h)(x, y) && y <= 8 && adxOf(x) <= 7) || (capOf(h, 0.4)(x, y) && y <= 12 && adxOf(x) > 7 && (x + y) % 2 === 0) },
};

// --- Gorros (letra o nada en cada píxel) ------------------------------------------------
const AV_HATS = {
  none: { label: 'NADA' },
  cap: { label: 'GORRA', paint: (x, y) => (y <= 8 && ell(x, y, 16, 9.2, 10.4, 6.6) ? (y === 8 ? 'a' : x >= 15 && x <= 16 && y === 5 ? 'W' : 'A') : (y >= 7 && y <= 8 && x >= 17 && x <= 29 ? 'a' : null)) },
  backcap: { label: 'GORRA AL REVÉS', paint: (x, y) => (y <= 8 && ell(x, y, 16, 9.2, 10.4, 6.6) ? (y === 8 ? 'a' : 'A') : (y >= 7 && y <= 8 && x >= 2 && x <= 10 ? 'a' : null)) },
  beanie: {
    label: 'GORRO DE LANA',
    paint: (x, y) => {
      if (ell(x, y, 16, 1.8, 2.4, 2)) return 'W';
      if (y <= 10 && ell(x, y, 16, 10, 10.6, 8.4)) return y >= 8 ? (x % 2 ? 'a' : 'A') : 'A';
      return null;
    },
  },
  crown: {
    label: 'CORONA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y >= 6 && y <= 9 && adx <= 8.5) return y === 7 && [9, 15, 16, 22].includes(x) ? (x === 15 || x === 16 ? 'R' : 'C') : 'Y';
      if (y >= 1 && y < 6 && [-7, -3.5, 0, 3.5, 7].some((c) => Math.abs(pxc(x) - 16 - c) <= (pxc(y) - 0.5) * 0.35)) return 'Y';
      return null;
    },
  },
  tiara: {
    label: 'TIARA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y === 8 && adx <= 7) return 'L';
      if (y >= 4 && y <= 7 && adx <= (7 - y) * 1.3 + 0.5) return adx < 1 && y <= 5 ? 'C' : 'L';
      return null;
    },
  },
  wizard: {
    label: 'MAGO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y >= 8 && y <= 10 && adx <= 13) return 'a';
      if (y <= 8 && adx <= pxc(y) * 0.8 + 0.4) return (x === 17 && y === 4) || (x === 14 && y === 6) ? 'Y' : 'A';
      return null;
    },
  },
  tophat: {
    label: 'CHISTERA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y >= 8 && y <= 9 && adx <= 11) return 'A';
      if (y <= 7 && adx <= 6.5) return y >= 6 ? 'R' : 'A';
      return null;
    },
  },
  cowboy: {
    label: 'VAQUERO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y >= 8 && y <= 10 && adx <= 14) return adx > 12 && y === 10 ? null : 'A';
      if (y >= 7 && adx > 12 && adx <= 14 && y <= 8) return 'A';
      if (y >= 2 && y <= 7 && adx <= 6.5 && !(y === 2 && adx < 1.5)) return y === 7 ? 'a' : 'A';
      return null;
    },
  },
  viking: {
    label: 'VIKINGO',
    paint: (x, y) => {
      for (const s of [-1, 1]) {
        const hx = 16 + s * (10 + (8 - y) * 0.45);
        if (y >= 0 && y <= 8 && Math.abs(pxc(x) - hx) <= 1.2 + (8 - y) * 0.05) return 'W';
      }
      if (y <= 9 && ell(x, y, 16, 10, 10.4, 7.2)) return y >= 8 ? 'l' : (y === 4 && x % 4 === 0 ? 'Y' : 'L');
      return null;
    },
  },
  party: {
    label: 'FIESTA',
    paint: (x, y) => {
      if (ell(x, y, 16, 0.8, 1.6, 1.4)) return 'Y';
      if (y >= 1 && y <= 9 && adxOf(x) <= pxc(y) * 0.6) return (x + y) % 4 < 2 ? 'A' : 'Y';
      return null;
    },
  },
  chef: { label: 'CHEF', paint: (x, y) => (y >= 7 && y <= 10 && adxOf(x) <= 8.5 ? (y === 9 ? 'L' : 'W') : y <= 7 && (ell(x, y, 16, 3.5, 7, 4) || ell(x, y, 11, 5, 4, 3) || ell(x, y, 21, 5, 4, 3)) ? 'W' : null) },
  halo: { label: 'AUREOLA', paint: (x, y) => (ell(x, y, 16, 1.6, 7.5, 1.8) && !ell(x, y, 16, 1.6, 5.2, 0.9) ? 'Y' : null) },
  horns: {
    label: 'CUERNOS',
    paint: (x, y) => {
      for (const s of [-1, 1]) {
        const hx = 16 + s * (6.5 + (6 - y) * 0.45);
        if (y >= 0 && y <= 6 && Math.abs(pxc(x) - hx) <= 0.6 + (y / 6) * 1.2) return 'R';
      }
      return null;
    },
  },
  propeller: {
    label: 'HÉLICE',
    paint: (x, y) => {
      if (y === 0 && x >= 8 && x <= 14) return 'R';
      if (y === 0 && x >= 17 && x <= 23) return 'C';
      if (y >= 0 && y <= 3 && x >= 15 && x <= 16) return 'X';
      if (y <= 9 && ell(x, y, 16, 9.5, 9.8, 6)) return (x + y) % 6 < 3 ? 'A' : 'Y';
      return null;
    },
  },
  bunny: { label: 'CONEJO', paint: (x, y) => (ell(x, y, 11, 3.5, 1.1, 3.6) || ell(x, y, 21, 3.5, 1.1, 3.6) ? 'P' : ell(x, y, 11, 3.5, 2.2, 4.8) || ell(x, y, 21, 3.5, 2.2, 4.8) ? 'W' : null) },
  catears: {
    label: 'OREJAS DE GATO',
    paint: (x, y) => {
      if (y >= 6 && y <= 7 && ell(x, y, 16, 12, 10.5, 6.5) && !ell(x, y, 16, 12.5, 9.5, 5.6)) return 'A';
      for (const s of [-1, 1]) {
        const ax = 16 + s * 6.5;
        const t = (pxc(y) - 0.5) / 6.5;
        if (y >= 1 && y <= 7 && Math.abs(pxc(x) - ax) <= t * 2.8) return Math.abs(pxc(x) - ax) <= t * 1.2 && y >= 3 ? 'P' : 'A';
      }
      return null;
    },
  },
  santa: {
    label: 'PAPÁ NOEL',
    paint: (x, y) => {
      if (ell(x, y, 26, 3.5, 2.2, 2.2)) return 'W';
      if (y >= 8 && y <= 10 && adxOf(x) <= 10.5) return 'W';
      if (y <= 8 && (ell(x, y, 16, 9, 9.5, 6.5) || (y >= 2 && y <= 5 && x >= 17 && x <= 25 && pxc(y) >= 2 + (pxc(x) - 17) * 0.2))) return 'R';
      return null;
    },
  },
  pumpkin: { label: 'CALABAZA', paint: (x, y) => (y <= 1 && x >= 15 && x <= 16 ? 'G' : y <= 10 && ell(x, y, 16, 6.5, 10, 5.4) ? ([10, 16, 22].includes(x) ? 'o' : 'O') : null) },
  pirate: {
    label: 'PIRATA',
    paint: (x, y) => {
      if (y <= 9 && ell(x, y, 16, 10, 10.6, 7)) return hash2(x, y) % 7 === 0 ? 'W' : 'R';
      if (x >= 25 && x <= 28 && y >= 9 && y <= 14 && x - 25 <= (y - 8) * 0.8) return 'R';
      return null;
    },
  },
  band: { label: 'BANDA NINJA', paint: (x, y) => (y >= 8 && y <= 9 && adxOf(x) <= 10.5 ? (x === 16 && y === 8 ? 'L' : 'A') : x >= 25 && x <= 29 && y >= 9 && y <= 14 && Math.abs(x - 25 - (y - 9) * 0.8) <= 1 ? 'A' : null) },
  flowercrown: {
    label: 'CORONA DE FLORES',
    paint: (x, y) => {
      const flowers = [[7, 8, 'P'], [11, 6, 'Y'], [16, 5, 'W'], [21, 6, 'P'], [25, 8, 'C']];
      for (const [fx, fy, c] of flowers) {
        if (x === fx && y === fy) return 'Y';
        if (Math.abs(x - fx) + Math.abs(y - fy) === 1) return c;
      }
      if (y >= 6 && y <= 8 && ell(x, y, 16, 12, 10.5, 6.5) && !ell(x, y, 16, 12.4, 9.6, 5.8)) return 'G';
      return null;
    },
  },
  bow: { label: 'LAZO', paint: (x, y) => (x >= 21 && x <= 22 && y >= 3 && y <= 4 ? 'r' : ell(x, y, 18.5, 3.5, 2.8, 2) || ell(x, y, 25, 3.5, 2.8, 2) ? 'R' : null) },
  antenna: { label: 'ANTENA', paint: (x, y) => (ell(x, y, 16, 1.5, 1.6, 1.6) ? 'R' : x >= 15 && x <= 16 && y >= 3 && y <= 5 ? 'X' : null) },
  phones: {
    label: 'CASCOS',
    paint: (x, y) => {
      if (y <= 12 && ell(x, y, 16, 13, 11.6, 11.6) && !ell(x, y, 16, 13, 10.4, 10.4)) return 'A';
      if (y >= 11 && y <= 19 && ((x >= 3 && x <= 6) || (x >= 25 && x <= 28))) return x === 3 || x === 28 ? 'a' : 'A';
      return null;
    },
  },
  grad: {
    label: 'BIRRETE',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (x === 25 && y >= 4 && y <= 10) return y >= 9 ? 'Y' : 'y';
      if (y >= 3 && y <= 5 && adx <= 12 - Math.abs(y - 4) * 4) return y === 3 ? 'l' : 'X';
      if (y >= 6 && y <= 9 && adx <= 8.5) return 'X';
      return null;
    },
  },
  tricorn: {
    label: 'TRICORNIO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (ell(x, y, 16, 5, 1.3, 1.3)) return 'W';
      if (y >= 7 && y <= 9 && adx <= 13 && !(y === 7 && adx < 9)) return y === 9 ? 'Y' : 'X';
      if (adx > 10 && adx <= 13.5 && y >= 3 && y <= 8) return 'X';
      if (y <= 9 && ell(x, y, 16, 7, 9, 5)) return 'X';
      return null;
    },
  },
  mushroom: {
    label: 'CHAMPIÑÓN',
    paint: (x, y) => {
      if (y > 9 || !ell(x, y, 16, 7, 13.2, 6.6)) return null;
      for (const [cx, cy, r] of [[10, 4, 1.6], [20, 3, 1.9], [16, 7.5, 1.3], [25, 6.5, 1.1], [6, 7, 1]]) if (ell(x, y, cx, cy, r, r)) return 'W';
      return y === 9 ? 'r' : 'R';
    },
  },
  helmet: {
    label: 'CASCO ESPACIAL',
    paint: (x, y) => {
      if (ell(x, y, 16, 14, 12.6, 12.6) && !ell(x, y, 16, 14, 11.4, 11.4)) return y < 6 && x < 12 ? 'W' : 'C';
      return null;
    },
  },
};

// --- Ropa (se pinta en la silueta del torso) ----------------------------------------------
function inTorso(x, y) {
  const adx = adxOf(x);
  if (y === 24) return adx <= 4.6;
  if (y === 25) return adx <= 8.6;
  if (y === 26) return adx <= 10.4;
  return y >= 27 && y <= 31 && adx <= 11.6;
}
const neckOpen = (x, y) => y <= 25 && adxOf(x) <= 2.6;
const armSeam = (x, y) => y >= 28 && adxOf(x) > 7.6 && adxOf(x) <= 8.6;
const AV_TOPS = {
  tee: { label: 'CAMISETA', paint: (x, y) => (neckOpen(x, y) ? 'S' : y <= 25 && adxOf(x) <= 3.6 ? 'D' : armSeam(x, y) ? 'b' : 'B') },
  hoodie: {
    label: 'SUDADERA',
    back: (x, y) => y >= 22 && y <= 25 && adxOf(x) > 2.6 && adxOf(x) <= 7.2,
    paint: (x, y) => {
      const adx = adxOf(x);
      if (neckOpen(x, y)) return 'S';
      if ((x === 14 || x === 17) && y >= 26 && y <= 29) return 'W';
      if (y >= 29 && adx <= 5.6) return y === 29 || adx > 4.6 ? 'b' : 'B';
      return armSeam(x, y) ? 'b' : 'B';
    },
  },
  suit: {
    label: 'TRAJE',
    paint: (x, y) => {
      const adx = adxOf(x);
      const v = (y - 23) * 0.55;
      if (neckOpen(x, y) && y <= 24) return 'S';
      if (adx <= 0.6 && y >= 25) return 'D';
      if (y === 25 && adx <= 1.6) return 'D';
      if (adx <= v) return 'W';
      if (adx <= v + 0.9) return 'K';
      return armSeam(x, y) ? 'b' : 'B';
    },
  },
  tux: {
    label: 'ESMOQUIN',
    paint: (x, y) => {
      const adx = adxOf(x);
      const v = (y - 23) * 0.55;
      if (neckOpen(x, y) && y <= 24) return 'S';
      if (y >= 25 && y <= 26 && adx <= 3 && !(adx < 1 && y === 25)) return 'D';
      if (adx <= v) return adx < 0.6 && (y === 28 || y === 30) ? 'X' : 'W';
      return armSeam(x, y) ? 'K' : 'X';
    },
  },
  jersey: {
    label: 'CAMISETA DE FÚTBOL',
    paint: (x, y) => {
      const adx = adxOf(x);
      const num = ['.W..WWW.', 'WW..W.W.', '.W..W.W.', '.W..W.W.', 'WWW.WWW.'];
      if (neckOpen(x, y)) return 'S';
      if (y <= 26 && adx <= 3.6 - (y - 24) * 0.5) return 'D';
      if (y >= 27 && x >= 12 && x <= 19 && num[y - 27]?.[x - 12] === 'W') return 'W';
      return adx > 8.6 ? 'D' : 'B';
    },
  },
  tank: {
    label: 'TIRANTES',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (adx > 7.6) return 'S';
      if (y <= 27 && adx <= 4.6) return 'S';
      return 'B';
    },
  },
  stripes: { label: 'RAYAS', paint: (x, y) => (neckOpen(x, y) ? 'S' : y % 3 === 0 ? 'D' : armSeam(x, y) ? 'b' : 'B') },
  overalls: {
    label: 'PETO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (neckOpen(x, y)) return 'S';
      if ((x === 12 || x === 19) && y === 27) return 'Y';
      if (y >= 27 && adx <= 5.6) return 'B';
      if (y >= 24 && y <= 27 && adx > 3.6 && adx <= 5.6) return 'B';
      return 'D';
    },
  },
  armor: {
    label: 'ARMADURA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (neckOpen(x, y)) return 'l';
      if (ell(x, y, 16, 28.5, 2, 2)) return 'Y';
      if (y <= 27 && adx > 7.6) return 'l';
      return y % 3 === 0 ? 'l' : 'L';
    },
  },
  jacket: { label: 'CHAQUETA', paint: (x, y) => (neckOpen(x, y) ? 'S' : adxOf(x) <= 3.2 ? 'D' : adxOf(x) <= 4.1 ? 'K' : armSeam(x, y) ? 'b' : 'B') },
  sweater: { label: 'JERSEY', paint: (x, y) => (neckOpen(x, y) ? 'S' : y <= 25 ? 'D' : (y === 28 && x % 4 === 0) || (y === 29 && x % 4 === 1) || (y === 28 && x % 4 === 2) ? 'D' : y === 29 && x % 4 === 3 ? 'D' : 'B') },
  hawaiian: { label: 'HAWAIANA', paint: (x, y) => (neckOpen(x, y) ? 'S' : adxOf(x) <= 0.6 && y >= 26 ? 'D' : hash2(x, y) % 11 === 0 ? 'W' : hash2(x, y) % 11 === 5 ? 'Y' : hash2(x, y) % 13 === 3 ? 'P' : 'B') },
  cape: {
    label: 'SUPERHÉROE',
    back: (x, y) => y >= 24 && adxOf(x) > 8 && adxOf(x) <= 12.6,
    backCol: 'D',
    paint: (x, y) => {
      if (neckOpen(x, y)) return 'S';
      const ax = adxOf(x);
      const dy = Math.abs(pxc(y) - 28.5);
      if (ax + dy <= 2.6) return ax + dy <= 1.2 ? 'D' : 'Y';
      return armSeam(x, y) ? 'b' : 'B';
    },
  },
  tracksuit: { label: 'CHÁNDAL', paint: (x, y) => (neckOpen(x, y) ? 'S' : adxOf(x) <= 0.6 ? 'W' : adxOf(x) > 9.4 && adxOf(x) <= 10.4 ? 'W' : 'B') },
  kimono: {
    label: 'KIMONO',
    paint: (x, y) => {
      if (neckOpen(x, y) && y <= 24) return 'S';
      if (y >= 28 && y <= 29) return Math.abs(pxc(x) - 16) < 1.5 ? 'Y' : 'D';
      if (Math.abs(pxc(x) - 13 - (y - 24) * 0.85) < 1.3 && y <= 27) return 'D';
      return armSeam(x, y) ? 'b' : 'B';
    },
  },
  labcoat: {
    label: 'BATA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (neckOpen(x, y) && y <= 24) return 'S';
      if (adx <= 2.6) return 'B';
      if (adx <= 3.4) return 'L';
      if (x >= 9 && x <= 12 && y >= 27 && y <= 29) return y === 27 ? (x === 10 ? 'R' : x === 11 ? 'C' : 'L') : 'L';
      return armSeam(x, y) ? 'L' : 'W';
    },
  },
  polo: {
    label: 'POLO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (neckOpen(x, y) && y <= 25) return 'S';
      if (y <= 26 && adx > 1 && adx <= 4 && y >= 24) return 'D';
      if (adx < 0.6 && (y === 27 || y === 29)) return 'W';
      return armSeam(x, y) ? 'b' : 'B';
    },
  },
};

// --- Accesorios -----------------------------------------------------------------------
const ring = (x, y, cx, cy, r0, r1) => {
  const d = Math.hypot(pxc(x) - cx, pxc(y) - cy);
  return d >= r0 && d <= r1;
};
const AV_ACCS = {
  none: { label: 'NADA' },
  blush: { label: 'MOFLETES', paint: (x, y) => (ell(x, y, 9.5, 18, 1.8, 1) || ell(x, y, 22.5, 18, 1.8, 1) ? 'P' : null) },
  freckles: { label: 'PECAS', paint: (x, y) => ([[8, 17], [10, 17], [9, 18], [11, 18], [21, 17], [23, 17], [20, 18], [22, 18]].some(([a, b]) => a === x && b === y) ? 's' : null) },
  glasses: { label: 'GAFOTAS', paint: (x, y) => (ring(x, y, 11, 14, 3.1, 4.1) || ring(x, y, 21, 14, 3.1, 4.1) || (y === 13 && x >= 14 && x <= 17) || (y === 13 && (x <= 7 || x >= 24) && x >= 5 && x <= 26) ? 'K' : null) },
  nerd: {
    label: 'GAFAS DE PASTA',
    paint: (x, y) => {
      const box = (x0) => x >= x0 && x <= x0 + 7 && y >= 11 && y <= 16 && (x === x0 || x === x0 + 7 || y === 11 || y === 16);
      return box(7) || box(17) || (y === 12 && x >= 14 && x <= 17) || (y === 12 && ((x >= 5 && x < 7) || (x > 24 && x <= 26))) ? 'X' : null;
    },
  },
  sunnies: {
    label: 'GAFAS DE SOL',
    paint: (x, y) => {
      const lens = (x0) => x >= x0 && x <= x0 + 7 && y >= 12 && y <= 15 && !(y === 15 && (x === x0 || x === x0 + 7));
      if (lens(7) || lens(17)) return (x === 9 || x === 19) && y === 13 ? 'W' : 'X';
      return y === 12 && ((x >= 14 && x <= 17) || (x >= 5 && x < 7) || (x > 24 && x <= 26)) ? 'X' : null;
    },
  },
  aviator: {
    label: 'AVIADOR',
    paint: (x, y) => {
      const lens = (cx) => ell(x, y, cx, 14.2, 3.4, 2.6);
      if (lens(11) || lens(21)) return y <= 13 ? 'n' : 'N';
      return y === 12 && ((x >= 14 && x <= 17) || (x >= 5 && x <= 7) || (x >= 24 && x <= 26)) ? 'Y' : null;
    },
  },
  glasses3d: {
    label: 'GAFAS 3D',
    paint: (x, y) => {
      const lens = (x0) => x >= x0 && x <= x0 + 6 && y >= 12 && y <= 15;
      if (lens(8)) return 'R';
      if (lens(18)) return 'C';
      return (y === 11 || y === 16) && x >= 7 && x <= 25 ? 'W' : null;
    },
  },
  monocle: { label: 'MONÓCULO', paint: (x, y) => (ring(x, y, 21, 14, 3.1, 4) ? 'Y' : x === 24 && y >= 18 && y <= 26 ? 'Y' : null) },
  patch: {
    label: 'PARCHE',
    paint: (x, y) => {
      if (ell(x, y, 21, 14, 3.4, 2.8)) return 'X';
      return Math.abs(pxc(y) - (8 + (pxc(x) - 6) * 0.22)) < 0.6 && x >= 6 && x <= 25 ? 'K' : null;
    },
  },
  scar: { label: 'CICATRIZ', paint: (x, y) => ([[9, 10], [10, 11], [10, 12], [11, 13], [11, 14], [12, 15], [12, 16]].some(([a, b]) => a === x && b === y) ? 'r' : [[9, 12], [11, 12], [10, 15], [13, 15]].some(([a, b]) => a === x && b === y) ? 'r' : null) },
  bandage: { label: 'TIRITA', paint: (x, y) => (x >= 18 && x <= 22 && y >= 6 && y <= 7 ? (x === 20 ? 'W' : 'T') : null) },
  sweat: { label: 'SUDOR', paint: (x, y) => (x === 24 && y === 8 ? 'C' : x >= 23 && x <= 24 && y >= 9 && y <= 10 ? (x === 23 && y === 9 ? 'W' : 'C') : null) },
  earrings: { label: 'PENDIENTES', paint: (x, y) => (ring(x, y, 5.5, 20, 0.9, 1.8) || ring(x, y, 26.5, 20, 0.9, 1.8) ? 'Y' : null) },
  nosering: { label: 'PIERCING', paint: (x, y) => ((x === 17 && y === 18) || (x === 18 && y === 17) ? 'L' : null) },
  mic: {
    label: 'PINGANILLO',
    // Auricular en la oreja izquierda con su brazo de micro hasta la boca.
    paint: (x, y) => {
      if (x >= 3 && x <= 6 && y >= 13 && y <= 17) return x === 4 && y === 14 ? 'C' : (x === 3 || y === 17 ? 'X' : 'L');
      const t = (pxc(x) - 6) / 6;
      if (x >= 6 && x <= 11 && Math.abs(pxc(y) - (17.5 + t * 3)) < 0.7) return 'L';
      if (ell(x, y, 12.5, 20.5, 1.5, 1.3)) return x === 12 && y === 20 ? 'R' : 'X';
      return null;
    },
  },
  headset: {
    label: 'AURICULARES GAMER',
    paint: (x, y) => {
      if (y <= 12 && ell(x, y, 16, 13, 11.4, 11.4) && !ell(x, y, 16, 13, 10.2, 10.2)) return 'X';
      if (y >= 11 && y <= 19 && ((x >= 3 && x <= 6) || (x >= 25 && x <= 28))) return (x === 4 || x === 27) && y >= 13 && y <= 16 ? 'C' : 'X';
      if (x >= 6 && x <= 11 && y === 20) return 'X';
      if (ell(x, y, 12.5, 20.5, 1.2, 1)) return 'R';
      return null;
    },
  },
  earbuds: { label: 'AURIS', paint: (x, y) => ((x === 6 || x === 25) && y >= 15 && y <= 16 ? 'W' : (x === 6 || x === 25) && y >= 17 && y <= 20 ? 'W' : null) },
  gum: { label: 'CHICLE', paint: (x, y) => (ell(x, y, 21, 20.5, 3.4, 3) ? (x === 20 && y === 19 ? 'W' : 'P') : null) },
  lollipop: {
    label: 'PIRULETA',
    paint: (x, y) => {
      if (ell(x, y, 25.5, 24, 2.8, 2.8)) return (x + y) % 3 === 0 ? 'W' : 'R';
      return Math.abs(pxc(y) - (20 + (pxc(x) - 19) * 0.7)) < 0.6 && x >= 19 && x <= 24 ? 'W' : null;
    },
  },
  mask: {
    label: 'MASCARILLA',
    paint: (x, y) => {
      if (y >= 17 && y <= 22 && adxOf(x) <= 7.6) return y === 18 || y === 20 ? 'C' : 'W';
      return y === 17 && adxOf(x) > 7.6 && adxOf(x) <= 10 ? 'W' : null;
    },
  },
  bandana: { label: 'BANDANA', paint: (x, y) => (y >= 17 && y <= 24 && adxOf(x) <= Math.max(1, 9.2 - Math.max(0, y - 21) * 2.6) ? (hash2(x, y) % 6 === 0 ? 'W' : 'R') : null) },
  flower: { label: 'FLOR', paint: (x, y) => (x === 6 && y === 9 ? 'Y' : Math.abs(x - 6) + Math.abs(y - 9) === 1 ? 'P' : Math.abs(x - 6) === 1 && Math.abs(y - 9) === 1 ? 'W' : null) },
  chain: { label: 'CADENA DE ORO', paint: (x, y) => (y >= 24 && Math.abs(pxc(y) - (24 + (5 - Math.abs(pxc(x) - 16)) * 0.6)) < 0.6 && adxOf(x) <= 5 ? 'Y' : ell(x, y, 16, 27.5, 1.2, 1.2) ? 'Y' : null) },
  bowtie: { label: 'PAJARITA', paint: (x, y) => (y >= 24 && y <= 26 && adxOf(x) <= 3.4 && !(y !== 25 && adxOf(x) < 1) ? 'R' : null) },
};

// Mascotas de 11×11 (abajo a la derecha del retrato, con contorno automático).
// Letras extra: Q verde claro · F naranja zorro · U morado · u morado oscuro.
const AV_PETS = {
  none: { label: 'NADA', rows: [] },
  cat: { label: 'GATITO', rows: ['.O.......O.', '.OO.....OO.', '.OPOOOOOPO.', 'OOoOOOOOoOO', 'OOOOOOOOOOO', 'OOKWOOOKWOO', 'OOKKOOOKKOO', 'OPOOOPOOOPO', '.OOOKOKOOO.', '.OWOOOOOWO.', '.WW.....WW.'] },
  slime: { label: 'SLIME', rows: ['.....G.....', '....GGG....', '...GGGGG...', '..GWGGGGG..', '.GWGGGGGGG.', '.GGKKGKKGG.', 'GGGKKGKKGGG', 'GPGGGGGGGPG', 'GGGGKKKGGGG', 'GGGGGGGGGGG', '.ggggggggg.'] },
  ghost: { label: 'FANTASMA', rows: ['...WWWWW...', '..WWWWWWW..', '.WWWWWWWWW.', '.WKKWWWKKW.', '.WKKWWWKKW.', '.WWWWWWWWW.', 'WPWWWKWWWPW', 'WWWWKKKWWWW', 'WWWWWWWWWWW', 'WWWWWWWWWWW', 'W.WW.W.WW.W'] },
  duck: { label: 'PATITO', rows: ['...YYY.....', '..YYYYY....', '..YWKYY....', 'OOOYYYY....', '.OOYYYY....', '...YYYYYYY.', '..YYYYYYYYY', '..YYyyyYYYY', '..YYYYYYYY.', '...YYYYYY..', '....O..O...'] },
  bot: { label: 'ROBOTITO', rows: ['.....R.....', '.....K.....', '.LLLLLLLLL.', '.LCCLLLCCL.', '.LCKLLLCKL.', '.LLLLLLLLL.', '.LlKKKKKlL.', '.LLLLLLLLL.', 'L.lLLLLLl.L', 'L.LLYLRLL.L', '...L...L...'] },
  dragon: { label: 'DRAGÓN', rows: ['.W.......W.', '.GG.....GG.', '..GGGGGGG..', '.GGKWGGKWG.', 'gGGKKGGKKGg', 'ggGGGGGGGgg', 'ggGRROOOGgg', '.gGGOOOGGg.', '..GGOOOGG..', '..GG...GGG.', '.........GG'] },
  chick: { label: 'POLLITO', rows: ['....YY.....', '...YYYY....', '..YYYYYY...', '.YYKYYKYY..', '.YYYOOYYY..', '.YPYOOYPY..', '.YYYYYYYYY.', 'yYYYYYYYYYy', '.YYYYYYYYY.', '..YYYYYYY..', '...O...O...'] },
  invader: { label: 'INVASOR', rows: ['..C.....C..', '...C...C...', '..CCCCCCC..', '.CCKCCCKCC.', 'CCCCCCCCCCC', 'C.CCCCCCC.C', 'C.C.....C.C', '...CC.CC...', '...........', '...........', '...........'] },
  poop: { label: 'CAQUITA', rows: ['.....N.....', '....NN.....', '...NNNN....', '..NNNNNN...', '..NWKNWKN..', '.NNKKNKKNN.', '.NNNNNNNNN.', 'NNNKNNNKNNN', 'NNNNKKKNNNN', 'nNNNNNNNNNn', '.nnnnnnnnn.'] },
  pumpkin: { label: 'CALABACÍN', rows: ['.....G.....', '....GG.....', '..OOOOOOO..', '.OoOOoOOoO.', 'OOYYOoOYYOO', 'OOYYOoOYYOO', 'OoOOOoOOOoO', 'OOYOYYYOYOO', 'OoOYYYYYOoO', '.OOOOoOOOO.', '..ooooooo..'] },
  bat: { label: 'MURCIÉLAGO', rows: ['..K.....K..', '..KK...KK..', 'U.KKKKKKK.U', 'UU.KRKRK.UU', 'UUU.KKK.UUU', 'UuUUKKKUUuU', 'U.uUWKWUu.U', '....KKK....', '.....K.....', '...........', '...........'] },
  heart: { label: 'CORAZÓN', rows: ['.RRR...RRR.', 'RRWRR.RRRRR', 'RWRRRRRRRRR', 'RRRRRRRRRRR', 'RRKKRRRKKRR', 'RRKKRRRKKRR', '.RPRRRRRPR.', '..RRKKKRR..', '...RRRRR...', '....RRR....', '.....R.....'] },
  crab: { label: 'CANGREJO', rows: ['RR.......RR', 'RRR.....RRR', '.R.W...W.R.', '.R.K...K.R.', '..RRRRRRR..', '.RRRRRRRRR.', 'RRRrRRRrRRR', 'RRRRKKKRRRR', '.RRRRRRRRR.', 'R.R.....R.R', 'R.R.....R.R'] },
  penguin: { label: 'PINGÜINO', rows: ['...XXXXX...', '..XXXXXXX..', '.XXWWXWWXX.', '.XWKWXWKWX.', '.XWWWOWWWX.', 'XXWWOOOWWXX', 'XXWWWWWWWXX', 'XXWWWWWWWXX', '.XWWWWWWWX.', '..XWWWWWX..', '..OO...OO..'] },
  shroom: { label: 'CHAMPI', rows: ['...RRRRR...', '..RWWRRRR..', '.RWWRRRWWR.', 'RRRRRRRWWRR', 'RRWWRRRRRRR', 'rrrrrrrrrrr', '...WWWWW...', '...WKWKW...', '...WPWPW...', '...WWWWW...', '....WWW....'] },
  frog: { label: 'RANITA', rows: ['.GG.....GG.', 'GWKG...GWKG', 'GKKGGGGGKKG', 'GGGGGGGGGGG', 'GPGGGGGGGPG', 'GGKGGGGGKGG', 'GGGKKKKKGGG', '.GGGGGGGGG.', 'QQGQQQQQGQQ', 'G.GGGGGGG.G', 'GG.......GG'] },
  bee: { label: 'ABEJITA', rows: ['...K...K...', '....K.K....', '.CC.YYY.CC.', 'CWCYYYYYCWC', '.CYKYYYKYC.', '..YYYYYYY..', '..KKKKKKK..', '..YYYYYYY..', '..KKKKKKK..', '...YYYYY...', '.....K.....'] },
  fox: { label: 'ZORRITO', rows: ['.F.......F.', '.FF.....FF.', '.FFFFFFFFF.', 'FFWFFFFFWFF', 'FFKFFFFFKFF', 'WWWFFFFFWWW', '.WWWWKWWWW.', '..WWWWWWW..', '..FFFFFFF.F', '..FFFFFFFFF', '..F.F..F.FW'] },
  panda: { label: 'PANDA', rows: ['.XX.....XX.', '.XXWWWWWXX.', '..WWWWWWW..', '.WXXWWWXXW.', 'WWXWXWXWXWW', 'WWXXWWWXXWW', 'WWWWWXWWWWW', '.WWWXXXWWW.', 'XXWWWWWWWXX', 'XXWWWWWWWXX', '.XX.....XX.'] },
  axolotl: { label: 'AJOLOTE', rows: ['R.........R', 'RR.PPPPP.RR', '.RPPPPPPPR.', 'RRPKPPPKPRR', '.RPKPPPKPR.', '..PPPPPPP..', '..PPPKPPP..', '..PPPPPPP..', '...PPPPP...', '..PP...PP..', '.PP.....PP.'] },
  ufo: { label: 'OVNI', rows: ['....CCC....', '...CWWCC...', '..CCGGGCC..', '..CGKGKGC..', 'LLLLLLLLLLL', 'LYLLYLLYLLY', '.lllllllll.', '...Y.Y.Y...', '..Y..Y..Y..', '.Y...Y...Y.', '...........'] },
};

// Trajes completos dibujados con formas. hole: dejan ver tu cara; face: tu cara
// va pintada encima del disfraz; eyesOnly: solo se ven tus ojos.
const hood = (x, y, ry = 12.6) => ell(x, y, 16, 14.5, 11.8, ry) || (y >= 21 && adxOf(x) <= 12.6);
const diamond = (x, y, cx, cy, r) => Math.abs(pxc(x) - cx) + Math.abs(pxc(y) - cy) <= r;
const AV_SUITS = {
  none: { label: 'SIN TRAJE' },
  banana: {
    label: 'PLÁTANO', hole: true,
    paint: (x, y) => {
      const adx = adxOf(x);
      if (x >= 15 && x <= 16 && y <= 2) return y === 0 ? 'n' : 'N';
      if (!hood(x, y) || (y < 9 && adx > 1.5 + (y - 1) * 1.45)) return null;
      if (y >= 27 && Math.floor(x / 4) % 2 === 0) return 'y';
      if (Math.abs(adx - 6) < 0.6 && y > 8) return 'y';
      return pxc(x) - 16 > 9 ? 'y' : 'Y';
    },
  },
  dino: {
    label: 'DINO', hole: true, teeth: true,
    paint: (x, y) => {
      for (const [cx, cy] of [[16, 1.5], [10.5, 2.8], [21.5, 2.8], [6.5, 6], [25.5, 6]]) if (diamond(x, y, cx, cy, 2.2)) return 'g';
      if (ell(x, y, 11, 6.5, 1.8, 1.8) || ell(x, y, 21, 6.5, 1.8, 1.8)) return (x === 11 || x === 21) && y === 7 ? 'K' : 'W';
      if (!hood(x, y)) return null;
      if (y >= 24 && adxOf(x) <= 5.6) return (y - 24) % 2 ? 'Y' : 'y';
      return 'G';
    },
  },
  duck: {
    label: 'PATO', hole: true,
    paint: (x, y) => {
      if ((x === 15 || x === 17) && y <= 1) return 'Y';
      if (x === 16 && y <= 2) return 'Y';
      if (ell(x, y, 16, 7.5, 6.8, 2.3)) return y >= 8 ? 'o' : (x === 14 || x === 18) && y === 7 ? 'o' : 'O';
      if (!hood(x, y)) return null;
      if (y >= 24 && adxOf(x) >= 8.5) return 'y';
      return 'Y';
    },
  },
  shark: {
    label: 'TIBURÓN', hole: true, teeth: 'both',
    paint: (x, y) => {
      if (y >= 0 && y <= 4 && x >= 14 && x <= 14 + (y + 1) * 1.1) return 'L';
      if (!hood(x, y)) return null;
      if (y >= 24 && adxOf(x) <= 7) return 'W';
      if ((x === 5 || x === 26) && y >= 15 && y <= 20 && y % 2 === 1) return 'l';
      if ((x === 7 || x === 24) && y === 10) return 'K';
      return 'L';
    },
  },
  frog: {
    label: 'RANA', hole: true,
    paint: (x, y) => {
      for (const cx of [10, 22]) {
        if (ell(x, y, cx, 4.5, 1.2, 1.2)) return 'K';
        if (ell(x, y, cx, 4.5, 2.5, 2.4)) return 'W';
        if (ell(x, y, cx, 4.8, 3.9, 3.7)) return 'G';
      }
      if (!hood(x, y)) return null;
      if (y >= 24 && adxOf(x) <= 6.5) return 'Q';
      return 'G';
    },
  },
  toast: {
    label: 'TOSTADA', face: true,
    paint: (x, y) => {
      const loaf = (xx, yy) => (yy >= 6 && yy <= 31 && adxOf(xx) <= 12) || ell(xx, yy, 10.5, 7, 6.2, 4.8) || ell(xx, yy, 21.5, 7, 6.2, 4.8);
      if (!loaf(x, y)) return null;
      if (x >= 19 && x <= 23 && y >= 9 && y <= 11) return x === 20 && y === 9 ? 'W' : 'Y';
      const crust = !loaf(x - 2, y) || !loaf(x + 2, y) || !loaf(x, y - 2) || (y >= 30);
      return crust ? 'N' : 'T';
    },
  },
  pizza: {
    label: 'PIZZA', face: true,
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y < 3 || y > 30 || adx > 13 - (y - 3) * 0.45) return null;
      if (y <= 5) return 'N';
      if (y === 6) return 'n';
      for (const [cx, cy, r] of [[9, 9, 2.2], [23, 9, 2.2], [16, 25.5, 1.8], [6, 7.4, 1.1], [26, 7.4, 1.1]]) if (ell(x, y, cx, cy, r, r)) return pxc(x) > cx ? 'r' : 'R';
      return 'Y';
    },
  },
  avocado: {
    label: 'AGUACATE', hole: true,
    paint: (x, y) => {
      const shape = (xx, yy) => ell(xx, yy, 16, 9.5, 8.6, 8) || ell(xx, yy, 16, 21.5, 12, 10.5);
      if (!shape(x, y)) return null;
      if (ell(x, y, 16, 26.5, 3.8, 3.4)) return x === 15 && y === 25 ? 'T' : 'N';
      return !shape(x - 2, y) || !shape(x + 2, y) || !shape(x, y - 2) || !shape(x, y + 2) ? 'g' : 'Q';
    },
  },
  hotdog: {
    label: 'PERRITO', hole: true,
    paint: (x, y) => {
      if (roundRect(x, y, 3, 28, 2, 8, 3)) return (y === 4 && x % 4 < 2) || (y === 5 && x % 4 >= 2) ? 'Y' : y >= 7 ? 'r' : 'R';
      if (ell(x, y, 7, 19, 4.6, 12.5) || ell(x, y, 25, 19, 4.6, 12.5) || ell(x, y, 16, 28.5, 12.5, 4)) return 'N';
      if (adxOf(x) <= 9 && y >= 8 && y <= 26) return 'R';
      return null;
    },
  },
  bearsuit: {
    label: 'OSO', hole: true,
    paint: (x, y) => {
      for (const cx of [7, 25]) {
        if (ell(x, y, cx, 5, 1.8, 1.8)) return 'n';
        if (ell(x, y, cx, 5, 3.4, 3.4)) return 'N';
      }
      if (!hood(x, y)) return null;
      if (y >= 24 && ell(x, y, 16, 29, 6, 5)) return 'T';
      return 'N';
    },
  },
  unicorn: {
    label: 'UNICORNIO', hole: true,
    paint: (x, y) => {
      const adx = adxOf(x);
      if (y <= 7 && adx <= (y + 0.5) * 0.32) return y % 2 ? 'y' : 'Y';
      for (const cx of [9, 23]) if (ell(x, y, cx, 4.5, 1.8, 2.8)) return ell(x, y, cx, 4.8, 0.8, 1.6) ? 'P' : 'W';
      if (!hood(x, y)) return null;
      // Crin de colores por el lado izquierdo.
      if (pxc(x) < 16 && !hood(x - 3, y) && y >= 3 && y <= 26) return ['R', 'O', 'Y', 'G', 'C', 'V'][Math.floor(y / 4) % 6];
      return 'W';
    },
  },
  cactus: {
    label: 'CACTUS', hole: true,
    paint: (x, y) => {
      if (ell(x, y, 16, 1.6, 1, 1)) return 'Y';
      if (diamond(x, y, 16, 1.6, 2.4)) return 'P';
      const arm = roundRect(x, y, 0, 4, 15, 26, 2) || roundRect(x, y, 27, 31, 13, 24, 2);
      if (!hood(x, y) && !arm) return null;
      if (x % 4 === 2 && y % 4 === 1) return 'W';
      return x % 4 === 0 ? 'g' : 'G';
    },
  },
  ninja: {
    label: 'NINJA', eyesOnly: true,
    paint: (x, y) => {
      const adx = adxOf(x);
      if (x >= 26 && x <= 30 && y >= 8 && y <= 13 && Math.abs(x - 26 - (y - 8) * 0.8) <= 1) return 'R';
      if (!hood(x, y)) return null;
      if (y >= 7 && y <= 8) return 'R';
      if (y >= 11 && y <= 16 && adx <= 9.5) return 'S';
      if (y >= 27 && y <= 28) return 'R';
      return 'X';
    },
  },
  ghost: {
    label: 'SÁBANA',
    paint: (x, y) => {
      const adx = adxOf(x);
      const bottom = 29 + Math.round(Math.sin(x * 0.9) * 1.3);
      if (!(ell(x, y, 16, 13, 11.5, 11) || (y >= 13 && y <= bottom && adx <= 11.5))) return null;
      if (ell(x, y, 12, 13.5, 1.8, 2.6) || ell(x, y, 20, 13.5, 1.8, 2.6)) return (x === 11 || x === 19) && y === 12 ? 'W' : 'K';
      if (ell(x, y, 16, 19.5, 1.6, 1.8)) return 'K';
      if (ell(x, y, 9.5, 17.5, 1.6, 0.9) || ell(x, y, 22.5, 17.5, 1.6, 0.9)) return 'P';
      return 'W';
    },
  },
  astro: {
    label: 'ASTRONAUTA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (x >= 22 && x <= 23 && y <= 3) return y === 0 ? 'R' : 'L';
      if (ell(x, y, 16, 14.5, 8.8, 7.8)) {
        if (Math.abs(pxc(x) - pxc(y) - 1) < 1.2 && y < 14) return 'W';
        return y > 17 ? 'u' : 'C';
      }
      if (ell(x, y, 16, 14, 12, 12)) return ell(x, y, 16, 14, 10.4, 10.4) ? 'W' : 'L';
      if (y >= 25 && adx <= 12) {
        if (y >= 26 && y <= 29 && adx <= 4) return y === 27 && adx <= 3 ? ['R', 'Y', 'C'][Math.floor((x - 13) / 2)] || 'L' : 'L';
        if (x >= 6 && x <= 8 && y >= 27 && y <= 28) return y === 27 ? 'R' : 'W';
        return 'W';
      }
      return null;
    },
  },
  robot: {
    label: 'MECA',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (ell(x, y, 16, 1.2, 1.4, 1.2)) return 'R';
      if (x >= 15 && x <= 16 && y >= 2 && y <= 4) return 'X';
      if ((x <= 4 || x >= 27) && y >= 10 && y <= 15 && adx <= 12.4) return 'l';
      if (roundRect(x, y, 5, 26, 5, 22, 2)) {
        if ((y >= 10 && y <= 14) && ((x >= 8 && x <= 13) || (x >= 18 && x <= 23))) return (x === 10 || x === 20) && y === 12 ? 'K' : (x === 9 || x === 19) && y === 11 ? 'W' : 'C';
        if (y >= 17 && y <= 19 && adx <= 5) return x % 2 ? 'l' : 'X';
        if ((x === 7 || x === 24) && (y === 7 || y === 20)) return 'l';
        return 'L';
      }
      if (y === 23 && adx <= 3) return 'l';
      if (y >= 24 && adx <= 12) return y >= 26 && y <= 28 && adx <= 4 ? (x % 3 === 0 ? 'R' : x % 3 === 1 ? 'G' : 'Y') : adx > 9 ? 'l' : 'L';
      return null;
    },
  },
  knight: {
    label: 'CABALLERO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (ell(x, y, 22, 3.5, 7, 3) && y <= 4) return y <= 2 ? 'R' : 'r';
      if (ell(x, y, 16, 12.5, 10.5, 11) || (y >= 12 && y <= 22 && adx <= 10.5)) {
        if ((y === 12 || y === 13) && adx <= 7.5) return 'K';
        if (y >= 17 && y <= 19 && adx <= 4 && x % 2 === 0) return 'K';
        if (adx <= 0.6 && y < 12) return 'l';
        return 'L';
      }
      if (y >= 24 && adx <= 12) {
        if ((adx <= 0.8 && y >= 25 && y <= 31) || (y === 27 && adx <= 3.5)) return 'R';
        return adx > 9 ? 'l' : 'L';
      }
      return null;
    },
  },
  skeleton: {
    label: 'ESQUELETO',
    paint: (x, y) => {
      const adx = adxOf(x);
      if (ell(x, y, 12, 12, 2.4, 2.8) || ell(x, y, 20, 12, 2.4, 2.8)) return 'K';
      if (y >= 15 && y <= 17 && adx <= (17 - y) * 0.6 + 0.5) return 'K';
      if (ell(x, y, 16, 11.5, 9.4, 9.6)) return 'W';
      if (y >= 18 && y <= 22 && adx <= 6.5) return y === 19 || y === 21 ? (x % 2 ? 'K' : 'W') : 'W';
      if (y >= 23 && adx <= 1) return 'W';
      if (y >= 24 && adx <= 11) return y % 2 === 0 && adx > 1.5 && adx <= 8.5 - (y - 24) * 0.3 ? 'W' : 'X';
      return null;
    },
  },
  box: {
    label: 'CAJA',
    paint: (x, y) => {
      if (y >= 2 && y <= 6 && ((x >= 3 && x <= 14 && y >= 6 - (x - 3) * 0.35) || (x >= 17 && x <= 28 && y >= 6 - (28 - x) * 0.35))) return 'n';
      if (x < 3 || x > 28 || y < 7) return null;
      if (y >= 13 && y <= 15 && x >= 7 && x <= 24) return (x === 11 || x === 12 || x === 19 || x === 20) && y === 14 ? 'W' : 'X';
      if (x >= 15 && x <= 16) return 'n';
      if (y >= 22 && y <= 24 && x >= 6 && x <= 12) return y === 23 && x >= 7 && x <= 11 ? 'X' : 'N';
      return 'N';
    },
  },
  chicken: {
    label: 'POLLO DE GOMA',
    paint: (x, y) => {
      const adx = adxOf(x);
      for (const [cx, cy] of [[13, 2.2], [16, 1.4], [19, 2.2]]) if (ell(x, y, cx, cy, 1.9, 1.9)) return 'R';
      if (ell(x, y, 12, 9, 1.2, 1.4) || ell(x, y, 20, 9, 1.2, 1.4)) return (x === 11 || x === 19) && y === 8 ? 'W' : 'K';
      if (y >= 12 && y <= 15 && adx <= 3.2 - (y - 12) * 0.8) return y === 12 ? 'o' : 'O';
      if (y >= 16 && y <= 18 && adx <= 1.2) return 'R';
      if (ell(x, y, 16, 10.5, 8.2, 8)) return 'Y';
      if (y >= 30 && (adx >= 3 && adx <= 6)) return 'O';
      if (ell(x, y, 5.5, 25, 3, 4) || ell(x, y, 26.5, 25, 3, 4)) return 'y';
      if (ell(x, y, 16, 25, 11, 6.5) || (y >= 17 && y <= 21 && adx <= 5)) return 'Y';
      return null;
    },
  },
  jack: {
    label: 'CALABAZA', body: true,
    paint: (x, y) => {
      if (x >= 15 && x <= 16 && y <= 2) return 'G';
      if (x === 17 && y === 1) return 'G';
      if (!ell(x, y, 16, 12.5, 12.4, 10.5)) return null;
      const adx = adxOf(x);
      if (y >= 9 && y <= 13 && Math.abs(adx - 5) <= (y - 9) * 0.55 + 0.4) return 'Y';
      if (y >= 14 && y <= 15 && adx <= 1) return 'Y';
      if (y >= 17 && y <= 19 && adx <= 7 - (y - 17) * 0.8 && !(y === 17 && x % 3 === 0)) return 'Y';
      return [5, 10, 21, 26].includes(x) ? 'o' : 'O';
    },
  },
};

const AV_SKINS = ['#ffd9b8', '#f1b98c', '#c98a5a', '#8d5a3b', '#5ad06a', '#7ab8ff', '#b9bccb', '#ff8ad8', '#ffe14a', '#ffe9d9', '#e0a070', '#a0673f', '#5e3a22', '#3d2516', '#c86bff', '#7df9ff', '#ff8a5c'];
const AV_CLOTH = ['#ff4d5a', '#ffb547', '#ffe14a', '#3ddc97', '#3dc8ff', '#7c5cff', '#ff4d8d', '#f2f2f2', '#2a2a3a', '#8b5a2b', '#1d3a8a', '#7a1b2b', '#9aa7bd', '#4a6a2a', '#ffb6c1', '#a0f0d0', '#111111', '#ff8a1f'];
// Colores de pelo: naturales primero; después, los de la ropa (tintes).
const AV_HAIRC = ['#2a1d14', '#5e3a22', '#8b5a2b', '#e8c26a', '#ff8a1f', '#c9d2e3', '#151515', '#b8452c', ...AV_CLOTH];
const AV_EYECOL = ['#5a3a20', '#3d8bff', '#2fa84f', '#9a7a2b', '#7c5cff', '#e23c4a', '#7a8699', '#e0b21d', '#151515', '#3dc8ff'];
const AV_BGS = ['accent', '#141022', '#0f2a3a', '#3a0f2a', '#163a12', '#3a2a0f', '#000000', '#2b2d42', '#3a1212', '#0c3a36', '#ffe8a8', '#f2f2f2'];
const AV_BGFX = { plain: 'LISO', checker: 'CUADROS', stars: 'ESTRELLAS', rays: 'RAYOS', grid: 'REJILLA', sunset: 'ATARDECER', galaxy: 'GALAXIA', matrix: 'MATRIZ', hearts: 'CORAZONES', clouds: 'NUBES', pumpkins: 'NOCHE DE BRUJAS', snow: 'NIEVE' };
const AV_FRAMES = { none: 'SIN MARCO', pixel: 'PIXEL', gold: 'ORO', neon: 'NEON', rainbow: 'ARCOIRIS', wood: 'MADERA', ice: 'HIELO', fire: 'FUEGO', candy: 'CARAMELO', diamond: 'DIAMANTE', glitch: 'GLITCH' };
const FRAME_COLORS = {
  pixel: ['#ffffff'], gold: ['#ffd84d', '#b8860b'], wood: ['#8b5a2b', '#5e3b1a', '#a8703a'], ice: ['#bdf3ff', '#6fd3ff', '#ffffff'],
  fire: ['#ff4d1a', '#ffb547', '#ffe14a', '#ff7a1a'], candy: ['#ff4d8d', '#ff4d8d', '#ffffff', '#ffffff'], diamond: ['#7df9ff', '#ffffff', '#b48cff', '#7df9ff'],
  rainbow: ['#ff4d5a', '#ffb547', '#ffe14a', '#3ddc97', '#3dc8ff', '#7c5cff'], glitch: ['#ff00ff', '#00ffff', '#000000', '#ffffff', '#00ff66'],
};

const AV_DEFAULT = {
  head: 'round', eyes: 'normal', eyec: 0, brows: 'normal', nose: 'small', mouth: 'smile', fx: 'none',
  hair: 'short', hairc: 1, hat: 'cap', hatc: 0, top: 'tee', skin: 0, shirt: 5, shirt2: 7,
  acc: 'none', pet: 'none', suit: 'none', bg: 'accent', bgfx: 'stars', frame: 'neon',
};

// Estilos rápidos para la taquilla (se aplican encima de lo que llevas).
const AV_PRESETS = {
  manface: { label: 'MAN FACE', set: { eyes: 'manface', brows: 'manface', mouth: 'manface', nose: 'none', fx: 'none', suit: 'none' } },
  mewing: { label: 'MEWING', set: { head: 'mewing', eyes: 'hunter', brows: 'mewing', mouth: 'flat', nose: 'sharp', fx: 'jawline', hair: 'slick', hat: 'none', suit: 'none' } },
  cute: { label: 'ADORABLE', set: { head: 'round', eyes: 'cute', brows: 'thin', mouth: 'uwu', nose: 'dot', fx: 'rosy', suit: 'none' } },
  villain: { label: 'VILLANO', set: { eyes: 'angry2', brows: 'angry', mouth: 'smirk', fx: 'none', suit: 'none' } },
  sleepy: { label: 'SUEÑO', set: { eyes: 'sleepy', brows: 'sad', mouth: 'drool', fx: 'bags', suit: 'none' } },
  derp: { label: 'BOBO', set: { eyes: 'derp', brows: 'raised', mouth: 'bucktooth', fx: 'none', suit: 'none' } },
};

// Las configuraciones de antes (pelo y gorro en la misma pieza, sin cejas ni
// ropa) se convierten al vuelo.
const AV_OLD_HAIR = ['spiky', 'long', 'bob', 'ponytail', 'bun', 'curly', 'pigtails', 'fringe', 'afro', 'mohawk'];
function avConfig(cfg) {
  const c = { ...AV_DEFAULT, ...(cfg || {}) };
  if (cfg && cfg.hair === undefined) {
    if (AV_OLD_HAIR.includes(cfg.hat)) {
      c.hair = cfg.hat;
      c.hat = 'none';
      c.hairc = 8 + (cfg.hatc ?? 0);
    } else c.hair = 'short';
    if (cfg.eyes === 'angry') c.brows = 'angry';
  }
  return c;
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function cssAccent() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  return /^#[0-9a-f]{6}$/i.test(v) ? v : '#7c5cff';
}

// Fondo del retrato (dibujo según bgfx) en una rejilla de 18.
function paintAvatarBg(ctx, c, accent, N, cell) {
  const px = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * cell, y * cell, cell, cell);
  };
  const size = N * cell;
  const presets = { sunset: '#2a0f3a', galaxy: '#0d0620', matrix: '#000a02', clouds: '#3d8bff', pumpkins: '#140a26', snow: '#0f1d3a' };
  const bg = presets[c.bgfx] && c.bg === 'accent' ? presets[c.bgfx] : c.bg === 'accent' ? shade(accent, 0.32) : c.bg;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const light = c.bg === 'accent' ? shade(accent, 0.55) : shade(bg === '#000000' ? '#202020' : bg, 1.35);
  const rnd = seededRng(`${c.bgfx}|${bg}`);
  if (c.bgfx === 'checker') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) (x + y) % 2 && px(x, y, light);
  if (c.bgfx === 'grid') for (let i = 0; i < N; i += 3) for (let j = 0; j < N; j++) px(i, j, light), px(j, i, light);
  if (c.bgfx === 'stars') for (const [x, y] of [[2, 2], [14, 3], [4, 9], [15, 11], [12, 1], [1, 14], [9, 2]]) px(x, y, '#ffffff');
  if (c.bgfx === 'rays') {
    ctx.save();
    ctx.translate(size / 2, size * 0.45);
    ctx.fillStyle = light;
    for (let i = 0; i < 12; i += 2) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
      ctx.fill();
    }
    ctx.restore();
  }
  if (c.bgfx === 'sunset') {
    const sun = ['#ffe14a', '#ffc04a', '#ff9a4a', '#ff6b6b', '#ff4d8d', '#d63cc8'];
    for (let y = 2; y < 12; y++) {
      const w = Math.round(Math.sqrt(Math.max(0, 25 - (y - 7) ** 2)) * 1.25);
      if (y > 7 && y % 2 === 0) continue;
      for (let x = 9 - w; x < 9 + w; x++) px(x, y, sun[Math.min(5, Math.floor((y - 2) / 1.7))]);
    }
    for (let x = 0; x < N; x++) px(x, 12, '#ff4d8d');
    for (let y = 13; y < N; y++) for (let x = 0; x < N; x++) if ((x + (y > 14 ? 1 : 0)) % 4 === 0 || y === 15) px(x, y, '#7c2bd6');
  }
  if (c.bgfx === 'galaxy') {
    for (let i = 0; i < 40; i++) {
      const a = i * 0.5;
      const r = i * 0.22;
      px(Math.round(9 + Math.cos(a) * r), Math.round(9 + Math.sin(a) * r * 0.7), ['#5b2bd6', '#c86bff', '#3d8bff'][i % 3]);
    }
    for (let i = 0; i < 14; i++) px(Math.floor(rnd() * N), Math.floor(rnd() * N), '#ffffff');
  }
  if (c.bgfx === 'matrix') for (let x = 0; x < N; x += 2) { const len = 3 + Math.floor(rnd() * 8); const y0 = Math.floor(rnd() * N); for (let k = 0; k < len; k++) px(x, (y0 + k) % N, k === len - 1 ? '#b6ffc8' : k > len - 4 ? '#3ddc5a' : '#0f6b25'); }
  if (c.bgfx === 'hearts') for (const [x, y] of [[2, 2], [13, 4], [3, 12], [14, 13], [8, 1]]) for (const [dx, dy] of [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) px(x + dx - 1, y + dy, '#ff4d8d');
  if (c.bgfx === 'clouds') {
    for (let y = 12; y < N; y++) for (let x = 0; x < N; x++) px(x, y, y === 12 ? '#9fd0ff' : '#6fb2ff');
    for (const [x, y] of [[1, 3], [11, 6], [6, 1]]) for (const [dx, dy] of [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1]]) px(x + dx, y + dy, '#ffffff');
  }
  if (c.bgfx === 'pumpkins') {
    for (const [x, y] of [[13, 2], [14, 2], [14, 3]]) px(x, y, '#fff6c2');
    for (const [x, y] of [[1, 13], [14, 14]]) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [0, 2], [2, 2]]) px(x + dx, y + dy, dy === 0 ? '#3ddc5a' : '#ff8a1f');
    for (let i = 0; i < 6; i++) px(Math.floor(rnd() * N), Math.floor(rnd() * 8), '#c86bff');
  }
  if (c.bgfx === 'snow') {
    for (let i = 0; i < 26; i++) px(Math.floor(rnd() * N), Math.floor(rnd() * N), '#ffffff');
    for (let x = 0; x < N; x++) px(x, N - 1, '#e8f4ff'), x % 3 && px(x, N - 2, '#e8f4ff');
  }
}

// Devuelve el personaje como data URL (PNG pixelado). «cell» es el tamaño de
// antes (18 casillas): la imagen mide 18 × cell píxeles.
const heroCache = new Map();
function heroAvatarUrl(cfg, cell = 8) {
  const c = avConfig(cfg);
  const accent = cssAccent();
  const u = Math.max(2, Math.round(cell / 2));
  const key = `${JSON.stringify(c)}|${accent}|${u}`;
  if (heroCache.has(key)) return heroCache.get(key);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 36 * u;
  const ctx = cv.getContext('2d');
  paintAvatarBg(ctx, c, accent, 18, u * 2);

  const skin = AV_SKINS[c.skin] || AV_SKINS[0];
  const cloth = AV_CLOTH[c.shirt] || AV_CLOTH[5];
  const cloth2 = AV_CLOTH[c.shirt2] || AV_CLOTH[7];
  const hair = AV_HAIRC[c.hairc] || AV_HAIRC[1];
  const hatc = AV_CLOTH[c.hatc] || AV_CLOTH[0];
  const pal = {
    K: '#120d1c', S: skin, s: shade(skin, 0.8), I: AV_EYECOL[c.eyec] || AV_EYECOL[0], W: '#ffffff', M: '#5a1424',
    H: hair, E: shade(hair, 0.62), h: shade(hair, 1.3), A: hatc, a: shade(hatc, 0.72), B: cloth, b: shade(cloth, 0.72), D: cloth2,
    X: '#1d1a26', R: '#ff4d5a', r: '#b8303c', P: '#ff8ad8', Y: '#ffd84d', y: '#c9a227', C: '#6ff3ff', G: '#4cd964', g: '#2a8a3a',
    O: '#ff8a1f', o: '#c25a00', N: '#a0682e', n: '#6e4520', L: '#a7b3c8', l: '#6e7a8f', T: '#e8b25c', V: '#7c5cff',
    Q: '#c8e86a', F: '#ff7a2a', U: '#7a4ab8', u: '#3d2a6a',
  };
  if (c.suit === 'ghost') pal.W = '#eef2ff';

  const grid = Array.from({ length: AVN }, () => Array(AVN).fill(null));
  const set = (x, y, ch) => {
    if (ch && pal[ch] && x >= 0 && x < AVN && y >= 0 && y < AVN) grid[y][x] = ch;
  };
  const pat = (rows, x0, y0) =>
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== '.') set(x0 + x, y0 + y, row[x]);
    });
  const fill = (fn) => {
    for (let y = 0; y < AVN; y++) for (let x = 0; x < AVN; x++) set(x, y, fn(x, y));
  };

  const head = AV_HEADS[c.head] || AV_HEADS.round;
  const ex = head.ex || 0;
  const inHead = (x, y) => x >= 0 && y >= 0 && x < AVN && y < AVN && !!head.inside(x, y);
  const eyes = AV_EYES[c.eyes] || AV_EYES.normal;
  const brows = AV_BROWS[c.brows] || AV_BROWS.normal;
  const nose = AV_NOSES[c.nose] || AV_NOSES.small;
  const mouth = AV_MOUTHS[c.mouth] || AV_MOUTHS.smile;
  const fx = AV_FX[c.fx] || AV_FX.none;
  const acc = AV_ACCS[c.acc] || AV_ACCS.none;
  const hairStyle = AV_HAIR[c.hair] || AV_HAIR.short;
  const hat = AV_HATS[c.hat] || AV_HATS.none;
  const top = AV_TOPS[c.top] || AV_TOPS.tee;

  const drawEyes = () => {
    if (eyes.full != null) return pat(eyes.rows, eyes.full, eyes.y);
    pat(eyes.rows, 8 + ex, eyes.y);
    pat(eyes.rowsR || eyes.rows, 18 - ex, eyes.y);
  };
  const drawBrows = () => {
    if (brows.full != null) return pat(brows.rows, brows.full, brows.y);
    pat(brows.rows, 8 + ex, brows.y);
    pat(brows.mirror ? brows.rows.map((r) => [...r].reverse().join('')) : brows.rows, 18 - ex, brows.y);
  };
  const drawFace = ({ noBrows = false } = {}) => {
    fx.paint?.(set, inHead);
    if (!noBrows) drawBrows();
    drawEyes();
    pat(nose.rows, nose.x, nose.y);
    pat(mouth.rows, mouth.x ?? 12, mouth.y);
  };
  // Textura del pelo: mechones oscuros, brillo arriba a la izquierda.
  const hairLetter = (x, y) => {
    if (hairStyle.tex === 'stipple') return (x + y) % 2 ? 'H' : 'E';
    if (hairStyle.tex === 'shine') return (x - y + 40) % 7 === 0 ? 'h' : 'H';
    if (hairStyle.tex === 'curl') return (x * 2 + y) % 5 === 0 ? 'E' : (x + y * 3) % 7 === 0 ? 'h' : 'H';
    if (hairStyle.part && x === hairStyle.part && y <= 8) return 'E';
    if (hairStyle.braid) return y % 3 === 0 ? 'E' : 'H';
    if (ell(x, y, 12, 5.5, 3.5, 1.4)) return 'h';
    return (x * 3 + y * 5) % 11 === 0 ? 'E' : 'H';
  };

  const suit = AV_SUITS[c.suit];
  if (suit && suit.paint) {
    if (suit.body) fill((x, y) => (inTorso(x, y) ? top.paint(x, y) : null));
    fill((x, y) => suit.paint(x, y));
    if (suit.hole) {
      // Hueco ovalado para la cara, con un borde fino.
      const fillCh = suit.hole === true ? 'S' : suit.hole;
      const inHole = (x, y) => x >= 8 && x <= 23 && y >= 10 && y <= 23 && ell(x, y, 16, 17, 8.3, 7.6);
      for (let y = 8; y < 26; y++)
        for (let x = 6; x < 26; x++) {
          if (inHole(x, y)) grid[y][x] = fillCh;
          else if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => inHole(x + dx, y + dy))) grid[y][x] = 'K';
        }
      // Dientes en el borde del hueco (arriba, o arriba y abajo).
      if (suit.teeth) for (let x = 9; x <= 22; x++) if (Math.floor(x / 2) % 2 === 0) for (const ty of suit.teeth === 'both' ? [10, 23] : [10]) if (inHole(x, ty)) set(x, ty, 'W');
      drawFace({ noBrows: !!suit.teeth });
      if (acc.paint && !['headset', 'mic', 'earbuds', 'earrings', 'flower', 'chain', 'bowtie'].includes(c.acc)) fill((x, y) => (inHole(x, y) ? acc.paint(x, y) : null));
    } else if (suit.face) drawFace();
    else if (suit.eyesOnly) drawEyes();
  } else {
    // Capas de atrás hacia delante.
    if (hairStyle.back) fill((x, y) => (hairStyle.back(x, y, head) ? hairLetter(x, y) : null));
    if (top.back) fill((x, y) => (top.back(x, y) ? top.backCol || 'B' : null));
    fill((x, y) => (inTorso(x, y) ? top.paint(x, y) : null));
    fill((x, y) => (adxOf(x) <= 2.6 && y >= 20 && y <= 25 && !grid[y][x] ? (y <= 22 ? 's' : 'S') : null));
    if (head.ears) fill((x, y) => (ell(x, y, 6.6, 16, 1.7, 2.6) || ell(x, y, 25.4, 16, 1.7, 2.6) ? (ell(x, y, 6.9, 16, 0.7, 1.4) || ell(x, y, 25.1, 16, 0.7, 1.4) ? 's' : 'S') : null));
    fill((x, y) => head.inside(x, y));
    drawFace();
    if (hairStyle.front) fill((x, y) => (hairStyle.front(x, y, head) ? hairLetter(x, y) : null));
    for (const [x, y] of hairStyle.tie || []) set(x, y, 'R');
    if (acc.paint) fill((x, y) => acc.paint(x, y));
    if (hat.paint) fill((x, y) => hat.paint(x, y));
  }

  // Mascota abajo a la derecha, con su contorno.
  const pet = AV_PETS[c.pet];
  if (pet && pet.rows.length) {
    const x0 = 20;
    const y0 = 20;
    const inPet = (x, y) => {
      const ch = pet.rows[y - y0]?.[x - x0];
      return ch && ch !== '.';
    };
    for (let y = y0 - 1; y < AVN; y++) for (let x = x0 - 1; x < AVN; x++) if (!inPet(x, y) && [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => inPet(x + dx, y + dy))) grid[y][x] = 'K';
    pat(pet.rows, x0, y0);
  }

  // Contorno automático alrededor de todo lo que toca el fondo.
  const empty = (x, y) => y < 0 || y >= AVN || x < 0 || x >= AVN || !grid[y][x];
  const ringPx = [];
  for (let y = 0; y < AVN; y++) for (let x = 0; x < AVN; x++) if (!grid[y][x] && (!empty(x + 1, y) || !empty(x - 1, y) || !empty(x, y + 1) || !empty(x, y - 1))) ringPx.push([x, y]);
  for (const [x, y] of ringPx) grid[y][x] = 'K';

  // Sombreado: 2 píxeles de sombra abajo a la derecha, 1 de luz arriba a la izquierda.
  const SHADE = new Set(['S', 'B', 'D', 'H', 'A', 'Y', 'G', 'O', 'W', 'L', 'N', 'T', 'P', 'C', 'R', 'V', 'X']);
  const outer = (x, y) => empty(x, y) || (grid[y][x] === 'K' && (empty(x + 1, y) || empty(x - 1, y) || empty(x, y + 1) || empty(x, y - 1)));
  const out = Array.from({ length: AVN }, () => Array(AVN).fill(null));
  for (let y = 0; y < AVN; y++)
    for (let x = 0; x < AVN; x++) {
      const ch = grid[y][x];
      if (!ch) continue;
      let col = pal[ch];
      const inFace = (ch === 'W' || ch === 'C' || ch === 'X') && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ['S', 'I', 'K'].includes(grid[y + dy]?.[x + dx]) && grid[y + dy][x + dx] !== 'K');
      if (SHADE.has(ch) && !inFace) {
        const dark1 = outer(x + 1, y) || outer(x, y + 1);
        const dark2 = outer(x + 2, y) || outer(x, y + 2);
        const lit = outer(x - 1, y) || outer(x, y - 1);
        if (dark1 && !lit) col = shade(col, 0.76);
        else if (dark2 && !lit) col = shade(col, 0.88);
        else if (lit && !dark1) col = shade(col, 1.16);
      }
      out[y][x] = col;
    }
  for (let y = 0; y < AVN; y++)
    for (let x = 0; x < AVN; x++) {
      if (!out[y][x]) continue;
      ctx.fillStyle = out[y][x];
      ctx.fillRect((x + 2) * u, (y + 2) * u, u, u);
    }

  // Marco (2 píxeles de grosor, en la rejilla de 18).
  if (c.frame !== 'none') {
    const ringCols = c.frame === 'neon' ? [accent, shade(accent, 1.4)] : FRAME_COLORS[c.frame] || ['#fff'];
    const N = 18;
    const fpx = (x, y, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x * u * 2, y * u * 2, u * 2, u * 2);
    };
    let i = 0;
    for (let k = 0; k < N; k++) for (const [x, y] of [[k, 0], [N - 1, k], [N - 1 - k, N - 1], [0, N - 1 - k]]) fpx(x, y, ringCols[i++ % ringCols.length]);
    if (c.frame === 'diamond') for (const [x, y] of [[0, 0], [N - 1, 0], [0, N - 1], [N - 1, N - 1]]) fpx(x, y, '#ffffff');
  }
  const url = cv.toDataURL();
  if (heroCache.size > 500) heroCache.clear();
  heroCache.set(key, url);
  return url;
}

// Solo la mascota, con su contorno (para que se pasee por la pantalla).
function petSpriteUrl(id, cell = 6) {
  const pet = AV_PETS[id];
  if (!pet || !pet.rows.length) return null;
  const pal = { K: '#120d1c', W: '#ffffff', R: '#ff4d5a', r: '#b8303c', Y: '#ffd84d', y: '#c9a227', C: '#6ff3ff', P: '#ff8ad8', O: '#ff8a1f', o: '#c25a00', G: '#4cd964', g: '#2a8a3a', N: '#a0682e', n: '#6e4520', L: '#a7b3c8', l: '#6e7a8f', X: '#1d1a26', Q: '#c8e86a', F: '#ff7a2a', U: '#7a4ab8', u: '#3d2a6a' };
  const n = pet.rows.length + 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n * cell;
  const ctx = cv.getContext('2d');
  const at = (x, y) => pet.rows[y - 1]?.[x - 1] && pet.rows[y - 1][x - 1] !== '.';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let col = null;
      if (at(x, y)) col = pal[pet.rows[y - 1][x - 1]];
      else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) col = pal.K;
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  return cv.toDataURL();
}

// Personaje al azar (solo con piezas que tengas).
function randomHero() {
  const own = (slot) => (id) => typeof cosmeticOwned !== 'function' || cosmeticOwned(slot, id);
  const pick = (o, slot) => {
    const k = Object.keys(o).filter(own(slot));
    return k[Math.floor(Math.random() * k.length)];
  };
  const idx = (a) => Math.floor(Math.random() * a.length);
  const maybe = (p, v) => (Math.random() < p ? v : 'none');
  return {
    head: pick(AV_HEADS, 'head'), eyes: pick(AV_EYES, 'eyes'), eyec: idx(AV_EYECOL), brows: pick(AV_BROWS, 'brows'), nose: pick(AV_NOSES, 'nose'),
    mouth: pick(AV_MOUTHS, 'mouth'), fx: maybe(0.4, pick(AV_FX, 'fx')), hair: pick(AV_HAIR, 'hair'), hairc: idx(AV_HAIRC), hat: maybe(0.45, pick(AV_HATS, 'hat')),
    hatc: idx(AV_CLOTH), top: pick(AV_TOPS, 'top'), skin: idx(AV_SKINS), shirt: idx(AV_CLOTH), shirt2: idx(AV_CLOTH), acc: maybe(0.5, pick(AV_ACCS, 'acc')),
    pet: maybe(0.5, pick(AV_PETS, 'pet')), suit: 'none', bg: AV_BGS[idx(AV_BGS)], bgfx: pick(AV_BGFX, 'bgfx'), frame: pick(AV_FRAMES, 'frame'),
  };
}
