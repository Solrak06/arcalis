// Bienvenida y flujo «elige una carpeta»: lee los accesos directos, enseña los
// juegos según aparecen y cómo se van rellenando portadas y logos.

const welcome = {
  active: false,
  phase: 'intro', // intro | scan | meta | done
  tiles: new Map(),
  progress: null,

  async open({ folder = null } = {}) {
    const el = $('#welcome');
    this.active = true;
    this.tiles.clear();
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('show'));
    // folder vacío ("") = abrir directamente el selector de carpetas.
    if (folder !== null) return this.pick(folder);
    this.phase = 'intro';
    el.innerHTML = this.frame(`<div class="wl-intro"><div class="wl-loading"><div class="spinner"></div></div></div>`);
    const avail = await api.importAvailable().catch(() => ({}));
    if (this.phase !== 'intro') return;
    const sugg = avail.shortcutFolders || [];
    $('.wl-body', el).innerHTML = `<div class="wl-intro">
      <div class="wl-mark"><svg viewBox="0 0 32 32"><defs><linearGradient id="wlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/></linearGradient></defs><path d="M16 3 29 27H3Z" fill="none" stroke="url(#wlg)" stroke-width="2.6" stroke-linejoin="round"/><circle cx="16" cy="19" r="3" fill="url(#wlg)"/></svg></div>
      <h1>Tu biblioteca, como en una consola</h1>
      <p>Elige la carpeta donde tienes tus juegos o sus <b>accesos directos</b>. Arcadia los reconoce y descarga solo las portadas, logos, tráileres y capturas de cada uno.</p>
      <button class="wl-pick" data-wl="pick">
        <svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M12 11v5M9.5 13.5h5"/></svg>
        <span><b>Elegir carpeta de juegos</b><small>Accesos directos (.lnk / .url) o una carpeta por juego</small></span>
      </button>
      ${sugg.length ? `<div class="wl-sugg"><h4>Encontrado en tu escritorio</h4>${sugg
        .map((f) => `<button class="wl-folder" data-folder="${esc(f.path)}">
            <span class="wl-fic"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></span>
            <span class="wl-ftxt"><b>${esc(f.path.split(/[\\/]/).slice(-2).join(' › '))}</b><small>${esc(f.path)}</small></span>
            <em>${f.count} accesos directos</em><i>Usar esta</i></button>`)
        .join('')}</div>` : ''}
      <div class="wl-alt">
        ${avail.playnite ? '<button data-wl="playnite">Importar desde Playnite</button><span>·</span>' : ''}
        <button data-wl="steam">Juegos de Steam</button><span>·</span>
        <button data-wl="more">Más opciones…</button>
        ${state.games.length ? '<span>·</span><button data-wl="close">Volver</button>' : ''}
      </div>
    </div>`;
  },

  frame(body) {
    return `<div class="wl-bg"><i></i><i></i><i></i></div>
      <button class="wl-x" data-wl="close" title="Cerrar">✕</button>
      <div class="wl-body">${body}</div>`;
  },

  async pick(folder) {
    const el = $('#welcome');
    this.phase = 'scan';
    this.tiles.clear();
    el.innerHTML = this.frame(`<div class="wl-run">
        <div class="wl-head">
          <div class="wl-step"><div class="spinner"></div><span id="wl-title">Leyendo tus accesos directos…</span></div>
          <p id="wl-sub">Buscando juegos en la carpeta</p>
          <div class="wl-bar"><i id="wl-bar"></i></div>
        </div>
        <div class="wl-grid" id="wl-grid"></div>
        <div class="wl-actions">
          <button class="btn glass lg" data-wl="library">Ir a la biblioteca</button>
          <button class="btn play lg" data-wl="console"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5Z"/></svg>${state.settings.bigScreen === 'ps5' ? 'Entrar en modo consola' : 'Entrar en la sala arcade'}</button>
        </div>
      </div>`);
    let res;
    try {
      res = await api.addFolder(folder || undefined);
    } catch (err) {
      toast(friendlyError(err), 'error', 7000);
      return this.open();
    }
    if (!res) return this.open(); // Diálogo cancelado.
    const data = await api.load();
    state.games = data.games;
    state.settings = data.settings;
    refresh();
    // Los juegos que ya existían también se enseñan.
    for (const g of state.games) if (!this.tiles.has(g.id) && (g.shortcutPath || '').startsWith(res.folder)) this.onItem(g);
    const n = this.tiles.size;
    $('#wl-title').textContent = `${n} ${n === 1 ? 'juego encontrado' : 'juegos encontrados'}`;
    $('#wl-sub').textContent = res.added ? `${res.added} nuevos en tu biblioteca. Descargando portadas, logos y tráileres…` : 'Ya estaban en tu biblioteca. Completando su información…';
    this.phase = 'meta';
    if (!this.progress) this.onMeta(null);
  },

  tileHtml(g) {
    const art = g.cover
      ? `<img src="${mediaUrl(g.cover, 240)}" alt="">`
      : `<div class="ph" style="background:${placeholderCover(g)}">${g.icon ? `<img class="ph-ic" src="${mediaUrl(g.icon)}" alt="">` : `<span>${esc(initials(g.name))}</span>`}</div>`;
    return `<div class="wl-art">${art}</div><b>${esc(g.name)}</b>`;
  },

  onItem(g) {
    if (!this.active || this.phase === 'intro') return;
    const grid = $('#wl-grid');
    if (!grid || this.tiles.has(g.id)) return;
    const t = h(`<div class="wl-tile ${g.cover ? 'got' : ''}" style="animation-delay:${Math.min(this.tiles.size, 30) * 25}ms">${this.tileHtml(g)}</div>`);
    grid.append(t);
    this.tiles.set(g.id, t);
    const title = $('#wl-title');
    if (title && this.phase === 'scan') title.textContent = `Leyendo tus accesos directos… ${this.tiles.size}`;
  },

  onGame(g) {
    const t = this.tiles.get(g.id);
    if (!t) return;
    const had = t.classList.contains('got');
    t.innerHTML = this.tileHtml(g);
    if (g.cover && !had) {
      t.classList.add('got', 'pop');
      setTimeout(() => t.classList.remove('pop'), 700);
    }
  },

  onMeta(p) {
    this.progress = p;
    if (!this.active || this.phase === 'intro' || this.phase === 'scan') return;
    const bar = $('#wl-bar');
    if (p) {
      if (bar) bar.style.width = `${Math.round(((p.done + 0.5) / p.total) * 100)}%`;
      const title = $('#wl-title');
      if (title) title.textContent = `Descargando información · ${p.done}/${p.total}`;
      const sub = $('#wl-sub');
      if (sub) sub.textContent = p.text;
      $$('.wl-tile.busy').forEach((x) => x.classList.remove('busy'));
      this.tiles.get(p.gameId)?.classList.add('busy');
      return;
    }
    if (this.phase !== 'meta') return;
    this.phase = 'done';
    if (bar) bar.style.width = '100%';
    $$('.wl-tile.busy').forEach((x) => x.classList.remove('busy'));
    const n = this.tiles.size;
    const withArt = [...this.tiles.keys()].filter((id) => gameById(id)?.cover).length;
    $('#welcome .wl-step').innerHTML = `<span class="wl-ok">✓</span><span>¡Tu biblioteca está lista!</span>`;
    $('#wl-sub').textContent = `${n} juegos · ${withArt} con portada. Los que no se encuentren puedes buscarlos a mano con clic derecho → «Elegir juego en Steam…».`;
    $('#welcome').classList.add('done');
    sfx.select();
  },

  close() {
    const el = $('#welcome');
    this.active = false;
    this.phase = 'intro';
    el.classList.remove('show', 'done');
    setTimeout(() => !this.active && (el.classList.add('hidden'), (el.innerHTML = '')), 350);
  },

  bind() {
    $('#welcome').addEventListener('click', async (e) => {
      const f = e.target.closest('[data-folder]');
      if (f) return this.pick(f.dataset.folder);
      const b = e.target.closest('[data-wl]');
      if (!b) return;
      const a = b.dataset.wl;
      if (a === 'pick') return this.pick(null);
      if (a === 'close' || a === 'library') {
        this.close();
        if (a === 'library') switchPage('library');
        return;
      }
      if (a === 'console') {
        this.close();
        return openBigScreen();
      }
      if (a === 'more') {
        this.close();
        return importDialog();
      }
      if (a === 'playnite' || a === 'steam') {
        b.textContent = 'Importando…';
        try {
          const res = await api.importRun(a);
          const data = await api.load();
          state.games = data.games;
          refresh();
          toast(`${res.added} juegos importados`, 'success');
          this.close();
        } catch (err) {
          toast(friendlyError(err), 'error', 6000);
          b.textContent = a === 'steam' ? 'Juegos de Steam' : 'Importar desde Playnite';
        }
      }
    });
  },
};
