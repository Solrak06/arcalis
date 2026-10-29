// Patrón decorativo: iconos pixelados de un solo color repartidos por el fondo
// de paneles, tarjetas y logros. Se dibuja una baldosa SVG que se usa como
// máscara, así el color sigue al acento del tema (o al neón de la sala).

const DECO_ICONS = {
  arcade: {
    joystick: ['....####....', '...######...', '...######...', '....####....', '.....##.....', '.....##.....', '.....##.....', '..########..', '.##########.', '.##########.', '..########..'],
    moneda: ['...######...', '..########..', '.###....###.', '.##..##..##.', '.##..##..##.', '.##..##..##.', '.##..##..##.', '.##..##..##.', '.###....###.', '..########..', '...######...'],
    invasor: ['..#......#..', '...#....#...', '..########..', '.##.####.##.', '############', '#.########.#', '#.#......#.#', '...##..##...'],
    fantasma: ['....####....', '..########..', '.##########.', '.##..##..##.', '.##..##..##.', '############', '############', '############', '############', '##.##..##.##', '#...#..#...#'],
    mando: ['..########..', '.##########.', '###.#####.##', '##...###.#.#', '###.#####.##', '############', '####....####', '.##......##.'],
    cartucho: ['..########..', '..########..', '..#......#..', '..#......#..', '..#......#..', '..########..', '..########..', '...######...', '...#.##.#...'],
    cruceta: ['....####....', '....####....', '....####....', '############', '############', '############', '....####....', '....####....', '....####....'],
    corazon: ['.###....###.', '#####..#####', '############', '############', '############', '.##########.', '..########..', '...######...', '....####....', '.....##.....'],
    estrella: ['.....##.....', '.....##.....', '....####....', '############', '.##########.', '..########..', '...######...', '..###..###..', '..##....##..', '.##......##.'],
    trofeo: ['############', '#.########.#', '#.########.#', '.#.######.#.', '...######...', '....####....', '.....##.....', '.....##.....', '....####....', '...######...'],
    dado: ['############', '#..........#', '#.##....##.#', '#.##....##.#', '#....##....#', '#....##....#', '#.##....##.#', '#.##....##.#', '#..........#', '############'],
    nota: ['....########', '....########', '....#......#', '....#......#', '....#......#', '..###....###', '.####...####', '.####...####', '..##.....##.'],
  },
  aventura: {
    espada: ['..........##', '.........###', '........###.', '.......###..', '......###...', '..#..###....', '...####.....', '...###......', '..####......', '.##..#......', '##..........'],
    escudo: ['.##########.', '.####..####.', '.####..####.', '.##......##.', '.####..####.', '..###..###..', '..########..', '...######...', '....####....', '.....##.....'],
    pocion: ['....####....', '.....##.....', '.....##.....', '....####....', '...######...', '..########..', '.###.######.', '.##########.', '.##########.', '..########..'],
    llave: ['.####.......', '##..##......', '##..########', '##..##..#.##', '.####...#..#'],
    calavera: ['..########..', '.##########.', '############', '###..##..###', '###..##..###', '############', '.####..####.', '..########..', '..#.#..#.#..'],
    corona: ['#....##....#', '##..####..##', '###.####.###', '############', '############', '############', '.##########.'],
    gema: ['..########..', '.##.####.##.', '############', '.##########.', '..########..', '...######...', '....####....', '.....##.....'],
    bomba: ['.........#..', '........#.#.', '......##....', '....######..', '...########.', '..##.#######', '..#.########', '..##########', '..##########', '...########.', '....######..'],
    seta: ['....####....', '..##.##.##..', '.#..####..#.', '############', '############', '..#.####.#..', '...######...', '...######...', '....####....'],
  },
  espacio: {
    cohete: ['.....##.....', '....####....', '....####....', '...##..##...', '...##..##...', '...######...', '...######...', '..########..', '.##.####.##.', '.#..#..#..#.', '.....##.....'],
    planeta: ['....####....', '...######...', '..########..', '############', '#..######..#', '############', '..########..', '...######...', '....####....'],
    ovni: ['....####....', '...##..##...', '...######...', '.##########.', '############', '.#.#.##.#.#.', '..########..', '...#....#...', '..#......#..'],
    rayo: ['......####..', '.....####...', '....####....', '...########.', '......####..', '.....####...', '....###.....', '...##.......', '..#.........'],
    luna: ['....####....', '..####......', '.###........', '.###........', '###.........', '###.........', '.###........', '.###.....#..', '..####..##..', '....####....'],
    destello: ['.....##.....', '.....##.....', '....####....', '############', '....####....', '.....##.....', '.....##.....'],
  },
};

// Una cuadrícula de «#» se convierte en un trazado de rectángulos.
function pixelPath(rows) {
  let d = '';
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`;
  });
  return d;
}

// Normaliza un icono a { d, size }: cuadrícula de píxeles o trazado SVG (24×24).
function decoIcon(v) {
  if (Array.isArray(v)) return { d: pixelPath(v), size: Math.max(v.length, ...v.map((r) => r.length)) };
  if (typeof v === 'string') return { d: v, size: 24 };
  if (v && v.d) return { d: v.d, size: v.size || 24 };
  return null;
}

// Conjuntos disponibles: los de serie, «TODO» y los propios (por categoría).
function decoSets() {
  const custom = typeof CUSTOM_ICONS === 'object' && CUSTOM_ICONS ? CUSTOM_ICONS : {};
  const sets = { all: [], arcade: [], aventura: [], espacio: [] };
  for (const [cat, icons] of Object.entries(DECO_ICONS)) {
    sets[cat] = Object.values(icons);
    sets.all.push(...sets[cat]);
  }
  const mine = [];
  for (const [cat, icons] of Object.entries(custom)) {
    const list = Object.values(icons || {});
    if (!list.length) continue;
    sets[`mine:${cat}`] = list;
    mine.push(...list);
  }
  if (mine.length) {
    sets.mine = mine;
    // «TODO» mezcla los de serie con los tuyos.
    sets.all = [...sets.all, ...mine];
  }
  return sets;
}

function decoSetLabel(id) {
  const fixed = { all: 'TODO', arcade: 'ARCADE', aventura: 'AVENTURA', espacio: 'ESPACIO', mine: 'MIS ICONOS' };
  return fixed[id] || `MIS ${id.replace(/^mine:/, '').replace(/_/g, ' ').toUpperCase()}`;
}

// Celdas por lado de la baldosa: 4, o 6 si el conjunto tiene muchos iconos.
function decoGrid(setId) {
  const list = decoSets()[setId] || decoSets().all;
  return list.length > 40 ? 6 : 4;
}

// Baldosa SVG con los iconos repartidos en una rejilla con algo de desorden.
const decoCache = new Map();
function decoMask(setId = 'all') {
  if (decoCache.has(setId)) return decoCache.get(setId);
  const sets = decoSets();
  const icons = (sets[setId] || sets.all).map(decoIcon).filter((i) => i && i.d);
  // Con muchos iconos la baldosa crece para que salgan más distintos.
  const n = decoGrid(setId);
  const T = n * 90;
  const cell = T / n;
  const rnd = seededRng(`deco-${setId}`);
  // Orden barajado para que no se repita el mismo icono en celdas vecinas.
  const order = icons.map((_, i) => i).sort(() => rnd() - 0.5);
  let body = '';
  for (let k = 0; k < n * n; k++) {
    const ic = icons[order[k % order.length]];
    const size = 24 + rnd() * 14;
    const cx = (k % n) * cell + cell / 2 + (rnd() - 0.5) * 26;
    const cy = Math.floor(k / n) * cell + cell / 2 + (rnd() - 0.5) * 26;
    const rot = Math.round((rnd() - 0.5) * 50);
    const s = (size / ic.size).toFixed(3);
    body += `<path transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot}) scale(${s}) translate(${-ic.size / 2} ${-ic.size / 2})" d="${ic.d}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}" shape-rendering="crispEdges">${body}</svg>`;
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  decoCache.set(setId, url);
  return url;
}

const DECO_OPACITY = { off: 0, soft: 0.07, strong: 0.15 };
const DECO_SIZE = { s: '240px', m: '340px', l: '480px' };
const DECO_COLOR = { accent: 'var(--accent)', accent2: 'var(--accent-2)', white: '#ffffff' };

// Aplica el patrón según los ajustes (lo llama applyTheme).
function applyDeco() {
  const s = state.settings;
  const root = document.documentElement;
  const mode = s.decoPattern || 'soft';
  const sets = decoSets();
  const set = sets[s.decoSet] ? s.decoSet : 'all';
  root.style.setProperty('--deco-mask', decoMask(set));
  root.style.setProperty('--deco-o', DECO_OPACITY[mode] ?? 0.07);
  // La baldosa de 6×6 se muestra más grande para que cada icono mida lo mismo.
  root.style.setProperty('--deco-size', `${(parseInt(DECO_SIZE[s.decoSize] || DECO_SIZE.m, 10) * decoGrid(set)) / 4}px`);
  root.style.setProperty('--deco-c', DECO_COLOR[s.decoColor] || DECO_COLOR.accent);
  document.body.classList.toggle('deco-off', mode === 'off');
}
