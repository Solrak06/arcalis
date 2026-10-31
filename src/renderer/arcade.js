// Modo arcade: sala recreativa retro. Una máquina con marquesina iluminada y
// pantalla CRT a la izquierda, una ruleta de logos (estilo HyperSpin) a la
// derecha y un marcador de puntuaciones en medio.

const AC_CATS = [
  { label: 'TODOS', pick: (l) => [...l].sort(SORTERS.name) },
  { label: 'RECIENTES', pick: (l) => recentFirst(l) },
  { label: 'FAVORITOS', pick: (l) => l.filter((g) => g.favorite).sort(SORTERS.name) },
  { label: 'POR JUGAR', pick: (l) => l.filter((g) => !g.playtime || g.status === 'plan_to_play').sort(SORTERS.name) },
  { label: 'TOP NOTA', pick: (l) => l.filter((g) => g.userScore != null || g.communityScore != null).sort((a, b) => (b.userScore ?? b.communityScore) - (a.userScore ?? a.communityScore)) },
  { label: 'MAS JUGADOS', pick: (l) => l.filter((g) => g.playtime).sort((a, b) => b.playtime - a.playtime) },
];

const WHEEL_SPAN = 4;

// Categorías fijas + una por cada colección con juegos.
function acCats() {
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  return [
    ...AC_CATS,
    ...collections.list().filter((c) => c.games.length).map((c) => ({ label: plain(c.name).slice(0, 18), pick: (l) => l.filter((g) => c.games.includes(g.id)).sort(SORTERS.name) })),
  ];
} // juegos visibles por encima y por debajo del elegido

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

// "12H 05M" en estilo marcador.
function arcadeTime(sec) {
  if (!sec) return '00H 00M';
  return `${pad2(sec / 3600)}H ${pad2((sec % 3600) / 60)}M`;
}

const arcadeMode = {
  active: false,
  cat: 0,
  index: 0,
  list: [],
  credits: 0,
  sheet: false,
  slideTimer: null,
  trailerTimer: null,
  idleTimer: null,
  attract: false,

  open({ fullscreen = true } = {}) {
    if (this.active) return;
    this.active = true;
    markDay('arcade');
    document.body.classList.add('console-on');
    pauseBackground();
    if (fullscreen) api.win('fullscreen-on');
    const root = $('#arcade');
    root.innerHTML = `
      <div class="ac-sky"><div class="ac-stars"></div><div class="ac-sun"></div><div class="ac-mountains"></div></div>
      <div class="ac-floor"><div class="ac-grid"></div></div>
      <header class="ac-top">
        <div class="ac-brand">ARCALIS</div>
        <div class="ac-cats"></div>
        <div class="ac-player"></div>
        <div class="ac-score"><span>1UP</span><b class="ac-clock"></b></div>
        <button class="ac-exit" title="Salir (Esc)">✕</button>
      </header>
      <main class="ac-stage">
        <section class="ac-cabwrap">
          <i class="ac-spot"></i>
          <div class="ac-cab">
            <div class="ac-marquee">
              <div class="ac-mq-bg"></div><i class="ac-rays"></i>
              <div class="ac-mq-in"></div>
              <i class="ac-sheen"></i><i class="ac-bulbs"></i>
              <i class="ac-tube t"></i><i class="ac-tube b"></i>
            </div>
            <div class="ac-body">
              <div class="ac-bezel">
                <div class="ac-screen">
                  <div class="ac-shot"></div><div class="ac-shot"></div>
                  <video class="ac-video" muted playsinline loop></video>
                  <div class="ac-osd"></div>
                  <div class="ac-scan"></div><div class="ac-glare"></div>
                </div>
              </div>
              <section class="ac-board"></section>
            </div>
          </div>
        </section>
        <section class="ac-wheel"><div class="ac-wheel-in"></div><div class="ac-pointer">◀</div></section>
      </main>
      <footer class="ac-hints">
        <span><b>▲▼</b> ELEGIR</span><span><b>◀▶</b> CATEGORIA</span><span><b class="pa">A</b> JUGAR</span><span><b class="px">X</b> INFO</span><span><b class="py">Y</b> FAV</span><span><b>LB RB</b> LETRA</span><span><b>LT RT</b> AL AZAR</span><span><b class="pb2">B</b> SALIR</span><span class="ac-mus"><b>M</b> <em></em></span>
      </footer>
      <div class="ac-insert">INSERT COIN</div>
      <div class="ac-letter"></div>
      <div class="ac-hall hidden"></div>
      <div class="ac-sheet hidden"></div>
      <div class="ac-crt-on"></div>`;
    root.classList.remove('hidden');
    requestAnimationFrame(() => root.classList.add('show'));
    this.cat = 0;
    this.sheet = false;
    this.buildList();
    const sel = this.list.findIndex((g) => g.id === state.selectedId);
    this.index = sel >= 0 ? sel : 0;
    this.renderCats();
    this.renderWheel();
    this.select(this.index, { instant: true });
    requestAnimationFrame(() => this.placeWheel(true));
    this.clock();
    this._clock = setInterval(() => this.clock(), 10000);
    this.bind(root);
    this.resetIdle();
    this.renderPlayer();
    sfx.coin();
    if (!Object.keys(state.running).length) {
      setTimeout(() => {
        if (!this.active) return;
        music.sync();
        this.renderMusic();
      }, 600);
    }
    this.renderMusic();
  },

  close() {
    if (!this.active) return;
    this.active = false;
    sfx.back8();
    clearInterval(this._clock);
    clearInterval(this.slideTimer);
    clearTimeout(this.trailerTimer);
    clearTimeout(this.idleTimer);
    clearInterval(this.attractTimer);
    music.sync();
    const root = $('#arcade');
    trailer.stop($('.ac-video', root));
    root.classList.remove('show');
    document.body.classList.remove('console-on');
    api.win('fullscreen-off');
    setTimeout(() => {
      if (!this.active) {
        root.classList.add('hidden');
        root.innerHTML = '';
      }
    }, 450);
    const g = this.current();
    if (g) {
      state.selectedId = g.id;
      refresh();
    }
  },

  buildList() {
    const base = state.games.filter((g) => !g.hidden || state.settings.showHidden);
    const cats = acCats();
    if (this.cat >= cats.length) this.cat = 0;
    this.list = cats[this.cat].pick(base);
  },

  current() {
    return this.list[this.index];
  },

  clock() {
    const el = $('#arcade .ac-clock');
    if (el) el.textContent = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }).replace(':', ' : ');
  },

  renderPlayer() {
    const el = $('#arcade .ac-player');
    if (!el) return;
    const p = playerProfile();
    el.innerHTML = `<img class="av" src="${avatarUrl(undefined, 4)}" alt=""><span class="lv">NV ${p.level}</span><div><small>${esc(playerName().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))}</small><b>${esc(p.rank.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))}</b><i><em style="width:${p.pct}%"></em></i></div><span class="tr">🏆${p.unlocked}</span><span class="tr coin">🪙${coinBalance()}</span>`;
  },

  renderMusic() {
    const el = $('#arcade .ac-mus em');
    if (el) el.textContent = music.playing ? 'MUSICA ON' : 'MUSICA OFF';
  },

  // Tragaperras: la ruleta gira rápido y frena en un juego al azar.
  spin() {
    if (this.spinning || this.list.length < 2) return;
    this.spinning = true;
    const total = 22 + Math.floor(Math.random() * Math.min(this.list.length, 30));
    let n = 0;
    const tick = () => {
      if (!this.active) return (this.spinning = false);
      n++;
      this.select(this.index + 1, { instant: false });
      sfx.blip(500 + (n % 4) * 120, 0.03);
      if (n >= total) {
        this.spinning = false;
        sfx.coin();
        this.flashLetter('★');
        $('#arcade .ac-wheel').classList.add('won');
        setTimeout(() => $('#arcade .ac-wheel')?.classList.remove('won'), 1600);
        return;
      }
      setTimeout(tick, 35 + (n / total) ** 3 * 380);
    };
    tick();
  },

  renderCats() {
    $('#arcade .ac-cats').innerHTML = `<button data-cat="-1">◀</button><span>${acCats()[this.cat].label}</span><em>${pad2(this.list.length)}</em><button data-cat="1">▶</button>`;
  },

  renderWheel() {
    const wheel = $('#arcade .ac-wheel-in');
    if (!this.list.length) {
      const none = !state.games.length;
      wheel.innerHTML = `<div class="ac-empty">${none ? 'LA SALA ESTA VACIA<br>AGREGA JUEGOS<br>EN LA BIBLIOTECA' : 'NO HAY JUEGOS<br>EN ESTA CATEGORIA'}</div>`;
      $('#arcade .ac-board').innerHTML = '';
      // Sin juego que mostrar, la marquesina y la pantalla no se quedan en negro.
      $('#arcade .ac-mq-bg').style.backgroundImage = 'none';
      $('#arcade .ac-mq-in').innerHTML = `<span>${none ? 'INSERT GAME' : 'GAME OVER'}</span>`;
      requestAnimationFrame(() => this.fitMarquee());
      $('#arcade .ac-osd').innerHTML = `<span class="blink">${none ? 'NO CARTRIDGE' : 'CAMBIA DE CATEGORIA'}</span>`;
      return;
    }
    wheel.innerHTML = this.list
      .map(
        (g, i) => `<button class="ac-item ${g.isInstalled ? '' : 'off'}" data-i="${i}">${
          g.logo ? `<img src="${mediaUrl(g.logo, 480)}" alt="" draggable="false" loading="lazy">` : `<span class="ac-txt">${esc(g.name)}</span>`
        }${g.favorite ? '<i class="ac-fav">♥</i>' : ''}</button>`
      )
      .join('');
    this.logoFallback(wheel, 'ac-txt');
    requestIdleCallback(() => $$('img', wheel).forEach(trimLogo));
    this.placeWheel(true);
  },

  // Si un logo no carga, se muestra el nombre del juego en su lugar.
  logoFallback(root, cls) {
    for (const img of $$('img', root)) {
      img.onerror = () => {
        const g = this.list[+img.closest('[data-i]')?.dataset.i] || this.current();
        const span = document.createElement('span');
        span.className = cls;
        span.textContent = g?.name || '';
        img.replaceWith(span);
      };
    }
  },

  // Coloca cada elemento sobre un arco: el elegido grande en el centro.
  placeWheel(instant = false) {
    const items = $$('#arcade .ac-item');
    const wheel = $('#arcade .ac-wheel');
    // Si aún no hay layout (recién abierto), se estima con la altura de la ventana.
    const h = wheel.clientHeight > 200 ? wheel.clientHeight : innerHeight * 0.72;
    const step = Math.max(76, Math.min(118, h / (WHEEL_SPAN * 2 + 1)));
    for (const el of items) {
      const d = +el.dataset.i - this.index;
      const ad = Math.abs(d);
      el.style.transition = instant ? 'none' : '';
      if (ad > WHEEL_SPAN + 1) {
        el.style.opacity = '0';
        el.style.transform = `translate(${ad * ad * 9}px, ${Math.sign(d) * (WHEEL_SPAN + 1.5) * step}px) scale(0.4)`;
        el.style.pointerEvents = 'none';
        continue;
      }
      el.style.pointerEvents = '';
      el.style.opacity = ad === 0 ? '1' : String(Math.max(0.12, 0.75 - ad * 0.13));
      el.style.transform = `translate(${ad * ad * 12 + ad * 14}px, ${d * step}px) scale(${ad === 0 ? 1.15 : Math.max(0.42, 0.88 - ad * 0.12)})`;
      el.style.zIndex = String(20 - ad);
      el.classList.toggle('sel', ad === 0);
    }
  },

  select(i, { instant = false } = {}) {
    if (!this.list.length) return;
    this.index = (i + this.list.length) % this.list.length;
    this.placeWheel(instant);
    const g = this.current();
    this.tint(g);
    this.renderBoard(g);
    this.renderMarquee(g);
    this.renderScreen(g, instant);
  },

  // El neón de toda la sala toma el color del juego elegido.
  tint(g) {
    const root = $('#arcade');
    if (g?.color && state.settings.cabinetStyle !== 'classic') {
      root.style.setProperty('--n1', `hsl(${g.color.h} 95% 60%)`);
      root.style.setProperty('--n2', `hsl(${(g.color.h + 165) % 360} 95% 62%)`);
    } else {
      root.style.removeProperty('--n1');
      root.style.removeProperty('--n2');
    }
  },

  renderMarquee(g) {
    const bgSrc = g.background || g.cover;
    $('#arcade .ac-mq-bg').style.backgroundImage = bgSrc ? `url('${mediaUrl(bgSrc)}')` : 'none';
    const mq = $('#arcade .ac-mq-in');
    mq.innerHTML = g.logo ? `<img src="${mediaUrl(g.logo)}" alt="">` : `<span>${esc(g.name)}</span>`;
    this.logoFallback(mq, '');
    const img = $('img', mq);
    if (img) trimLogo(img);
    if (img) img.addEventListener('error', () => requestAnimationFrame(() => this.fitMarquee()), { once: true });
    this.fitMarquee();
    const m = $('#arcade .ac-marquee');
    m.classList.remove('flick', 'surge');
    void m.offsetWidth;
    m.classList.add('flick', 'surge');
  },

  // El nombre en texto ocupa todo lo que pueda sin salirse (máximo 2 líneas).
  fitMarquee() {
    const box = $('#arcade .ac-mq-in');
    const span = box && $('span', box);
    if (!span) return;
    const max = box.clientHeight * (span.textContent.length > 16 ? 0.34 : 0.5);
    let size = Math.max(14, Math.min(64, max));
    span.style.fontSize = `${size}px`;
    while (size > 10 && (span.scrollWidth > box.clientWidth || span.scrollHeight > box.clientHeight)) {
      size -= 2;
      span.style.fontSize = `${size}px`;
    }
  },

  // Pantalla CRT: pase de capturas y, si se queda quieto, el tráiler.
  renderScreen(g, instant) {
    clearInterval(this.slideTimer);
    clearTimeout(this.trailerTimer);
    const v = $('#arcade .ac-video');
    trailer.stop(v);
    const scr = $('#arcade .ac-screen');
    if (!instant) {
      scr.classList.remove('switch');
      void scr.offsetWidth;
      scr.classList.add('switch');
    }
    const slides = [g.background && mediaUrl(g.background), ...(g.screenshots || []).map((s) => s.full)].filter(Boolean);
    if (!slides.length && g.cover) slides.push(mediaUrl(g.cover));
    const [a, b] = $$('#arcade .ac-shot');
    let n = 0;
    const show = () => {
      const next = a.classList.contains('on') ? b : a;
      const prev = next === a ? b : a;
      next.style.backgroundImage = slides.length ? `url("${slides[n % slides.length]}")` : placeholderCover(g);
      next.classList.add('on');
      prev.classList.remove('on');
      n++;
    };
    show();
    if (slides.length > 1) this.slideTimer = setInterval(show, 3800);
    $('#arcade .ac-osd').innerHTML = state.running[g.id] ? '<span class="live">● EN JUEGO</span>' : '<span class="blink">PRESS START</span>';
    if (g.trailer && state.settings.trailers !== false) {
      this.trailerTimer = setTimeout(() => {
        if (!this.active || this.current() !== g || this.sheet || gallery.active || launchSplash.active) return;
        if (trailer.play(v, g.trailer, { muted: true })) v.onplaying = () => this.current() === g && v.classList.add('on');
      }, 2200);
    }
  },

  renderBoard(g) {
    const st = STATUS[g.status];
    const stars = g.userScore == null ? '<span class="dim">SIN NOTA</span>' : '★'.repeat(Math.round(g.userScore / 20)) + `<span class="dim">${'★'.repeat(5 - Math.round(g.userScore / 20))}</span>`;
    const rows = [
      ['TIEMPO', arcadeTime(g.playtime)],
      ['PARTIDAS', pad2(g.playCount || 0)],
      ['ULTIMA', g.lastPlayed ? pixelUpper(fmtRelative(g.lastPlayed)) : 'NUNCA'],
      ['ESTADO', `<span style="color:${st?.color}">${esc(pixelUpper(st?.label))}</span>`],
      ['TU NOTA', stars],
      ...(g.achTotal ? [['LOGROS', gameAchLabel(g)]] : []),
      ...(g.communityScore != null ? [['STEAM', `${g.communityScore}%`]] : []),
    ];
    const desc = g.shortDescription || plainText(g.description).slice(0, 200);
    $('#arcade .ac-board').innerHTML = `<div class="ac-board-in">
      <div class="ac-title">${esc(g.name)}</div>
      <div class="ac-sub">${esc([g.releaseDate?.slice(0, 4), g.genres[0], g.developers[0]].filter(Boolean).join(' · ').toUpperCase())}</div>
      <div class="ac-hs">
        <div class="ac-hs-head">— HIGH SCORE —</div>
        ${rows.map(([k, v], i) => `<div class="ac-row" style="animation-delay:${i * 45}ms"><span>${k}</span><i></i><b>${v}</b></div>`).join('')}
      </div>
      ${desc ? `<p class="ac-desc">${esc(desc)}</p>` : ''}
      <div class="ac-pos">${pad2(this.index + 1)} / ${pad2(this.list.length)}</div>
    </div>`;
  },

  press(b) {
    const el = $(`#arcade [data-b="${b}"]`);
    if (el) {
      el.classList.add('on');
      setTimeout(() => el.classList.remove('on'), 160);
    }
  },

  tilt(dir) {
    const s = $('#arcade .ac-stick');
    if (!s) return;
    s.dataset.dir = dir;
    clearTimeout(this._tilt);
    this._tilt = setTimeout(() => delete s.dataset.dir, 170);
  },

  flashLetter(ch) {
    const el = $('#arcade .ac-letter');
    el.textContent = ch;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  },

  jumpLetter(dir) {
    const key = (g) => (sortTitle(g)[0] || '#').toUpperCase();
    const cur = key(this.current());
    let i = this.index;
    for (let k = 0; k < this.list.length; k++) {
      i = (i + dir + this.list.length) % this.list.length;
      if (key(this.list[i]) !== cur) break;
    }
    // Hacia atrás, ir al primero de esa letra.
    if (dir < 0) {
      const target = key(this.list[i]);
      while (i > 0 && key(this.list[i - 1]) === target) i--;
    }
    sfx.blip(660);
    this.select(i);
    this.flashLetter(key(this.list[i]));
  },

  switchCat(dir) {
    const cur = this.current();
    this.cat = (this.cat + dir + acCats().length) % acCats().length;
    this.buildList();
    const i = cur ? this.list.findIndex((g) => g.id === cur.id) : -1;
    this.index = i >= 0 ? i : 0;
    sfx.blip(440, 0.09);
    this.renderCats();
    this.renderWheel();
    if (this.list.length) this.select(this.index, { instant: true });
  },

  async launch(g) {
    if (state.running[g.id]) return api.stopTracking(g.id);
    this.credits++;
    // Arranque: bombillas a toda velocidad y fogonazo en la pantalla.
    const root = $('#arcade');
    root.classList.remove('launching');
    void root.offsetWidth;
    root.classList.add('launching');
    setTimeout(() => root.classList.remove('launching'), 2600);
    const ins = $('#arcade .ac-insert');
    ins.textContent = `CREDIT ${pad2(this.credits)}`;
    ins.classList.add('go');
    sfx.coin();
    music.stop();
    this.renderMusic();
    trailer.stop($('#arcade .ac-video'));
    setTimeout(() => {
      ins.classList.remove('go');
      ins.textContent = 'INSERT COIN';
    }, 2600);
    await new Promise((r) => setTimeout(r, 450));
    await play(g.id);
  },

  async fav(g) {
    await toggleFav(g.id);
    sfx.blip(990, 0.12);
    const fresh = gameById(g.id);
    this.list[this.index] = fresh;
    this.renderWheel();
    this.renderBoard(fresh);
    if (this.sheet) this.openSheet();
  },

  openSheet() {
    const g = this.current();
    if (!g) return;
    this.sheet = true;
    trailer.stop($('#arcade .ac-video'));
    const shots = [...(g.trailer ? [{ thumb: g.trailer.thumb, video: true }] : []), ...(g.screenshots || [])];
    const sheet = $('#arcade .ac-sheet');
    sheet.innerHTML = `<div class="ac-sheet-in detail" data-id="${g.id}">
      <div class="ac-sheet-head">
        ${g.logo ? `<img src="${mediaUrl(g.logo)}" alt="">` : `<h2>${esc(g.name)}</h2>`}
        <div class="ac-sheet-rating">${ratingHtml(g.userScore)}</div>
      </div>
      <div class="ac-sheet-meta">${[
        ['DESARROLLA', g.developers.join(', ')],
        ['EDITA', g.publishers.join(', ')],
        ['LANZAMIENTO', g.releaseDate ? fmtDate(g.releaseDate) : ''],
        ['GENEROS', g.genres.join(', ')],
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`)
        .join('')}</div>
      ${shots.length ? `<div class="ac-sheet-shots">${shots
        .slice(0, 8)
        .map((s, i) => `<button data-shot="${i}" class="${s.video ? 'video' : ''}"><img src="${esc(s.thumb)}" alt="">${s.video ? '<span>▶</span>' : ''}</button>`)
        .join('')}</div>` : ''}
      ${g.steamAppId ? '<div class="ac-sheet-ach"></div>' : ''}
      <div class="ac-sheet-desc desc">${g.description ? sanitizeHtml(g.description) : '<p>SIN DESCRIPCION.</p>'}</div>
      <div class="ac-sheet-foot"><span><b class="pa">A</b> GALERIA</span><span><b class="py">Y</b> FAVORITO</span><span><b class="pb2">B</b> VOLVER</span></div>
    </div>`;
    sheet.classList.remove('hidden');
    requestAnimationFrame(() => sheet.classList.add('show'));
    // Logros del juego: los conseguidos primero y luego los más raros.
    const box = $('.ac-sheet-ach', sheet);
    if (box) {
      api.achievements(g.id).then((data) => {
        if (!data?.list?.length || !document.contains(box)) return;
        achData.set(g.id, data);
        const have = g.achUnlocked || {};
        const pick = [...data.list].sort((a, b) => (have[b.id] ? 1 : 0) - (have[a.id] ? 1 : 0) || a.pct - b.pct).slice(0, 14);
        box.innerHTML = `<small>LOGROS ${gameAchLabel(gameById(g.id) || g)}</small><div>${pick
          .map((a) => `<img src="${esc(have[a.id] ? a.icon : a.iconGray || a.icon)}" class="${have[a.id] ? 'on' : ''}" alt="">`)
          .join('')}</div>`;
      }).catch(() => box.remove());
    }
    sfx.blip(880, 0.08);
  },

  closeSheet() {
    this.sheet = false;
    const sheet = $('#arcade .ac-sheet');
    sheet.classList.remove('show');
    setTimeout(() => !this.sheet && sheet.classList.add('hidden'), 250);
    sfx.back8();
    this.renderScreen(this.current(), true);
  },

  // Modo «attract»: si nadie toca nada, la ruleta avanza sola como en los salones.
  resetIdle() {
    clearTimeout(this.idleTimer);
    clearInterval(this.attractTimer);
    $('#arcade .ac-hall')?.classList.add('hidden');
    if (this.attract) {
      this.attract = false;
      $('#arcade')?.classList.remove('attract');
    }
    this.idleTimer = setTimeout(() => {
      if (!this.active || this.sheet || launchSplash.active || Object.keys(state.running).length) return;
      this.attract = true;
      $('#arcade').classList.add('attract');
      let tick = 0;
      this.attractTimer = setInterval(() => {
        // Como en los salones: entre juego y juego, la tabla de récords.
        if (++tick % 3 === 0) this.showHallOfFame();
        else this.select(this.index + 1);
      }, 9000);
    }, (state.settings.attractDelay ?? 90) * 1000 || 2 ** 31 - 1);
  },

  showHallOfFame() {
    // Por debajo de un minuto el marcador diría «00H 00M»: no cuenta como récord.
    const played = state.games.filter((g) => g.playtime >= 60).sort((a, b) => b.playtime - a.playtime);
    const rows = played.length
      ? played.slice(0, 10).map((g) => [g.name, arcadeTime(g.playtime)])
      : state.games
          .filter((g) => (g.communityScore ?? g.criticScore) != null)
          .sort((a, b) => (b.communityScore ?? b.criticScore) - (a.communityScore ?? a.criticScore))
          .slice(0, 10)
          .map((g) => [g.name, `${g.communityScore ?? g.criticScore}%`]);
    if (!rows.length) return;
    const el = $('#arcade .ac-hall');
    const ord = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH', '8TH', '9TH', '10TH'];
    el.innerHTML = `<div class="ac-hall-in">
      <h2>${played.length ? 'HALL OF FAME' : 'TOP CRITICA'}</h2>
      <div class="ac-hall-head"><span>RANK</span><span>JUEGO</span><span>${played.length ? 'TIEMPO' : 'NOTA'}</span></div>
      ${rows.map(([n, v], i) => `<div class="ac-hall-row" style="--i:${i}"><span>${ord[i]}</span><span>${esc(n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase())}</span><span>${v}</span></div>`).join('')}
    </div>`;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 8000);
  },

  onPad(a) {
    if (!this.active || launchSplash.active || this.spinning) return;
    this.resetIdle();
    this.press(a);
    const g = this.current();
    if (this.sheet) {
      if (a === 'b' || a === 'back') return this.closeSheet();
      if (a === 'y' && g) return this.fav(g);
      if (a === 'a' && g) return openGallery(g, 0);
      if (a === 'up' || a === 'down') $('#arcade .ac-sheet-in').scrollBy({ top: a === 'down' ? 160 : -160, behavior: 'smooth' });
      return;
    }
    if (['up', 'down', 'left', 'right'].includes(a)) this.tilt(a);
    if (a === 'up' || a === 'down') {
      if (!this.list.length) return;
      sfx.blip(a === 'up' ? 1040 : 880);
      return this.select(this.index + (a === 'down' ? 1 : -1));
    }
    if (a === 'left' || a === 'right') return this.switchCat(a === 'right' ? 1 : -1);
    if (a === 'lb' || a === 'rb') return this.list.length && this.jumpLetter(a === 'rb' ? 1 : -1);
    if (a === 'lt' || a === 'rt') return this.spin();
    if (a === 'b' || a === 'back' || a === 'home') return this.close();
    if (!g) return;
    if (a === 'a' || a === 'start') return this.launch(g);
    if (a === 'x') return this.openSheet();
    if (a === 'y') return this.fav(g);
  },

  onKey(e) {
    if (gallery.active || $('#modal-root').children.length) return false;
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Enter: 'a', Escape: 'b', Backspace: 'b', ' ': 'x', i: 'x', f: 'y', q: 'lb', e: 'rb', PageUp: 'lb', PageDown: 'rb' };
    if (e.key === 'F11') {
      this.close();
      return true;
    }
    if (e.key.toLowerCase() === 'm' && !e.ctrlKey) {
      music.toggle();
      this.renderMusic();
      return true;
    }
    if (e.key.toLowerCase() === 'r' && !this.sheet) {
      this.resetIdle();
      this.spin();
      return true;
    }
    // Teclear una letra salta directamente a ella.
    if (/^[a-zñ0-9]$/i.test(e.key) && !map[e.key] && !this.sheet) {
      const ch = e.key.toUpperCase();
      const i = this.list.findIndex((g) => (sortTitle(g)[0] || '').toUpperCase() === ch);
      if (i >= 0) {
        this.resetIdle();
        sfx.blip(660);
        this.select(i);
        this.flashLetter(ch);
      }
      return true;
    }
    const a = map[e.key];
    if (!a) return false;
    this.onPad(a);
    return true;
  },

  bind(root) {
    if (root._bound) return;
    root._bound = true;
    window.addEventListener('resize', () => {
      if (!this.active) return;
      this.placeWheel(true);
      this.fitMarquee();
    });
    root.addEventListener('mousemove', () => this.active && this.resetIdle());
    root.addEventListener('click', (e) => {
      this.resetIdle();
      if (e.target.closest('.ac-exit')) return this.close();
      const c = e.target.closest('[data-cat]');
      if (c) return this.switchCat(+c.dataset.cat);
      const item = e.target.closest('.ac-item');
      if (item) {
        const i = +item.dataset.i;
        if (i === this.index) return this.launch(this.current());
        sfx.blip(880);
        return this.select(i);
      }
      const shot = e.target.closest('[data-shot]');
      if (shot) return openGallery(this.current(), +shot.dataset.shot);
      if (e.target.closest('.ac-screen') && this.current()) return this.openSheet();
      if (e.target.closest('[data-b="start"]') && this.current()) return this.launch(this.current());
      if (this.sheet && !e.target.closest('.ac-sheet-in')) this.closeSheet();
    });
    root.addEventListener(
      'wheel',
      (e) => {
        if (this.sheet) return;
        e.preventDefault();
        if (this._wheelLock) return;
        this._wheelLock = setTimeout(() => (this._wheelLock = null), 60);
        this.onPad(e.deltaY > 0 ? 'down' : 'up');
      },
      { passive: false }
    );
  },

  update() {
    if (!this.active) return;
    const cur = this.current();
    this.buildList();
    const i = cur ? this.list.findIndex((g) => g.id === cur.id) : -1;
    this.index = i >= 0 ? i : Math.max(0, Math.min(this.index, this.list.length - 1));
    this.renderCats();
    this.renderWheel();
    this.renderPlayer();
    this.renderMusic();
    const g = this.current();
    if (!g) return;
    this.renderBoard(g);
    this.renderMarquee(g);
    $('#arcade .ac-osd').innerHTML = state.running[g.id] ? '<span class="live">● EN JUEGO</span>' : '<span class="blink">PRESS START</span>';
    if (this.sheet) this.openSheet();
  },
};

// Recorta el margen transparente de un logo (object-view-box) para que llene
// la marquesina y quede centrado. Se calcula una vez por imagen.
const logoBoxes = new Map();
function trimLogo(img) {
  const apply = (box) => box && (img.style.objectViewBox = box);
  if (logoBoxes.has(img.src)) return apply(logoBoxes.get(img.src));
  // Se analiza una copia con CORS: la imagen visible no se toca.
  const probe = new Image();
  probe.crossOrigin = 'anonymous';
  const run = () => {
    let box = null;
    try {
      const w = Math.min(256, probe.naturalWidth);
      const h = Math.max(1, Math.round((probe.naturalHeight / probe.naturalWidth) * w));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(probe, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (d[(y * w + x) * 4 + 3] > 24) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      // Solo si sobra un margen apreciable.
      if (x1 > x0 && y1 > y0 && (x0 + y0 + (w - 1 - x1) + (h - 1 - y1)) / (w + h) > 0.04) {
        const pct = (v, t) => `${Math.max(0, (v / t) * 100).toFixed(2)}%`;
        box = `inset(${pct(y0, h)} ${pct(w - 1 - x1, w)} ${pct(h - 1 - y1, h)} ${pct(x0, w)})`;
      }
    } catch {}
    logoBoxes.set(img.src, box);
    apply(box);
  };
  probe.addEventListener('load', run, { once: true });
  probe.src = img.src;
}

// Abre la «pantalla grande» con el estilo elegido en Ajustes.
function openBigScreen() {
  if (state.settings.bigScreen === 'ps5') consoleMode.open();
  else arcadeMode.open();
}
