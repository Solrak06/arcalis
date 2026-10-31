// Tragaperras de la taquilla: «Tirada del día» (gratis una vez al día, premios
// pequeños) y «La Gorda» (cuesta fichas, premios gordos y un bote que crece con
// cada tirada). En las dos puede no tocar nada. El resultado se decide primero
// con una tabla de probabilidades y luego los rodillos se paran en los símbolos
// que le corresponden.

const CASINO_PRICE = 100;
const CASINO_POT0 = 500;

// Símbolos de 10×10 (se pintan con contorno).
const CASINO_SYMBOLS = {
  cherry: { label: 'Cerezas', rows: ['.....GGG..', '....G..G..', '...G...G..', '..G....G..', '.RR...RR..', 'RWRR.RWRR.', 'RRRR.RRRR.', 'RRRr.RRRr.', '.rr...rr..', '..........'] },
  lemon: { label: 'Limón', rows: ['..........', '...YYYYG..', '..YWYYYYG.', '.YWYYYYYY.', '.YYYYYYYY.', '.YYYYYYYy.', '..YYYYYyy.', '...yyyy...', '..........', '..........'] },
  bell: { label: 'Campana', rows: ['....YY....', '...YYYY...', '..YWYYYY..', '..YWYYYY..', '..YYYYYY..', '.YYYYYYYY.', 'YYYYYYYYYY', '....yy....', '....yy....', '..........'] },
  star: { label: 'Estrella', rows: ['....YY....', '....YY....', '...YYYY...', 'YYYYYYYYYY', '.YYYYYYYY.', '..YYYYYY..', '..YYYYYY..', '.YYY..YYY.', 'YY......YY', '..........'] },
  diamond: { label: 'Diamante', rows: ['..........', '..CCCCCC..', '.CWCCCCCC.', 'CCCCCCCCCC', '.CCCCCCCC.', '..CCCCCC..', '...CCCC...', '....CC....', '..........', '..........'] },
  seven: { label: 'Siete', rows: ['RRRRRRRRR.', 'RWWWWWWRR.', '......RR..', '.....RR...', '....RR....', '....RR....', '...RR.....', '...RR.....', '...RR.....', '..........'] },
  poop: { label: 'Caca', rows: ['....N.....', '...NN.....', '..NNNN....', '.NNNNNN...', '.NWKNWKN..', '.NNNNNNN..', 'NNNNNNNNN.', 'NNnnnnnNN.', '.NNNNNNN..', '..........'] },
};
const CASINO_PAL = { K: '#120d1c', W: '#ffffff', R: '#ff4d5a', r: '#b8303c', Y: '#ffd84d', y: '#c9a227', G: '#4cd964', C: '#6ff3ff', N: '#a0682e', n: '#6e4520' };

const casinoSymCache = {};
function casinoSymbolUrl(id) {
  if (id === 'face') return heroAvatarUrl({ ...avConfig(state.settings.avatar), frame: 'none', pet: 'none' }, 4);
  if (casinoSymCache[id]) return casinoSymCache[id];
  const rows = CASINO_SYMBOLS[id].rows;
  const cell = 6;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 12 * cell;
  const ctx = cv.getContext('2d');
  const at = (x, y) => rows[y - 1]?.[x - 1] && rows[y - 1][x - 1] !== '.';
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 12; x++) {
      const col = at(x, y) ? CASINO_PAL[rows[y - 1][x - 1]] : at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1) ? CASINO_PAL.K : null;
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  return (casinoSymCache[id] = cv.toDataURL());
}

// Tablas de premios: peso, tipo y símbolo que sale tres veces (two: solo dos).
const CASINO_MACHINES = {
  daily: {
    name: 'TIRADA DEL DIA', sub: 'GRATIS · UNA AL DIA', color: '#3dc8ff',
    syms: ['cherry', 'lemon', 'bell', 'star', 'diamond', 'seven', 'poop'],
    table: [
      { w: 35, kind: 'none' },
      { w: 22, kind: 'coins', n: 10, sym: 'cherry', two: true },
      { w: 16, kind: 'coins', n: 25, sym: 'cherry' },
      { w: 11, kind: 'coins', n: 40, sym: 'lemon' },
      { w: 7, kind: 'coins', n: 75, sym: 'bell' },
      { w: 5, kind: 'item', rar: 'common', sym: 'star' },
      { w: 3, kind: 'item', rar: 'rare', sym: 'diamond' },
      { w: 1, kind: 'coins', n: 200, sym: 'seven' },
    ],
  },
  big: {
    name: 'LA GORDA', sub: `${CASINO_PRICE} FICHAS LA TIRADA`, color: '#ff4d8d', price: CASINO_PRICE,
    syms: ['cherry', 'lemon', 'bell', 'star', 'diamond', 'seven', 'poop', 'face'],
    table: [
      { w: 44, kind: 'none' },
      { w: 16, kind: 'coins', n: 50, sym: 'cherry', two: true },
      { w: 10, kind: 'coins', n: 120, sym: 'cherry' },
      { w: 7, kind: 'coins', n: 250, sym: 'lemon' },
      { w: 8, kind: 'item', rar: 'common', sym: 'bell' },
      { w: 7, kind: 'item', rar: 'rare', sym: 'star' },
      { w: 5, kind: 'item', rar: 'epic', sym: 'diamond' },
      { w: 2.2, kind: 'item', rar: 'legendary', sym: 'seven' },
      { w: 0.8, kind: 'jackpot', sym: 'face' },
    ],
  },
};
const ITEM_FALLBACK = { common: 60, rare: 150, epic: 300, legendary: 600 };

function casinoFreeLeft() {
  return state.settings.casinoDay !== new Date().toDateString();
}
function casinoPot() {
  return state.settings.casinoPot || CASINO_POT0;
}

// Un objeto al azar de esa rareza que aún no tengas.
function rollItem(rar) {
  const pool = Object.keys(LK_ITEMS).filter((k) => LK_ITEMS[k].r === rar && !(state.settings.owned || {})[k]);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
}

function casinoRoll(m) {
  const total = m.table.reduce((n, o) => n + o.w, 0);
  let x = Math.random() * total;
  for (const o of m.table) if ((x -= o.w) <= 0) return o;
  return m.table[0];
}

// Símbolos que enseñan los rodillos para un resultado.
function casinoReels(m, out) {
  const any = () => m.syms[Math.floor(Math.random() * m.syms.length)];
  if (out.kind !== 'none' && !out.two) return [out.sym, out.sym, out.sym];
  if (out.two) {
    let third = any();
    while (third === 'cherry') third = any();
    return ['cherry', 'cherry', third];
  }
  // Sin premio: a veces «casi» (dos iguales de los gordos y el tercero no),
  // a veces triple caca (no da nada, pero tiene gracia).
  if (Math.random() < 0.06) return ['poop', 'poop', 'poop'];
  if (Math.random() < 0.3) {
    const big = m.syms.includes('face') && Math.random() < 0.5 ? 'face' : 'seven';
    let third = any();
    while (third === big) third = any();
    return Math.random() < 0.5 ? [big, big, third] : [big, third, big];
  }
  for (;;) {
    const r = [any(), any(), any()];
    if (!(r[0] === r[1] && r[1] === r[2]) && !(r[0] === 'cherry' && r[1] === 'cherry')) return r;
  }
}

const casino = {
  el: null,
  busy: false,

  open() {
    if (this.el) return;
    this.el = h(`<div class="cs-wrap"><div class="cs-bg"></div><div class="cs">
      <div class="cs-head"><b>TRAGAPERRAS</b><span class="cs-bal">🪙 <em></em></span><button class="cs-x" title="Cerrar (Esc)">✕</button></div>
      <div class="cs-row">${Object.entries(CASINO_MACHINES).map(([id, m]) => this.machineHtml(id, m)).join('')}</div>
      <div class="cs-stage"><img class="cs-me" alt=""><div class="cs-bubble hidden"></div></div>
      <div class="cs-reveal hidden"></div>
    </div></div>`);
    document.body.append(this.el);
    requestAnimationFrame(() => this.el.classList.add('show'));
    for (const id of Object.keys(CASINO_MACHINES)) this.fillStrip(id, ['cherry', 'seven', 'bell']);
    this.update();
    this.el.addEventListener('click', (e) => this.onClick(e));
    if (!locker.el) {
      this._key = (e) => {
        if (e.key === 'Escape') this.close();
        e.stopPropagation();
      };
      document.addEventListener('keydown', this._key, true);
    }
    sfx.coin();
  },

  machineHtml(id, m) {
    const bulbs = Array.from({ length: 14 }, (_, i) => `<i style="--d:${i * 0.12}s"></i>`).join('');
    const pay = m.table
      .filter((o) => o.kind !== 'none')
      .map((o) => {
        const syms = o.two ? [o.sym, o.sym] : [o.sym, o.sym, o.sym];
        const prize = o.kind === 'coins' ? `${o.n} 🪙` : o.kind === 'jackpot' ? '¡BOTE! + LEGENDARIO' : pixelUpper(RARITY[o.rar].label);
        return `<div class="cs-pl" style="${o.kind === 'item' ? `--rc:${RARITY[o.rar].color}` : ''}"><span>${syms.map((s) => `<img src="${casinoSymbolUrl(s)}" alt="">`).join('')}</span><b>${prize}</b></div>`;
      })
      .join('');
    return `<div class="cs-mach" data-mach="${id}" style="--mc:${m.color}">
      <div class="cs-top"><b>${m.name}</b><small>${m.sub}</small></div>
      <div class="cs-bulbs">${bulbs}</div>
      ${m.price ? '<div class="cs-pot">BOTE <b></b></div>' : ''}
      <div class="cs-window">${[0, 1, 2].map(() => '<div class="cs-reel"><div class="cs-strip"></div></div>').join('')}<i class="cs-line"></i></div>
      <div class="cs-led">LISTA</div>
      <button class="cs-spin" data-spin="${id}"></button>
      <button class="cs-lever" data-spin="${id}" title="¡Tira de la palanca!"><i></i><b></b></button>
      <div class="cs-pay">${pay}</div>
    </div>`;
  },

  // Rellena un rodillo: muchos símbolos al azar y los finales abajo del todo.
  fillStrip(id, finals, spins = 0) {
    const m = CASINO_MACHINES[id];
    $$(`[data-mach="${id}"] .cs-strip`, this.el).forEach((strip, r) => {
      const n = spins ? 14 + r * 5 : 0;
      const list = Array.from({ length: n }, () => m.syms[Math.floor(Math.random() * m.syms.length)]);
      list.push(finals[r]);
      strip.style.transition = 'none';
      strip.style.transform = 'translateY(0)';
      strip.innerHTML = list.map((s) => `<img src="${casinoSymbolUrl(s)}" alt="">`).join('');
      strip.dataset.n = list.length;
    });
  },

  update() {
    if (!this.el) return;
    $('.cs-bal em', this.el).textContent = fmtCoins(coinBalance());
    const pot = $('.cs-pot b', this.el);
    if (pot) pot.textContent = `${fmtCoins(casinoPot())} 🪙`;
    const free = casinoFreeLeft();
    const d = $('[data-spin="daily"].cs-spin', this.el);
    d.textContent = free ? '¡TIRADA GRATIS!' : 'VUELVE MAÑANA';
    d.disabled = !free;
    $('[data-spin="big"].cs-spin', this.el).textContent = `GIRAR · ${CASINO_PRICE} 🪙`;
    const me = $('.cs-me', this.el);
    if (me && !this.emoting) me.src = heroAvatarUrl(state.settings.avatar, 8);
  },

  close() {
    if (!this.el || this.busy) return;
    if (this._key) document.removeEventListener('keydown', this._key, true);
    this._key = null;
    const el = this.el;
    this.el = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
    sfx.back();
    if (locker.el) locker.render();
  },

  say(text, ms = 1600) {
    const b = $('.cs-bubble', this.el);
    if (!b) return;
    b.textContent = text;
    b.classList.remove('hidden');
    clearTimeout(this._say);
    this._say = setTimeout(() => b.classList.add('hidden'), ms);
  },

  async onClick(e) {
    const t = e.target;
    if (t.closest('.cs-x') || t.classList.contains('cs-bg')) return this.close();
    const spin = t.closest('[data-spin]');
    if (spin) return this.spin(spin.dataset.spin);
    const eq = t.closest('[data-cs-equip]');
    if (eq) {
      await locker.equip(...eq.dataset.csEquip.split(':'));
      eq.textContent = '✔ PUESTO';
      eq.disabled = true;
      this.update();
      return sfx.select();
    }
    if (t.closest('[data-cs-ok]')) $('.cs-reveal', this.el).classList.add('hidden');
    if (t.closest('.cs-me')) {
      playEmote($('.cs-me', this.el), 'laugh', { cell: 8, owner: this });
      this.say(['¡Dale!', '¡Esta es la buena!', 'Yo no miro…', '¡Suerte!'][Math.floor(Math.random() * 4)]);
    }
  },

  async spin(id) {
    if (this.busy) return;
    const m = CASINO_MACHINES[id];
    const mach = $(`[data-mach="${id}"]`, this.el);
    if (id === 'daily' && !casinoFreeLeft()) {
      this.say('La gratis ya la has usado hoy. ¡Mañana más!');
      return sfx.error();
    }
    if (m.price && coinBalance() < m.price) {
      mach.classList.remove('nope');
      void mach.offsetWidth;
      mach.classList.add('nope');
      sfx.error();
      this.say(`Me faltan ${m.price - coinBalance()} fichas…`);
      return;
    }
    this.busy = true;
    try {
      // Se cobra y se decide el resultado antes de girar.
      const out = casinoRoll(m);
      const patch = { gachaPulls: (state.settings.gachaPulls || 0) + 1 };
      if (m.price) {
        patch.coinSpent = (state.settings.coinSpent || 0) + m.price;
        patch.casinoPot = casinoPot() + 25;
      } else {
        patch.casinoDay = new Date().toDateString();
        markDay('spin');
      }
      await saveSettings(patch);
      renderProfileChip();
      this.update();
      const reels = casinoReels(m, out);
      this.fillStrip(id, reels, true);
      $('.cs-reveal', this.el).classList.add('hidden');
      mach.classList.add('spinning');
      $('.cs-led', mach).textContent = 'GIRANDO…';
      sfx.coin();
      const lever = $('.cs-lever', mach);
      lever.classList.remove('pull');
      void lever.offsetWidth;
      lever.classList.add('pull');
      const fast = state.settings.gachaAnim === false;
      const times = fast ? [200, 260, 320] : [1300, 1800, 2400];
      const H = 84;
      requestAnimationFrame(() =>
        $$('.cs-strip', mach).forEach((strip, r) => {
          strip.style.transition = `transform ${times[r]}ms cubic-bezier(0.12, 0.7, 0.2, 1.04)`;
          strip.style.transform = `translateY(${-(strip.dataset.n - 1) * H}px)`;
        }),
      );
      const tick = setInterval(() => sfx.blip(600 + Math.random() * 400, 0.02), 90);
      times.forEach((ms) => setTimeout(() => sfx.blip(180, 0.1), ms));
      await new Promise((r) => setTimeout(r, times[2] + 120));
      clearInterval(tick);
      mach.classList.remove('spinning');
      await this.pay(id, m, out, reels, mach);
    } finally {
      this.busy = false;
      this.update();
      checkRewardsSoon();
      checkAchievementsSoon();
    }
  },

  async pay(id, m, out, reels, mach) {
    const led = $('.cs-led', mach);
    const me = $('.cs-me', this.el);
    if (out.kind === 'none') {
      const poop = reels.every((s) => s === 'poop');
      led.textContent = poop ? 'TRIPLE CACA · 0 FICHAS' : 'NADA… ¡OTRA VEZ SERA!';
      sfx.back8();
      if (poop) {
        playEmote(me, 'laugh', { cell: 8, owner: this });
        this.say('¡JAJAJA! ¡Triple caca!');
      } else if (reels[0] === reels[1] || reels[0] === reels[2]) {
        playEmote(me, 'rage', { cell: 8, owner: this });
        this.say('¡¡Por uno!!');
      } else {
        playEmote(me, 'cry', { cell: 8, owner: this });
        this.say(['Ohhh…', 'Nada de nada.', 'La próxima…', 'Snif.'][Math.floor(Math.random() * 4)]);
      }
      return;
    }
    mach.classList.add('win');
    setTimeout(() => mach.classList.remove('win'), 2400);
    if (out.kind === 'coins') {
      await addBonusCoins(out.n);
      led.textContent = `¡PREMIO! +${out.n} FICHAS`;
      sfx.coin();
      coinRain(mach, Math.min(40, 8 + out.n / 6));
      playEmote(me, out.n >= 100 ? 'dance' : 'jump', { cell: 8, owner: this });
      this.say(out.n >= 100 ? '¡¡SÍIII!!' : '¡Algo es algo!');
      return;
    }
    if (out.kind === 'jackpot') {
      const pot = casinoPot();
      await saveSettings({ casinoPot: CASINO_POT0, coinBonus: (state.settings.coinBonus || 0) + pot });
      led.textContent = `¡¡¡BOTE!!! +${pot} FICHAS`;
      coinRain(this.el, 90);
      conga();
      [0, 500, 1000].forEach((t) => setTimeout(() => sfx.fanfare(), t));
      playEmote(me, 'dance', { cell: 8, owner: this, ms: 5000 });
      this.say('¡¡¡ME HAGO RICO!!!', 3000);
    }
    // Objeto (o el legendario del bote). Si no queda ninguno de esa rareza, fichas.
    const rar = out.kind === 'jackpot' ? 'legendary' : out.rar;
    const key = rollItem(rar);
    if (!key) {
      if (out.kind !== 'jackpot') {
        await addBonusCoins(ITEM_FALLBACK[rar]);
        led.textContent = `¡LO TIENES TODO! +${ITEM_FALLBACK[rar]} FICHAS`;
        coinRain(mach, 30);
      }
      return;
    }
    await grantItems([key]);
    if (out.kind !== 'jackpot') {
      led.textContent = `¡PREMIO ${pixelUpper(RARITY[rar].label)}!`;
      playEmote(me, 'dance', { cell: 8, owner: this });
      this.say('¡Qué guapo!');
    }
    const [slot, iid] = key.split(':');
    const rr = RARITY[rar];
    const rev = $('.cs-reveal', this.el);
    rev.style.setProperty('--rc', rr.color);
    rev.innerHTML = `<div class="gc-card ${rar}">
        <small>¡NUEVO! · ${pixelUpper(rr.label)}</small>
        <div class="gc-prev">${itemPreview(slot, iid, 8)}</div>
        <b>${esc(pixelUpper(itemLabel(slot, iid)))}</b><span>${esc(LK_SLOTS.find((s) => s.id === slot)?.label || '')}</span>
        <div class="gc-btns"><button data-cs-equip="${key}">PONÉRMELO</button><button data-cs-ok>VALE</button></div>
      </div>`;
    rev.classList.remove('hidden');
    const r = rev.getBoundingClientRect();
    pixelBurst(r.left + r.width / 2, r.top + r.height / 2, rar === 'legendary' ? 160 : rar === 'epic' ? 110 : 60);
    if (rar === 'epic' || rar === 'legendary') sfx.fanfare();
    else sfx.select();
  },
};

// Lluvia de fichas sobre un elemento.
function coinRain(over, n = 30) {
  const r = (over || document.body).getBoundingClientRect();
  const layer = h('<div class="coin-rain"></div>');
  document.body.append(layer);
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.textContent = '🪙';
    c.style.cssText = `left:${r.left + Math.random() * r.width}px;top:${r.top - 30}px;--fall:${r.height + 60}px;animation-delay:${Math.random() * 0.8}s;animation-duration:${0.9 + Math.random() * 0.8}s;font-size:${16 + Math.random() * 14}px`;
    layer.append(c);
  }
  setTimeout(() => layer.remove(), 2800);
}
