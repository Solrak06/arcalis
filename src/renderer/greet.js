// Bienvenida al abrir Arcalis: tu personaje cae al escenario, saluda y te
// dice algo; tu nombre se enciende letra a letra en neón y debajo salen tu
// nivel, racha, fichas y un botón para seguir con lo último que jugaste.

const greet = {
  hello() {
    const h = new Date().getHours();
    if (h < 6) return ['BUENAS NOCHES', '🌙'];
    if (h < 13) return ['BUENOS DIAS', '☀️'];
    if (h < 21) return ['BUENAS TARDES', '🌇'];
    return ['BUENAS NOCHES', '🌙'];
  },

  lines(last) {
    const s = state.settings;
    const name = playerName();
    const h = new Date().getHours();
    const out = [`¡Hola, ${name}!`, `¡Has vuelto, ${name}!`, `¿Listo para jugar, ${name}?`];
    if ((s.visitStreak || 0) >= 3) out.push(`¡${s.visitStreak} días seguidos! Eso es dedicación.`);
    if (last) out.push(`¿Otra partidita a ${last.name}?`, `${last.name} te estaba esperando…`);
    if (h < 6) out.push('¿A estas horas? Bueno, una y a dormir.');
    if (h >= 6 && h < 10) out.push('Un café y a jugar. ☕');
    if (coinBalance() >= 100) out.push(`Tienes ${fmtCoins(coinBalance())} fichas. La Gorda te llama… 🎰`);
    if (gameTimer.cur) out.push(`Te quedan ${fmtClock(gameTimer.left())} de temporizador.`);
    if (focusMode.on) out.push('Modo no molestar: aquí solo se juega. 🌙');
    return out;
  },

  show() {
    if (state.settings.greeting === false || !state.games.length) return Promise.resolve();
    const s = state.settings;
    const p = playerProfile();
    const [hello, ic] = this.hello();
    const last = [...state.games].filter((g) => g.lastPlayed && !g.hidden && (g.exePath || g.launchUrl)).sort((a, b) => (b.lastPlayed > a.lastPlayed ? 1 : -1))[0];
    const hero = s.avatarMode !== 'invader';
    const cfg = hero ? avConfig(s.avatar) : null;
    const lines = this.lines(last);
    const line = lines[Math.floor(Math.random() * lines.length)];
    const name = pixelUpper(playerName());
    const title = typeof playerTitle === 'function' ? playerTitle() : '';
    const hours = state.games.reduce((n, g) => n + (g.playtime || 0), 0);
    const bg = last && (last.background || last.cover);

    const el = h(`<div id="greet" class="gr">
      <div class="gr-bg">${bg ? `<div class="gr-art" style="background-image:url('${mediaUrl(bg, 960)}')"></div>` : ''}<div class="gr-sun"></div><div class="gr-floor"><i></i></div><div class="gr-dots"></div></div>
      <div class="gr-in">
        <div class="gr-stage">
          <div class="gr-spot"></div>
          <div class="gr-shadow"></div>
          <div class="gr-avwrap"><img class="gr-av" src="${hero ? heroAvatarUrl(cfg, 14) : avatarUrl(undefined, 16)}" alt=""></div>
          <div class="gr-bubble"><span></span><i class="gr-caret">▌</i></div>
        </div>
        <small class="gr-hello">${ic} ${hello}</small>
        <h1 class="gr-name ${nameFxClass()}">${[...name].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')}</h1>
        ${title ? `<div class="gr-title">« ${esc(title)} »</div>` : ''}
        <div class="gr-stats">
          <div class="gr-lv"><b>NV ${p.level}</b><span>${esc(pixelUpper(p.rank))}</span><i><em style="--w:${p.pct}%"></em></i></div>
          <div><b>🔥 ${s.visitStreak || 1}</b><small>${(s.visitStreak || 1) === 1 ? 'día' : 'días seguidos'}</small></div>
          <div><b>🪙 ${fmtCoins(coinBalance())}</b><small>fichas</small></div>
          <div><b>🎮 ${state.games.length}</b><small>juegos</small></div>
          <div><b>⏱ ${fmtHours(hours)}</b><small>jugadas</small></div>
        </div>
        <div class="gr-cta">
          ${last ? `<button class="gr-btn play" data-gr="play">▶ <span>CONTINUAR</span><b>${esc(last.name)}</b></button>` : ''}
          <button class="gr-btn" data-gr="enter">ENTRAR</button>
        </div>
        <p class="gr-hint">PULSA CUALQUIER TECLA</p>
      </div>
    </div>`);
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));

    const img = $('.gr-av', el);
    const bubble = $('.gr-bubble span', el);
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    // Aterriza, saluda y habla.
    later(() => {
      sfx.blip(220, 0.08);
      el.classList.add('landed');
    }, 900);
    later(() => {
      sfx.start8();
      if (hero) playEmote(img, 'wave', { cell: 14, ms: 1700 });
    }, 1150);
    later(() => {
      el.classList.add('talk');
      let i = 0;
      const type = () => {
        if (!document.contains(bubble)) return;
        bubble.textContent = line.slice(0, ++i);
        if (i % 2) sfx.blip(700 + Math.random() * 200, 0.02);
        if (i < line.length) later(type, 34);
      };
      type();
    }, 1500);
    // Parpadeo y algún bailecito mientras esperas.
    if (hero) {
      const blinkUrl = heroAvatarUrl({ ...cfg, eyes: 'closed' }, 14);
      const openUrl = heroAvatarUrl(cfg, 14);
      const blink = () => {
        if (!document.contains(img) || img.className.includes('em-')) return;
        img.src = blinkUrl;
        later(() => document.contains(img) && !img.className.includes('em-') && (img.src = openUrl), 140);
      };
      timers.push(setInterval(blink, 2600));
      later(() => playEmote(img, Math.random() < 0.5 ? 'dance' : 'laugh', { cell: 14, ms: 2000 }), 5200);
    }

    return new Promise((resolve) => {
      let done = false;
      const finish = (playLast) => {
        if (done) return;
        done = true;
        timers.forEach((t) => (clearTimeout(t), clearInterval(t)));
        window.removeEventListener('keydown', onKey, true);
        el.classList.add('out');
        sfx.select();
        setTimeout(() => el.remove(), 550);
        resolve();
        if (playLast && last) setTimeout(() => play(last.id), 350);
      };
      const onKey = (e) => {
        e.preventDefault();
        e.stopPropagation();
        finish(e.key === 'Enter' && !!last && document.activeElement?.dataset.gr === 'play');
      };
      window.addEventListener('keydown', onKey, true);
      pad.on((a) => !done && finish(a === 'a' && !!last));
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-gr]');
        finish(b?.dataset.gr === 'play');
      });
      img.addEventListener('click', (e) => {
        e.stopPropagation();
        if (hero) playEmote(img, 'jump', { cell: 14 });
        sfx.blip(880, 0.05);
      });
      later(() => finish(false), 9000);
      setTimeout(() => $('.gr-btn.play, .gr-btn', el)?.focus({ preventScroll: true }), 1900);
    });
  },
};
