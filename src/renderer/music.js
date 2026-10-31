// Música generada al vuelo con WebAudio (sin archivos). Varias pistas con su
// propio estilo: bajo, acordes, arpegios, melodía con motivos que se repiten
// y batería, sobre progresiones que van cambiando. Suena en el launcher y en
// la sala arcade, y calla sola mientras juegas.

const MUSIC_TRACKS = [
  {
    id: 'neon', name: 'Neón nocturno', style: 'SYNTHWAVE', icon: '🌆', bpm: 100, root: 57, scale: 'minor',
    progs: [[[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], [[0, 3, 7], [5, 8, 12], [-4, 0, 3], [-2, 2, 5]], [[-4, 0, 3], [-2, 2, 5], [0, 3, 7], [0, 3, 7]]],
    bass: 'octave', arp: 'square', pad: 'saw', lead: 'triangle', drums: 'synth', delay: 0.28,
  },
  {
    id: 'calma', name: 'Píxel en calma', style: 'LO-FI', icon: '☕', bpm: 76, root: 60, scale: 'major', swing: 0.2,
    progs: [[[0, 4, 7, 11], [-3, 0, 4, 7], [2, 5, 9, 12], [-5, -1, 2, 5]], [[5, 9, 12, 16], [4, 7, 11, 14], [-3, 0, 4, 7], [2, 5, 9, 12]]],
    bass: 'root', keys: true, lead: 'sine', drums: 'lofi', delay: 0.35, crackle: true,
  },
  {
    id: 'turbo', name: 'Turbo 8 bits', style: 'CHIPTUNE', icon: '🕹️', bpm: 140, root: 60, scale: 'major',
    progs: [[[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], [[5, 9, 12], [7, 11, 14], [4, 7, 11], [9, 12, 16]], [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]],
    bass: 'pulse', arp: 'square', lead: 'square', drums: 'chip', delay: 0.12,
  },
  {
    id: 'orbita', name: 'Órbita lenta', style: 'AMBIENT', icon: '🪐', bpm: 62, root: 50, scale: 'dorian',
    progs: [[[0, 7, 14, 15], [-2, 5, 12, 14], [3, 10, 14, 17], [5, 12, 16, 19]]],
    bass: 'sub', pad: 'soft', bells: true, drums: null, delay: 0.5,
  },
  {
    id: 'boss', name: 'Jefe final', style: 'BATALLA 8 BITS', icon: '⚔️', bpm: 152, root: 52, scale: 'harmonic',
    progs: [[[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-1, 2, 5]], [[5, 8, 12], [3, 7, 10], [-4, 0, 3], [-1, 2, 5]]],
    bass: 'pulse', arp: 'square', lead: 'square', drums: 'chip', delay: 0.1,
  },
  {
    id: 'lluvia', name: 'Lluvia en Neo-Tokio', style: 'SYNTH NOCTURNO', icon: '🌧️', bpm: 86, root: 55, scale: 'minor',
    progs: [[[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -3, 0, 3], [-2, 2, 5, 9]]],
    bass: 'root', pad: 'saw', lead: 'triangle', drums: 'lofi', delay: 0.4, rain: true,
  },
  {
    id: 'fiesta', name: 'Fiesta píxel', style: 'HOUSE 8 BITS', icon: '🪩', bpm: 124, root: 57, scale: 'minor',
    progs: [[[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]]],
    bass: 'octave', arp: 'square', lead: 'square', drums: 'house', delay: 0.2,
  },
  {
    id: 'tienda', name: 'Tienda del pueblo', style: 'RPG', icon: '🛒', bpm: 116, root: 60, scale: 'major',
    progs: [[[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], [[9, 12, 16], [5, 9, 12], [7, 11, 14], [7, 11, 14]]],
    bass: 'root', keys: true, lead: 'bell', drums: 'chip', delay: 0.18,
  },
  {
    id: 'caverna', name: 'Caverna profunda', style: 'MAZMORRA', icon: '🕯️', bpm: 70, root: 45, scale: 'harmonic',
    progs: [[[0, 3, 7], [-1, 2, 5], [0, 3, 7], [-4, 0, 3]]],
    bass: 'sub', pad: 'soft', bells: true, lead: 'vibrato', drums: null, delay: 0.55,
  },
  {
    id: 'carrera', name: 'Carrera turbo', style: 'RACING', icon: '🏎️', bpm: 168, root: 52, scale: 'minor',
    progs: [[[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]]],
    bass: 'pulse', arp: 'square', lead: 'square', drums: 'chip', delay: 0.08,
  },
  {
    id: 'playa', name: 'Playa de 16 bits', style: 'BOSSA', icon: '🏖️', bpm: 104, root: 62, scale: 'major', swing: 0.15,
    progs: [[[0, 4, 7, 11], [2, 5, 9, 12], [-1, 2, 5, 9], [0, 4, 7, 11]], [[-3, 0, 4, 7], [2, 5, 9, 12], [-5, -1, 2, 5], [0, 4, 7, 11]]],
    bass: 'root', keys: true, lead: 'sine', drums: 'lofi', delay: 0.3,
  },
  {
    id: 'mansion', name: 'Mansión de píxeles', style: 'TERROR 8 BITS', icon: '🎃', bpm: 96, root: 52, scale: 'harmonic',
    progs: [[[0, 3, 7], [-4, 0, 3], [-7, -3, 0], [-1, 2, 5]], [[0, 3, 7], [1, 5, 8], [-4, 0, 3], [-1, 2, 5]]],
    bass: 'octave', arp: 'square', organ: true, lead: 'vibrato', drums: 'synth', delay: 0.3,
  },
];
const MUSIC_TRACK = Object.fromEntries(MUSIC_TRACKS.map((t) => [t.id, t]));

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
};

// Ritmos de la melodía (1 = nota). Se elige uno por compás.
const RHYTHMS = [
  [1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
  [0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
];

const music = (() => {
  let ctx = null;
  let master = null;
  let bus = null;
  let delayIn = null;
  let timer = null;
  let step = 0;
  let nextTime = 0;
  let playing = false;
  let noiseBuf = null;
  let melody = [];
  let track = MUSIC_TRACKS[0];
  let sectionsOnTrack = 0;
  let analyzing = false;
  let startedOnce = false;
  let chain = [];
  const listeners = new Set();

  const freq = (m) => 440 * 2 ** ((m - 69) / 12);
  const stepLen = () => 60 / track.bpm / 4;
  const vol = () => 0.7 * ((state.settings.musicVolume ?? 0.6) / 0.6);

  function out(node, send = 0) {
    node.connect(bus);
    if (send) {
      const g = ctx.createGain();
      g.gain.value = send;
      node.connect(g).connect(delayIn);
    }
  }

  function voice(type, f, t, dur, v, { cutoff = 0, slide = 0, attack = 0.005, send = 0, detune = 0, vibrato = 0 } = {}) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    if (vibrato) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 5.5;
      lg.gain.value = f * 0.012 * vibrato;
      lfo.connect(lg).connect(o.frequency);
      lfo.start(t + 0.12);
      lfo.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
    let node = o;
    if (cutoff) {
      const fl = ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = cutoff;
      o.connect(fl);
      node = fl;
    }
    node.connect(g);
    out(g, send);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(t, dur, v, { hp = 0, bp = 0 } = {}) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = bp ? 'bandpass' : 'highpass';
    f.frequency.value = bp || hp;
    if (bp) f.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g);
    out(g);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur);
  }

  function pad(chord, t, dur, kind) {
    const soft = kind === 'soft';
    for (const n of chord) {
      const f = freq(track.root + n);
      for (const d of [-8, 8]) {
        const o = ctx.createOscillator();
        o.type = soft ? 'triangle' : 'sawtooth';
        o.frequency.value = f;
        o.detune.value = d;
        const fl = ctx.createBiquadFilter();
        fl.type = 'lowpass';
        fl.frequency.setValueAtTime(soft ? 500 : 700, t);
        fl.frequency.linearRampToValueAtTime(soft ? 1400 : 1800, t + dur * 0.5);
        fl.frequency.linearRampToValueAtTime(soft ? 600 : 900, t + dur);
        const g = ctx.createGain();
        const v = (soft ? 0.03 : 0.014) / chord.length * 3;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(v, t + Math.min(1.2, dur * 0.3));
        g.gain.setValueAtTime(v, t + dur * 0.75);
        g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
        o.connect(fl).connect(g);
        out(g, soft ? 0.5 : 0.2);
        o.start(t);
        o.stop(t + dur + 0.5);
      }
    }
  }

  // Piano eléctrico: seno con un toque de armónico y caída suave.
  function keys(chord, t, dur) {
    chord.forEach((n, i) => {
      const at = t + i * 0.018;
      voice('sine', freq(track.root + n), at, dur, 0.045, { attack: 0.01, send: 0.25 });
      voice('triangle', freq(track.root + n + 12), at, dur * 0.35, 0.008, { attack: 0.004 });
    });
  }

  function kick(t, v = 0.32) {
    voice('sine', 150, t, 0.22, v, { slide: 0.3 });
  }

  // Melodía: un motivo de dos compases que se repite con el final cambiado.
  function snap(m, scale) {
    const deg = ((m % 12) + 12) % 12;
    let best = scale[0];
    for (const s of scale) if (Math.abs(s - deg) < Math.abs(best - deg)) best = s;
    return m - deg + best;
  }
  function newMelody(prog) {
    const scale = SCALES[track.scale] || SCALES.minor;
    const bars = [];
    let prev = 12 + prog[0][0];
    const makeBar = (chord) => {
      const r = RHYTHMS[Math.floor(Math.random() * RHYTHMS.length)];
      const bar = new Array(16).fill(null);
      for (let i = 0; i < 16; i++) {
        if (!r[i]) continue;
        let m;
        if (i % 4 === 0) {
          // Tiempos fuertes: la nota del acorde más cercana a la anterior.
          const tones = chord.flatMap((c) => [c + 12, c + 24]);
          m = tones.reduce((a, b) => (Math.abs(b - prev) < Math.abs(a - prev) ? b : a));
          if (Math.random() < 0.3) m = tones[Math.floor(Math.random() * tones.length)];
        } else m = snap(prev + (Math.random() < 0.5 ? -2 : 2) * (Math.random() < 0.7 ? 1 : 2), scale);
        m = Math.max(9, Math.min(28, m));
        bar[i] = m;
        prev = m;
      }
      return bar;
    };
    const a = makeBar(prog[0]);
    const b = makeBar(prog[1]);
    bars.push(a, b, a.map((m, i) => (m == null ? null : i < 8 ? m : snap(m + (prog[2][0] - prog[0][0]), scale))), makeBar(prog[3]));
    melody = bars.flat();
  }

  function schedule(t) {
    const tr = track;
    const S = stepLen();
    const i = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const section = Math.floor(step / 64);
    const prog = tr.progs[section % tr.progs.length];
    if (step % 64 === 0) {
      newMelody(prog);
      if (step > 0 && !analyzing) onSection();
    }
    if (track !== tr) return;
    const chord = prog[bar];
    // Swing: las semicorcheas pares se retrasan un poco (lo-fi).
    const at = tr.swing && i % 2 === 1 ? t + S * tr.swing : t;
    const R = tr.root;
    const intro = section === 0;

    // Bajo
    if (tr.bass === 'octave' && i % 2 === 0) voice('square', freq(R - 24 + chord[0] + (i % 4 === 2 ? 12 : 0)), at, S * 1.8, 0.07, { cutoff: 900 });
    if (tr.bass === 'pulse' && i % 2 === 0) voice('square', freq(R - 24 + chord[[0, 0, 2, 1][(i / 2) % 4] % chord.length]), at, S * 1.4, 0.06, { cutoff: 1600 });
    if (tr.bass === 'root' && (i === 0 || i === 10)) voice('sine', freq(R - 24 + chord[0]), at, S * (i ? 5 : 8), 0.16, { attack: 0.02 });
    if (tr.bass === 'sub' && i === 0) voice('sine', freq(R - 24 + chord[0]), at, S * 15, 0.12, { attack: 0.4 });

    // Acordes
    if (tr.pad && i === 0) pad(chord, at, S * 16, tr.pad);
    if (tr.keys && (i === 0 || (i === 6 && bar % 2) || (i === 10 && Math.random() < 0.5))) keys(chord, at, S * 6);
    if (tr.organ && i % 8 === 0) for (const n of chord) voice('square', freq(R + n), at, S * 7, 0.012, { cutoff: 1100, attack: 0.05 });

    // Arpegio
    if (tr.arp) {
      const a = chord[i % chord.length] + 12 * (Math.floor(i / chord.length) % 2);
      voice(tr.arp, freq(R + a), at, S * 0.9, tr.id === 'turbo' ? 0.018 : 0.022, { cutoff: tr.id === 'turbo' ? 4000 : 2600, send: tr.delay * 0.4 });
    }

    // Campanitas (ambient): notas sueltas del acorde muy arriba.
    if (tr.bells && i % 4 === 0 && Math.random() < 0.3) {
      const n = chord[Math.floor(Math.random() * chord.length)] + 24;
      voice('sine', freq(R + n), at, 1.8, 0.035, { attack: 0.01, send: 0.7 });
      voice('sine', freq(R + n) * 2.76, at, 0.5, 0.006, { send: 0.7 });
    }

    // Melodía (entra a partir de la segunda vuelta)
    const m = melody[step % 64];
    if (!intro && tr.lead && m != null) {
      let len = 1;
      while (len < 4 && melody[(step % 64) + len] == null && ((step % 64) + len) % 16) len++;
      const opts = { send: tr.delay, attack: 0.01 };
      if (tr.lead === 'triangle') voice('triangle', freq(R + m), at, S * len * 1.6, 0.06, opts);
      else if (tr.lead === 'square') voice('square', freq(R + m), at, S * len * 0.95, 0.03, { ...opts, cutoff: 3200 });
      else if (tr.lead === 'sine') voice('sine', freq(R + m + 12), at, S * len * 2, 0.04, opts);
      else if (tr.lead === 'vibrato') voice('triangle', freq(R + m), at, S * len * 1.8, 0.07, { ...opts, vibrato: 1 });
      else if (tr.lead === 'bell') {
        voice('sine', freq(R + m + 12), at, S * len * 2.2, 0.05, opts);
        voice('sine', freq(R + m + 12) * 3, at, S * 1.5, 0.008, opts);
      }
    }

    // Batería
    if (tr.drums === 'synth') {
      if (i === 0 || i === 8 || (i === 10 && bar === 3)) kick(at);
      if (i === 4 || i === 12) noise(at, 0.16, 0.12, { hp: 1500 });
      if (i % 2 === 1) noise(at, 0.04, 0.035, { hp: 7000 });
    } else if (tr.drums === 'chip') {
      if (i % 4 === 0) kick(at, 0.26);
      if (i === 4 || i === 12) noise(at, 0.09, 0.1, { hp: 2500 });
      if (i % 2 === 0) noise(at, 0.025, 0.03, { hp: 9000 });
    } else if (tr.drums === 'house') {
      if (i % 4 === 0) kick(at, 0.3);
      if (i === 4 || i === 12) noise(at, 0.12, 0.09, { bp: 1500 });
      if (i % 4 === 2) noise(at, 0.09, 0.05, { hp: 6000 });
      else if (i % 2 === 1) noise(at, 0.025, 0.02, { hp: 9000 });
    } else if (tr.drums === 'lofi' && !intro) {
      if (i === 0 || i === 7 || (i === 10 && bar % 2)) kick(at, 0.22);
      if (i === 4 || i === 12) noise(at, 0.08, 0.07, { bp: 1800 });
      if (i % 2 === 0) noise(at, 0.03, 0.018, { hp: 8000 });
    }
    // Lluvia: un siseo de fondo y alguna gota suelta.
    if (tr.rain) {
      if (i % 2 === 0) noise(t, S * 2.2, 0.012, { hp: 3500 });
      if (Math.random() < 0.18) voice('sine', 1800 + Math.random() * 1600, t + Math.random() * S, 0.04, 0.012, { slide: 0.6 });
    }
    // Chisporroteo de vinilo
    if (tr.crackle && Math.random() < 0.35) noise(t + Math.random() * S, 0.01, 0.012 + Math.random() * 0.02, { hp: 3000 });
  }

  // Cada 4 compases: en modo «todas» cambia de pista de vez en cuando.
  function onSection() {
    sectionsOnTrack++;
    if (mode() === 'auto' && sectionsOnTrack >= 10) {
      const list = autoTracks().filter((t) => t.id !== track.id);
      if (list.length) {
        switchTo(list[Math.floor(Math.random() * list.length)]);
        // tick() suma uno al volver: así la pista nueva empieza en su paso 0.
        step = -1;
      }
    }
  }

  function autoTracks() {
    // La pista de Halloween solo entra en la rotación a final de octubre.
    const d = new Date();
    const spooky = (d.getMonth() === 9 && d.getDate() >= 24) || (d.getMonth() === 10 && d.getDate() <= 2);
    return MUSIC_TRACKS.filter((t) => t.id !== 'mansion' || spooky);
  }

  // Pista que toca según dónde estés.
  function mode() {
    return (arcadeMode.active ? state.settings.arcadeTrack : state.settings.musicTrack) || (arcadeMode.active ? 'turbo' : 'auto');
  }
  function pickTrack() {
    const m = mode();
    if (MUSIC_TRACK[m]) return MUSIC_TRACK[m];
    if (startedOnce && autoTracks().includes(track)) return track;
    const list = autoTracks();
    return list[Math.floor(Math.random() * list.length)];
  }

  function switchTo(t) {
    track = t;
    step = 0;
    sectionsOnTrack = 0;
    nextTime = ctx.currentTime + 0.25;
    emit();
    if (state.settings.musicToast !== false && !document.hidden && !arcadeMode.active && !consoleMode.active) toast(`♪ ${t.icon} ${t.name} · ${t.style}`, 'info', 2600);
  }

  function emit() {
    for (const fn of listeners) fn();
  }

  function tick() {
    while (nextTime < ctx.currentTime + 0.15) {
      schedule(nextTime);
      nextTime += stepLen();
      step++;
    }
  }

  // ¿Debería sonar ahora mismo?
  function wanted() {
    if (document.hidden || document.body.classList.contains('gaming') || Object.keys(state.running || {}).length) return false;
    if (arcadeMode.active) return state.settings.music !== false;
    // En el modo consola con el sonido de los tráileres puesto, la música se aparta.
    if (consoleMode.active && !consoleMode.muted) return false;
    return state.settings.launcherMusic !== false;
  }

  return {
    get playing() {
      return playing;
    },
    get track() {
      return track;
    },
    get audioState() {
      return ctx ? ctx.state : 'none';
    },
    // Por si Windows deja el audio en pausa hasta la primera interacción.
    wake() {
      if (playing && ctx && ctx.state === 'suspended') ctx.resume();
    },
    on(fn) {
      listeners.add(fn);
    },
    start(force) {
      if (playing) return;
      if (!force && !wanted()) return;
      try {
        ctx = ctx || new AudioContext();
        if (!noiseBuf) {
          noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
          const d = noiseBuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        master = ctx.createGain();
        master.gain.value = 0;
        master.gain.linearRampToValueAtTime(vol(), ctx.currentTime + 2.5);
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 4;
        master.connect(comp).connect(ctx.destination);
        bus = ctx.createGain();
        bus.connect(master);
        // Eco: retardo de tres semicorcheas con realimentación.
        delayIn = ctx.createGain();
        const dl = ctx.createDelay(2);
        const fb = ctx.createGain();
        const wet = ctx.createGain();
        const tone = ctx.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 2400;
        track = pickTrack();
        dl.delayTime.value = Math.min(1.5, (60 / track.bpm / 4) * 3);
        fb.gain.value = 0.38;
        wet.gain.value = 0.6;
        delayIn.connect(dl).connect(tone).connect(fb).connect(dl);
        tone.connect(wet).connect(master);
        this._delay = dl;
        chain = [master, comp, bus, delayIn, dl, fb, wet, tone];
        startedOnce = true;
        ctx.resume();
        step = 0;
        sectionsOnTrack = 0;
        nextTime = ctx.currentTime + 0.1;
        playing = true;
        timer = setInterval(tick, 40);
        emit();
      } catch {}
    },
    stop() {
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      const m = master;
      const nodes = chain;
      chain = [];
      try {
        m.gain.cancelScheduledValues(ctx.currentTime);
        m.gain.setValueAtTime(m.gain.value, ctx.currentTime);
        m.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
        setTimeout(() => nodes.forEach((n) => n.disconnect()), 800);
      } catch {}
      emit();
    },
    // Arranca o para según el contexto (launcher, arcade, jugando, oculto).
    sync() {
      if (!wanted()) return this.stop();
      if (playing && MUSIC_TRACK[mode()] && track.id !== mode()) return this.play(mode());
      this.start();
    },
    play(id) {
      const t = MUSIC_TRACK[id];
      if (!t) return;
      if (!playing) {
        this.start(true);
        if (!playing) return;
      }
      if (track.id !== id) {
        if (this._delay) this._delay.delayTime.setValueAtTime(Math.min(1.5, (60 / t.bpm / 4) * 3), ctx.currentTime);
        switchTo(t);
      }
    },
    next() {
      const list = autoTracks();
      const i = list.findIndex((t) => t.id === track.id);
      this.play(list[(i + 1) % list.length].id);
    },
    // Diagnóstico: renderiza una pista sin sonar y mide pico y volumen medio.
    async analyze(id, secs = 30) {
      const saved = { ctx, master, bus, delayIn, track, step, melody, noiseBuf, sectionsOnTrack, nextTime };
      clearInterval(timer);
      analyzing = true;
      try {
        ctx = new OfflineAudioContext(1, 44100 * secs, 44100);
        noiseBuf = ctx.createBuffer(1, 44100, 44100);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        master = ctx.createGain();
        master.gain.value = 0.5;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 4;
        master.connect(comp).connect(ctx.destination);
        bus = ctx.createGain();
        bus.connect(master);
        delayIn = ctx.createGain();
        const dl = ctx.createDelay(2);
        const fb = ctx.createGain();
        const tone = ctx.createBiquadFilter();
        tone.frequency.value = 2400;
        track = MUSIC_TRACK[id];
        dl.delayTime.value = Math.min(1.5, (60 / track.bpm / 4) * 3);
        fb.gain.value = 0.38;
        delayIn.connect(dl).connect(tone).connect(fb).connect(dl);
        tone.connect(master);
        step = 0;
        for (let t = 0.05; t < secs - 1; t += stepLen(), step++) schedule(t);
        const buf = await ctx.startRendering();
        const x = buf.getChannelData(0);
        let peak = 0;
        let sum = 0;
        for (let i = 0; i < x.length; i++) {
          const a = Math.abs(x[i]);
          if (a > peak) peak = a;
          sum += x[i] * x[i];
        }
        return { id, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / x.length).toFixed(4) };
      } finally {
        ({ ctx, master, bus, delayIn, track, step, melody, noiseBuf, sectionsOnTrack, nextTime } = saved);
        analyzing = false;
        if (playing) {
          nextTime = Math.max(nextTime, ctx.currentTime + 0.05);
          timer = setInterval(tick, 40);
        }
      }
    },
    setVolume(v) {
      if (playing && master) master.gain.setTargetAtTime(0.7 * (v / 0.6), ctx.currentTime, 0.1);
    },
    // Botón de música: en la sala arcade cambia su ajuste; fuera, el del launcher.
    toggle() {
      const key = arcadeMode.active ? 'music' : 'launcherMusic';
      if (playing) {
        this.stop();
        state.settings[key] = false;
        saveSettings({ [key]: false });
      } else {
        state.settings[key] = true;
        saveSettings({ [key]: true });
        this.start(true);
      }
      return playing;
    },
  };
})();

// La música se pausa si la ventana se oculta (p. ej. al lanzar un juego) y
// vuelve sola al regresar.
document.addEventListener('visibilitychange', () => music.sync());
for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => music.wake(), true);

// Mini reproductor de la barra superior: ecualizador animado y menú de pistas.
const musicChip = {
  pop: null,
  render() {
    const el = $('#music-chip');
    if (!el) return;
    const t = music.track;
    el.classList.toggle('on', music.playing);
    el.classList.toggle('hidden', state.settings.musicChip === false);
    el.title = music.playing ? `Sonando: ${t.name} (${t.style}) · clic para elegir` : 'Música apagada · clic para encenderla';
    if (this.pop) this.renderPop();
  },
  toggle() {
    if (this.pop) return this.close();
    this.pop = h('<div class="music-pop deco"></div>');
    document.body.append(this.pop);
    const r = $('#music-chip').getBoundingClientRect();
    this.pop.style.top = `${r.bottom + 8}px`;
    this.pop.style.left = `${Math.max(8, Math.min(innerWidth - 300, r.left + r.width / 2 - 145))}px`;
    this.renderPop();
    this.pop.addEventListener('click', (e) => this.onClick(e));
    this.pop.addEventListener('input', (e) => {
      if (e.target.type !== 'range') return;
      state.settings.musicVolume = +e.target.value;
      music.setVolume(+e.target.value);
    });
    this.pop.addEventListener('change', (e) => e.target.type === 'range' && saveSettings({ musicVolume: +e.target.value }));
    this._out = (e) => {
      if (!e.target.closest('.music-pop, #music-chip')) this.close();
    };
    setTimeout(() => document.addEventListener('pointerdown', this._out), 0);
    sfx.blip(880, 0.04);
  },
  close() {
    this.pop?.remove();
    this.pop = null;
    document.removeEventListener('pointerdown', this._out);
  },
  renderPop() {
    const cur = state.settings.musicTrack || 'auto';
    const t = music.track;
    this.pop.innerHTML = `<div class="mp-now"><div class="mp-eq ${music.playing ? 'on' : ''}"><i></i><i></i><i></i><i></i><i></i></div>
        <div><small>${music.playing ? 'SONANDO' : 'EN PAUSA'}</small><b>${t.icon} ${esc(t.name)}</b><span>${t.style} · ${t.bpm} BPM</span></div></div>
      <div class="mp-ctl"><button data-mp="toggle" class="mp-play">${music.playing ? '❚❚' : '▶'}</button><button data-mp="next" title="Siguiente pista">⏭</button>
        <input type="range" min="0" max="1" step="0.05" value="${state.settings.musicVolume ?? 0.6}" title="Volumen"></div>
      <div class="mp-list">
        <button data-mp-track="auto" class="${cur === 'auto' ? 'on' : ''}"><span>🔀</span><b>Todas</b><small>VAN CAMBIANDO</small></button>
        ${MUSIC_TRACKS.map((x) => `<button data-mp-track="${x.id}" class="${cur === x.id ? 'on' : ''}"><span>${x.icon}</span><b>${esc(x.name)}</b><small>${x.style}</small></button>`).join('')}
      </div>`;
  },
  async onClick(e) {
    const b = e.target.closest('[data-mp], [data-mp-track]');
    if (!b) return;
    if (b.dataset.mp === 'toggle') music.toggle();
    else if (b.dataset.mp === 'next') {
      music.next();
      markDay('music');
    } else {
      markDay('music');
      const id = b.dataset.mpTrack;
      await saveSettings({ musicTrack: id, launcherMusic: true });
      if (id === 'auto') music.start(true);
      else music.play(id);
    }
    sfx.blip(990, 0.03);
    this.render();
  },
};
music.on(() => musicChip.render());
