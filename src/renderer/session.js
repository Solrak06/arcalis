// Resumen al cerrar un juego: tiempo de la sesión, experiencia ganada y
// botones rápidos para puntuarlo o cambiar su estado.

const sessionSummary = {
  show(g, seconds) {
    if (!g || seconds < 60 || state.settings.sessionSummary === false) return;
    $('#session-ov')?.remove();
    const p = playerProfile();
    // Experiencia de esta sesión: un punto por minuto (+25 si era su estreno).
    const firstTime = (g.playtime || 0) - seconds <= 0;
    const gained = Math.floor(seconds / 60) + (firstTime ? 25 : 0);
    const before = levelFromXp(Math.max(0, p.xp - gained));
    const levelUp = p.level > before.level;
    const quick = [
      ['playing', 'Sigo jugando'],
      ['beaten', '¡Lo he pasado!'],
      ['completed', '100% completado'],
      ['on_hold', 'Lo dejo en pausa'],
      ['abandoned', 'Abandonado'],
    ];
    const el = h(`<div id="session-ov" class="ses-wrap" style="--gc:${gameColor(g) || 'var(--accent)'}">
      <div class="ses">
        <div class="ses-bg" style="background-image:url('${mediaUrl(g.background || g.cover)}')"></div>
        <div class="ses-in detail" data-id="${g.id}">
          <div class="ses-head">GAME OVER · SESION COMPLETADA</div>
          ${g.logo ? `<img class="ses-logo" src="${mediaUrl(g.logo)}" alt="">` : `<h2>${esc(g.name)}</h2>`}
          <div class="ses-time"><b data-count="${seconds}">00:00</b><small>esta sesión</small></div>
          <div class="ses-stats">
            <div><b>${playedLabel(g)}</b><small>en total</small></div>
            <div><b>${g.playCount || 1}</b><small>${(g.playCount || 1) === 1 ? 'partida' : 'partidas'}</small></div>
            <div><b>+${gained} XP</b><small>${firstTime ? 'incluye estreno' : 'experiencia'}</small></div>
            <div class="ses-coins"><b>+${Math.floor(seconds / 300) + 2 + (firstTime ? 5 : 0)} 🪙</b><small>fichas</small></div>
          </div>
          <div class="ses-xp"><span>NV ${before.level}</span><i><em style="width:${before.pct}%"></em></i><span>NV ${before.level + 1}</span></div>
          ${levelUp ? `<div class="ses-lvup">¡SUBES AL NIVEL ${p.level}! · ${esc(p.rank)}</div>` : ''}
          <div class="ses-achs hidden"></div>
          <div class="ses-q"><small>¿Qué tal ha ido?</small>${ratingHtml(g.userScore)}</div>
          <div class="ses-status">${quick
            .map(([id, label]) => `<button class="${g.status === id ? 'on' : ''}" data-sstatus="${id}" style="--c:${STATUS[id].color}">${label}</button>`)
            .join('')}</div>
          ${g.achTotal ? `<button class="btn ses-ach" data-sach>🏆 ${g.achSource ? 'Ver logros' : 'Marcar logros conseguidos'} <em>${gameAchLabel(g)}</em></button>` : ''}
          <button class="btn play ses-ok" data-sclose>Continuar</button>
        </div>
      </div>
    </div>`);
    document.body.append(el);
    requestAnimationFrame(() => el.classList.add('show'));
    sfx.fanfare();
    this.current = { gameId: g.id, since: Date.now() - seconds * 1000 - 60000 };
    this.fillAchs();

    // Contador del tiempo de la sesión.
    const out = $('[data-count]', el);
    const t0 = performance.now();
    const fmt = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1400);
      out.textContent = fmt(Math.round(seconds * (1 - (1 - k) ** 3)));
      if (k < 1 && document.contains(out)) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    // Barra de experiencia: se llena hasta el valor nuevo (y da la vuelta si sube de nivel).
    const bar = $('.ses-xp em', el);
    setTimeout(() => {
      bar.style.width = levelUp ? '100%' : `${p.pct}%`;
      if (levelUp) {
        setTimeout(() => {
          bar.style.transition = 'none';
          bar.style.width = '0%';
          $$('.ses-xp span', el)[0].textContent = `NV ${p.level}`;
          $$('.ses-xp span', el)[1].textContent = `NV ${p.level + 1}`;
          void bar.offsetWidth;
          bar.style.transition = '';
          bar.style.width = `${p.pct}%`;
          sfx.start8();
          el.classList.add('lvup');
        }, 1100);
      }
    }, 500);

    el.addEventListener('click', async (e) => {
      // Las estrellas las gestiona bindDetailEvents; aquí solo se repintan.
      if (e.target.closest('.star, .rating-clear')) {
        setTimeout(() => {
          const r = $('.ses-q .rating', el);
          if (r) r.outerHTML = ratingHtml(gameById(g.id)?.userScore);
        }, 200);
        return;
      }
      const st = e.target.closest('[data-sstatus]');
      if (st) {
        await patchGame(g.id, { status: st.dataset.sstatus });
        $$('[data-sstatus]', el).forEach((b) => b.classList.toggle('on', b === st));
        sfx.select();
        refresh();
        return;
      }
      if (e.target.closest('[data-sach]')) {
        // A la pestaña «Logros» de la ficha completa del juego.
        this.close();
        state.detailTab = 'achievements';
        if (state.settings.view !== 'details') await setView('details');
        return selectGame(g.id, { scroll: true });
      }
      if (e.target.closest('[data-sclose]') || e.target === el) this.close();
    });
  },

  // Logros que el detector apuntó durante la sesión, con su icono de Steam.
  // Se vuelve a llamar si llega alguno tarde (la última lectura es al cerrar).
  async fillAchs() {
    const box = $('#session-ov .ses-achs');
    const cur = this.current;
    const g = cur && gameById(cur.gameId);
    if (!box || !g?.steamAppId) return;
    const ids = Object.entries(g.achUnlocked || {})
      .filter(([, at]) => new Date(at) >= cur.since)
      .map(([id]) => id);
    if (!ids.length) return;
    let list = achData.get(g.id)?.list;
    if (!list) {
      try {
        const data = await api.achievements(g.id);
        achData.set(g.id, data);
        list = data.list;
      } catch {
        list = [];
      }
    }
    if (!document.contains(box)) return;
    const got = ids.map((id) => list.find((a) => a.id === id)).filter(Boolean);
    if (!got.length) return;
    box.classList.remove('hidden');
    box.innerHTML = `<small>🏆 ${got.length} ${got.length === 1 ? 'LOGRO' : 'LOGROS'} EN ESTA SESION</small>
      <div>${got.slice(0, 10).map((a) => `<img src="${esc(a.icon)}" alt="" data-tip="${esc(a.name)}${a.desc ? ` · ${esc(a.desc)}` : ''}">`).join('')}${got.length > 10 ? `<em>+${got.length - 10}</em>` : ''}</div>`;
  },

  close() {
    this.current = null;
    const el = $('#session-ov');
    if (!el) return;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  },
};
