// Temas visuales, efectos retro (CRT, cursor, estrellas), avatar pixelado
// y algún secreto.

const THEMES = [
  {
    id: 'neon', name: 'Neón', desc: 'Violeta y magenta sobre negro azulado. El clásico de Arcalis.',
    accent: '#7c5cff', vars: {},
  },
  {
    id: 'gameboy', name: 'Game Boy', desc: 'Los cuatro verdes de la portátil de 1989.', accent: '#8bac0f', tint: true,
    vars: { '--bg': '#0f2a0f', '--bg-2': '#133413', '--surface': 'rgba(48, 98, 48, 0.35)', '--surface-2': 'rgba(48, 98, 48, 0.55)', '--surface-solid': '#1d401d', '--text': '#c4dd5a', '--text-2': '#9bbc0f', '--text-3': '#6f8f20', '--line': 'rgba(155, 188, 15, 0.14)', '--line-2': 'rgba(155, 188, 15, 0.26)' },
    img: 'grayscale(1) sepia(1) hue-rotate(40deg) saturate(2.4) brightness(0.72) contrast(1.25)',
  },
  {
    id: 'amber', name: 'Terminal ámbar', desc: 'Monitor de fósforo ámbar de los 80.', accent: '#ffb000', tint: true, font: 'terminal',
    vars: { '--bg': '#0b0700', '--bg-2': '#140d00', '--surface': 'rgba(255, 176, 0, 0.06)', '--surface-2': 'rgba(255, 176, 0, 0.1)', '--surface-solid': '#1a1200', '--text': '#ffc53d', '--text-2': '#d99a1a', '--text-3': '#8a6210', '--line': 'rgba(255, 176, 0, 0.14)', '--line-2': 'rgba(255, 176, 0, 0.26)' },
    img: 'grayscale(1) sepia(1) saturate(3.2) hue-rotate(-10deg) brightness(0.8)',
  },
  {
    id: 'phosphor', name: 'Fósforo verde', desc: 'Pantalla monocromo verde, como un terminal antiguo.', accent: '#33ff66', tint: true, font: 'terminal',
    vars: { '--bg': '#010a03', '--bg-2': '#021206', '--surface': 'rgba(51, 255, 102, 0.05)', '--surface-2': 'rgba(51, 255, 102, 0.09)', '--surface-solid': '#04170a', '--text': '#5dff8a', '--text-2': '#2fcf5c', '--text-3': '#1d7a38', '--line': 'rgba(51, 255, 102, 0.13)', '--line-2': 'rgba(51, 255, 102, 0.25)' },
    img: 'grayscale(1) sepia(1) hue-rotate(75deg) saturate(3) brightness(0.75)',
  },
  {
    id: 'vapor', name: 'Vaporwave', desc: 'Rosa pastel, turquesa y atardecer eterno.', accent: '#ff71ce',
    vars: { '--bg': '#170b2e', '--bg-2': '#1f1040', '--surface': 'rgba(185, 103, 255, 0.1)', '--surface-2': 'rgba(185, 103, 255, 0.16)', '--surface-solid': '#251448', '--text': '#fff4fd', '--text-2': '#d6b4ff', '--text-3': '#9a7ac4', '--line': 'rgba(255, 113, 206, 0.14)', '--line-2': 'rgba(1, 205, 254, 0.25)' },
  },
  {
    id: 'cyber', name: 'Cyberpunk', desc: 'Amarillo eléctrico y cian sobre negro.', accent: '#fcee0a',
    vars: { '--bg': '#08080b', '--bg-2': '#0e0e13', '--surface': 'rgba(252, 238, 10, 0.05)', '--surface-2': 'rgba(0, 240, 255, 0.08)', '--surface-solid': '#14141a', '--text': '#f2f2f2', '--text-2': '#b8b8c2', '--text-3': '#6e6e7a', '--line': 'rgba(252, 238, 10, 0.12)', '--line-2': 'rgba(0, 240, 255, 0.22)' },
  },
  {
    id: 'rainbow', name: 'Arcoíris', desc: 'Secreto: el acento cambia de color sin parar.', accent: '#ff3d7f', secret: true, vars: {},
  },
  {
    id: 'modern', name: 'Moderno', desc: 'Sin efectos retro: limpio y oscuro.', accent: '#7c5cff', font: 'modern', vars: {},
  },
];
const THEME = Object.fromEntries(THEMES.map((t) => [t.id, t]));

function hexHue(hex) {
  const c = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h * 60;
}

// Aplica tema, fuente, efectos y escala según los ajustes.
function applyTheme() {
  const s = state.settings;
  const root = document.documentElement;
  const theme = THEME[s.theme] || THEME.neon;
  for (const t of THEMES) for (const k of Object.keys(t.vars)) root.style.removeProperty(k);
  for (const [k, v] of Object.entries(theme.vars)) root.style.setProperty(k, v);
  const accent = s.accent || theme.accent;
  root.style.setProperty('--accent', accent);
  const hue = hexHue(accent);
  root.style.setProperty('--accent-2', `hsl(${(hue + 40) % 360} 90% 65%)`);
  root.style.setProperty('--accent-h', Math.round(hue));
  root.style.setProperty('--card', `${s.cardSize}px`);
  root.style.setProperty('--img-filter', s.tintImages !== false && theme.img ? theme.img : 'none');
  // Para encadenar tras otros filtros: vacío si no hay tinte («none» no se puede encadenar).
  root.style.setProperty('--img-tint', s.tintImages !== false && theme.img ? theme.img : ' ');
  const font = s.font || (s.retroTheme === false ? 'modern' : 'pixel');
  const b = document.body.classList;
  b.toggle('no-ambient', !s.ambient);
  b.toggle('retro', font !== 'modern');
  b.toggle('font-terminal', font === 'terminal');
  b.toggle('crt-soft', (s.crt || 'soft') === 'soft' && font !== 'modern');
  b.toggle('crt-strong', s.crt === 'strong');
  b.toggle('pixel-cursor', !!s.pixelCursor);
  root.classList.toggle('rainbow', theme.id === 'rainbow');
  for (const t of THEMES) b.toggle(`theme-${t.id}`, t.id === theme.id);
  b.toggle('rpg-toasts', s.toastStyle === 'rpg');
  b.toggle('square-covers', !!s.squareCovers);
  b.toggle('reduce-motion', !!s.reduceMotion);
  b.toggle('no-coins', s.showCoins === false);
  root.style.setProperty('--amb-b', { dim: 0.22, normal: 0.38, vivid: 0.56 }[s.ambientLevel] || 0.38);
  titleClock.toggle(!!s.clock);
  api.setZoom?.(s.uiScale || 1);
  stars.toggle(!!s.stars && !document.body.classList.contains('gaming'));
  applyDeco();
  renderProfileChip?.();
}

// --- Avatar pixelado (tipo «space invader» simétrico) ------------------------
function seededRng(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const avatarCache = new Map();
function avatarUrl(seed, px = 8) {
  // Sin semilla: el avatar del jugador (personaje por piezas o invasor).
  if (seed === undefined && (state.settings.avatarMode || 'hero') === 'hero') return heroAvatarUrl(state.settings.avatar);
  if (seed === undefined) seed = state.settings.avatarSeed || 'arcadia';
  const key = `${seed}|${px}`;
  if (avatarCache.has(key)) return avatarCache.get(key);
  const rnd = seededRng(seed);
  const hue = Math.floor(rnd() * 360);
  const c = document.createElement('canvas');
  const n = 9;
  c.width = c.height = n * px;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `hsl(${hue} 45% 14%)`;
  ctx.fillRect(0, 0, c.width, c.height);
  const main = `hsl(${hue} 90% 62%)`;
  const shade = `hsl(${(hue + 30) % 360} 85% 45%)`;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x <= 4; x++) {
      const on = rnd() > (y < 3 ? 0.55 : 0.42);
      if (!on) continue;
      ctx.fillStyle = rnd() > 0.8 ? shade : main;
      ctx.fillRect(x * px, y * px, px, px);
      ctx.fillRect((n - 1 - x) * px, y * px, px, px);
    }
  }
  // Ojos para que parezca un personaje.
  ctx.fillStyle = '#fff';
  ctx.fillRect(3 * px, 3 * px, px, px);
  ctx.fillRect(5 * px, 3 * px, px, px);
  const url = c.toDataURL();
  avatarCache.set(key, url);
  return url;
}

function playerName() {
  return (state.settings.playerName || 'PLAYER 1').slice(0, 14);
}

// --- Fondo de estrellas pixeladas ---------------------------------------------
const stars = {
  canvas: null,
  raf: null,
  pts: [],
  toggle(on) {
    // En el modo «fluido» no hay estrellas.
    if (document.body.classList.contains('perf-fast')) on = false;
    if (on && !this.canvas) this.start();
    else if (!on && this.canvas) this.stop();
  },
  start() {
    const c = document.createElement('canvas');
    c.id = 'stars';
    document.body.prepend(c);
    this.canvas = c;
    const resize = () => {
      c.width = innerWidth / 3;
      c.height = innerHeight / 3;
    };
    resize();
    this._resize = resize;
    window.addEventListener('resize', resize);
    this.pts = Array.from({ length: 90 }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, z: Math.random() * 0.8 + 0.2, t: Math.random() * 6 }));
    const ctx = c.getContext('2d');
    let last = 0;
    let accent = '#fff';
    let accentAt = -1e9;
    const draw = (now) => {
      // Tapado por la sala arcade o el modo consola, con la ventana oculta, sin
      // foco o inactiva: no se pinta y el bucle duerme (sin despertar cada fotograma).
      const bc = document.body.classList;
      if (document.hidden || bc.contains('console-on') || bc.contains('idle') || bc.contains('win-blur') || bc.contains('gaming')) {
        this.sleep = setTimeout(() => (this.raf = requestAnimationFrame(draw)), 500);
        return;
      }
      this.raf = requestAnimationFrame(draw);
      if (now - last < 50) return;
      last = now;
      // Leer estilos fuerza a recalcularlos: el acento se consulta cada 2 s, no en cada fotograma.
      if (now - accentAt > 2000) {
        accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#fff';
        accentAt = now;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      // En Navidad las estrellas caen como nieve, despacio y de lado.
      const snow = document.body.classList.contains('season-xmas');
      for (const p of this.pts) {
        p.y += p.z * (snow ? 0.5 : 0.35);
        if (snow) p.x += Math.sin(p.t * 0.5) * 0.25;
        p.t += 0.08;
        if (p.y > c.height) {
          p.y = 0;
          p.x = Math.random() * c.width;
        }
        const tw = Math.sin(p.t) > 0.3;
        ctx.fillStyle = snow ? (p.z > 0.6 ? '#ffffff' : 'rgba(255,255,255,0.6)') : p.z > 0.85 ? accent : tw ? '#ffffff' : 'rgba(255,255,255,0.45)';
        const sz = snow ? (p.z > 0.6 ? 3 : 2) : p.z > 0.7 ? 2 : 1;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      }
    };
    this.raf = requestAnimationFrame(draw);
  },
  stop() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.sleep);
    window.removeEventListener('resize', this._resize);
    this.canvas.remove();
    this.canvas = null;
  },
};

// --- Reloj de la barra superior ------------------------------------------------
const titleClock = {
  timer: null,
  toggle(on) {
    const el = $('#tb-clock');
    if (!el) return;
    el.classList.toggle('hidden', !on);
    clearInterval(this.timer);
    if (!on) return;
    const tick = () => {
      const d = new Date();
      el.textContent = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
      el.title = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
      el.classList.toggle('late', d.getHours() >= 1 && d.getHours() < 6);
    };
    tick();
    this.timer = setInterval(tick, 15000);
  },
};

// --- Código Konami: ↑↑↓↓←→←→BA -------------------------------------------------
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiPos = 0;
document.addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  konamiPos = k === KONAMI[konamiPos] ? konamiPos + 1 : k === KONAMI[0] ? 1 : 0;
  if (konamiPos === KONAMI.length) {
    konamiPos = 0;
    konamiUnlocked();
  }
});

function konamiUnlocked() {
  pixelBurst(innerWidth / 2, innerHeight / 2, 140);
  sfx.start8();
  const first = !state.settings.konami;
  setTimeout(() => unlockSecret('konami'), 2500);
  saveSettings({ konami: true, theme: 'rainbow', accent: null }).then(() => {
    applyTheme();
    refresh();
    toast(first ? '¡CÓDIGO KONAMI! Has desbloqueado el tema secreto «Arcoíris» (+30 vidas).' : 'Arcoíris activado. Ya conocías el truco 😉', 'success', 6000);
  });
}

// Explosión de píxeles de colores (confeti retro).
function pixelBurst(x, y, n = 80) {
  const layer = h('<div class="burst"></div>');
  document.body.append(layer);
  const colors = ['#ff2bd6', '#22e6ff', '#ffe14a', '#3cd65a', '#ff8c3a', '#ffffff', 'var(--accent)'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const a = Math.random() * Math.PI * 2;
    const d = 120 + Math.random() * 380;
    p.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 120}px;--s:${4 + Math.floor(Math.random() * 3) * 3}px;animation-delay:${Math.random() * 0.1}s`;
    layer.append(p);
  }
  setTimeout(() => layer.remove(), 1800);
}

// Sonido al pulsar botones en toda la app (opcional).
document.addEventListener('pointerdown', (e) => {
  if (!state.settings.uiSounds || !e.target.closest('button, .card, .cart-wrap, .sb-chip, .sb-item')) return;
  sfx.blip(e.target.closest('.btn.play') ? 1320 : 980, 0.035);
});
