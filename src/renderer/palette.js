// Lanzador rápido (Ctrl+K): busca cualquier juego o acción y ejecútalo con Enter.

const palette = {
  el: null,
  items: [],
  index: 0,

  actions() {
    return [
      { kind: 'action', icon: '🕹️', name: 'Abrir la sala arcade', hint: 'F11', run: () => openBigScreen() },
      { kind: 'action', icon: '🎲', name: 'Juego aleatorio', hint: 'Ctrl+R', run: () => randomDialog() },
      { kind: 'action', icon: '🏠', name: 'Ir a Inicio', run: () => switchPage('home') },
      { kind: 'action', icon: '📚', name: 'Ir a la Biblioteca', run: () => switchPage('library') },
      { kind: 'action', icon: '📊', name: 'Estadísticas y logros', run: () => switchPage('stats') },
      { kind: 'action', icon: '📁', name: 'Añadir carpeta de juegos', run: () => welcome.open({ folder: '' }) },
      { kind: 'action', icon: '☁️', name: 'Completar portadas e información', run: () => importDialog() },
      { kind: 'action', icon: '🛡️', name: 'Analizar virus en la biblioteca', run: () => virusScan.open() },
      { kind: 'action', icon: '🧥', name: 'Taquilla: personaliza tu personaje', run: () => locker.open() },
      { kind: 'action', icon: '🎰', name: 'Máquina de cápsulas', run: () => { locker.open(); gacha.open(); } },
      { kind: 'action', icon: '🎵', name: 'Siguiente canción', run: () => music.next() },
      ...((state.settings.secrets || {}).snake ? [{ kind: 'action', icon: '🐍', name: 'Minijuego: serpiente de neón', run: () => snakeGame.open() }] : []),
      {
        kind: 'action', icon: '🏆', name: 'Detectar logros conseguidos',
        run: async () => {
          const n = await api.achSync().catch(() => 0);
          toast(n ? `🏆 ${n} logros nuevos detectados` : 'No hay logros nuevos en los archivos de tus juegos', n ? 'success' : 'info');
        },
      },
      { kind: 'action', icon: '⚙️', name: 'Ajustes', run: () => settingsDialog() },
    ];
  },

  // Coincidencia difusa: las letras en orden, premiando inicios de palabra y seguidas.
  score(text, q) {
    const t = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (!q) return 1;
    if (t.startsWith(q)) return 1000 - t.length;
    const at = t.indexOf(q);
    if (at >= 0) return 700 - at;
    let ti = 0;
    let score = 0;
    let streak = 0;
    for (const ch of q) {
      const found = t.indexOf(ch, ti);
      if (found < 0) return 0;
      streak = found === ti ? streak + 1 : 0;
      score += 10 + streak * 5 + (found === 0 || t[found - 1] === ' ' ? 15 : 0);
      ti = found + 1;
    }
    return score;
  },

  search(raw) {
    const q = raw.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const games = state.games
      .filter((g) => !g.hidden || state.settings.showHidden)
      .map((g) => ({ kind: 'game', g, s: this.score(g.name, q) }))
      .filter((x) => x.s > 0);
    if (!q) games.sort((a, b) => (b.g.lastPlayed || '').localeCompare(a.g.lastPlayed || '') || SORTERS.name(a.g, b.g));
    else games.sort((a, b) => b.s - a.s);
    const acts = this.actions()
      .map((a) => ({ ...a, s: this.score(a.name, q) }))
      .filter((a) => a.s > 0);
    return q ? [...games.slice(0, 8), ...acts.slice(0, 4)] : [...games.slice(0, 6), ...acts];
  },

  open() {
    if (this.el) return;
    this.el = h(`<div class="pal-wrap"><div class="pal">
      <div class="pal-in"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input placeholder="Busca un juego o una acción…" spellcheck="false"><kbd>Esc</kbd></div>
      <div class="pal-list"></div>
      <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> moverse</span><span><kbd>Enter</kbd> jugar / ejecutar</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> ver ficha</span></div>
    </div></div>`);
    document.body.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('show'));
    const input = $('input', this.el);
    input.addEventListener('input', () => this.update(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        this.move(e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.run(this.items[this.index], e.shiftKey);
      } else if (e.key === 'Escape') this.close();
    });
    this.el.addEventListener('mousedown', (e) => {
      if (e.target === this.el) this.close();
    });
    this.el.addEventListener('click', (e) => {
      const r = e.target.closest('[data-pi]');
      if (r) this.run(this.items[+r.dataset.pi], e.shiftKey);
    });
    this.el.addEventListener('mousemove', (e) => {
      const r = e.target.closest('[data-pi]');
      if (r && +r.dataset.pi !== this.index) {
        this.index = +r.dataset.pi;
        this.highlight();
      }
    });
    this.update('');
    input.focus();
  },

  update(q) {
    this.items = this.search(q);
    this.index = 0;
    const list = $('.pal-list', this.el);
    if (!this.items.length) {
      list.innerHTML = '<div class="pal-empty">Nada coincide. Prueba con otro nombre.</div>';
      return;
    }
    let lastKind = null;
    list.innerHTML = this.items
      .map((it, i) => {
        const head = it.kind !== lastKind ? `<div class="pal-sec">${it.kind === 'game' ? 'Juegos' : 'Acciones'}</div>` : '';
        lastKind = it.kind;
        if (it.kind === 'game') {
          const g = it.g;
          const st = STATUS[g.status];
          return `${head}<div class="pal-row" data-pi="${i}" style="--gc:${gameColor(g) || 'var(--accent)'}">
            ${g.cover ? `<img src="${mediaUrl(g.cover, 240)}" alt="">` : `<span class="pal-ph" style="background:${placeholderCover(g)}">${esc(initials(g.name).slice(0, 2))}</span>`}
            <div class="pal-txt"><b>${esc(g.name)}</b><small>${[playedLabel(g), g.status !== 'not_played' && st ? `<i style="color:${st.color}">${esc(st.label)}</i>` : '', g.genres[0] ? esc(g.genres[0]) : ''].filter(Boolean).join(' · ')}</small></div>
            ${state.running[g.id] ? '<em class="pal-live">● Jugando</em>' : '<em class="pal-go">Jugar ↵</em>'}
          </div>`;
        }
        return `${head}<div class="pal-row act" data-pi="${i}"><span class="pal-ic">${it.icon}</span><div class="pal-txt"><b>${esc(it.name)}</b></div>${it.hint ? `<kbd>${it.hint}</kbd>` : ''}</div>`;
      })
      .join('');
    this.highlight();
  },

  move(d) {
    if (!this.items.length) return;
    this.index = (this.index + d + this.items.length) % this.items.length;
    this.highlight();
    $(`.pal-row[data-pi="${this.index}"]`, this.el)?.scrollIntoView({ block: 'nearest' });
  },

  highlight() {
    $$('.pal-row', this.el).forEach((r) => r.classList.toggle('on', +r.dataset.pi === this.index));
  },

  run(it, alt) {
    if (!it) return;
    this.close();
    if (it.kind === 'action') return it.run();
    if (alt) {
      if (state.settings.view === 'showcase') saveSettings({ view: 'details' });
      return selectGame(it.g.id, { scroll: true });
    }
    play(it.g.id);
  },

  close() {
    if (!this.el) return;
    const el = this.el;
    this.el = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 200);
  },
};
