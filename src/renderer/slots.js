// Tragaperras para elegir un juego al azar: tres rodillos de portadas, palanca
// y premio gordo cuando los tres se paran en el mismo juego.

const SLOT_POOLS = [
  ['all', 'TODOS', (g) => true],
  ['backlog', 'BACKLOG', (g) => !g.playtime || ['plan_to_play', 'playing', 'on_hold'].includes(g.status)],
  ['favs', 'FAVORITOS', (g) => g.favorite],
  ['short', 'POCO JUGADOS', (g) => (g.playtime || 0) < 3 * 3600],
];

function randomDialog() {
  slotMachine.open();
}

const slotMachine = {
  el: null,
  pool: 'backlog',
  spinning: false,
  result: null,
  ITEM: 180,

  games() {
    const f = SLOT_POOLS.find((p) => p[0] === this.pool)?.[2] || (() => true);
    const base = state.games.filter((g) => !g.hidden && g.isInstalled);
    const list = base.filter(f);
    return list.length ? list : base;
  },

  open() {
    if (this.el) return;
    if (!state.games.length) return toast('Añade juegos para usar la tragaperras', 'error');
    this.el = h(`<div class="sm-wrap">
      <div class="slotm">
        <div class="sm-top">
          <div class="sm-bulbs">${'<i></i>'.repeat(14)}</div>
          <h2>¿A QUÉ JUGAMOS?</h2>
        </div>
        <div class="sm-window">
          ${[0, 1, 2].map(() => '<div class="sm-reel"><div class="sm-strip"></div></div>').join('')}
          <div class="sm-line"></div>
        </div>
        <div class="sm-result">TIRA DE LA PALANCA</div>
        <div class="sm-pools">${SLOT_POOLS.map(([id, label]) => `<button data-pool="${id}" class="${id === this.pool ? 'on' : ''}">${label}</button>`).join('')}</div>
        <div class="sm-btns">
          <button class="sm-btn" data-sm="details" disabled>FICHA</button>
          <button class="sm-btn go" data-sm="play" disabled>▶ JUGAR</button>
          <button class="sm-btn" data-sm="spin">↻ OTRA</button>
        </div>
        <div class="sm-coin">INSERT COIN · ESPACIO PARA TIRAR · ESC PARA SALIR</div>
      </div>
      <button class="sm-lever" data-sm="spin" title="¡Tira!"><i class="sm-stick"></i><i class="sm-ball"></i></button>
      <button class="sm-x" data-sm="close">✕</button>
    </div>`);
    document.body.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('show'));
    // Rodillos iniciales con portadas al azar.
    const list = this.games();
    $$('.sm-strip', this.el).forEach((s) => {
      s.innerHTML = this.itemsHtml(Array.from({ length: 3 }, () => list[Math.floor(Math.random() * list.length)]));
      s.style.transform = `translateY(${-this.offset(1)}px)`;
    });
    this.el.addEventListener('click', (e) => this.onClick(e));
    this._key = (e) => {
      if (e.key === 'Escape') this.close();
      else if (e.key === ' ' || (e.key === 'Enter' && !this.result)) this.spin();
      else if (e.key === 'Enter' && this.result) this.play();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener('keydown', this._key, true);
    sfx.coin();
    setTimeout(() => this.spin(), 500);
  },

  itemsHtml(games) {
    return games
      .map((g) => `<div class="sm-item">${g.cover ? `<img src="${mediaUrl(g.cover, 240)}" alt="" draggable="false">` : `<div class="ph" style="background:${placeholderCover(g)}"><span>${esc(initials(g.name))}</span><small>${esc(g.name)}</small></div>`}</div>`)
      .join('');
  },

  // Desplazamiento para centrar el elemento i en la ventana del rodillo.
  offset(i) {
    const win = $('.sm-reel', this.el).clientHeight;
    return i * this.ITEM - (win - this.ITEM) / 2;
  },

  spin() {
    if (this.spinning || !this.el) return;
    const list = this.games();
    if (!list.length) return;
    this.spinning = true;
    this.result = list[Math.floor(Math.random() * list.length)];
    this.el.classList.remove('won');
    $('.sm-result', this.el).textContent = 'GIRANDO…';
    $$('[data-sm="play"], [data-sm="details"]', this.el).forEach((b) => (b.disabled = true));
    const lever = $('.sm-lever', this.el);
    lever.classList.remove('pull');
    void lever.offsetWidth;
    lever.classList.add('pull');
    sfx.blip(220, 0.12);

    const strips = $$('.sm-strip', this.el);
    const durations = [1.5, 2.1, 2.7];
    strips.forEach((s, r) => {
      const n = 22 + r * 8;
      const seq = Array.from({ length: n }, () => list[Math.floor(Math.random() * list.length)]);
      seq.push(this.result, list[Math.floor(Math.random() * list.length)]);
      s.style.transition = 'none';
      s.innerHTML = this.itemsHtml(seq);
      s.style.transform = `translateY(${-this.offset(1)}px)`;
      s.classList.add('blur');
      void s.offsetWidth;
      s.style.transition = `transform ${durations[r]}s cubic-bezier(0.12, 0.8, 0.22, 1.04)`;
      s.style.transform = `translateY(${-this.offset(n)}px)`;
      setTimeout(() => {
        s.classList.remove('blur');
        sfx.blip(140, 0.09);
        s.parentElement.classList.add('stop');
        setTimeout(() => s.parentElement.classList.remove('stop'), 300);
      }, durations[r] * 1000 - 120);
    });
    // Tic-tac de los rodillos, cada vez más lento.
    let t = 0;
    const tick = () => {
      if (!this.spinning || !this.el) return;
      t++;
      sfx.blip(700 + (t % 3) * 140, 0.02);
      setTimeout(tick, 55 + t * 4);
    };
    tick();
    setTimeout(() => this.win(), durations[2] * 1000 + 80);
  },

  win() {
    if (!this.el) return;
    this.spinning = false;
    const g = this.result;
    this.el.classList.add('won');
    $('.sm-result', this.el).innerHTML = `<small>★ JACKPOT ★</small><b>${esc(g.name)}</b><span>${g.playtime ? `${fmtTime(g.playtime)} jugado` : 'Sin estrenar'} · ${esc(STATUS[g.status]?.label || '')}</span>`;
    $$('[data-sm="play"], [data-sm="details"]', this.el).forEach((b) => (b.disabled = false));
    sfx.fanfare();
    const r = $('.sm-window', this.el).getBoundingClientRect();
    pixelBurst(r.left + r.width / 2, r.top + r.height / 2, 70);
  },

  play() {
    const g = this.result;
    this.close();
    if (g) play(g.id);
  },

  onClick(e) {
    const pool = e.target.closest('[data-pool]');
    if (pool) {
      this.pool = pool.dataset.pool;
      $$('[data-pool]', this.el).forEach((b) => b.classList.toggle('on', b === pool));
      sfx.blip(660, 0.04);
      return;
    }
    const b = e.target.closest('[data-sm]');
    if (!b || b.disabled) return;
    const a = b.dataset.sm;
    if (a === 'spin') this.spin();
    else if (a === 'close') this.close();
    else if (a === 'play') this.play();
    else if (a === 'details') {
      const g = this.result;
      this.close();
      if (state.settings.view === 'showcase') saveSettings({ view: 'details' });
      selectGame(g.id, { scroll: true });
    }
  },

  close() {
    if (!this.el) return;
    document.removeEventListener('keydown', this._key, true);
    const el = this.el;
    this.el = null;
    this.spinning = false;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  },
};
