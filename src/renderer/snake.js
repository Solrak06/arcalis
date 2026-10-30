// Minijuego secreto: la serpiente de neón. Se abre escribiendo «serpiente» (o
// «snake») en el buscador; luego también desde el lanzador (Ctrl+K). Comer
// fichas da fichas de verdad, con un tope diario.

const SNAKE_N = 20;
const SNAKE_DAY_CAP = 40;

const snakeGame = {
  el: null,
  timer: null,

  open() {
    if (this.el) return;
    music.stop();
    this.el = h(`<div class="sn-wrap"><div class="sn">
      <div class="sn-top"><b>SERPIENTE DE NEON</b><span class="sn-score">000</span><span class="sn-hi"></span></div>
      <canvas width="${SNAKE_N * 20}" height="${SNAKE_N * 20}"></canvas>
      <div class="sn-msg"></div>
      <div class="sn-help">FLECHAS / WASD · ESPACIO PAUSA · ESC SALIR</div>
    </div></div>`);
    document.body.append(this.el);
    this.ctx = $('canvas', this.el).getContext('2d');
    this.hue = Number(getComputedStyle(document.documentElement).getPropertyValue('--accent-h')) || 255;
    this._key = (e) => this.onKey(e);
    document.addEventListener('keydown', this._key, true);
    this.el.addEventListener('click', (e) => e.target === this.el && this.close());
    this.reset();
    this.message('PULSA UNA FLECHA PARA EMPEZAR');
    sfx.coin();
  },

  close() {
    if (!this.el) return;
    clearInterval(this.timer);
    document.removeEventListener('keydown', this._key, true);
    this.el.remove();
    this.el = null;
    music.sync();
  },

  reset() {
    clearInterval(this.timer);
    this.snake = [[8, 10], [7, 10], [6, 10]];
    this.dir = [1, 0];
    this.next = [1, 0];
    this.score = 0;
    this.eaten = 0;
    this.speed = 140;
    this.running = false;
    this.over = false;
    this.food = this.spot();
    $('.sn-hi', this.el).textContent = `HI ${String(state.settings.snakeHi || 0).padStart(3, '0')}`;
    this.draw();
  },

  spot() {
    for (;;) {
      const p = [Math.floor(Math.random() * SNAKE_N), Math.floor(Math.random() * SNAKE_N)];
      if (!this.snake.some(([x, y]) => x === p[0] && y === p[1])) return p;
    }
  },

  message(t) {
    const m = $('.sn-msg', this.el);
    m.innerHTML = t;
    m.classList.toggle('hidden', !t);
  },

  start() {
    this.running = true;
    this.message('');
    clearInterval(this.timer);
    this.timer = setInterval(() => this.step(), this.speed);
  },

  step() {
    this.dir = this.next;
    const [hx, hy] = this.snake[0];
    const head = [(hx + this.dir[0] + SNAKE_N) % SNAKE_N, (hy + this.dir[1] + SNAKE_N) % SNAKE_N];
    if (this.snake.some(([x, y], i) => i < this.snake.length - 1 && x === head[0] && y === head[1])) return this.gameOver();
    this.snake.unshift(head);
    if (head[0] === this.food[0] && head[1] === this.food[1]) {
      this.eaten++;
      this.score += 10;
      this.food = this.spot();
      sfx.blip(880 + Math.min(this.eaten, 20) * 30, 0.05);
      // Cada 5 fichas comidas, más rápido.
      if (this.eaten % 5 === 0 && this.speed > 60) {
        this.speed -= 12;
        clearInterval(this.timer);
        this.timer = setInterval(() => this.step(), this.speed);
      }
    } else this.snake.pop();
    $('.sn-score', this.el).textContent = String(this.score).padStart(3, '0');
    this.draw();
  },

  async gameOver() {
    clearInterval(this.timer);
    this.running = false;
    this.over = true;
    sfx.back8();
    const s = state.settings;
    const today = new Date().toDateString();
    const day = s.snakeDay?.date === today ? s.snakeDay : { date: today, coins: 0 };
    const earn = Math.max(0, Math.min(Math.floor(this.eaten / 2), SNAKE_DAY_CAP - day.coins));
    const hi = this.score > (s.snakeHi || 0);
    await saveSettings({ snakeHi: Math.max(this.score, s.snakeHi || 0), snakeDay: { date: today, coins: day.coins + earn }, coinBonus: (s.coinBonus || 0) + earn });
    renderProfileChip();
    if (!this.el) return;
    if (hi) sfx.fanfare();
    this.message(`GAME OVER<br><small>${this.score} PUNTOS${hi ? ' · ¡NUEVO RECORD!' : ''}</small><br><em>+${earn} FICHAS${day.coins + earn >= SNAKE_DAY_CAP ? ' (TOPE DE HOY)' : ''}</em><br><small>ENTER PARA OTRA · ESC PARA SALIR</small>`);
  },

  draw() {
    const c = this.ctx;
    const S = 20;
    c.fillStyle = '#05030d';
    c.fillRect(0, 0, SNAKE_N * S, SNAKE_N * S);
    c.fillStyle = 'rgba(124, 92, 255, 0.08)';
    for (let i = 0; i < SNAKE_N; i++) for (let j = 0; j < SNAKE_N; j++) if ((i + j) % 2) c.fillRect(i * S, j * S, S, S);
    // Ficha
    const [fx, fy] = this.food;
    c.fillStyle = '#b8860b';
    c.fillRect(fx * S + 3, fy * S + 3, 14, 14);
    c.fillStyle = '#ffd84d';
    c.fillRect(fx * S + 4, fy * S + 4, 11, 11);
    c.fillStyle = '#fff6c2';
    c.fillRect(fx * S + 6, fy * S + 6, 3, 3);
    // Serpiente: degradado del acento a magenta.
    this.snake.forEach(([x, y], i) => {
      const k = i / Math.max(1, this.snake.length - 1);
      c.fillStyle = `hsl(${this.hue + k * 60} 90% ${62 - k * 18}%)`;
      c.fillRect(x * S + 1, y * S + 1, S - 2, S - 2);
      if (i === 0) {
        c.fillStyle = '#000';
        const [dx, dy] = this.dir;
        const ex = dx ? [x * S + (dx > 0 ? 13 : 4)] : [x * S + 5, x * S + 12];
        const ey = dy ? [y * S + (dy > 0 ? 13 : 4)] : [y * S + 5, y * S + 12];
        for (const a of ex) for (const b of ey) c.fillRect(a, b, 3, 3);
      }
    });
  },

  onKey(e) {
    const k = e.key.toLowerCase();
    const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    e.preventDefault();
    e.stopPropagation();
    if (k === 'escape') return this.close();
    if (this.over) {
      if (k === 'enter' || k === ' ' || k === 'r') this.reset(), this.message('PULSA UNA FLECHA PARA EMPEZAR');
      return;
    }
    if (k === ' ' && this.running) {
      clearInterval(this.timer);
      this.running = false;
      return this.message('PAUSA');
    }
    const d = dirs[k];
    if (!d) return;
    // No se puede dar media vuelta sobre uno mismo.
    if (d[0] === -this.dir[0] && d[1] === -this.dir[1]) return;
    this.next = d;
    if (!this.running) this.start();
  },
};
