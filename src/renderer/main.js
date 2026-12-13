// Arranque y cableado de eventos de la interfaz.


let ambientSrc = null;
function setAmbient(g) {
  const src = g ? g.background || g.cover : null;
  applyGameColor(g);
  if (src === ambientSrc) return;
  ambientSrc = src;
  const [a, b] = $$('#ambient .ambient-img');
  const next = a.classList.contains('on') ? b : a;
  const prev = next === a ? b : a;
  // El fondo ambiental va muy desenfocado: con una miniatura basta.
  if (src) next.style.backgroundImage = `url('${mediaUrl(src, 640)}')`;
  next.classList.toggle('on', !!src);
  prev.classList.remove('on');
}

function renderPanel() {
  const panel = $('#panel');
  const view = state.settings.view;
  const show = (view === 'grid' || view === 'list' || view === 'carts') && state.panelOpen && state.selectedId && gameById(state.selectedId);
  panel.classList.toggle('hidden', !show);
  $('#content').classList.toggle('with-panel', !!show);
  if (show) renderDetail(panel, gameById(state.selectedId), 'panel');
}

function renderNowPlaying() {
  const bar = $('#now-playing');
  const ids = Object.keys(state.running);
  bar.classList.toggle('hidden', !ids.length);
  bar.innerHTML = ids
    .map((id) => {
      const g = gameById(id);
      if (!g) return '';
      return `<div class="np">${iconHtml(g)}<div><small>Jugando ahora</small><b>${esc(g.name)}</b></div>
        <span class="run-timer" data-start="${state.running[id].start}"></span>
        <button class="btn sm ghost" data-stop="${id}" title="Detener el contador si el juego ya se ha cerrado">Detener</button></div>`;
    })
    .join('');
  tickTimers();
}

function renderView() {
  const view = state.settings.view;
  const el = $('#view');
  el.className = `view-${view}`;
  const scroll = el.scrollTop;
  trailer.stop($('#hero .hero-video'));
  trailer.stop($('#dmain .dhero-video'));
  hoverPreview.cancel();
  ({ grid: renderGrid, list: renderList, details: renderDetails, showcase: renderShowcase, carts: renderCarts })[view](el);
  el.scrollTop = scroll;
  const n = filteredGames().length;
  $('#result-count').textContent = `${n} ${n === 1 ? 'juego' : 'juegos'}${state.search ? ` para «${state.search}»` : ''}`;
  $$('#view-switch button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  $('#card-size').classList.toggle('hidden', view !== 'grid' && view !== 'carts');
  $('#content').classList.toggle('no-toolbar-right', view === 'showcase');
}

function refresh() {
  if (state.page === 'stats') {
    renderStats();
  } else if (state.page === 'ranking') {
    ranking.render();
  } else if (state.page === 'home') {
    home.render();
  } else {
    renderSidebar();
    renderView();
    renderPanel();
  }
  renderNowPlaying();
  setAmbient(gameById(state.selectedId));
  updateConsole();
  checkAchievementsSoon();
  checkRewardsSoon();
  renderProfileChip();
}

const checkAchievementsSoon = debounce(checkAchievements, 1500);

// Mientras hay un juego abierto, Arcalis se queda quieta para no restarle
// rendimiento: sin animaciones, estrellas, tráileres ni carrusel.
function setGaming(on) {
  if (document.body.classList.contains('gaming') === on) return;
  document.body.classList.toggle('gaming', on);
  if (on) pauseBackground();
  stars.toggle(!on && !!state.settings.stars);
  music.sync();
}

// Un juego actualizado (p. ej. al llegar su portada) se repinta solo, sin
// rehacer toda la vista; el orden y los contadores se ponen al día cuando
// dejan de llegar cambios.
function patchGameInView(g) {
  if (state.page !== 'library' || consoleMode.active || arcadeMode.active) return false;
  const fn = { grid: cardHtml, carts: cartHtml }[state.settings.view];
  const items = fn ? $$(`#view [data-id="${g.id}"]`) : [];
  if (!items.length) return false;
  for (const it of items) it.outerHTML = fn(g);
  if (state.selectedId === g.id) renderPanel();
  return true;
}
const refreshLater = debounce(() => refresh(), 1500);

// Al descargar información llegan decenas de juegos seguidos: se repinta como
// mucho cada 200 ms en vez de una vez por juego.
let refreshTimer = null;
function refreshSoon() {
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refresh();
  }, 200);
}

const updateConsole = debounce(() => {
  consoleMode.update();
  arcadeMode.update();
}, 250);

// Navegación con flechas por lo que se ve en pantalla: desde la portada actual
// se busca la más cercana en esa dirección. Sirve igual para la cuadrícula,
// las estanterías, la lista, los cartuchos o el inicio.
let navEl = null;
const NAV_DIRS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function navItems() {
  const root = state.page === 'home' ? $('#page-home') : $('#view');
  return root ? $$('.card[data-id], .cart-wrap[data-id], .lrow[data-id], .ditem[data-id]', root).filter((x) => x.offsetParent) : [];
}

function navClear() {
  navEl = null;
  $$('.kb-focus').forEach((x) => x.classList.remove('kb-focus'));
}

function navMove(key) {
  const items = navItems();
  if (!items.length) return false;
  const cur =
    (navEl && items.includes(navEl) && navEl) ||
    (state.page === 'library' && (items.find((x) => x.dataset.id === state.selectedId && x.classList.contains('selected')) || items.find((x) => x.dataset.id === state.selectedId)));
  let next = null;
  if (!cur) next = items[0];
  else {
    const r = cur.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const [ux, uy] = NAV_DIRS[key];
    let best = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const b = el.getBoundingClientRect();
      const dx = b.left + b.width / 2 - cx;
      const dy = b.top + b.height / 2 - cy;
      const along = dx * ux + dy * uy;
      if (along <= 4) continue;
      const across = Math.abs(ux ? dy : dx);
      // De lado solo se salta dentro de la misma fila.
      if (ux && across > r.height * 0.6) continue;
      const score = along + across * 2.5;
      if (score < best) {
        best = score;
        next = el;
      }
    }
  }
  if (!next) return true;
  navClear();
  navEl = next;
  next.classList.add('kb-focus');
  next.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  sfx.move?.();
  if (state.page === 'library') selectGame(next.dataset.id);
  return true;
}

function selectGame(id, { scroll = false } = {}) {
  if (state.page !== 'library') switchPage('library');
  state.selectedId = id;
  if (state.settings.view === 'showcase') {
    setHero(id);
    if (scroll) $('#view').scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  state.panelOpen = true;
  $$('#view .selected').forEach((x) => x.classList.remove('selected'));
  $$(`#view [data-id="${id}"]`).forEach((x) => x.classList.add('selected'));
  if (state.settings.view === 'details') {
    trailer.stop($('#dmain .dhero-video'));
    renderDetail($('#dmain'), gameById(id), 'full');
  }
  else renderPanel();
  setAmbient(gameById(id));
  if (scroll) $(`#view [data-id="${id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function switchPage(page) {
  home.mounted = false;
  if (page !== 'home') {
    clearInterval(home.timer);
    trailer.stop($('#hm-hero .hm-video'));
  }
  withTransition(() => {
    state.page = page;
    $$('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
    $$('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${page}`));
    refresh();
  });
}

// Transición animada entre páginas y vistas (View Transitions de Chromium).
function withTransition(fn) {
  if (!document.startViewTransition || document.hidden) return fn();
  document.startViewTransition(fn);
}

async function setView(view) {
  await saveSettings({ view });
  withTransition(refresh);
}

function bindEvents() {
  $$('.win-controls button').forEach((b) => (b.onclick = () => api.win(b.dataset.win)));
  $('#titlebar').addEventListener('dblclick', (e) => {
    if (!e.target.closest('button,input,nav')) api.win('max');
  });
  $$('.tabs button').forEach((b) => (b.onclick = () => switchPage(b.dataset.page)));
  $$('#view-switch button').forEach((b) => (b.onclick = () => setView(b.dataset.view)));

  const search = $('#search');
  const onSearch = debounce(() => {
    state.search = search.value.trim();
    $('#search-clear').classList.toggle('hidden', !state.search);
    if (state.page !== 'library') switchPage('library');
    else refresh();
  }, 120);
  search.addEventListener('input', onSearch);
  $('#search-clear').onclick = () => {
    search.value = '';
    onSearch();
    search.focus();
  };

  $('#sort-by').onchange = async (e) => {
    const key = e.target.value;
    const descDefault = ['playtime', 'lastPlayed', 'added', 'userScore', 'communityScore', 'criticScore', 'releaseDate', 'playCount', 'installSize'].includes(key);
    await saveSettings({ sort: key, sortDir: descDefault ? 'desc' : 'asc' });
    syncToolbar();
    refresh();
  };
  $('#sort-dir').onclick = async () => {
    await saveSettings({ sortDir: state.settings.sortDir === 'desc' ? 'asc' : 'desc' });
    syncToolbar();
    refresh();
  };
  $('#group-by').onchange = async (e) => {
    await saveSettings({ groupBy: e.target.value });
    refresh();
  };
  const size = $('#card-size');
  size.oninput = () => {
    state.settings.cardSize = +size.value;
    document.documentElement.style.setProperty('--card', `${size.value}px`);
  };
  size.onchange = () => saveSettings({ cardSize: +size.value });

  $('#btn-add').onclick = importDialog;
  $('#btn-settings').onclick = settingsDialog;
  $('#btn-random').onclick = randomDialog;
  $('#profile-chip').onclick = () => locker.open();
  $('#music-chip').onclick = () => musicChip.toggle();
  $('#btn-console').onclick = () => openBigScreen();

  bindSidebar();
  bindTilt($('#view'));
  home.bind();
  hoverPreview.bind($('#view'));
  bindDetailEvents(document.body);

  // Clics delegados en toda la app.
  document.body.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-locker]')) return locker.open();
    const playBtn = t.closest('[data-play]');
    if (playBtn) {
      e.stopPropagation();
      return play(playBtn.dataset.play);
    }
    const stop = t.closest('[data-stop]');
    if (stop) return api.stopTracking(stop.dataset.stop);
    const gal = t.closest('[data-gallery]');
    if (gal) return openGallery(gameById(gal.dataset.gallery), +gal.dataset.n || 0);
    const fav = t.closest('[data-fav]');
    if (fav) return toggleFav(fav.dataset.fav);
    const edit = t.closest('[data-edit]');
    if (edit) return editGame(edit.dataset.edit);
    const more = t.closest('[data-more]');
    if (more) {
      const r = more.getBoundingClientRect();
      return gameMenu(gameById(more.dataset.more), r.left, r.bottom + 6);
    }
    const stMenu = t.closest('[data-status-menu]');
    if (stMenu) {
      const r = stMenu.getBoundingClientRect();
      return showMenu(r.left, r.bottom + 6, statusSubmenu(gameById(stMenu.dataset.statusMenu)));
    }
    const open = t.closest('[data-open]');
    if (open) {
      if (state.settings.view === 'showcase') await setView('details');
      return selectGame(open.dataset.open, { scroll: true });
    }
    const filter = t.closest('[data-filter]');
    if (filter) {
      const key = filter.dataset.filter;
      if (!FACETS.some((f) => f.key === key)) {
        state.search = filter.dataset.value;
        $('#search').value = state.search;
      } else state.facets = { [key]: new Set([filter.dataset.value]) };
      state.section = 'all';
      if (state.settings.view === 'details' || state.settings.view === 'showcase') await saveSettings({ view: 'grid' });
      return refresh();
    }
    const ext = t.closest('a[data-ext], .desc a');
    if (ext) {
      e.preventDefault();
      return api.openExternal(ext.getAttribute('href'));
    }
    const sortCol = t.closest('.lhead [data-sort]');
    if (sortCol) {
      const key = sortCol.dataset.sort;
      const dir = state.settings.sort === key ? (state.settings.sortDir === 'desc' ? 'asc' : 'desc') : key === 'name' ? 'asc' : 'desc';
      await saveSettings({ sort: key, sortDir: dir });
      syncToolbar();
      return refresh();
    }
    const scrollBtn = t.closest('[data-scroll]');
    if (scrollBtn) {
      const row = $('.shelf-row', scrollBtn.closest('.shelf'));
      return row.scrollBy({ left: +scrollBtn.dataset.scroll * row.clientWidth * 0.8, behavior: 'smooth' });
    }
    const action = t.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'import') return importDialog();
      if (action.dataset.action === 'clear-all') {
        state.facets = {};
        state.section = 'all';
        state.search = '';
        $('#search').value = '';
        return refresh();
      }
    }
    const homeItem = t.closest('#page-home [data-id]');
    if (homeItem) {
      if (state.settings.view === 'showcase') await saveSettings({ view: 'details' });
      return selectGame(homeItem.dataset.id, { scroll: true });
    }
    const item = t.closest('#view [data-id], #page-stats [data-open]');
    // Dentro de la ficha ya está seleccionado: no se vuelve a pintar.
    if (item && item.dataset.id && !item.classList.contains('detail')) selectGame(item.dataset.id);
  });

  $('#view').addEventListener('dblclick', (e) => {
    const item = e.target.closest('[data-id]');
    if (item && !e.target.closest('button')) play(item.dataset.id);
  });

  $('#view').addEventListener('mouseover', (e) => {
    if (state.settings.view !== 'showcase') return;
    const item = e.target.closest('.shelf [data-id]');
    if (item) setHero(item.dataset.id);
  });

  document.addEventListener('contextmenu', (e) => {
    const item = e.target.closest('[data-id], [data-open]');
    if (!item || e.target.closest('input,textarea')) return;
    e.preventDefault();
    const id = item.dataset.id || item.dataset.open;
    const g = gameById(id);
    if (!g) return;
    if (state.settings.view !== 'showcase') selectGame(id);
    gameMenu(g, e.clientX, e.clientY);
  });

  // Teclado
  document.addEventListener('keydown', (e) => {
    if (arcadeMode.active) {
      if (!e.target.closest('input,textarea') && arcadeMode.onKey(e)) e.preventDefault();
      return;
    }
    if (consoleMode.active) {
      if (!e.target.closest('input,textarea') && consoleMode.onKey(e)) e.preventDefault();
      return;
    }
    if (e.key === 'F11') {
      e.preventDefault();
      return openBigScreen();
    }
    const typing = e.target.closest?.('input,textarea,select');
    if (e.ctrlKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      search.focus();
      search.select();
      return;
    }
    if (e.ctrlKey && (e.key.toLowerCase() === 'k' || e.key === ' ')) {
      e.preventDefault();
      return palette.el ? palette.close() : palette.open();
    }
    if (e.ctrlKey && e.key.toLowerCase() === 'r') {
      e.preventDefault();
      return randomDialog();
    }
    if (e.key === 'Escape' && typing === search) {
      search.value = '';
      onSearch();
      search.blur();
      return;
    }
    if (typing || $('#modal-root').children.length) return;
    const g = gameById(state.selectedId);
    // En el inicio, Enter abre la portada elegida con las flechas.
    if (e.key === 'Enter' && state.page === 'home' && navEl && document.contains(navEl)) navEl.click();
    else if (e.key === 'Escape' && navEl) navClear();
    else if (e.key === 'Enter' && g) play(g.id);
    else if (e.key === 'F2' && g) editGame(g.id);
    else if (e.key === 'Delete' && g) deleteGames([g.id]);
    else if (['1', '2', '3', '4', '5'].includes(e.key)) setView(['showcase', 'grid', 'details', 'carts', 'list'][+e.key - 1]);
    else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && ['library', 'home'].includes(state.page)) {
      if (navMove(e.key)) e.preventDefault();
    }
  });
  // Con el ratón se deja de lado el foco del teclado.
  document.addEventListener('pointerdown', () => navEl && navClear(), true);

  // Arrastrar ejecutables
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (![...e.dataTransfer.items].some((i) => i.kind === 'file')) return;
    dragDepth++;
    $('#drop-hint').classList.remove('hidden');
  });
  window.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) $('#drop-hint').classList.add('hidden');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragDepth = 0;
    $('#drop-hint').classList.add('hidden');
    if (!e.dataTransfer.files.length) return; // Arrastre interno (p. ej. una portada).
    const files = [...e.dataTransfer.files].map((f) => api.pathForFile(f)).filter((p) => /\.(exe|lnk|url)$/i.test(p));
    if (!files.length) return toast('Solo se pueden añadir archivos .exe o accesos directos', 'error');
    let n = 0;
    for (const p of files) {
      try {
        const g = /\.exe$/i.test(p) ? await api.addExe(p) : await api.addShortcut(p);
        replaceGame(g);
        state.selectedId = g.id;
        n++;
      } catch (err) {
        toast(friendlyError(err), 'error');
      }
    }
    refresh();
    if (n) toast(`${n} juego(s) añadido(s). Descargando su información…`, 'success');
  });

  // Tooltips para gráficos
  const tip = $('#tooltip');
  document.addEventListener('mouseover', (e) => {
    const t = e.target.closest('[data-tip]');
    if (!t) return tip.classList.add('hidden');
    tip.textContent = t.dataset.tip;
    tip.classList.remove('hidden');
  });
  document.addEventListener('mousemove', (e) => {
    if (tip.classList.contains('hidden')) return;
    const r = tip.getBoundingClientRect();
    tip.style.left = `${Math.min(e.clientX + 14, innerWidth - r.width - 8)}px`;
    tip.style.top = `${Math.max(8, e.clientY - r.height - 12)}px`;
  });

  // Eventos del proceso principal
  api.on('running', (r) => {
    state.running = r;
    setGaming(Object.keys(r).length > 0);
    refresh();
  });
  api.on('game:updated', (g) => {
    replaceGame(g);
    welcome.onGame(g);
    if (patchGameInView(g)) refreshLater();
    else refreshSoon();
  });
  api.on('game:stopped', ({ game, seconds }) => {
    if (game) {
      replaceGame(game);
      if (seconds >= 5) {
        state.sessions.push({ gameId: game.id, start: new Date(Date.now() - seconds * 1000).toISOString(), end: new Date().toISOString(), seconds });
        if (seconds >= 60 && state.settings.sessionSummary !== false && !consoleMode.active && !arcadeMode.active) sessionSummary.show(game, seconds);
        else toast(`Sesión de ${game.name}: ${fmtTime(seconds)} registrados`, 'success', 6000);
      }
    }
    refresh();
  });
  api.on('toast', ({ type, text }) => toast(text, type, 6000));
  api.on('ach:synced', () => {
    checkAchievements();
    renderProfileChip();
    refresh();
  });
  api.on('ach:unlocked', ({ gameId, gameName, items }) => onGameAchUnlocked(gameId, gameName, items));
  api.on('import:progress', (text) => {
    const p = $('#imp-progress span');
    if (p && text) p.textContent = text;
  });
  api.on('win:max', (max) => document.body.classList.toggle('maximized', max));
  api.on('meta:progress', (p) => {
    welcome.onMeta(p);
    const pill = $('#meta-pill');
    pill.classList.toggle('hidden', !p);
    if (p) $('span', pill).textContent = `Info ${p.done + 1}/${p.total}`;
    if (p) pill.title = p.text;
  });
  api.on('import:item', (g) => {
    replaceGame(g);
    welcome.onItem(g);
  });
  ranking.listen();
  api.on('library:reload', async () => {
    const data = await api.load();
    state.games = data.games;
    refresh();
  });
}

function syncToolbar() {
  $('#sort-by').value = state.settings.sort;
  $('#group-by').value = state.settings.groupBy;
  $('#card-size').value = state.settings.cardSize;
  $('#sort-dir').innerHTML =
    state.settings.sortDir === 'desc'
      ? '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M10 6h4M7 12h10M4 18h16"/></svg>';
}

(async function init() {
  const data = await api.load();
  Object.assign(state, { games: data.games, sessions: data.sessions, rankGames: data.rankGames || [], settings: data.settings, running: data.running });
  applyTheme();
  perf.bind();
  focusMode.bind();
  gameTimer.bind();
  gameTimer.set(data.timer || null);
  diagnose.bind();
  ranking.bind();
  syncToolbar();
  bindEvents();
  refresh();
  await boot.run();
  await dailyVisit().catch(() => {});
  await greet.show();
  checkRewards().catch(() => {});
  seasonFx.start();
  petWalk.start();
  npcWalk.start();
  setTimeout(() => whatsNew(), 2600);
  { const hr = new Date().getHours(); if (hr < 5) setTimeout(() => unlockSecret('night'), 4000); }
  music.sync();
  musicChip.render();
  welcome.bind();
  if (!state.games.length) welcome.open();
  else if (state.settings.startPage === 'bigscreen' || state.settings.startInConsole) openBigScreen();
  else if (state.settings.startPage === 'library') switchPage('library');
})();
