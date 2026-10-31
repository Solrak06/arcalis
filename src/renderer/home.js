// Página de inicio: carrusel de destacados, tarjeta de jugador, juego del día,
// logros cercanos, tu semana y estanterías.

const home = {
  slides: [],
  slide: 0,
  timer: null,
  trailerTimer: null,
  SLIDE_MS: 9000,

  // Destacados: lo que estás jugando, favoritos y algo de tu backlog.
  pickSlides() {
    const list = state.games.filter((g) => !g.hidden && (g.background || g.cover));
    const out = [];
    const day = gameOfTheDay();
    // El juego del día ya tiene su tarjeta propia: no se repite en el carrusel.
    const add = (g, tag) => g && g !== day && !out.some((x) => x.g.id === g.id) && out.push({ g, tag });
    recentFirst(list.filter((g) => g.lastPlayed)).slice(0, 1).forEach((g) => add(g, 'SIGUE JUGANDO'));
    list.filter((g) => g.favorite && !g.lastPlayed).slice(0, 1).forEach((g) => add(g, 'FAVORITO'));
    list.filter((g) => g.favorite).slice(0, 2).forEach((g) => add(g, 'FAVORITO'));
    const backlog = list.filter((g) => !g.playtime && g.logo);
    for (let i = 0; out.length < 6 && i < 20 && backlog.length; i++) add(backlog[Math.floor(seeded(i) * backlog.length)], 'DESCUBRE');
    return out.slice(0, 6);
  },

  render() {
    const el = $('#page-home');
    // Si ya está montada, solo se refresca lo de abajo (el carrusel sigue).
    if (this.mounted && state.games.length && $('#hm-hero', el)) {
      // Solo se toca lo que ha cambiado: así no se repiten las animaciones
      // cada vez que llega un dato nuevo de la biblioteca.
      const put = (sel, html) => {
        const box = $(sel, el);
        if (box && box._html !== html) box.innerHTML = box._html = html;
      };
      const greet = this.greetHtml();
      if ($('.hm-greet', el)._html !== greet) {
        $('.hm-greet', el).outerHTML = greet;
        $('.hm-greet', el)._html = greet;
      }
      put('.hm-row', this.rowHtml());
      put('.hm-cards', this.cardsHtml());
      put('.hm-shelves', this.shelvesHtml());
      this.loadTrophies();
      return;
    }
    this.mounted = true;
    clearInterval(this.timer);
    if (!state.games.length) {
      el.innerHTML = `<div class="empty"><h2>Tu biblioteca está vacía</h2><p>Elige la carpeta de tus juegos para empezar.</p><button class="btn primary" data-home="folder">Elegir carpeta</button></div>`;
      return;
    }
    this.slides = this.pickSlides();
    this.slide = Math.min(this.slide, Math.max(0, this.slides.length - 1));
    const parts = { greet: this.greetHtml(), row: this.rowHtml(), cards: this.cardsHtml(), shelves: this.shelvesHtml() };
    el.innerHTML = `<div class="home">
      ${parts.greet}
      <section class="hm-hero" id="hm-hero"></section>
      <section class="hm-row">${parts.row}</section>
      <section class="hm-cards">${parts.cards}</section>
      <section class="hm-trophies hidden"></section>
      <div class="hm-shelves">${parts.shelves}</div>
    </div>`;
    $('.hm-greet', el)._html = parts.greet;
    $('.hm-row', el)._html = parts.row;
    $('.hm-cards', el)._html = parts.cards;
    $('.hm-shelves', el)._html = parts.shelves;
    this.showSlide(this.slide, true);
    this.timer = setInterval(() => this.next(), this.SLIDE_MS);
    this.loadTrophies();
  },

  // Saludo con lo esencial de un vistazo.
  greetHtml() {
    const hr = new Date().getHours();
    const hello = hr < 6 ? 'BUENAS NOCHES' : hr < 13 ? 'BUENOS DÍAS' : hr < 21 ? 'BUENAS TARDES' : 'BUENAS NOCHES';
    const list = state.games.filter((g) => !g.hidden);
    const week = state.sessions.filter((s) => Date.now() - new Date(s.start) < 7 * 86400000).reduce((n, s) => n + s.seconds, 0);
    const ach = list.reduce((n, g) => n + (g.achTotal ? Math.min(gameAchUnlocked(g), g.achTotal) : 0), 0);
    const chips = [
      ['🎮', list.length, 'juegos'],
      ['⏱️', week ? fmtTime(week) : '0 min', 'esta semana'],
      ['🏆', ach.toLocaleString('es-ES'), 'logros de juegos'],
      ['✅', list.filter((g) => g.status === 'completed' || g.status === 'beaten').length, 'completados'],
    ];
    return `<header class="hm-greet">
      <img class="hm-greet-av" src="${avatarUrl(undefined, 5)}" alt="" data-locker title="Abrir la taquilla">
      <div class="hm-greet-hi"><small>${hello},</small><h2>${playerNameHtml()}</h2>${playerTitle() ? `<em class="hm-title">«${esc(playerTitle())}»</em>` : ''}${state.settings.homeTips !== false ? `<p class="hm-tip">💡 ${esc(homeTip())}</p>` : ''}</div>
      <div class="hm-greet-chips">${chips.map(([ic, n, l]) => `<div><span>${ic}</span><b>${n}</b><small>${l}</small></div>`).join('')}</div>
    </header>`;
  },

  // «Continúa donde lo dejaste» (hasta 3) y el juego del día al lado.
  rowHtml() {
    const recent = recentFirst(state.games.filter((g) => !g.hidden && g.lastPlayed)).slice(0, 3);
    const day = gameOfTheDay();
    const tiles = recent.map((g) => this.contTile(g)).join('');
    return `<div class="hm-cont-wrap"><h4 class="hm-sec">Continúa donde lo dejaste</h4>
        <div class="hm-conts n${recent.length}">${tiles || '<p class="muted hm-none">Aún no has jugado a nada con Arcalis. ¡Elige uno abajo!</p>'}</div></div>
      ${day ? this.dayCard(day) : ''}`;
  },

  contTile(g) {
    const got = g.achTotal ? Math.min(gameAchUnlocked(g), g.achTotal) : 0;
    return `<div class="hm-cont" data-open="${g.id}" style="--hc:${gameColor(g) || 'var(--accent)'}">
      <div class="hm-cont-art" style="background-image:url('${mediaUrl(g.background || g.cover, 640)}')"></div>
      <div class="hm-cont-in">
        ${g.logo ? `<img class="hm-cont-logo" src="${mediaUrl(g.logo, 400)}" alt="${esc(g.name)}">` : `<b class="hm-cont-name">${esc(g.name)}</b>`}
        <div class="hm-cont-meta"><span>${esc(fmtRelative(g.lastPlayed))}</span><span>${playedLabel(g, ' jugado')}</span></div>
        ${g.achTotal ? `<div class="hm-cont-ach"><i><em style="width:${(got / g.achTotal) * 100}%"></em></i><small>🏆 ${got}/${g.achTotal}</small></div>` : ''}
      </div>
      ${playButtonHtml(g, 'sm hm-cont-play')}
    </div>`;
  },

  cardsHtml() {
    const p = playerProfile();
    return `${this.profileCard(p)}${state.settings.dailyQuests !== false ? questsCardHtml() : ''}${this.goalsCard(p)}${this.weekCard()}`;
  },

  // Últimos logros conseguidos en tus juegos (los detecta el proceso principal).
  async loadTrophies() {
    const box = $('#page-home .hm-trophies');
    if (!box) return;
    const list = await api.achRecent(10).catch(() => []);
    if (!document.contains(box)) return;
    box.classList.toggle('hidden', !list.length);
    if (!list.length) return;
    const key = JSON.stringify(list.map((a) => [a.gameId, a.name, a.at]));
    if (box._key === key) return;
    box._key = key;
    box.innerHTML = `<div class="shelf-head"><h3>🏆 Tus últimos logros</h3><em>${list.length}</em></div>
      <div class="hm-tro-row">${list
        .map((a) => {
          const r = achRarity(a.pct);
          return `<button class="hm-tro" data-open="${a.gameId}" style="--rc:${r.color}" data-tip="${esc(a.desc || a.name)}">
            <img src="${esc(a.icon)}" alt="" loading="lazy"><span><b>${esc(a.name)}</b><small>${esc(a.gameName)}</small><em>${esc(fmtRelative(a.at))} · ${r.label}</em></span></button>`;
        })
        .join('')}</div>`;
  },

  showSlide(i, instant = false) {
    const hero = $('#hm-hero');
    if (!hero || !this.slides.length) return;
    this.slide = (i + this.slides.length) % this.slides.length;
    const { g, tag } = this.slides[this.slide];
    const desc = (g.shortDescription || plainText(g.description)).slice(0, 220);
    const bg = g.background || g.cover;
    clearTimeout(this.trailerTimer);
    trailer.stop($('.hm-video', hero));
    hero.style.setProperty('--hc', gameColor(g) || 'var(--accent)');
    hero.innerHTML = `
      <div class="hm-bg ${instant ? '' : 'in'}" style="background-image:url('${mediaUrl(bg)}')"></div>
      <video class="hm-video" muted loop playsinline></video>
      <div class="hm-shade"></div>
      <div class="hm-content ${instant ? '' : 'in'}">
        <span class="hm-tag">${tag}</span>
        ${g.logo ? `<img class="hm-logo" src="${mediaUrl(g.logo)}" alt="${esc(g.name)}">` : `<h1>${esc(g.name)}</h1>`}
        <div class="hm-meta">${[g.releaseDate?.slice(0, 4), ...g.genres.slice(0, 2), playedLabel(g, ' jugado')].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('')}</div>
        ${desc ? `<p>${esc(desc)}${desc.length >= 220 ? '…' : ''}</p>` : ''}
        <div class="hm-actions">${playButtonHtml(g)}<button class="btn glass" data-open="${g.id}">Ver ficha</button><button class="btn glass icon ${g.favorite ? 'on' : ''}" data-fav="${g.id}" title="Favorito"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-9a4.8 4.8 0 0 1 9-3 4.8 4.8 0 0 1 9 3c-2 4.6-9 9-9 9Z"/></svg></button></div>
      </div>
      <div class="hm-thumbs">${this.slides
        .map((s, k) => `<button class="hm-thumb ${k === this.slide ? 'on' : ''}" data-slide="${k}" title="${esc(s.g.name)}">
            <img src="${mediaUrl(s.g.cover || s.g.background, 160)}" alt=""><i style="animation-duration:${this.SLIDE_MS}ms"></i></button>`)
        .join('')}</div>
      <button class="hm-nav prev" data-slide-step="-1">‹</button><button class="hm-nav next" data-slide-step="1">›</button>`;
    tickTimers();
    if (g.trailer && state.settings.trailers !== false) {
      this.trailerTimer = setTimeout(() => {
        const v = $('#hm-hero .hm-video');
        if (v && state.page === 'home' && !consoleMode.active && !arcadeMode.active && trailer.play(v, g.trailer)) v.onplaying = () => v.classList.add('on');
      }, 3000);
    }
  },

  next(step = 1) {
    if (state.page !== 'home' || document.hidden || document.body.classList.contains('gaming')) return;
    this.showSlide(this.slide + step);
  },

  profileCard(p) {
    const s = p.stats;
    const r = 34;
    const c = 2 * Math.PI * r;
    return `<div class="hm-card hm-profile" data-page-go="stats">
      <div class="hm-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="${r}" class="bg"/><circle cx="40" cy="40" r="${r}" class="fg" style="stroke-dasharray:${c};stroke-dashoffset:${c * (1 - p.pct / 100)}"/></svg><b>${p.level}</b><small>NIVEL</small></div>
      <div class="hm-pinfo">
        <div class="hm-who"><img src="${avatarUrl(undefined, 5)}" alt=""><b>${playerNameHtml()}</b></div>
        ${playerTitle() ? `<em class="hm-ptitle">«${esc(playerTitle())}»</em>` : ''}
        <h3>${esc(p.rank)}</h3>
        <span>${(p.next - p.xp).toLocaleString('es-ES')} XP para subir</span>
        <div class="hm-pstats"><div><b>${fmtHours(s.totalTime)}</b><small>jugadas</small></div><div><b>🏆 ${p.unlocked}</b><small>de ${p.total}</small></div><div><b>${s.played}</b><small>estrenados</small></div></div>
      </div>
    </div>`;
  },

  dayCard(g) {
    return `<div class="hm-card hm-day" style="--hc:${gameColor(g) || 'var(--accent)'}">
      <div class="hm-day-art" style="background-image:url('${mediaUrl(g.background || g.cover, 800)}')"></div>
      <div class="hm-day-in">
        <small>🎲 JUEGO DEL DIA</small>
        ${g.logo ? `<img src="${mediaUrl(g.logo)}" alt="${esc(g.name)}">` : `<b>${esc(g.name)}</b>`}
        <span>${g.playtime ? `Llevas ${fmtTime(g.playtime)} · ${esc(STATUS[g.status]?.label)}` : '¿Hoy toca estrenarlo?'}</span>
        <div class="hm-day-btns">${playButtonHtml(g, 'sm')}<button class="btn sm glass" data-open="${g.id}">Ficha</button></div>
      </div>
    </div>`;
  },

  // Los logros más cerca de desbloquearse, con su barra de progreso.
  goalsCard() {
    const have = state.settings.achievements || {};
    const s = playerStats();
    const next = ACHIEVEMENTS.filter((a) => !have[a.id] && a.prog && !a.secret)
      .map((a) => {
        const [cur, max] = a.prog(s);
        return { a, cur, max, pct: Math.min(100, (cur / max) * 100) };
      })
      // Uno ya cumplido se desbloquea en el siguiente repaso: no es «próximo».
      .filter((x) => x.pct < 100)
      .sort((x, y) => y.pct - x.pct)
      .slice(0, 3);
    const recent = ACHIEVEMENTS.filter((a) => have[a.id]).sort((x, y) => have[y.id].localeCompare(have[x.id]))[0];
    return `<div class="hm-card hm-goals" data-page-go="stats">
      <h4>Próximos logros</h4>
      ${next.map(({ a, cur, max, pct }) => `<div class="hm-goal"><span class="ic">${a.icon}</span><div><b>${esc(a.name)}</b><i><em style="width:${pct}%"></em></i><small>${a.fmt ? a.fmt(cur) : cur} / ${a.fmt ? a.fmt(max) : max}</small></div></div>`).join('') || '<p class="muted">¡Los tienes todos!</p>'}
      ${recent ? `<div class="hm-last">Último: ${recent.icon} <b>${esc(recent.name)}</b></div>` : ''}
    </div>`;
  },

  weekCard() {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toDateString();
      const secs = state.sessions.filter((s) => new Date(s.start).toDateString() === key).reduce((n, s) => n + s.seconds, 0);
      days.push({ label: d.toLocaleDateString('es-ES', { weekday: 'narrow' }), secs, today: i === 0, date: d });
    }
    const max = Math.max(...days.map((d) => d.secs), 1);
    const total = days.reduce((n, d) => n + d.secs, 0);
    return `<div class="hm-card hm-week" data-page-go="stats">
      <h4>Tu semana <small>${total ? fmtTime(total) : 'sin partidas'}</small></h4>
      <div class="hm-bars">${days
        .map((d) => `<div class="hm-bar ${d.today ? 'today' : ''}" data-tip="${d.date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}: ${d.secs ? fmtTime(d.secs) : 'nada'}"><i style="height:${d.secs ? Math.max(8, (d.secs / max) * 100) : 3}%"></i><small>${d.label}</small></div>`)
        .join('')}</div>
    </div>`;
  },

  shelvesHtml() {
    const list = state.games.filter((g) => !g.hidden);
    const cols = collections
      .list()
      .map((c) => ({ title: `${c.icon} ${c.name}`, games: list.filter((g) => c.games.includes(g.id)) }))
      .filter((c) => c.games.length);
    // En el inicio, una estantería de 2 o 3 juegos queda casi vacía: se omite
    // (las colecciones propias se ven siempre).
    return [...cols, ...shelves(list).filter((x) => x.title !== 'Continuar jugando' && x.games.length >= 4).slice(0, 6)]
      .map(
        (s) => `<section class="shelf"><div class="shelf-head"><h3>${esc(s.title)}</h3><em>${s.games.length}</em>
          <div class="shelf-nav"><button data-scroll="-1">‹</button><button data-scroll="1">›</button></div></div>
          <div class="shelf-row">${s.games.slice(0, 24).map(cardHtml).join('')}</div></section>`
      )
      .join('');
  },

  bind() {
    const el = $('#page-home');
    el.addEventListener('click', (e) => {
      const sl = e.target.closest('[data-slide]');
      if (sl) {
        clearInterval(this.timer);
        this.showSlide(+sl.dataset.slide);
        this.timer = setInterval(() => this.next(), this.SLIDE_MS);
        return;
      }
      const st = e.target.closest('[data-slide-step]');
      if (st) {
        clearInterval(this.timer);
        this.showSlide(this.slide + +st.dataset.slideStep);
        this.timer = setInterval(() => this.next(), this.SLIDE_MS);
        return;
      }
      if (e.target.closest('[data-home="folder"]')) return welcome.open();
      const go = e.target.closest('[data-page-go]');
      if (go && !e.target.closest('button')) return switchPage(go.dataset.pageGo);
    });
    hoverPreview.bind(el);
    bindTilt(el);
  },
};

// Número pseudoaleatorio estable durante todo el día.
function seeded(n = 0) {
  const d = new Date();
  let x = d.getFullYear() * 1000 + d.getMonth() * 50 + d.getDate() + n * 7919;
  x = Math.sin(x) * 10000;
  return x - Math.floor(x);
}

function gameOfTheDay() {
  const pool = state.games.filter((g) => !g.hidden && g.isInstalled && (g.cover || g.background));
  const backlog = pool.filter((g) => !g.playtime || ['plan_to_play', 'playing', 'on_hold'].includes(g.status));
  const src = backlog.length ? backlog : pool;
  return src.length ? src[Math.floor(seeded() * src.length)] : null;
}
