// Modo consola: pantalla de inicio estilo PS5 (fila de iconos arriba, el juego
// a pantalla completa debajo con sus tarjetas). Se maneja con mando o teclado.

const CX_TABS = [
  { id: 'home', label: 'Inicio', pick: (l) => recentFirst(l) },
  { id: 'all', label: 'Biblioteca', pick: (l) => [...l].sort(SORTERS.name) },
  { id: 'favorites', label: 'Favoritos', pick: (l) => l.filter((g) => g.favorite).sort(SORTERS.name) },
  { id: 'backlog', label: 'Por jugar', pick: (l) => l.filter((g) => !g.playtime || g.status === 'plan_to_play').sort(SORTERS.name) },
  { id: 'top', label: 'Mejor valorados', pick: (l) => l.filter((g) => g.userScore != null || g.communityScore != null).sort((a, b) => (b.userScore ?? b.communityScore) - (a.userScore ?? a.communityScore)) },
  { id: 'most', label: 'Más jugados', pick: (l) => l.filter((g) => g.playtime).sort((a, b) => b.playtime - a.playtime) },
];

function recentFirst(list) {
  return [...list].sort((a, b) => (b.lastPlayed || '').localeCompare(a.lastPlayed || '') || SORTERS.name(a, b));
}

const PAD_ICON = {
  a: '<i class="pb a">A</i>',
  b: '<i class="pb b">B</i>',
  x: '<i class="pb x">X</i>',
  y: '<i class="pb y">Y</i>',
  lb: '<i class="pb sh">LB</i>',
  rb: '<i class="pb sh">RB</i>',
};

const SVG = {
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7" class="fill"/><circle cx="12" cy="12" r="1.7" class="fill"/><circle cx="19" cy="12" r="1.7" class="fill"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/></svg>',
};

// Icono cuadrado: arte del juego + su logo encima (como los de PS5/Xbox).
function cxTileArt(g) {
  if (g.background && g.logo) {
    return `<div class="cx-art" style="background-image:url('${mediaUrl(g.background, 640)}')"></div><img class="cx-tlogo" src="${mediaUrl(g.logo)}" alt="" draggable="false">`;
  }
  if (g.cover) return `<div class="cx-art top" style="background-image:url('${mediaUrl(g.cover, 400)}')"></div>`;
  if (g.background) return `<div class="cx-art" style="background-image:url('${mediaUrl(g.background, 640)}')"></div><span class="cx-tname-in">${esc(g.name)}</span>`;
  return `<div class="cx-art" style="background:${placeholderCover(g)}"></div>${g.icon ? `<img class="cx-ticon" src="${mediaUrl(g.icon)}" alt="">` : ''}<span class="cx-tname-in">${esc(g.name)}</span>`;
}

const consoleMode = {
  active: false,
  tab: 0,
  index: 0,
  zone: 'tiles', // tabs | tiles | buttons | cards | sheet
  btn: 0,
  card: 0,
  sheetIndex: 0,
  list: [],
  heroTimer: null,
  trailerTimer: null,
  bgSrc: null,
  muted: true,

  open({ fullscreen = true } = {}) {
    pauseBackground();
    if (this.active) return;
    this.active = true;
    document.body.classList.add('console-on');
    if (fullscreen) api.win('fullscreen-on');
    const root = $('#console');
    root.innerHTML = `
      <div class="cx-bg"><div class="cx-img"></div><div class="cx-img"></div><video class="cx-video" muted playsinline loop></video></div>
      <div class="cx-shade"></div>
      <header class="cx-top">
        <div class="cx-brand"><svg viewBox="0 0 32 32"><path d="M16 3 29 27H3Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><circle cx="16" cy="19" r="3.2" fill="currentColor"/></svg></div>
        <nav class="cx-tabs"></nav>
        <div class="cx-right"><span class="cx-np"></span><span class="cx-me"><img src="${avatarUrl()}" alt=""><b>${esc(playerName())}</b><small>NV ${playerProfile().level} · 🪙 ${fmtCoins(coinBalance())}</small></span><span class="cx-clock"></span><button class="cx-exit" title="Salir del modo consola (Esc)">✕</button></div>
      </header>
      <section class="cx-row-wrap"><div class="cx-row"></div></section>
      <section class="cx-hub"></section>
      <footer class="cx-hints"></footer>
      <div class="cx-sheet hidden"></div>`;
    root.classList.remove('hidden');
    requestAnimationFrame(() => root.classList.add('show'));
    this.tab = 0;
    this.buildList();
    this.index = 0;
    this.zone = 'tiles';
    root.dataset.zone = 'tiles';
    this.renderTabs();
    this.renderRow();
    this.focus(0, { instant: true });
    this.clock();
    this._clock = setInterval(() => this.clock(), 10000);
    this.bind(root);
    sfx.select();
    music.sync();
  },

  close() {
    if (!this.active) return;
    this.active = false;
    sfx.back();
    clearInterval(this._clock);
    clearTimeout(this.trailerTimer);
    clearTimeout(this.heroTimer);
    const root = $('#console');
    trailer.stop($('.cx-video', root));
    root.classList.remove('show');
    document.body.classList.remove('console-on');
    api.win('fullscreen-off');
    music.sync();
    setTimeout(() => {
      if (!this.active) {
        root.classList.add('hidden');
        root.innerHTML = '';
      }
    }, 350);
    this.bgSrc = null;
    const g = this.current();
    if (g) {
      state.selectedId = g.id;
      refresh();
    }
  },

  buildList() {
    const base = state.games.filter((g) => !g.hidden || state.settings.showHidden);
    this.list = CX_TABS[this.tab].pick(base);
  },

  current() {
    return this.list[this.index];
  },

  clock() {
    const el = $('#console .cx-clock');
    if (el) el.textContent = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const np = $('#console .cx-np');
    const ids = Object.keys(state.running);
    if (np) np.innerHTML = ids.length ? `<i></i>Jugando a ${esc(gameById(ids[0])?.name || '')}` : '';
  },

  renderTabs() {
    $('#console .cx-tabs').innerHTML = `${PAD_ICON.lb}${CX_TABS.map(
      (t, i) => `<button data-tab="${i}" class="${i === this.tab ? 'on' : ''} ${this.zone === 'tabs' && i === this.tab ? 'focus' : ''}">${t.label}</button>`
    ).join('')}${PAD_ICON.rb}`;
  },

  renderRow() {
    const row = $('#console .cx-row');
    if (!this.list.length) {
      row.innerHTML = '<div class="cx-empty">No hay juegos en esta sección</div>';
      $('#console .cx-hub').innerHTML = '';
      return;
    }
    row.innerHTML = this.list
      .map(
        (g, i) => `<button class="cx-tile ${g.isInstalled ? '' : 'off'}" data-i="${i}">
          <div class="cx-tile-in">${cxTileArt(g)}${state.running[g.id] ? '<em class="cx-live"></em>' : ''}</div>
          <span class="cx-tlabel">${esc(g.name)}</span>
        </button>`
      )
      .join('');
  },

  // Desplaza la fila para que el icono activo quede cerca del borde izquierdo.
  scrollRow(instant) {
    const row = $('#console .cx-row');
    const tile = $(`#console .cx-tile[data-i="${this.index}"]`);
    if (!row || !tile) return;
    // La altura del icono no cambia con el foco: es 1,5 veces el ancho normal.
    const step = tile.offsetHeight / 1.5 + 14;
    const x = Math.max(0, (this.index - 1) * step);
    row.style.transition = instant ? 'none' : '';
    row.style.transform = `translateX(${-x}px)`;
  },

  focus(i, { instant = false } = {}) {
    if (!this.list.length) return;
    this.index = Math.max(0, Math.min(this.list.length - 1, i));
    $$('#console .cx-tile').forEach((t) => t.classList.toggle('focus', +t.dataset.i === this.index));
    this.scrollRow(instant);
    const g = this.current();
    clearTimeout(this.heroTimer);
    clearTimeout(this.trailerTimer);
    trailer.stop($('#console .cx-video'));
    // Pequeña espera para no recargar fondos al pasar rápido por la fila.
    this.heroTimer = setTimeout(() => this.renderHub(g), instant ? 0 : 110);
    if (g?.trailer && state.settings.trailers !== false) this.trailerTimer = setTimeout(() => this.startTrailer(g), 3200);
  },

  setBg(g) {
    const src = g.background || g.screenshots?.[0]?.full || g.cover;
    const url = !src ? '' : /^https?:/.test(src) ? src : mediaUrl(src);
    if (url === this.bgSrc) return;
    this.bgSrc = url;
    const [a, b] = $$('#console .cx-img');
    const next = a.classList.contains('on') ? b : a;
    const prev = next === a ? b : a;
    next.style.background = url ? `center 30% / cover url("${url}")` : placeholderCover(g);
    next.classList.toggle('blurred', !g.background && !g.screenshots?.length);
    next.classList.add('on');
    prev.classList.remove('on');
  },

  startTrailer(g) {
    if (!this.active || this.current() !== g || this.zone === 'sheet' || gallery.active || launchSplash.active) return;
    const v = $('#console .cx-video');
    if (!trailer.play(v, g.trailer, { muted: this.muted })) return;
    v.onplaying = () => this.current() === g && v.classList.add('on');
  },

  buttons(g) {
    const running = state.running[g.id];
    return [
      running
        ? { cls: 'playing', html: `<span class="eq"><i></i><i></i><i></i></span>En juego · <span class="run-timer" data-start="${running.start}"></span>`, run: () => api.stopTracking(g.id) }
        : { cls: 'play', html: `${SVG.play}Jugar`, run: () => this.launch(g) },
      { cls: `round ${g.favorite ? 'on' : ''}`, html: SVG.heart, title: g.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos', run: () => this.fav(g) },
      { cls: 'round', html: SVG.dots, title: 'Ficha del juego', run: () => this.openSheet() },
    ];
  },

  cards(g) {
    const st = STATUS[g.status];
    const out = [
      {
        cls: 'progress',
        run: () => this.openSheet(),
        html: `<small>${SVG.clock}Tu actividad</small>
          <b>${playedLabel(g)}</b>
          <span>${g.lastPlayed ? `Última vez: ${fmtRelative(g.lastPlayed).toLowerCase()}` : 'Aún no lo has jugado'}</span>
          <div class="cx-chips"><em class="cx-chip" style="--c:${st?.color}">${esc(st?.label)}</em>${g.achTotal ? `<em class="cx-chip" style="--c:#ffd84d">🏆 ${gameAchLabel(g)}</em>` : ''}</div>`,
      },
    ];
    if (g.userScore != null || g.communityScore != null) {
      out.push({
        cls: 'score',
        run: () => this.openSheet(),
        html: `<small>${SVG.star}Valoración</small>
          ${g.userScore != null ? `<b>${starsInline(g.userScore)}</b><span>Tu nota: ${(g.userScore / 20).toLocaleString('es-ES', { maximumFractionDigits: 1 })} / 5</span>` : ''}
          ${g.communityScore != null ? `<div class="cx-review" style="--s:${g.communityScore}"><b>${g.communityScore}%</b><span>${esc(g.reviewDesc || 'Reseñas positivas')}${g.reviewCount ? ` · ${g.reviewCount.toLocaleString('es-ES')}` : ''}</span></div>` : ''}`,
      });
    }
    const media = [...(g.trailer ? [{ thumb: g.trailer.thumb, video: true }] : []), ...(g.screenshots || [])];
    media.slice(0, 4).forEach((m, i) =>
      out.push({
        cls: `media ${m.video ? 'video' : ''}`,
        run: () => openGallery(g, i),
        html: `<img src="${esc(m.thumb)}" loading="lazy" alt="">${m.video ? `<span class="cx-playic">${SVG.play}</span><small class="cx-mlabel">Tráiler</small>` : ''}`,
      })
    );
    if (media.length > 4) out.push({ cls: 'more', run: () => openGallery(g, 4), html: `<b>+${media.length - 4}</b><span>Ver galería</span>` });
    return out;
  },

  renderHub(g) {
    if (!g || !this.active) return;
    this.setBg(g);
    const meta = [g.releaseDate?.slice(0, 4), ...g.genres.slice(0, 3), g.developers[0]].filter(Boolean);
    const desc = g.shortDescription || plainText(g.description).slice(0, 240);
    const btns = this.buttons(g);
    const cards = this.cards(g);
    this.btn = Math.min(this.btn, btns.length - 1);
    this.card = Math.min(this.card, cards.length - 1);
    $('#console .cx-hub').innerHTML = `<div class="cx-hub-in">
      <div class="cx-hero">
        ${g.logo ? `<img class="cx-logo" src="${mediaUrl(g.logo)}" alt="${esc(g.name)}">` : `<h1 class="cx-title">${esc(g.name)}</h1>`}
        <div class="cx-meta">${meta.map((m) => `<span>${esc(m)}</span>`).join('<i>•</i>')}</div>
        ${desc ? `<p class="cx-desc">${esc(desc)}</p>` : ''}
        <div class="cx-btns">${btns
          .map((b, i) => `<button class="cx-btn ${b.cls || ''} ${this.zone === 'buttons' && i === this.btn ? 'focus' : ''}" data-btn="${i}" ${b.title ? `title="${b.title}"` : ''}>${b.html}</button>`)
          .join('')}</div>
      </div>
      <div class="cx-cards">${cards
        .map((c, i) => `<button class="cx-card ${c.cls} ${this.zone === 'cards' && i === this.card ? 'focus' : ''}" data-card="${i}">${c.html}</button>`)
        .join('')}</div>
    </div>`;
    $('#console').dataset.zone = this.zone;
    tickTimers();
    this.renderHints();
  },

  renderHints() {
    const g = this.current();
    const items =
      this.zone === 'sheet'
        ? [['a', 'Ver'], ['b', 'Volver'], ['y', 'Favorito']]
        : [['a', this.zone === 'cards' ? 'Abrir' : g && state.running[g.id] ? 'Detener' : 'Jugar'], ['x', 'Ficha'], ['y', 'Favorito'], ['b', this.zone === 'tiles' ? 'Salir' : 'Volver'], ['lb', 'Sección']];
    const sound = g?.trailer && state.settings.trailers !== false ? `<span><kbd>M</kbd>${this.muted ? 'Sonido del tráiler' : 'Silenciar'}</span>` : '';
    $('#console .cx-hints').innerHTML = items.map(([k, l]) => `<span>${PAD_ICON[k]}${l}</span>`).join('') + sound;
  },

  async launch(g) {
    trailer.stop($('#console .cx-video'));
    await play(g.id);
  },

  async fav(g) {
    sfx.select();
    await toggleFav(g.id);
    const fresh = gameById(g.id);
    this.list[this.index] = fresh;
    if (this.zone === 'sheet') this.openSheet(true);
    else this.renderHub(fresh);
  },

  switchTab(dir) {
    const cur = this.current();
    this.tab = (this.tab + dir + CX_TABS.length) % CX_TABS.length;
    this.buildList();
    const i = cur ? this.list.findIndex((g) => g.id === cur.id) : -1;
    this.index = i >= 0 ? i : 0;
    if (this.zone !== 'tabs') this.zone = 'tiles';
    sfx.tab();
    this.renderTabs();
    this.renderRow();
    const row = $('#console .cx-row');
    row.classList.remove('swap');
    void row.offsetWidth;
    row.classList.add('swap');
    this.focus(this.index, { instant: true });
  },

  setZone(z) {
    this.zone = z;
    if (z === 'buttons') this.btn = 0;
    if (z === 'cards') this.card = 0;
    this.renderTabs();
    $('#console').dataset.zone = z;
    this.renderHub(this.current());
  },

  highlight(sel, idx) {
    $$(`#console ${sel}`).forEach((b, i) => b.classList.toggle('focus', i === idx));
  },

  // --- Ficha a pantalla completa ---------------------------------------------
  openSheet(keepFocus = false) {
    const g = this.current();
    if (!g) return;
    if (!keepFocus) this.sheetIndex = 0;
    this.zone = 'sheet';
    clearTimeout(this.trailerTimer);
    trailer.stop($('#console .cx-video'));
    const shots = [...(g.trailer ? [{ thumb: g.trailer.thumb, video: true }] : []), ...(g.screenshots || [])];
    const info = [
      ['Desarrollador', g.developers.join(', ')],
      ['Editor', g.publishers.join(', ')],
      ['Lanzamiento', g.releaseDate ? fmtDate(g.releaseDate) : ''],
      ['Géneros', g.genres.join(', ')],
      ['Veces jugado', g.playCount ? String(g.playCount) : ''],
      ['Añadido', fmtDate(g.added)],
    ].filter(([, v]) => v);
    const sheet = $('#console .cx-sheet');
    sheet.innerHTML = `<div class="cx-sheet-in detail" data-id="${g.id}">
      <div class="cx-sheet-side">
        ${g.cover ? `<img class="cx-sheet-cover" src="${mediaUrl(g.cover)}" alt="">` : ''}
        <div class="cx-sheet-rating">${ratingHtml(g.userScore)}</div>
        <dl>${info.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      </div>
      <div class="cx-sheet-main">
        ${g.logo ? `<img class="cx-logo sm" src="${mediaUrl(g.logo)}" alt="">` : `<h1 class="cx-title sm">${esc(g.name)}</h1>`}
        <div class="cx-sheet-stats">
          <div><b>${playedLabel(g)}</b><small>tiempo total</small></div>
          <div><b>${fmtRelative(g.lastPlayed)}</b><small>última sesión</small></div>
          ${g.communityScore != null ? `<div><b>${g.communityScore}%</b><small>${esc(g.reviewDesc || 'reseñas')}${g.reviewCount ? ` · ${g.reviewCount.toLocaleString('es-ES')}` : ''}</small></div>` : ''}
          ${g.criticScore != null ? `<div><b>${g.criticScore}</b><small>Metacritic</small></div>` : ''}
        </div>
        ${shots.length ? `<div class="cx-shots">${shots
          .map((s, i) => `<button class="cx-shot ${s.video ? 'video' : ''} ${i === this.sheetIndex ? 'focus' : ''}" data-shot="${i}"><img src="${esc(s.thumb)}" loading="lazy" alt="">${s.video ? `<span class="cx-playic">${SVG.play}</span>` : ''}</button>`)
          .join('')}</div>` : ''}
        <div class="cx-sheet-desc desc">${g.description ? sanitizeHtml(g.description) : '<p class="muted">Sin descripción.</p>'}</div>
      </div>
    </div>`;
    sheet.classList.remove('hidden');
    requestAnimationFrame(() => sheet.classList.add('show'));
    this.renderHints();
    if (!keepFocus) sfx.select();
  },

  closeSheet() {
    const sheet = $('#console .cx-sheet');
    sheet.classList.remove('show');
    setTimeout(() => sheet.classList.add('hidden'), 250);
    this.zone = 'tiles';
    $('#console').dataset.zone = 'tiles';
    sfx.back();
    this.focus(this.index);
  },

  moveSheet(dir) {
    const shots = $$('#console .cx-shot');
    if (dir === 'up' || dir === 'down') {
      $('#console .cx-sheet-main').scrollBy({ top: dir === 'down' ? 180 : -180, behavior: 'smooth' });
      return;
    }
    if (!shots.length) return;
    this.sheetIndex = Math.max(0, Math.min(shots.length - 1, this.sheetIndex + (dir === 'right' ? 1 : -1)));
    shots.forEach((s, i) => s.classList.toggle('focus', i === this.sheetIndex));
    shots[this.sheetIndex].scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
    sfx.move();
  },

  // --- Entrada -------------------------------------------------------------
  onPad(a) {
    if (!this.active || launchSplash.active) return;
    const g = this.current();
    if (this.zone === 'sheet') {
      if (a === 'b' || a === 'back') return this.closeSheet();
      if (a === 'y' && g) return this.fav(g);
      if (a === 'a') {
        sfx.select();
        return openGallery(g, this.sheetIndex);
      }
      if (['up', 'down', 'left', 'right'].includes(a)) return this.moveSheet(a);
      return;
    }
    if (a === 'lb') return this.switchTab(-1);
    if (a === 'rb') return this.switchTab(1);
    if (a === 'b' || a === 'back' || a === 'home') {
      if (this.zone !== 'tiles') {
        sfx.back();
        return this.setZone('tiles');
      }
      return this.close();
    }
    if (a === 'start' && this.zone === 'tiles') return this.close();
    if (a === 'x' && g) return this.openSheet();
    if (a === 'y' && g) return this.fav(g);

    if (this.zone === 'tabs') {
      if (a === 'left') this.switchTab(-1);
      else if (a === 'right') this.switchTab(1);
      else if ((a === 'down' || a === 'a') && this.list.length) {
        sfx.move();
        this.setZone('tiles');
      }
      return;
    }
    if (!g) return;
    if (this.zone === 'tiles') {
      if (a === 'left' || a === 'right') {
        const before = this.index;
        this.focus(this.index + (a === 'right' ? 1 : -1));
        if (this.index !== before) sfx.move();
      } else if (a === 'up') {
        sfx.move();
        this.setZone('tabs');
      } else if (a === 'down') {
        sfx.move();
        this.setZone('buttons');
      } else if (a === 'a') state.running[g.id] ? api.stopTracking(g.id) : this.launch(g);
      return;
    }
    if (this.zone === 'buttons') {
      const btns = this.buttons(g);
      if (a === 'left' || a === 'right') {
        this.btn = Math.max(0, Math.min(btns.length - 1, this.btn + (a === 'right' ? 1 : -1)));
        sfx.move();
        this.highlight('.cx-btn', this.btn);
      } else if (a === 'up') {
        sfx.move();
        this.setZone('tiles');
      } else if (a === 'down') {
        sfx.move();
        this.setZone('cards');
      } else if (a === 'a') btns[this.btn]?.run();
      return;
    }
    if (this.zone === 'cards') {
      const cards = this.cards(g);
      if (a === 'left' || a === 'right') {
        this.card = Math.max(0, Math.min(cards.length - 1, this.card + (a === 'right' ? 1 : -1)));
        sfx.move();
        this.highlight('.cx-card', this.card);
      } else if (a === 'up') {
        sfx.move();
        this.setZone('buttons');
      } else if (a === 'a') {
        sfx.select();
        cards[this.card]?.run();
      }
    }
  },

  bind(root) {
    if (root._bound) return;
    root._bound = true;
    // Al pasar a pantalla completa cambia el tamaño de los iconos.
    window.addEventListener('resize', () => this.active && this.scrollRow(true));
    root.addEventListener('click', (e) => {
      if (e.target.closest('.cx-exit')) return this.close();
      const tab = e.target.closest('[data-tab]');
      if (tab) return this.switchTab(+tab.dataset.tab - this.tab);
      const tile = e.target.closest('.cx-tile');
      if (tile) {
        const i = +tile.dataset.i;
        if (this.zone === 'sheet') this.closeSheet();
        if (i === this.index && this.zone === 'tiles') return this.onPad('a');
        this.zone = 'tiles';
        root.dataset.zone = 'tiles';
        sfx.move();
        return this.focus(i);
      }
      const btn = e.target.closest('[data-btn]');
      if (btn) return this.buttons(this.current())[+btn.dataset.btn]?.run();
      const card = e.target.closest('[data-card]');
      if (card) return this.cards(this.current())[+card.dataset.card]?.run();
      const shot = e.target.closest('[data-shot]');
      if (shot) return openGallery(this.current(), +shot.dataset.shot);
      if (this.zone === 'sheet' && !e.target.closest('.cx-sheet-in')) this.closeSheet();
    });
    root.addEventListener(
      'wheel',
      (e) => {
        if (this.zone === 'sheet' || e.target.closest('.cx-sheet')) return;
        e.preventDefault();
        if (this._wheelLock) return;
        this._wheelLock = setTimeout(() => (this._wheelLock = null), 70);
        if (this.zone !== 'tiles') this.setZone('tiles');
        this.onPad(e.deltaY + e.deltaX > 0 ? 'right' : 'left');
      },
      { passive: false }
    );
    root.addEventListener('dblclick', (e) => {
      const tile = e.target.closest('.cx-tile');
      if (tile) this.launch(this.list[+tile.dataset.i]);
    });
  },

  onKey(e) {
    if (gallery.active || $('#modal-root').children.length) return false;
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'a', Escape: 'b', Backspace: 'b', ' ': 'x', i: 'x', f: 'y', q: 'lb', e: 'rb', Tab: e.shiftKey ? 'lb' : 'rb', PageUp: 'lb', PageDown: 'rb' };
    if (e.key === 'F11') {
      this.close();
      return true;
    }
    if (e.key.toLowerCase() === 'm') {
      this.muted = !this.muted;
      const v = $('#console .cx-video');
      if (v) v.muted = this.muted;
      // Con el sonido del tráiler puesto, la música se aparta.
      music.sync();
      this.renderHints();
      return true;
    }
    const a = map[e.key] || map[e.key.toLowerCase()];
    if (!a) return false;
    this.onPad(a);
    return true;
  },

  // El estado ha cambiado fuera (juego lanzado, metadatos descargados…).
  update() {
    if (!this.active) return;
    const cur = this.current();
    this.buildList();
    const i = cur ? this.list.findIndex((g) => g.id === cur.id) : -1;
    this.index = i >= 0 ? i : Math.max(0, Math.min(this.index, this.list.length - 1));
    this.renderTabs();
    this.renderRow();
    $$('#console .cx-tile').forEach((t) => t.classList.toggle('focus', +t.dataset.i === this.index));
    this.scrollRow(true);
    this.clock();
    if (this.zone === 'sheet') this.openSheet(true);
    else this.renderHub(this.current());
  },
};

// --- Pantalla de arranque al lanzar un juego ------------------------------
const launchSplash = {
  active: false,
  show(g) {
    const el = $('#launch');
    if (!el || !g) return;
    this.active = true;
    clearTimeout(this._t);
    const bg = g.background || g.cover;
    const retro = arcadeMode.active;
    el.classList.toggle('retro', retro);
    el.innerHTML = `<div class="ls-bg" style="${bg ? `background-image:url('${mediaUrl(bg)}')` : `background:${placeholderCover(g)}`}"></div>
      <div class="ls-shade"></div>
      <div class="ls-in">
        ${g.logo ? `<img class="ls-logo" src="${mediaUrl(g.logo)}" alt="">` : g.cover ? `<img class="ls-cover" src="${mediaUrl(g.cover)}" alt="">` : `<h1>${esc(g.name)}</h1>`}
        <div class="ls-bar"><i></i></div>
        <span>${retro ? 'PLAYER 1 · READY!' : `Iniciando ${esc(g.name)}…`}</span>
      </div>`;
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('show'));
    retro ? sfx.start8() : sfx.launch();
    this._t = setTimeout(() => this.hide(), 3000);
  },
  hide() {
    const el = $('#launch');
    this.active = false;
    el.classList.remove('show');
    setTimeout(() => !this.active && el.classList.add('hidden'), 400);
  },
};
