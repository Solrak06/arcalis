// Vistas de la biblioteca: escaparate, cuadrícula, detalles y lista.

function coverHtml(g, cls = 'cover') {
  const running = state.running[g.id];
  const st = STATUS[g.status];
  const img = g.cover
    ? coverImgHtml(g)
    : `<div class="ph" style="background:${placeholderCover(g)}">${g.icon ? `<img class="ph-ic" src="${mediaUrl(g.icon)}" alt="">` : `<span>${esc(initials(g.name))}</span>`}<small>${esc(g.name)}</small></div>`;
  const ribbon = g.status === 'completed' ? '<div class="ribbon gold">100%</div>' : g.status === 'beaten' ? '<div class="ribbon">PASADO</div>' : '';
  return `<div class="${cls} ${g.favorite ? 'holo' : ''}">
    ${img}
    ${g.favorite ? '<div class="holo-foil"></div>' : ''}
    <div class="shine"></div>
    ${ribbon}
    ${running ? '<div class="live"><i></i>Jugando</div>' : ''}
    ${g.favorite ? '<div class="fav-badge"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg></div>' : ''}
    <button class="play-fab" data-play="${g.id}" title="Jugar"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></button>
    <div class="cover-foot">
      <span class="st-dot" style="background:${st?.color}" title="${esc(st?.label)}"></span>
      <span>${fmtTime(g.playtime, { short: true })}</span>
      ${g.userScore != null ? `<span class="mini-score" style="--h:${scoreHue(score10(g.userScore))}">${fmtScore10(score10(g.userScore))}</span>` : ''}
      ${g.achTotal && gameAchUnlocked(g) ? `<span class="mini-ach">🏆 ${gameAchLabel(g)}</span>` : ''}
    </div>
  </div>`;
}

// Portada: si es apaisada (no hay versión vertical) se ve entera sobre un
// fondo desenfocado de sí misma, en lugar de recortada.
function coverImgHtml(g) {
  const src = mediaUrl(g.cover, 360);
  if (!g.coverWide) return `<img src="${src}" loading="lazy" decoding="async" draggable="false" alt="">`;
  return `<img class="cw-bg" src="${src}" loading="lazy" decoding="async" draggable="false" alt=""><img class="cw-fg" src="${src}" loading="lazy" decoding="async" draggable="false" alt="">`;
}

function cardHtml(g) {
  return `<div class="card ${state.selectedId === g.id ? 'selected' : ''} ${g.isInstalled ? '' : 'uninstalled'}" data-id="${g.id}" draggable="true">
    ${coverHtml(g)}
    ${state.settings.showTitles !== false ? `<div class="card-title">${esc(g.name)}</div>` : ''}
  </div>`;
}

function groupHeader(key, count) {
  return key == null ? '' : `<div class="group-head"><span>${esc(key)}</span><em>${count}</em><i></i></div>`;
}

function emptyState() {
  if (state.games.length === 0) {
    return `<div class="empty">
      <svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="12" rx="4"/><path d="M7 11v4M5 13h4M15.5 12h.01M18 14h.01"/></svg>
      <h2>Tu biblioteca está vacía</h2>
      <p>Importa tus juegos desde Playnite, Steam, Epic o una carpeta, o arrastra un <b>.exe</b> a la ventana.</p>
      <button class="btn primary" data-action="import">Añadir juegos</button>
    </div>`;
  }
  return `<div class="empty small"><h2>Nada por aquí</h2><p>Ningún juego coincide con los filtros actuales.</p><button class="btn" data-action="clear-all">Quitar filtros</button></div>`;
}

// --- Cuadrícula ------------------------------------------------------------

function renderGrid(el) {
  const groups = groupedGames();
  const total = groups.reduce((n, g) => n + g.games.length, 0);
  if (!total) return (el.innerHTML = emptyState());
  el.innerHTML = groups
    .map((gr) => `${groupHeader(gr.key, gr.games.length)}<div class="grid">${gr.games.map(cardHtml).join('')}</div>`)
    .join('');
}

// --- Lista -----------------------------------------------------------------

const LIST_COLS = [
  { key: 'name', label: 'Nombre', sort: 'name' },
  { key: 'status', label: 'Estado' },
  { key: 'playtime', label: 'Tiempo jugado', sort: 'playtime' },
  { key: 'lastPlayed', label: 'Última vez', sort: 'lastPlayed' },
  { key: 'userScore', label: 'Mi nota', sort: 'userScore' },
  { key: 'communityScore', label: 'Comunidad', sort: 'communityScore' },
  { key: 'genres', label: 'Géneros' },
  { key: 'releaseDate', label: 'Lanzamiento', sort: 'releaseDate' },
  { key: 'source', label: 'Fuente' },
  { key: 'added', label: 'Añadido', sort: 'added' },
];

function iconHtml(g) {
  if (g.icon) return `<img class="gicon" src="${mediaUrl(g.icon, 64)}" loading="lazy" alt="">`;
  if (g.cover) return `<img class="gicon cover-icon" src="${mediaUrl(g.cover, 64)}" loading="lazy" alt="">`;
  return `<span class="gicon ph-icon" style="background:${placeholderCover(g)}">${esc(initials(g.name).slice(0, 2))}</span>`;
}

function starsInline(score) {
  if (score == null) return '<span class="muted">—</span>';
  const pct = Math.max(0, Math.min(100, score));
  return `<span class="stars-inline" title="${score}/100"><span style="width:${pct}%">★★★★★</span>★★★★★</span>`;
}

function renderList(el) {
  const groups = groupedGames();
  const total = groups.reduce((n, g) => n + g.games.length, 0);
  if (!total) return (el.innerHTML = emptyState());
  const sort = state.settings.sort;
  const arrow = state.settings.sortDir === 'desc' ? '↓' : '↑';
  const head = `<div class="lrow lhead">${LIST_COLS.map(
    (c) => `<div class="c-${c.key} ${c.sort ? 'sortable' : ''}" ${c.sort ? `data-sort="${c.sort}"` : ''}>${c.label}${sort === c.sort ? ` <b>${arrow}</b>` : ''}</div>`
  ).join('')}</div>`;
  const row = (g) => {
    const st = STATUS[g.status];
    return `<div class="lrow ${state.selectedId === g.id ? 'selected' : ''} ${g.isInstalled ? '' : 'uninstalled'}" data-id="${g.id}" draggable="true">
      <div class="c-name">${iconHtml(g)}<span class="nm">${esc(g.name)}</span>${state.running[g.id] ? '<span class="live-pill">● Jugando</span>' : ''}${g.favorite ? '<span class="heart">♥</span>' : ''}</div>
      <div class="c-status"><span class="st-pill" style="--c:${st?.color}">${esc(st?.label || '')}</span></div>
      <div class="c-playtime">${fmtTime(g.playtime, { short: true })}</div>
      <div class="c-lastPlayed">${g.lastPlayed ? fmtRelative(g.lastPlayed) : '<span class="muted">Nunca</span>'}</div>
      <div class="c-userScore">${starsInline(g.userScore)}</div>
      <div class="c-communityScore">${g.communityScore != null ? `<span class="score-num" style="--s:${g.communityScore}">${g.communityScore}</span>` : '<span class="muted">—</span>'}</div>
      <div class="c-genres">${esc(g.genres.slice(0, 2).join(', ')) || '<span class="muted">—</span>'}</div>
      <div class="c-releaseDate">${g.releaseDate ? esc(g.releaseDate.slice(0, 4)) : '<span class="muted">—</span>'}</div>
      <div class="c-source">${esc(g.source)}</div>
      <div class="c-added">${g.added ? new Date(g.added).toLocaleDateString('es-ES') : ''}</div>
    </div>`;
  };
  el.innerHTML = `<div class="list">${head}${groups
    .map((gr) => (gr.key != null ? `<div class="lgroup">${esc(gr.key)} <em>${gr.games.length}</em></div>` : '') + gr.games.map(row).join(''))
    .join('')}</div>`;
}

// --- Detalles --------------------------------------------------------------

function renderDetails(el) {
  const groups = groupedGames();
  const all = groups.flatMap((g) => g.games);
  if (!all.length) return (el.innerHTML = emptyState());
  if (!all.some((g) => g.id === state.selectedId)) state.selectedId = all[0].id;
  el.innerHTML = `<div class="details-layout">
    <div class="dlist">${groups
      .map(
        (gr) =>
          (gr.key != null ? `<div class="dgroup">${esc(gr.key)} <em>${gr.games.length}</em></div>` : '') +
          gr.games
            .map(
              (g) => `<div class="ditem ${g.id === state.selectedId ? 'selected' : ''} ${g.isInstalled ? '' : 'uninstalled'}" data-id="${g.id}" draggable="true">
              ${iconHtml(g)}<span class="nm">${esc(g.name)}</span>${state.running[g.id] ? '<i class="live-dot"></i>' : ''}<em>${fmtTime(g.playtime, { short: true })}</em></div>`
            )
            .join('')
      )
      .join('')}</div>
    <div class="dmain" id="dmain"></div>
  </div>`;
  renderDetail($('#dmain'), gameById(state.selectedId), 'full');
}

// --- Escaparate ------------------------------------------------------------

function shelves(list) {
  const by = (fn, dir = -1) => [...list].sort((a, b) => (fn(a) > fn(b) ? dir : fn(a) < fn(b) ? -dir : 0));
  const out = [];
  const recent = by((g) => g.lastPlayed || '').filter((g) => g.lastPlayed);
  if (recent.length) out.push({ title: 'Continuar jugando', games: recent.slice(0, 20), wide: true });
  const favs = list.filter((g) => g.favorite);
  if (favs.length) out.push({ title: 'Favoritos', games: favs });
  const top = by((g) => g.userScore ?? -1).filter((g) => g.userScore != null);
  if (top.length) out.push({ title: 'Tus mejor valorados', games: top.slice(0, 20) });
  const most = by((g) => g.playtime || 0).filter((g) => g.playtime);
  if (most.length) out.push({ title: 'Más jugados', games: most.slice(0, 20) });
  const backlog = list.filter((g) => !g.playtime || g.status === 'plan_to_play');
  if (backlog.length) out.push({ title: 'Tu backlog — sin estrenar', games: backlog });
  out.push({ title: 'Añadidos recientemente', games: by((g) => g.added || '').slice(0, 20) });
  const genreCount = new Map();
  for (const g of list) for (const ge of g.genres) genreCount.set(ge, (genreCount.get(ge) || 0) + 1);
  [...genreCount.entries()]
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .forEach(([ge]) => out.push({ title: ge, games: list.filter((g) => g.genres.includes(ge)) }));
  return out;
}

function heroHtml(g) {
  const st = STATUS[g.status];
  const desc = (g.shortDescription || plainText(g.description)).slice(0, 320);
  return `<div class="hero-bg" style="${g.background ? `background-image:url('${mediaUrl(g.background)}')` : g.cover ? `background-image:url('${mediaUrl(g.cover)}')` : `background:${placeholderCover(g)}`}"></div>
  <video class="hero-video" muted loop playsinline></video>
  <div class="hero-shade"></div>
  <div class="hero-content">
    <div class="hero-meta">
      ${g.genres.slice(0, 3).map((x) => `<span>${esc(x)}</span>`).join('')}
      ${g.releaseDate ? `<span>${esc(g.releaseDate.slice(0, 4))}</span>` : ''}
    </div>
    ${g.logo ? `<img class="hero-logo" src="${mediaUrl(g.logo)}" alt="${esc(g.name)}">` : `<h1>${esc(g.name)}</h1>`}
    <p>${esc(desc)}${desc.length >= 320 ? '…' : ''}</p>
    <div class="hero-stats">
      <div><b>${playedLabel(g)}</b><small>jugado</small></div>
      <div><b>${fmtRelative(g.lastPlayed)}</b><small>última sesión</small></div>
      <div><b style="color:${st?.color}">${esc(st?.label)}</b><small>estado</small></div>
      ${g.userScore != null ? `<div><b>${starsInline(g.userScore)}</b><small>tu nota</small></div>` : ''}
      ${g.communityScore != null && g.reviewDesc ? `<div><b>${g.communityScore}%</b><small>${esc(g.reviewDesc)}</small></div>` : ''}
    </div>
    <div class="hero-actions">
      ${playButtonHtml(g)}
      <button class="btn glass" data-open="${g.id}">Ver ficha</button>
      ${g.screenshots?.length || g.trailer ? `<button class="btn glass" data-gallery="${g.id}"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 8"/></svg>Galería</button>` : ''}
      <button class="btn glass icon ${g.favorite ? 'on' : ''}" data-fav="${g.id}" title="Favorito"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg></button>
    </div>
  </div>`;
}

function playButtonHtml(g, cls = '') {
  if (state.running[g.id]) {
    return `<button class="btn playing ${cls}" data-stop="${g.id}" title="Detener seguimiento del tiempo"><span class="eq"><i></i><i></i><i></i></span><span class="lbl">Jugando · <span class="run-timer" data-start="${state.running[g.id].start}"></span></span></button>`;
  }
  return `<button class="btn play ${cls}" data-play="${g.id}"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg>Jugar</button>`;
}

let heroTimer = null;
let heroTrailerTimer = null;
function scheduleHeroTrailer(g) {
  clearTimeout(heroTrailerTimer);
  const v = $('#hero .hero-video');
  if (!v || !g?.trailer || state.settings.trailers === false) return;
  heroTrailerTimer = setTimeout(() => {
    if (state.selectedId !== g.id || !document.contains(v) || consoleMode.active || arcadeMode.active) return;
    if (trailer.play(v, g.trailer)) v.onplaying = () => v.classList.add('on');
  }, 3000);
}

function renderShowcase(el) {
  const list = sortedGames();
  if (!list.length) return (el.innerHTML = emptyState());
  const featured = gameById(state.selectedId) && list.some((g) => g.id === state.selectedId)
    ? gameById(state.selectedId)
    : [...list].sort((a, b) => (b.lastPlayed || '').localeCompare(a.lastPlayed || ''))[0];
  state.selectedId = featured.id;
  el.innerHTML = `<div class="showcase">
    <section class="hero" id="hero">${heroHtml(featured)}</section>
    ${shelves(list)
      .map(
        (s) => `<section class="shelf ${s.wide ? 'wide' : ''}">
          <div class="shelf-head"><h3>${esc(s.title)}</h3><em>${s.games.length}</em>
            <div class="shelf-nav"><button data-scroll="-1">‹</button><button data-scroll="1">›</button></div></div>
          <div class="shelf-row">${s.games
            .slice(0, 30)
            .map((g) =>
              s.wide
                ? `<div class="wcard" data-id="${g.id}">
                    <div class="wimg" style="${g.background ? `background-image:url('${mediaUrl(g.background, 640)}')` : g.cover ? `background-image:url('${mediaUrl(g.cover, 640)}')` : `background:${placeholderCover(g)}`}"></div>
                    <div class="winfo"><b>${esc(g.name)}</b><small>${fmtRelative(g.lastPlayed)} · ${fmtTime(g.playtime, { short: true })}</small></div>
                    <button class="play-fab" data-play="${g.id}"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></button>
                  </div>`
                : cardHtml(g)
            )
            .join('')}</div></section>`
      )
      .join('')}
  </div>`;
  scheduleHeroTrailer(featured);
}

function setHero(id) {
  const hero = $('#hero');
  if (!hero || state.selectedId === id) return;
  state.selectedId = id;
  clearTimeout(heroTimer);
  heroTimer = setTimeout(() => {
    const g = gameById(id);
    if (!g) return;
    hero.classList.add('fading');
    clearTimeout(heroTrailerTimer);
    trailer.stop($('.hero-video', hero));
    setTimeout(() => {
      hero.innerHTML = heroHtml(g);
      scheduleHeroTrailer(g);
      hero.classList.remove('fading');
      tickTimers();
    }, 160);
    setAmbient(g);
  }, 120);
}

// --- Inclinación 3D de portadas -------------------------------------------

function bindTilt(root) {
  // Un ratón de 1000 Hz manda mil movimientos por segundo: se aplica el
  // último una vez por fotograma.
  let pending = null;
  let raf = 0;
  const apply = () => {
    raf = 0;
    const { cover, cx, cy } = pending;
    if (!document.contains(cover)) return;
    const r = cover.getBoundingClientRect();
    const x = (cx - r.left) / r.width - 0.5;
    const y = (cy - r.top) / r.height - 0.5;
    cover.style.setProperty('--rx', `${(-y * 10).toFixed(2)}deg`);
    cover.style.setProperty('--ry', `${(x * 12).toFixed(2)}deg`);
    cover.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
    cover.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  root.addEventListener('mousemove', (e) => {
    const cover = e.target.closest('.card .cover');
    if (!cover || state.settings.coverTilt === false || document.body.classList.contains('perf-fast')) return;
    pending = { cover, cx: e.clientX, cy: e.clientY };
    if (!raf) raf = requestAnimationFrame(apply);
  });
  root.addEventListener(
    'mouseout',
    (e) => {
      const cover = e.target.closest('.card .cover');
      if (cover && !cover.contains(e.relatedTarget)) {
        if (pending?.cover === cover) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        cover.style.removeProperty('--rx');
        cover.style.removeProperty('--ry');
      }
    },
    true
  );
}

// --- Cartuchos -------------------------------------------------------------
// Cada juego como un cartucho retro: carcasa de plástico tintada y la portada como etiqueta.

function cartHtml(g) {
  const hue = hashHue(g.name);
  const label = g.cover
    ? coverImgHtml(g)
    : `<div class="ph" style="background:${placeholderCover(g)}">${g.icon ? `<img class="ph-ic" src="${mediaUrl(g.icon)}" alt="">` : `<span>${esc(initials(g.name))}</span>`}</div>`;
  return `<div class="cart-wrap ${state.selectedId === g.id ? 'selected' : ''} ${g.isInstalled ? '' : 'uninstalled'}" data-id="${g.id}" draggable="true">
    <div class="cart" style="--h:${hue}">
      <div class="cart-label">${label}
        <div class="cart-strip"><span>${esc([g.genres[0], g.releaseDate?.slice(0, 4)].filter(Boolean).join(' · ') || 'PC GAME')}</span></div>
        ${g.cover ? '' : `<div class="cart-name">${esc(g.name)}</div>`}
        ${state.running[g.id] ? '<div class="live"><i></i>Jugando</div>' : ''}
      </div>
      <div class="cart-brand">ARCALIS</div>
      <button class="play-fab" data-play="${g.id}" title="Jugar"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg></button>
      ${g.favorite ? '<i class="cart-fav">♥</i>' : ''}
    </div>
    ${state.settings.showTitles !== false ? `<div class="card-title">${esc(g.name)}</div>` : ''}
  </div>`;
}

function renderCarts(el) {
  const groups = groupedGames();
  const total = groups.reduce((n, g) => n + g.games.length, 0);
  if (!total) return (el.innerHTML = emptyState());
  el.innerHTML = groups
    .map((gr) => `${groupHeader(gr.key, gr.games.length)}<div class="carts">${gr.games.map(cartHtml).join('')}</div>`)
    .join('');
}

// Estanterías: marca si la fila está al principio o al final para fundir
// solo el borde por el que quedan más juegos.
function updateShelfEdges(row) {
  const max = row.scrollWidth - row.clientWidth;
  row.classList.toggle('at-start', row.scrollLeft <= 4);
  row.classList.toggle('at-end', row.scrollLeft >= max - 4);
}
document.addEventListener('scroll', (e) => e.target.classList?.contains('shelf-row') && updateShelfEdges(e.target), true);
const shelfObserver = new MutationObserver(
  debounce(() => $$('.shelf-row').forEach(updateShelfEdges), 120)
);
shelfObserver.observe(document.body, { childList: true, subtree: true });
window.addEventListener('resize', debounce(() => $$('.shelf-row').forEach(updateShelfEdges), 150));
