// Estado global, filtros, orden, agrupación y barra lateral.

const STATUSES = [
  { id: 'not_played', label: 'Sin jugar', color: '#8a8fa3' },
  { id: 'plan_to_play', label: 'Pendiente', color: '#5aa9ff' },
  { id: 'playing', label: 'Jugando', color: '#3ddc97' },
  { id: 'played', label: 'Jugado', color: '#b18cff' },
  { id: 'beaten', label: 'Pasado', color: '#ffb547' },
  { id: 'completed', label: 'Completado 100%', color: '#ffd84d' },
  { id: 'on_hold', label: 'En pausa', color: '#ff8a5c' },
  { id: 'abandoned', label: 'Abandonado', color: '#ff5c7a' },
];
const STATUS = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

const SECTIONS = [
  { id: 'all', label: 'Todos los juegos', icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
  { id: 'favorites', label: 'Favoritos', icon: '<path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/>' },
  { id: 'recent', label: 'Jugados recientemente', icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
  { id: 'installed', label: 'Instalados', icon: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>' },
  { id: 'unplayed', label: 'Sin estrenar', icon: '<path d="M5 3v18l14-9Z"/>' },
  { id: 'hidden', label: 'Ocultos', icon: '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.2A9.8 9.8 0 0 1 12 5c5 0 9 5 10 7-.5 1-1.6 2.6-3.2 4M6.2 6.2C4 7.7 2.6 10 2 12c1 2 5 7 10 7 1.7 0 3.3-.5 4.6-1.3"/>' },
];

const FACETS = [
  { key: 'status', label: 'Estado', get: (g) => [g.status] },
  { key: 'platforms', label: 'Plataformas', get: (g) => g.platforms },
  { key: 'genres', label: 'Géneros', get: (g) => g.genres },
  { key: 'source', label: 'Fuentes', get: (g) => [g.source] },
  { key: 'tags', label: 'Etiquetas', get: (g) => g.tags },
  { key: 'series', label: 'Series', get: (g) => g.series },
  { key: 'developers', label: 'Desarrolladores', get: (g) => g.developers },
];

const state = {
  games: [],
  sessions: [],
  settings: {},
  running: {},
  page: 'home',
  section: 'all',
  facets: {},
  search: '',
  selectedId: null,
  panelOpen: true,
};

// Con «w» se pide una miniatura de ese ancho (en píxeles CSS): mucha menos
// memoria que decodificar la imagen original para verla pequeña.
function mediaUrl(rel, w) {
  if (!rel) return '';
  const url = `media://local/${rel.split('/').map(encodeURIComponent).join('/')}`;
  return w ? `${url}?w=${Math.round(w * (window.devicePixelRatio || 1))}` : url;
}

// Al abrir la sala arcade o la consola: fuera vídeos y carrusel de detrás
// (seguían decodificando aunque no se vieran).
function pauseBackground() {
  for (const v of document.querySelectorAll('video')) if (!v.closest('#arcade, #console')) trailer.stop(v);
  if (typeof home !== 'undefined') {
    clearInterval(home.timer);
    home.mounted = false; // al cerrar se vuelve a montar con su carrusel
  }
}

function gameById(id) {
  return state.games.find((g) => g.id === id);
}

function placeholderCover(g) {
  const hue = hashHue(g.name);
  return `linear-gradient(160deg, hsl(${hue} 55% 32%), hsl(${(hue + 50) % 360} 60% 14%))`;
}

function initials(name) {
  return name
    .split(/\s+/)
    .filter((w) => /\w/.test(w))
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function sortTitle(g) {
  return (g.sortName || g.name).replace(/^(the|a|an|el|la|los|las)\s+/i, '').toLowerCase();
}

// --- Filtros ---------------------------------------------------------------

function matchesSection(g, section) {
  const showHidden = state.settings.showHidden;
  if (section.startsWith('col:')) return (!g.hidden || showHidden) && !!collections.get(section.slice(4))?.games.includes(g.id);
  if (section === 'hidden') return g.hidden;
  if (g.hidden && !showHidden) return false;
  switch (section) {
    case 'favorites':
      return g.favorite;
    case 'recent':
      return !!g.lastPlayed && Date.now() - new Date(g.lastPlayed) < 30 * 86400000;
    case 'installed':
      return g.isInstalled;
    case 'unplayed':
      return !g.playtime;
    default:
      return true;
  }
}

function matchesSearch(g, q) {
  if (!q) return true;
  const hay = [g.name, g.sortName, ...g.genres, ...g.developers, ...g.publishers, ...g.tags, ...g.series, g.source].join(' ').toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((t) => hay.includes(t));
}

function matchesFacets(g, skipKey) {
  for (const f of FACETS) {
    if (f.key === skipKey) continue;
    const sel = state.facets[f.key];
    if (!sel || sel.size === 0) continue;
    if (!f.get(g).some((v) => sel.has(v))) return false;
  }
  return true;
}

function filteredGames() {
  return state.games.filter((g) => matchesSection(g, state.section) && matchesSearch(g, state.search) && matchesFacets(g));
}

const SORTERS = {
  name: (a, b) => sortTitle(a).localeCompare(sortTitle(b), 'es', { numeric: true }),
  playtime: (a, b) => (a.playtime || 0) - (b.playtime || 0),
  lastPlayed: (a, b) => (a.lastPlayed || '').localeCompare(b.lastPlayed || ''),
  added: (a, b) => (a.added || '').localeCompare(b.added || ''),
  userScore: (a, b) => (a.userScore ?? -1) - (b.userScore ?? -1),
  communityScore: (a, b) => (a.communityScore ?? -1) - (b.communityScore ?? -1),
  criticScore: (a, b) => (a.criticScore ?? -1) - (b.criticScore ?? -1),
  releaseDate: (a, b) => (a.releaseDate || '').localeCompare(b.releaseDate || ''),
  playCount: (a, b) => (a.playCount || 0) - (b.playCount || 0),
  installSize: (a, b) => (a.installSize || 0) - (b.installSize || 0),
};

function sortedGames(list = filteredGames()) {
  const key = state.settings.sort || 'name';
  const dir = state.settings.sortDir === 'desc' ? -1 : 1;
  const fn = SORTERS[key] || SORTERS.name;
  return [...list].sort((a, b) => fn(a, b) * dir || SORTERS.name(a, b));
}

function groupKeyFn(by) {
  switch (by) {
    case 'status':
      return (g) => [STATUS[g.status]?.label || 'Sin estado'];
    case 'source':
      return (g) => [g.source || 'Desconocida'];
    case 'year':
      return (g) => [g.releaseDate ? g.releaseDate.slice(0, 4) : 'Sin fecha'];
    case 'score':
      return (g) => [g.userScore == null ? 'Sin puntuar' : `Nota ${String(Math.round(g.userScore / 10)).padStart(2, '0')} · ${SCORE_WORDS[Math.round(g.userScore / 10)]}`];
    default:
      return (g) => (g[by] && g[by].length ? g[by] : ['Sin especificar']);
  }
}

function groupedGames() {
  const list = sortedGames();
  const by = state.settings.groupBy || 'none';
  if (by === 'none') return [{ key: null, games: list }];
  const fn = groupKeyFn(by);
  const map = new Map();
  for (const g of list) {
    for (const k of fn(g)) {
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(g);
    }
  }
  let keys = [...map.keys()];
  if (by === 'status') keys.sort((a, b) => STATUSES.findIndex((s) => s.label === a) - STATUSES.findIndex((s) => s.label === b));
  else if (by === 'year' || by === 'score') keys.sort((a, b) => (a.startsWith('Sin ') ? 1 : b.startsWith('Sin ') ? -1 : b.localeCompare(a)));
  else keys.sort((a, b) => (a.startsWith('Sin ') ? 1 : b.startsWith('Sin ') ? -1 : a.localeCompare(b, 'es')));
  return keys.map((k) => ({ key: k, games: map.get(k) }));
}

// --- Barra lateral ---------------------------------------------------------

function renderSidebar() {
  const sb = $('#sidebar');
  const collapsed = state.settings.sidebarCollapsed || {};
  const base = state.games.filter((g) => matchesSearch(g, state.search));
  const sectionCounts = Object.fromEntries(SECTIONS.map((s) => [s.id, base.filter((g) => matchesSection(g, s.id)).length]));

  let html = '<div class="sb-group sections">';
  for (const s of SECTIONS) {
    if (s.id === 'hidden' && !sectionCounts.hidden) continue;
    html += `<button class="sb-item ${state.section === s.id ? 'active' : ''}" data-section="${s.id}">
      <svg viewBox="0 0 24 24">${s.icon}</svg><span>${s.label}</span><em>${sectionCounts[s.id]}</em></button>`;
  }
  html += '</div>';
  html += collections.sidebarHtml(base);

  const inSection = base.filter((g) => matchesSection(g, state.section));
  for (const f of FACETS) {
    const counts = new Map();
    for (const g of inSection.filter((x) => matchesFacets(x, f.key))) {
      for (const v of f.get(g)) if (v) counts.set(v, (counts.get(v) || 0) + 1);
    }
    const sel = state.facets[f.key] || new Set();
    for (const v of sel) if (!counts.has(v)) counts.set(v, 0);
    if (counts.size === 0) continue;
    let entries = [...counts.entries()];
    if (f.key === 'status') entries.sort((a, b) => STATUSES.findIndex((s) => s.id === a[0]) - STATUSES.findIndex((s) => s.id === b[0]));
    else entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
    const isCollapsed = collapsed[f.key] ?? f.key === 'developers';
    html += `<div class="sb-group ${isCollapsed ? 'collapsed' : ''}" data-facet="${f.key}">
      <button class="sb-head"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>${f.label}${sel.size ? `<span class="badge">${sel.size}</span>` : ''}</button>
      <div class="sb-list">`;
    for (const [v, c] of entries) {
      const label = f.key === 'status' ? STATUS[v]?.label || v : v;
      const dot = f.key === 'status' ? `<i class="dot" style="background:${STATUS[v]?.color}"></i>` : '';
      html += `<button class="sb-chip ${sel.has(v) ? 'active' : ''}" data-value="${esc(v)}">${dot}<span>${esc(label)}</span><em>${c}</em></button>`;
    }
    html += '</div></div>';
  }
  const anyFacet = Object.values(state.facets).some((s) => s.size);
  if (anyFacet) html += '<button class="sb-clear" id="clear-filters">Quitar filtros</button>';
  sb.innerHTML = html;
}

function bindSidebar() {
  $('#sidebar').addEventListener('contextmenu', (e) => {
    const c = e.target.closest('[data-col]');
    if (!c) return;
    e.preventDefault();
    e.stopPropagation();
    const col = collections.get(c.dataset.col);
    showMenu(e.clientX, e.clientY, [
      { label: 'Editar nombre e icono…', icon: ICONS.edit, action: () => collections.dialog({ edit: col }) },
      { label: 'Abrir en la sala arcade', icon: ICONS.play, action: () => openBigScreen() },
      '-',
      { label: 'Eliminar colección', icon: ICONS.trash, danger: true, action: () => collections.remove_(col.id) },
    ]);
  });
  $('#sidebar').addEventListener('click', (e) => {
    if (e.target.closest('[data-newcol]')) return collections.dialog();
    const sec = e.target.closest('[data-section]');
    if (sec) {
      state.section = sec.dataset.section;
      return refresh();
    }
    const head = e.target.closest('.sb-head');
    if (head) {
      const group = head.parentElement;
      group.classList.toggle('collapsed');
      const collapsed = { ...(state.settings.sidebarCollapsed || {}), [group.dataset.facet]: group.classList.contains('collapsed') };
      saveSettings({ sidebarCollapsed: collapsed });
      return;
    }
    const chip = e.target.closest('.sb-chip');
    if (chip) {
      const key = chip.closest('[data-facet]').dataset.facet;
      const set = state.facets[key] || (state.facets[key] = new Set());
      const v = chip.dataset.value;
      if (e.ctrlKey || e.shiftKey) set.has(v) ? set.delete(v) : set.add(v);
      else if (set.has(v) && set.size === 1) set.clear();
      else {
        set.clear();
        set.add(v);
      }
      return refresh();
    }
    if (e.target.id === 'clear-filters') {
      state.facets = {};
      refresh();
    }
  });
}

// --- Persistencia ----------------------------------------------------------

async function saveSettings(patch) {
  Object.assign(state.settings, patch);
  await api.setSettings(patch);
}

async function patchGame(id, patch) {
  const updated = await api.updateGame(id, patch);
  replaceGame(updated);
  return updated;
}

function replaceGame(game) {
  const i = state.games.findIndex((g) => g.id === game.id);
  if (i >= 0) state.games[i] = game;
  else state.games.push(game);
}

function toast(text, type = 'info', ms = 3500) {
  const rpg = document.body.classList.contains('rpg-toasts');
  // En los diálogos de RPG, los avisos buenos los «dice» tu personaje.
  const face = rpg && type === 'success' && typeof avatarUrl === 'function' ? `<img class="tw-av" src="${avatarUrl()}" alt="">` : '';
  const el = h(`<div class="toast ${type} ${face ? 'has-av' : ''}">${rpg ? `${face}<span class="tw"></span><i class="tw-arrow">▼</i>` : esc(text)}</div>`);
  $('#toasts').append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  // Estilo cuadro de diálogo de RPG: el texto aparece letra a letra.
  if (rpg) {
    const out = $('.tw', el);
    let i = 0;
    const tick = () => {
      i += 2;
      out.textContent = text.slice(0, i);
      if (i < text.length) setTimeout(tick, 16);
      else el.classList.add('typed');
    };
    tick();
    ms += Math.min(2500, text.length * 10);
  }
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, ms);
}

async function play(id) {
  const g = gameById(id);
  if (!g) return;
  if (state.running[id]) return toast(`${g.name} ya está en marcha`);
  launchSplash.show(g);
  try {
    await api.launch(id);
  } catch (err) {
    launchSplash.hide();
    sfx.error();
    // No ha arrancado: directamente al diagnóstico, con el error de Windows.
    diagnose.open(id, { error: friendlyError(err) });
  }
}
