// Personaje pixelado por piezas: cabeza, ojos, boca, pelo o sombrero, colores,
// fondo y marco. Se pinta en un lienzo de 18×18 (16 de personaje + 1 de marco).
//
// Letras de las piezas: K contorno · S piel · s sombra de piel · B ropa ·
// b sombra de ropa · H sombrero · W blanco · R rojo · Y oro · C cian · M boca.

const AV_HEADS = {
  round: { label: 'REDONDA', rows: ['', '', '', '.....KKKKKK.....', '....KSSSSSSK....', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KsSSSSSSsK...', '....KsSSSSsK....', '.....KKKKKK.....'] },
  square: { label: 'CUADRADA', rows: ['', '', '', '...KKKKKKKKKK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '...KsSSSSSSsK...', '...KssssssssK...', '...KKKKKKKKKK...'] },
  alien: { label: 'ALIEN', rows: ['', '', '', '...KKKKKKKKKK...', '..KSSSSSSSSSSK..', '..KSSSSSSSSSSK..', '..KSSSSSSSSSSK..', '...KSSSSSSSSK...', '...KSSSSSSSSK...', '....KSSSSSSK....', '....KsSSSSsK....', '.....KssssK.....', '......KKKK......'] },
  slime: { label: 'BLANDI', rows: ['', '', '', '', '.......KK.......', '.....KKSSKK.....', '....KSSSSSSK....', '...KSSSSSSSSK...', '..KSSSSSSSSSSK..', '..KSSSSSSSSSSK..', '..KsSSSSSSSSsK..', '..KssssssssssK..', '...KKKKKKKKKK...'] },
};
const AV_BODY = ['', '', '', '', '', '', '', '', '', '', '', '', '', '....KBBBBBBK....', '...KBBBBBBBBK...', '...KbBBBBBBbK...'];

const AV_EYES = {
  dots: { label: 'PUNTOS', y: 6, rows: ['.....K....K.....', '.....K....K.....'] },
  big: { label: 'GRANDES', y: 6, rows: ['....WW....WW....', '....WK....KW....'] },
  happy: { label: 'FELIZ', y: 6, rows: ['.....K....K.....', '....K.K..K.K....'] },
  angry: { label: 'ENFADO', y: 5, rows: ['....KK....KK....', '.....K....K.....', '.....K....K.....'] },
  shades: { label: 'GAFAS', y: 6, rows: ['...KKKKKKKKKK...', '....KCK..KCK....'] },
  visor: { label: 'VISOR', y: 6, rows: ['...KKKKKKKKKK...', '...KRRRRRRRRK...', '...KKKKKKKKKK...'] },
  cyclops: { label: 'CICLOPE', y: 6, rows: ['......WWWW......', '......WKKW......'] },
  sleepy: { label: 'DORMIDO', y: 7, rows: ['....KKK..KKK....'] },
};

const AV_MOUTHS = {
  smile: { label: 'SONRISA', y: 9, rows: ['.....K....K.....', '......KKKK......'] },
  flat: { label: 'SERIO', y: 10, rows: ['......KKKK......'] },
  open: { label: 'GRITO', y: 9, rows: ['......KKKK......', '......KMMK......', '.......KK.......'] },
  grin: { label: 'DIENTES', y: 9, rows: ['.....KKKKKK.....', '.....KWKWKK.....'] },
  tongue: { label: 'LENGUA', y: 9, rows: ['......KKKK......', '.......RR.......'] },
  mustache: { label: 'BIGOTE', y: 9, rows: ['....KKKKKKKK....', '....K......K....'] },
  none: { label: 'NADA', y: 10, rows: [] },
};

const AV_HATS = {
  none: { label: 'NADA', rows: [] },
  cap: { label: 'GORRA', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHHHH.'] },
  spiky: { label: 'PINCHOS', rows: ['', '....H..HH..H....', '....HH.HH.HH....', '...HHHHHHHHHH...', '...HHHHHHHHHH...', '...HH......HH...'] },
  long: { label: 'MELENA', rows: ['', '', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHH......HHH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..'] },
  crown: { label: 'CORONA', rows: ['', '....Y..YY..Y....', '....YY.YY.YY....', '....YYYYYYYY....'] },
  wizard: { label: 'MAGO', rows: ['.......HH.......', '......HHHH......', '.....HHYHHH.....', '...HHHHHHHHHH...'] },
  phones: { label: 'CASCOS', rows: ['', '', '....HHHHHHHH....', '...H........H...', '..H..........H..', '', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..'] },
  antenna: { label: 'ANTENA', rows: ['.......RR.......', '.......RR.......', '........K.......'] },
  band: { label: 'NINJA', rows: ['', '', '', '', '...HHHHHHHHHHHH.', '.............HH.', '..............H.'] },
  horns: { label: 'CUERNOS', rows: ['', '..W..........W..', '..WW........WW..', '...WW......WW...'] },
};

const AV_SKINS = ['#ffd9b8', '#f1b98c', '#c98a5a', '#8d5a3b', '#5ad06a', '#7ab8ff', '#b9bccb', '#ff8ad8', '#ffe14a'];
const AV_CLOTH = ['#ff4d5a', '#ffb547', '#ffe14a', '#3ddc97', '#3dc8ff', '#7c5cff', '#ff4d8d', '#f2f2f2', '#2a2a3a', '#8b5a2b'];
const AV_BGS = ['accent', '#141022', '#0f2a3a', '#3a0f2a', '#163a12', '#3a2a0f', '#000000', '#2b2d42'];
const AV_BGFX = { plain: 'LISO', checker: 'CUADROS', stars: 'ESTRELLAS', rays: 'RAYOS', grid: 'REJILLA' };
const AV_FRAMES = { none: 'SIN MARCO', pixel: 'PIXEL', gold: 'ORO', neon: 'NEON', rainbow: 'ARCOIRIS' };

const AV_DEFAULT = { head: 'round', eyes: 'big', mouth: 'smile', hat: 'cap', skin: 0, shirt: 5, hatc: 0, bg: 'accent', bgfx: 'stars', frame: 'neon' };

function avConfig(cfg) {
  return { ...AV_DEFAULT, ...(cfg || {}) };
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function cssAccent() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  return /^#[0-9a-f]{6}$/i.test(v) ? v : '#7c5cff';
}

// Devuelve el personaje como data URL (PNG pixelado).
const heroCache = new Map();
function heroAvatarUrl(cfg, cell = 8) {
  const c = avConfig(cfg);
  const accent = cssAccent();
  const key = `${JSON.stringify(c)}|${accent}|${cell}`;
  if (heroCache.has(key)) return heroCache.get(key);
  const N = 18;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N * cell;
  const ctx = cv.getContext('2d');
  const px = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * cell, y * cell, cell, cell);
  };

  // Fondo
  const bg = c.bg === 'accent' ? shade(accent, 0.32) : c.bg;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cv.width, cv.height);
  const light = c.bg === 'accent' ? shade(accent, 0.55) : shade(bg === '#000000' ? '#202020' : bg, 1.6);
  if (c.bgfx === 'checker') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) (x + y) % 2 && px(x, y, light);
  if (c.bgfx === 'grid') for (let i = 0; i < N; i += 3) for (let j = 0; j < N; j++) px(i, j, light), px(j, i, light);
  if (c.bgfx === 'stars') for (const [x, y] of [[2, 2], [14, 3], [4, 9], [15, 11], [12, 1], [1, 14], [9, 2]]) px(x, y, '#ffffff');
  if (c.bgfx === 'rays') {
    ctx.save();
    ctx.translate(cv.width / 2, cv.height * 0.45);
    ctx.fillStyle = light;
    for (let i = 0; i < 12; i += 2) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, cv.width, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
      ctx.fill();
    }
    ctx.restore();
  }

  const skin = AV_SKINS[c.skin] || AV_SKINS[0];
  const cloth = AV_CLOTH[c.shirt] || AV_CLOTH[5];
  const hatc = AV_CLOTH[c.hatc] || AV_CLOTH[0];
  const pal = { K: '#0b0b12', S: skin, s: shade(skin, 0.78), B: cloth, b: shade(cloth, 0.7), H: hatc, W: '#ffffff', R: '#ff4d5a', Y: '#ffd84d', C: '#6ff3ff', M: '#7a1b2b' };
  const draw = (rows, y0 = 0) =>
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (row[x] !== '.' && pal[row[x]]) px(x + 1, y + y0 + 1, pal[row[x]]);
    });
  const hat = AV_HATS[c.hat] || AV_HATS.none;
  // La melena va por detrás de la cabeza; el resto, por delante.
  if (c.hat === 'long') draw(hat.rows);
  draw(AV_BODY);
  draw((AV_HEADS[c.head] || AV_HEADS.round).rows);
  const eyes = AV_EYES[c.eyes] || AV_EYES.dots;
  draw(eyes.rows, eyes.y);
  const mouth = AV_MOUTHS[c.mouth] || AV_MOUTHS.smile;
  draw(mouth.rows, mouth.y);
  if (c.hat !== 'long') draw(hat.rows);
  else draw(hat.rows.slice(0, 5));

  // Marco
  if (c.frame !== 'none') {
    const ring = { pixel: ['#ffffff'], gold: ['#ffd84d', '#b8860b'], neon: [accent, shade(accent, 1.4)], rainbow: ['#ff4d5a', '#ffb547', '#ffe14a', '#3ddc97', '#3dc8ff', '#7c5cff'] }[c.frame] || ['#fff'];
    let i = 0;
    for (let k = 0; k < N; k++) {
      for (const [x, y] of [[k, 0], [N - 1, k], [N - 1 - k, N - 1], [0, N - 1 - k]]) px(x, y, ring[i++ % ring.length]);
    }
  }
  const url = cv.toDataURL();
  heroCache.set(key, url);
  return url;
}

// Personaje al azar.
function randomHero() {
  const pick = (o) => {
    const k = Object.keys(o);
    return k[Math.floor(Math.random() * k.length)];
  };
  const idx = (a) => Math.floor(Math.random() * a.length);
  return { head: pick(AV_HEADS), eyes: pick(AV_EYES), mouth: pick(AV_MOUTHS), hat: pick(AV_HATS), skin: idx(AV_SKINS), shirt: idx(AV_CLOTH), hatc: idx(AV_CLOTH), bg: AV_BGS[idx(AV_BGS)], bgfx: pick(AV_BGFX), frame: pick(AV_FRAMES) };
}
