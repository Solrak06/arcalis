// Utilidades compartidas (formato, DOM, saneado de HTML).

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// Errores de red de Chromium («net::ERR_...») en palabras.
function friendlyError(err) {
  const msg = String(err?.message || err || '');
  if (/net::ERR_(INTERNET_DISCONNECTED|NAME_NOT_RESOLVED|PROXY|CONNECTION|ADDRESS_UNREACHABLE|NETWORK|TIMED_OUT)/.test(msg) || /offline|Failed to fetch/i.test(msg)) {
    return 'No hay conexión a internet (o Steam no responde). Reinténtalo cuando vuelva.';
  }
  return msg.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
}

// Mayúsculas para la fuente pixel, que no trae vocales mayúsculas con tilde.
function pixelUpper(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}

// Tiempo jugado de un juego: distingue «nunca abierto» de «abierto pocos segundos».
function playedLabel(g, suffix = '') {
  if (g.playtime) return `${fmtTime(g.playtime)}${suffix}`;
  return g.playCount || g.lastPlayed ? 'Menos de 1 min' : 'Sin estrenar';
}

function fmtTime(seconds, { short = false } = {}) {
  seconds = Math.round(seconds || 0);
  if (seconds < 60) return seconds ? `${seconds} s` : short ? '—' : 'Sin jugar';
  const hrs = Math.floor(seconds / 3600);
  const min = Math.floor((seconds % 3600) / 60);
  if (hrs === 0) return `${min} min`;
  if (short || hrs >= 100) return `${hrs} h`;
  return min ? `${hrs} h ${min} min` : `${hrs} h`;
}

function fmtHours(seconds) {
  // Por debajo de una hora, «0 h» no dice nada: mejor los minutos.
  if (seconds > 0 && seconds < 3600) return fmtTime(seconds);
  const hrs = (seconds || 0) / 3600;
  return hrs >= 10 ? `${Math.round(hrs).toLocaleString('es-ES')} h` : `${hrs.toLocaleString('es-ES', { maximumFractionDigits: 1 })} h`;
}

function fmtRelative(iso) {
  if (!iso) return 'Nunca';
  const d = new Date(iso);
  const diff = (Date.now() - d) / 1000;
  if (diff < 60) return 'Ahora mismo';
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.floor((today - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  if (days <= 0) return `Hoy, ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  if (days < 30) return `Hace ${Math.floor(days / 7)} sem.`;
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtSize(bytes) {
  if (!bytes) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (bytes >= 1024 && i < u.length - 1) {
    bytes /= 1024;
    i++;
  }
  return `${bytes.toLocaleString('es-ES', { maximumFractionDigits: i >= 3 ? 1 : 0 })} ${u[i]}`;
}

function debounce(fn, ms) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

function hashHue(str) {
  let x = 0;
  for (const c of str) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return x % 360;
}

// Limpia el HTML de las descripciones (Playnite / Steam) antes de insertarlo.
function sanitizeHtml(html) {
  if (!html) return '';
  if (!/[<>]/.test(html)) return esc(html).replace(/\n/g, '<br>');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const allowed = new Set(['P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'A', 'IMG', 'SPAN', 'DIV', 'BLOCKQUOTE', 'HR', 'SMALL', 'SUB', 'SUP', 'TABLE', 'TR', 'TD', 'TH', 'TBODY', 'THEAD', 'VIDEO', 'SOURCE']);
  const walk = (node) => {
    for (const child of [...node.children]) {
      if (!allowed.has(child.tagName)) {
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON'].includes(child.tagName)) child.remove();
        else child.replaceWith(...child.childNodes);
        continue;
      }
      for (const attr of [...child.attributes]) {
        const n = attr.name.toLowerCase();
        const ok = (n === 'href' && /^https?:/i.test(attr.value)) || (n === 'src' && /^https?:/i.test(attr.value)) || n === 'poster' || n === 'autoplay' || n === 'loop' || n === 'muted';
        if (!ok) child.removeAttribute(attr.name);
      }
      if (child.tagName === 'IMG') child.setAttribute('loading', 'lazy');
      if (child.tagName === 'VIDEO') {
        child.setAttribute('muted', '');
        child.setAttribute('loop', '');
        child.setAttribute('autoplay', '');
        child.muted = true;
      }
      walk(child);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

function plainText(html) {
  const d = document.createElement('div');
  d.innerHTML = sanitizeHtml(html);
  return d.textContent.replace(/\s+/g, ' ').trim();
}
