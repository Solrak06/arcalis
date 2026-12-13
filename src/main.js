const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net, Tray, Menu, nativeImage, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = require('fs/promises');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const { pathToFileURL } = require('url');

// ---------------------------------------------------------------------------
// Rutas y almacenamiento
// ---------------------------------------------------------------------------
// Modo de prueba: ventana fuera de pantalla + carpeta de datos aparte.
const TEST_FILE = process.env.ARCALIS_TEST;
if (process.env.ARCALIS_USERDATA) app.setPath('userData', process.env.ARCALIS_USERDATA);
// Antes se llamaba Arcadia: la primera vez se copian los datos de la carpeta
// antigua (biblioteca, portadas, tiempos, logros y personaje). Esa carpeta no se borra.
if (!process.env.ARCALIS_USERDATA) {
  const oldData = path.join(app.getPath('appData'), 'Arcadia', 'data');
  const newData = path.join(app.getPath('userData'), 'data');
  try {
    if (!fs.existsSync(newData) && fs.existsSync(oldData)) fs.cpSync(oldData, newData, { recursive: true });
  } catch {}
}
const DATA_DIR = path.join(app.getPath('userData'), 'data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const DB_FILE = path.join(DATA_DIR, 'library.json');
const BACKUP_FILE = path.join(DATA_DIR, 'library.backup.json');

protocol.registerSchemesAsPrivileged([
  { scheme: 'media', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

const DEFAULT_SETTINGS = {
  accent: '#7c5cff',
  view: 'showcase',
  sort: 'name',
  sortDir: 'asc',
  groupBy: 'none',
  cardSize: 180,
  showHidden: false,
  ambient: true,
  minimizeOnLaunch: true,
  showTitles: true,
  sidebarCollapsed: {},
  libraryFolders: [],
  startInConsole: false,
  bigScreen: 'arcade',
  fullscreen: true,
  avatarMode: 'hero',
  decoPattern: 'soft',
  decoSet: 'all',
  decoColor: 'accent',
  decoSize: 'm',
  retroTheme: true,
  music: true,
  launcherMusic: true,
  musicTrack: 'auto',
  arcadeTrack: 'turbo',
  musicToast: true,
  musicChip: true,
  bootIntro: true,
  sessionSummary: true,
  achNotify: true,
  autoScan: true,
  theme: 'neon',
  font: 'pixel',
  crt: 'soft',
  pixelCursor: true,
  stars: true,
  uiScale: 1,
  tintImages: true,
  soundStyle: 'retro',
  sfxVolume: 0.7,
  musicVolume: 0.6,
  uiSounds: false,
  playerName: 'PLAYER 1',
  avatarSeed: 'arcadia',
  startPage: 'home',
  toastStyle: 'rpg',
  attractDelay: 90,
  cabinetStyle: 'dynamic',
  achievements: {},
  trailers: true,
  sounds: true,
  autoMetadata: true,
  // Modo no molestar: Arcalis a pantalla completa sin salir nunca al escritorio.
  focusMode: false,
  // Temporizadores: aviso al acabar, cuenta atrás automática al jugar y descansos.
  timerAction: 'notify',
  autoTimer: 0,
  breakEvery: 0,
  timerWarn: true,
  greeting: true,
  perfMode: 'auto',
};

// Rendimiento: rasterizado por GPU y copia directa de texturas. Chromium ya
// deja de pintar la ventana cuando un juego la tapa por completo.
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-features', 'CanvasOopRasterization');

// Sube este número cuando se añadan campos nuevos a los metadatos para que
// la biblioteca se vuelva a enriquecer sola en segundo plano.
const META_VERSION = 2;

let db = { version: 1, games: [], sessions: [], rankGames: [], settings: { ...DEFAULT_SETTINGS } };
let saveTimer = null;
let win = null;
let tray = null;

function uid() {
  return crypto.randomUUID();
}

function loadDb() {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  for (const file of [DB_FILE, BACKUP_FILE]) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      db = { ...db, ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) } };
      // Títulos limpios: sin espacios dobles ni sobrantes («Kingdom Rush  - Tower Defense»).
      for (const g of db.games) if (typeof g.name === 'string') g.name = g.name.replace(/\s+/g, ' ').trim();
      return;
    } catch {
      // Prueba con la copia de seguridad si el principal no existe o está dañado.
    }
  }
}

function saveDbNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  const json = JSON.stringify(db);
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, json);
  if (fs.existsSync(DB_FILE)) fs.copyFileSync(DB_FILE, BACKUP_FILE);
  fs.renameSync(tmp, DB_FILE);
}

function saveDb() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveDbNow, 400);
}

function broadcast(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function newGame(fields) {
  return {
    id: uid(),
    name: 'Juego sin nombre',
    sortName: '',
    description: '',
    cover: null,
    background: null,
    icon: null,
    logo: null,
    screenshots: [],
    trailer: null,
    reviewDesc: '',
    installDir: '',
    exePath: '',
    args: '',
    workDir: '',
    launchUrl: '',
    isInstalled: true,
    favorite: false,
    hidden: false,
    playtime: 0,
    playCount: 0,
    lastPlayed: null,
    added: new Date().toISOString(),
    releaseDate: '',
    userScore: null,
    communityScore: null,
    criticScore: null,
    status: 'not_played',
    genres: [],
    developers: [],
    publishers: [],
    platforms: ['PC (Windows)'],
    series: [],
    features: [],
    tags: [],
    categories: [],
    source: 'Manual',
    links: [],
    notes: '',
    installSize: 0,
    ...fields,
  };
}

// ---------------------------------------------------------------------------
// Imágenes
// ---------------------------------------------------------------------------
async function storeImageFromFile(gameId, kind, srcPath) {
  if (!srcPath || !fs.existsSync(srcPath)) return null;
  const ext = path.extname(srcPath).toLowerCase() || '.jpg';
  const dir = path.join(MEDIA_DIR, gameId);
  await fsp.mkdir(dir, { recursive: true });
  const name = `${kind}-${Date.now().toString(36)}${ext}`;
  await fsp.copyFile(srcPath, path.join(dir, name));
  return `${gameId}/${name}`;
}

async function storeImageFromUrl(gameId, kind, url) {
  const res = await net.fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get('content-type') || '';
  if (!type.startsWith('image/')) throw new Error('La URL no es una imagen');
  const ext = type.includes('png') ? '.png' : type.includes('webp') ? '.webp' : type.includes('icon') ? '.ico' : '.jpg';
  const buf = Buffer.from(await res.arrayBuffer());
  const dir = path.join(MEDIA_DIR, gameId);
  await fsp.mkdir(dir, { recursive: true });
  const name = `${kind}-${Date.now().toString(36)}${ext}`;
  await fsp.writeFile(path.join(dir, name), buf);
  return `${gameId}/${name}`;
}

async function removeImage(rel) {
  if (!rel) return;
  try {
    await fsp.unlink(path.join(MEDIA_DIR, rel));
  } catch {}
}

async function extractExeIcon(gameId, exePath) {
  try {
    if (!exePath || !fs.existsSync(exePath)) return null;
    const img = await app.getFileIcon(exePath, { size: 'large' });
    if (img.isEmpty()) return null;
    const dir = path.join(MEDIA_DIR, gameId);
    await fsp.mkdir(dir, { recursive: true });
    const name = `icon-${Date.now().toString(36)}.png`;
    await fsp.writeFile(path.join(dir, name), img.toPNG());
    return `${gameId}/${name}`;
  } catch {
    return null;
  }
}

// Icono oficial de Steam (el de la comunidad, 32 px).
async function steamIcon(game) {
  if (!game.steamAppId) return null;
  try {
    const res = await net.fetch(`https://api.steampowered.com/ICommunityService/GetApps/v1/?appids%5B0%5D=${game.steamAppId}`);
    const hash = (await res.json()).response?.apps?.[0]?.icon;
    if (!hash) return null;
    const img = await net.fetch(`https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/${game.steamAppId}/${hash}.jpg`);
    if (!img.ok) return null;
    const dir = path.join(MEDIA_DIR, game.id);
    await fsp.mkdir(dir, { recursive: true });
    const name = `icon-steam-${hash.slice(0, 8)}.jpg`;
    await fsp.writeFile(path.join(dir, name), Buffer.from(await img.arrayBuffer()));
    return `${game.id}/${name}`;
  } catch {
    return null;
  }
}

// Los ejecutables sin icono propio dan el genérico de Windows: el mismo PNG
// en juegos distintos. Esos se cambian por el icono de Steam.
async function repairGenericIcons() {
  const known = new Set(db.settings.genericIconHashes || []);
  const groups = new Map();
  for (const g of db.games) {
    if (!g.icon || g.iconFromSteam) continue;
    try {
      const h = crypto.createHash('md5').update(await fsp.readFile(path.join(MEDIA_DIR, g.icon))).digest('hex');
      if (!groups.has(h)) groups.set(h, []);
      groups.get(h).push(g);
    } catch {}
  }
  let fixed = 0;
  for (const [h, list] of groups) {
    if (list.length < 2 && !known.has(h)) continue;
    known.add(h);
    for (const g of list) {
      const rel = await steamIcon(g);
      if (!rel) continue;
      g.icon = rel;
      g.iconFromSteam = true;
      fixed++;
      broadcast('game:updated', g);
    }
  }
  db.settings.genericIconHashes = [...known];
  if (fixed) saveDb();
  return fixed;
}

// ---------------------------------------------------------------------------
// Lanzamiento y seguimiento del tiempo de juego
// ---------------------------------------------------------------------------
// gameId -> { start, watcher, child, seen, misses, dir }
const running = new Map();

// Cuenta los procesos cuyo ejecutable está dentro de la carpeta del juego.
// QueryFullProcessImageName es ~5 veces más barato que Get-Process + Path y
// también ve procesos elevados; si no se puede compilar, se usa Get-Process.
const WATCH_SCRIPT = `
param([string]$Dir)
$Dir = $Dir.TrimEnd('\\') + '\\'
$fast = $false
try {
  Add-Type -ErrorAction Stop -TypeDefinition @'
using System; using System.Diagnostics; using System.Runtime.InteropServices; using System.Text;
public static class ArcalisProc {
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(int access, bool inherit, int pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int flags, StringBuilder name, ref int size);
  public static int Count(string dir) {
    int c = 0; var sb = new StringBuilder(1024);
    foreach (var p in Process.GetProcesses()) {
      IntPtr h = OpenProcess(0x1000, false, p.Id);
      if (h == IntPtr.Zero) continue;
      int n = sb.Capacity; sb.Clear();
      if (QueryFullProcessImageName(h, 0, sb, ref n) && sb.ToString().StartsWith(dir, StringComparison.OrdinalIgnoreCase)) c++;
      CloseHandle(h);
      p.Dispose();
    }
    return c;
  }
}
'@
  $fast = $true
} catch {}
while ($true) {
  $n = 0
  try {
    if ($fast) { $n = [ArcalisProc]::Count($Dir) }
    else { $n = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($Dir, [StringComparison]::OrdinalIgnoreCase) }).Count }
  } catch {}
  [Console]::Out.WriteLine($n)
  [Console]::Out.Flush()
  Start-Sleep -Seconds 3
}
`;

function trackingDir(game) {
  if (game.installDir && fs.existsSync(game.installDir)) return path.resolve(game.installDir);
  if (game.exePath) return path.dirname(path.resolve(resolveVars(game.exePath, game)));
  return '';
}

function resolveVars(str, game) {
  return (str || '').replace(/\{InstallDir\}/gi, game.installDir || '');
}

function runningSnapshot() {
  const out = {};
  for (const [id, r] of running) out[id] = { start: r.start };
  return out;
}

function endSession(gameId) {
  const r = running.get(gameId);
  if (!r) return;
  running.delete(gameId);
  try {
    r.watcher && r.watcher.kill();
  } catch {}
  const end = Date.now();
  const seconds = Math.max(0, Math.round((end - r.start) / 1000));
  const game = db.games.find((g) => g.id === gameId);
  // ¿Se cerró al momento sin que llegara a verse el juego? Posible fallo al
  // arrancar. Si es seguro que falló (error o código de salida), no cuenta como sesión.
  const quick = seconds < 30 && !r.seen && !r.stoppedByUser;
  const code = r.exitCode == null ? null : r.exitCode >>> 0;
  const failed = quick && (!!r.spawnError || (code != null && code !== 0));
  if (game && seconds >= 5 && !failed) {
    game.playtime = (game.playtime || 0) + seconds;
    game.lastPlayed = new Date(end).toISOString();
    db.sessions.push({ gameId, start: new Date(r.start).toISOString(), end: new Date(end).toISOString(), seconds });
    saveDb();
  }
  broadcast('game:stopped', { gameId, seconds: failed ? 0 : seconds, game });
  if (failed || (quick && r.exe && r.childExited)) broadcast('game:failed', { gameId, strong: failed, code, error: r.spawnError || null, seconds });
  // La cuenta atrás automática de este juego ya no tiene sentido.
  if (activeTimer && activeTimer.auto && activeTimer.gameId === gameId) clearTimer();
  // Por si el vigilante se perdió algún cambio mientras jugabas.
  setTimeout(() => {
    watchEmuAchievements();
    syncEmuAchievements().catch(() => {});
  }, 1500);
  // Hueco tras jugar: buen momento para seguir con el análisis semanal.
  setTimeout(() => autoScanTick().catch(() => {}), 180_000);
  broadcast('running', runningSnapshot());
  updateTray();
  if (win && !win.isDestroyed() && running.size === 0) {
    // En el modo no molestar se vuelve siempre al launcher, nunca al escritorio.
    if (db.settings.focusMode) setTimeout(() => running.size === 0 && bringToFront(), 600);
    else if (db.settings.minimizeOnLaunch && win.isMinimized()) win.restore();
  }
}

function startWatcher(gameId, dir) {
  const r = running.get(gameId);
  if (!r || !dir) return;
  const scriptFile = path.join(DATA_DIR, 'watch.ps1');
  fs.writeFileSync(scriptFile, WATCH_SCRIPT);
  const ps = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptFile, '-Dir', dir], {
    windowsHide: true,
  });
  r.watcher = ps;
  let buf = '';
  ps.stdout.on('data', (chunk) => {
    buf += chunk.toString();
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      const n = parseInt(line, 10);
      if (Number.isNaN(n)) continue;
      const cur = running.get(gameId);
      if (!cur) return;
      if (n > 0) {
        cur.seen = true;
        cur.misses = 0;
      } else if (cur.seen) {
        // Dos lecturas seguidas sin proceso = el juego se ha cerrado.
        cur.misses++;
        if (cur.misses >= 2) endSession(gameId);
      } else if (cur.childExitAt && Date.now() - cur.childExitAt > 15_000) {
        // El ejecutable lanzado terminó y no queda nada abierto en la carpeta.
        endSession(gameId);
      } else if (cur.childExited && !cur.childExitAt && Date.now() - cur.start > 180_000) {
        // Lanzado por URL y nunca se detectó un proceso dentro de la carpeta.
        endSession(gameId);
      }
    }
  });
  ps.on('exit', () => {
    const cur = running.get(gameId);
    if (cur && cur.watcher === ps) cur.watcher = null;
  });
}

// Lanza un ejecutable pidiendo permisos de administrador (aviso de Windows).
function spawnElevated(exe, args, cwd) {
  const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
  const argList = args.length ? ` -ArgumentList ${args.map((a) => q(/\s/.test(a) ? `"${a}"` : a)).join(',')}` : '';
  const cmd = `Start-Process -FilePath ${q(exe)} -WorkingDirectory ${q(cwd)} -Verb RunAs${argList}`;
  const ps = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd], { windowsHide: true, stdio: 'ignore' });
  return ps;
}

async function launchGame(gameId, opts = {}) {
  const game = db.games.find((g) => g.id === gameId);
  if (!game) throw new Error('Juego no encontrado');
  if (running.has(gameId)) return { already: true };
  focusAway(8000);
  // El análisis semanal se aparta para no restar rendimiento al juego.
  if (scanAuto) {
    scanCancelled = true;
    try {
      scanChild?.kill();
    } catch {}
  }

  const exe = resolveVars(game.exePath, game);
  const url = game.launchUrl;
  const r = { start: Date.now(), watcher: null, seen: false, misses: 0, childExited: false, exe: !!exe, exitCode: null, spawnError: null, breaks: 0 };

  if (exe && !fs.existsSync(exe)) {
    const moved = relocateExe(exe, relocationRoots());
    if (!moved) throw new Error(`No se encuentra el ejecutable:\n${exe}\n\nEdita el juego (F2) para indicar dónde está ahora.`);
    Object.assign(game, { exePath: moved, installDir: path.dirname(moved), workDir: '', isInstalled: true });
    saveDb();
    return launchGame(gameId);
  }
  if (exe) {
    const cwd = resolveVars(game.workDir, game) || path.dirname(exe);
    const args = (game.args || '').match(/(?:[^\s"]+|"[^"]*")+/g)?.map((a) => a.replace(/^"|"$/g, '')) || [];
    if (!fs.existsSync(cwd)) throw new Error(`La carpeta de trabajo de ${game.name} no existe:\n${cwd}`);
    const admin = opts.admin || game.runAsAdmin;
    const child = admin ? spawnElevated(exe, args, cwd) : spawn(exe, args, { cwd, detached: true, stdio: 'ignore' });
    if (admin) r.childExited = true; // PowerShell solo hace de lanzadera.
    child.on('error', (err) => {
      const cur = running.get(gameId);
      // Juegos que piden administrador: Windows no deja lanzarlos directamente.
      if (!admin && ['EACCES', 'EPERM', 'UNKNOWN'].includes(err.code) && cur) {
        running.delete(gameId);
        game.runAsAdmin = true;
        saveDb();
        broadcast('toast', { type: 'info', text: `${game.name} pide permisos de administrador. Acepta el aviso de Windows y arrancará.` });
        launchGame(gameId, { admin: true }).catch(() => {});
        return;
      }
      if (cur) {
        cur.spawnError = `${err.code || ''} ${err.message}`.trim();
        endSession(gameId);
      } else {
        broadcast('game:failed', { gameId, strong: true, error: err.message });
      }
    });
    if (admin) return finishLaunch(game, r);
    child.on('exit', (code) => {
      const cur = running.get(gameId);
      if (cur) {
        cur.exitCode = code;
        cur.childExited = true;
        cur.childExitAt = Date.now();
        // Sin carpeta que vigilar: la sesión termina cuando lo hace el proceso.
        if (!cur.watcher) endSession(gameId);
      }
    });
    child.unref();
  } else if (url) {
    await shell.openExternal(url);
    r.childExited = true;
  } else {
    throw new Error('Este juego no tiene ejecutable ni URL de lanzamiento. Edítalo para configurarlo.');
  }
  return finishLaunch(game, r);
}

function finishLaunch(game, r) {
  const gameId = game.id;
  game.playCount = (game.playCount || 0) + 1;
  game.lastPlayed = new Date().toISOString();
  if (game.status === 'not_played' || game.status === 'plan_to_play') game.status = 'playing';
  saveDb();

  running.set(gameId, r);
  startWatcher(gameId, trackingDir(game));
  broadcast('running', runningSnapshot());
  broadcast('game:updated', game);
  updateTray();
  // Cuenta atrás automática al empezar a jugar (si no hay otra en marcha).
  const auto = +db.settings.autoTimer || 0;
  if (auto > 0 && !activeTimer) startTimer({ minutes: auto, label: game.name, auto: true, gameId });
  // Se espera un poco para que se vea la pantalla de arranque. En el modo no
  // molestar Arcalis nunca se minimiza: el juego se abre encima y, al cerrarlo,
  // vuelves directamente al launcher.
  if (db.settings.minimizeOnLaunch && !db.settings.focusMode && win) setTimeout(() => win && !win.isDestroyed() && running.has(gameId) && win.minimize(), 2800);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Temporizadores
// ---------------------------------------------------------------------------
// Uno a la vez: manual (desde Ajustes) o automático al lanzar un juego. Vive
// en el proceso principal para que suene aunque Arcalis esté tapada por el juego.
let activeTimer = null;

function timerSnapshot() {
  if (!activeTimer) return null;
  const { label, end, minutes, auto, gameId, start } = activeTimer;
  return { label, end, minutes, auto, gameId, start };
}

function notify(title, body) {
  try {
    if (Notification.isSupported()) new Notification({ title, body, icon: path.join(__dirname, 'renderer', 'icon.png'), urgency: 'critical' }).show();
  } catch {}
}

function clearTimer() {
  if (!activeTimer) return;
  clearTimeout(activeTimer.t1);
  clearTimeout(activeTimer.t2);
  activeTimer = null;
  db.settings.activeTimer = null;
  saveDb();
  broadcast('timer', null);
}

function scheduleTimer() {
  const t = activeTimer;
  const left = t.end - Date.now();
  // Aviso previo: 5 minutos antes (o 1 si el temporizador es corto).
  const warnAt = t.minutes >= 15 ? 5 : t.minutes >= 4 ? 1 : 0;
  if (warnAt && db.settings.timerWarn !== false && left > warnAt * 60000) {
    t.t1 = setTimeout(() => {
      notify(`⏳ Quedan ${warnAt} min`, `${t.label ? `${t.label}: ` : ''}ve buscando un punto de guardado.`);
      broadcast('timer:warn', { minutes: warnAt, label: t.label });
    }, left - warnAt * 60000);
  }
  t.t2 = setTimeout(() => timerDone(), Math.max(0, left));
}

function startTimer({ minutes, label = '', auto = false, gameId = null }) {
  minutes = Math.max(1, Math.min(24 * 60, Math.round(+minutes || 0)));
  if (activeTimer) {
    clearTimeout(activeTimer.t1);
    clearTimeout(activeTimer.t2);
  }
  activeTimer = { label: String(label || '').slice(0, 60), minutes, auto, gameId, start: Date.now(), end: Date.now() + minutes * 60000 };
  db.settings.activeTimer = timerSnapshot();
  saveDb();
  scheduleTimer();
  broadcast('timer', timerSnapshot());
  return timerSnapshot();
}

function timerDone() {
  const t = activeTimer;
  if (!t) return;
  activeTimer = null;
  db.settings.activeTimer = null;
  saveDb();
  const game = t.gameId ? db.games.find((g) => g.id === t.gameId) : null;
  notify('⏰ ¡Se acabó el tiempo!', `${t.label || 'Tu temporizador'} · ${t.minutes} min. Guarda la partida y descansa un poco.`);
  broadcast('timer', null);
  broadcast('timer:done', { label: t.label, minutes: t.minutes, gameName: game?.name || null, playing: running.size > 0 });
  // Traer Arcalis delante (en el modo no molestar, siempre).
  if (db.settings.timerAction === 'front' || db.settings.focusMode) bringToFront();
  else if (win && !win.isDestroyed()) win.flashFrame(true);
}

// Recuperar un temporizador que seguía en marcha al cerrar Arcalis.
function restoreTimer() {
  const saved = db.settings.activeTimer;
  if (!saved || !saved.end) return;
  if (saved.end <= Date.now() || saved.auto) {
    db.settings.activeTimer = null;
    return;
  }
  activeTimer = { ...saved };
  scheduleTimer();
}

// Recordatorio de descanso: cada N minutos seguidos de juego.
setInterval(() => {
  const every = +db.settings.breakEvery || 0;
  if (!every) return;
  for (const [id, r] of running) {
    const n = Math.floor((Date.now() - r.start) / (every * 60000));
    if (n > r.breaks) {
      r.breaks = n;
      const g = db.games.find((x) => x.id === id);
      const mins = n * every;
      notify('🧘 Toca descansar', `Llevas ${mins >= 60 ? `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}` : `${mins} min`} con ${g?.name || 'el juego'}. Estira las piernas y bebe agua.`);
      broadcast('timer:break', { gameId: id, minutes: mins });
    }
  }
}, 30_000);

// ---------------------------------------------------------------------------
// Modo no molestar
// ---------------------------------------------------------------------------
// Arcalis ocupa toda la pantalla (sin barra de tareas), no se minimiza al jugar
// y, si algo la deja en segundo plano sin un juego abierto, vuelve delante.
let focusAwayUntil = 0;
let focusLeftOnPurpose = false;
let dialogDepth = 0;
let quitting = false;

function focusAway(ms) {
  focusAwayUntil = Math.max(focusAwayUntil, Date.now() + ms);
}

function bringToFront() {
  if (!win || win.isDestroyed()) return;
  if (win.isMinimized()) win.restore();
  win.show();
  // Windows no deja robar el foco sin más: un instante «siempre encima» lo fuerza.
  win.setAlwaysOnTop(true, 'screen-saver');
  win.focus();
  win.moveTop();
  setTimeout(() => win && !win.isDestroyed() && win.setAlwaysOnTop(false), 1500);
}

function applyFocusMode() {
  if (!win || win.isDestroyed()) return;
  const on = !!db.settings.focusMode;
  if (on) {
    win.setFullScreen(true);
    win.setKiosk(true);
    if (running.size === 0) bringToFront();
  } else {
    win.setKiosk(false);
    win.setFullScreen(db.settings.fullscreen !== false);
  }
  broadcast('focus:mode', on);
}

function focusGuard() {
  if (!db.settings.focusMode || quitting || !win || win.isDestroyed()) return;
  if (running.size || dialogDepth || focusLeftOnPurpose || Date.now() < focusAwayUntil) return;
  if (win.isFocused()) return;
  bringToFront();
}

// Los cuadros de diálogo de Windows (elegir carpeta, guardar…) quitan el foco
// a la ventana: mientras están abiertos, el guardián no actúa.
for (const k of ['showOpenDialog', 'showSaveDialog', 'showMessageBox']) {
  const orig = dialog[k].bind(dialog);
  dialog[k] = async (...a) => {
    dialogDepth++;
    try {
      return await orig(...a);
    } finally {
      dialogDepth--;
      focusAway(1500);
    }
  };
}

// ---------------------------------------------------------------------------
// Diagnóstico de juegos que no arrancan
// ---------------------------------------------------------------------------
const EXIT_CODES = {
  0xc0000135: ['Falta una DLL que el juego necesita (STATUS_DLL_NOT_FOUND).', 'dll'],
  0xc000007b: ['Mezcla de 32 y 64 bits: alguna DLL del juego no es de la arquitectura correcta, o falta Visual C++ / DirectX de esa arquitectura.', 'arch'],
  0xc0000142: ['Una DLL falló al iniciarse. Suele arreglarse reinstalando Visual C++ y DirectX, o reiniciando el PC.', 'runtime'],
  0xc0000005: ['El juego se cerró por un acceso a memoria no válido (crash). Puede ser un mod, un antivirus o un archivo dañado.', 'crash'],
  0xc0000409: ['El juego detectó un error interno y se cerró (desbordamiento de pila).', 'crash'],
  0xc000001d: ['Tu procesador no admite alguna instrucción que usa el juego (por ejemplo AVX).', 'cpu'],
  0xe0434352: ['Error de .NET: falta el runtime de .NET o el juego lanzó una excepción.', 'dotnet'],
  0xc0000022: ['Acceso denegado: Windows o el antivirus no le deja ejecutarse.', 'access'],
  0xc0000017: ['Sin memoria suficiente para arrancar.', 'memory'],
  1: ['El juego terminó con un error genérico (código 1). Mira si muestra algún mensaje o archivo de log en su carpeta.', 'generic'],
};

const DLL_FIXES = [
  [/^(vcruntime|msvcp|msvcr|vcomp|concrt|mfc)\d+/i, 'Visual C++ Redistributable', 'https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist'],
  [/^(d3dx9_|d3dx10|d3dx11|d3dcompiler_4[0-3]|xinput1_[12]|xinput1_3|x3daudio|xaudio2_[0-7]|xactengine|d3dcsx)/i, 'DirectX (End-User Runtime de junio de 2010)', 'https://www.microsoft.com/download/details.aspx?id=35'],
  [/^(physxloader|physxcore|physxcudart|nxcooking)/i, 'NVIDIA PhysX System Software', 'https://www.nvidia.com/drivers/physx/physx-9-19-0218-driver/'],
  [/^(openal32)/i, 'OpenAL', 'https://www.openal.org/downloads/'],
  [/^(xnafx|microsoft\.xna)/i, 'XNA Framework 4.0', 'https://www.microsoft.com/download/details.aspx?id=20914'],
  [/^(vulkan-1)/i, 'Drivers de la tarjeta gráfica (Vulkan)', 'https://www.nvidia.com/Download/index.aspx'],
  [/^(steam_api|steamclient)/i, null, null],
];

// Lee la cabecera PE: arquitectura, subsistema y DLL importadas.
function readPe(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const read = (pos, len) => {
      const b = Buffer.alloc(len);
      fs.readSync(fd, b, 0, len, pos);
      return b;
    };
    const dos = read(0, 64);
    if (dos.toString('latin1', 0, 2) !== 'MZ') return { valid: false };
    const pe = dos.readUInt32LE(0x3c);
    if (pe <= 0 || pe > size - 24) return { valid: false };
    const hdr = read(pe, 24);
    if (hdr.toString('latin1', 0, 4) !== 'PE\0\0') return { valid: false };
    const machine = hdr.readUInt16LE(4);
    const nSections = hdr.readUInt16LE(6);
    const optSize = hdr.readUInt16LE(20);
    const opt = read(pe + 24, optSize);
    const is64 = opt.readUInt16LE(0) === 0x20b;
    const subsystem = opt.readUInt16LE(68);
    const ddOff = is64 ? 112 : 96;
    const importRva = optSize >= ddOff + 16 ? opt.readUInt32LE(ddOff + 8) : 0;
    const clrRva = optSize >= ddOff + 15 * 8 + 8 ? opt.readUInt32LE(ddOff + 14 * 8) : 0;
    const secs = [];
    const sh = read(pe + 24 + optSize, nSections * 40);
    for (let i = 0; i < nSections; i++) {
      const o = i * 40;
      secs.push({ name: sh.toString('latin1', o, o + 8).split(String.fromCharCode(0))[0], va: sh.readUInt32LE(o + 12), vsize: sh.readUInt32LE(o + 8), raw: sh.readUInt32LE(o + 20), rsize: sh.readUInt32LE(o + 16) });
    }
    const off = (rva) => {
      const s = secs.find((x) => rva >= x.va && rva < x.va + Math.max(x.vsize, x.rsize));
      return s ? rva - s.va + s.raw : -1;
    };
    const cstr = (pos) => {
      const b = read(pos, 260);
      const end = b.indexOf(0);
      return b.toString('latin1', 0, end < 0 ? 260 : end);
    };
    const imports = [];
    let p = importRva ? off(importRva) : -1;
    for (let i = 0; p > 0 && i < 400; i++, p += 20) {
      const d = read(p, 20);
      const nameRva = d.readUInt32LE(12);
      if (!nameRva) break;
      const no = off(nameRva);
      if (no > 0) imports.push(cstr(no));
    }
    // ¿Pide administrador? Se busca en el manifiesto (sección de recursos).
    let admin = false;
    for (const s of secs.filter((x) => x.name === '.rsrc')) {
      if (!s.rsize || s.rsize > 64 * 1024 * 1024) continue;
      const b = read(s.raw, Math.min(s.rsize, size - s.raw));
      if (b.includes('requireAdministrator', 0, 'latin1')) {
        admin = true;
        break;
      }
    }
    const arch = { 0x14c: 'x86', 0x8664: 'x64', 0xaa64: 'ARM64' }[machine] || `0x${machine.toString(16)}`;
    return { valid: true, arch, is64, subsystem, imports, dotnet: !!clrRva, admin, size };
  } finally {
    fs.closeSync(fd);
  }
}

function dllPresent(name, dirs) {
  return dirs.some((d) => d && fs.existsSync(path.join(d, name)));
}

async function diagnoseGame(gameId, failure = {}) {
  const game = db.games.find((g) => g.id === gameId);
  if (!game) throw new Error('Juego no encontrado');
  const checks = [];
  const add = (status, title, detail = '', fix = null) => checks.push({ status, title, detail, fix });
  const exe = resolveVars(game.exePath, game);
  const url = game.launchUrl;

  // 0. Lo que pasó al lanzarlo.
  // (Si es que no encuentra el .exe, ya lo cuenta la comprobación de abajo.)
  if (failure.error && !/No se encuentra el ejecutable|no tiene ejecutable/i.test(failure.error)) add('fail', 'Windows no pudo abrir el juego', String(failure.error));
  if (failure.code != null && failure.code !== 0) {
    const known = EXIT_CODES[failure.code >>> 0];
    add('fail', `Se cerró al arrancar (código 0x${(failure.code >>> 0).toString(16).toUpperCase()})`, known ? known[0] : 'Código de salida desconocido. Prueba a abrirlo desde su carpeta para ver si muestra algún mensaje.');
  } else if (failure.seconds != null && !failure.error) {
    add('warn', 'Se cerró a los pocos segundos', 'El juego arrancó, pero no se llegó a ver ninguna ventana suya. A veces es un lanzador que abre otra cosa; otras, un fallo silencioso.');
  }

  // 1. Acceso directo de origen.
  if (game.shortcutPath) {
    if (fs.existsSync(game.shortcutPath)) add('ok', 'Acceso directo', game.shortcutPath);
    else add('warn', 'El acceso directo ya no existe', `${game.shortcutPath}\nNo pasa nada si el ejecutable sigue en su sitio.`);
  }

  if (!exe && !url) {
    add('fail', 'Sin ejecutable ni enlace', 'Este juego no sabe qué abrir. Edítalo (F2) e indica su .exe.', { kind: 'edit', label: 'Editar juego' });
    return { game: { id: game.id, name: game.name }, checks };
  }

  // 2. Juegos por enlace (Steam, Epic…).
  if (!exe && url) {
    const proto = url.split(':')[0].toLowerCase();
    add('info', 'Se abre con un enlace', url);
    if (proto === 'steam') {
      const steamExe = readRegistry('HKCU\\Software\\Valve\\Steam', 'SteamExe');
      if (steamExe && fs.existsSync(steamExe)) add('ok', 'Steam está instalado', steamExe);
      else add('fail', 'No se encuentra Steam', 'Este juego se abre a través de Steam, pero Steam no parece instalado.', { kind: 'link', url: 'https://store.steampowered.com/about/', label: 'Descargar Steam' });
    } else if (proto.includes('epic')) {
      if (fs.existsSync('C:\\ProgramData\\Epic\\EpicGamesLauncher')) add('ok', 'Epic Games Launcher está instalado');
      else add('fail', 'No se encuentra Epic Games Launcher', 'El juego se abre a través de Epic.', { kind: 'link', url: 'https://store.epicgames.com/download', label: 'Descargar Epic' });
    }
    return { game: { id: game.id, name: game.name }, checks };
  }

  // 3. El ejecutable.
  if (!fs.existsSync(exe)) {
    const moved = relocateExe(exe, relocationRoots());
    if (moved) add('warn', 'El juego se ha movido', `Estaba en:\n${exe}\nAhora está en:\n${moved}`, { kind: 'relocate', path: moved, label: 'Usar la ruta nueva' });
    else add('fail', 'No se encuentra el ejecutable', `${exe}\nPuede que lo hayas movido, desinstalado o que el antivirus lo haya puesto en cuarentena.`, { kind: 'edit', label: 'Indicar dónde está' });
    return { game: { id: game.id, name: game.name }, checks };
  }
  const st = fs.statSync(exe);
  if (st.isDirectory()) {
    add('fail', 'La ruta apunta a una carpeta', exe, { kind: 'edit', label: 'Elegir el .exe' });
    return { game: { id: game.id, name: game.name }, checks };
  }
  add('ok', 'El ejecutable existe', `${exe}\n${(st.size / 1048576).toFixed(1)} MB`);
  if (exe.length > 250) add('warn', 'Ruta muy larga', `Tiene ${exe.length} caracteres. Algunos juegos antiguos fallan con rutas de más de 260. Muévelo a una carpeta más corta (por ejemplo C:\\Juegos).`);
  if (/[^\x00-\x7f]/.test(exe)) add('info', 'La ruta tiene tildes o símbolos', 'Algunos juegos antiguos no arrancan si la carpeta tiene caracteres como ñ, tildes o emojis. Si falla, prueba a renombrarla.');

  let pe = null;
  try {
    pe = readPe(exe);
  } catch (err) {
    add('fail', 'No se puede leer el ejecutable', `${err.code === 'EBUSY' || err.code === 'EPERM' ? 'Está bloqueado por otro programa (quizá el antivirus).' : err.message}`, { kind: 'scan', label: 'Analizar con Defender' });
  }
  if (pe && !pe.valid) add('fail', 'El ejecutable está dañado', 'No tiene una cabecera de programa de Windows válida. Reinstala o vuelve a descargar el juego.');
  if (pe?.valid) {
    add('info', `Programa de ${pe.arch === 'x86' ? '32' : '64'} bits${pe.dotnet ? ' (.NET)' : ''}`, `Arquitectura ${pe.arch}${pe.subsystem === 3 ? ' · aplicación de consola' : ''}`);
    if (pe.arch === 'x64' && process.arch === 'ia32') add('fail', 'Windows de 32 bits', 'El juego es de 64 bits y tu Windows es de 32.');

    // DLL que importa: ¿están en su carpeta o en Windows?
    const sysDirs = [path.dirname(exe), resolveVars(game.workDir, game), path.join(process.env.WINDIR || 'C:\\Windows', pe.arch === 'x86' ? 'SysWOW64' : 'System32'), process.env.WINDIR, ...(process.env.PATH || '').split(';')];
    const missing = pe.imports.filter((d) => !/^(api-ms-|ext-ms-)/i.test(d) && !dllPresent(d, sysDirs));
    if (!missing.length) add('ok', 'Todas las DLL están en su sitio', `${pe.imports.length} bibliotecas comprobadas.`);
    // El código dice que falta algo, pero no es del .exe: será de otra DLL del
    // juego. Lo más habitual es Visual C++ o DirectX.
    const cat = failure.code != null ? EXIT_CODES[failure.code >>> 0]?.[1] : null;
    if (!missing.length && ['dll', 'arch', 'runtime'].includes(cat)) {
      add('warn', 'Le falta algo a otra DLL del juego', 'El ejecutable tiene lo suyo, pero alguna biblioteca que carga después no. Instala (o repara) Visual C++ y DirectX: arregla la mayoría de estos casos.', { kind: 'link', url: DLL_FIXES[0][2], label: 'Descargar Visual C++' });
      add('info', 'DirectX antiguo', 'Muchos juegos de antes de 2015 necesitan además el DirectX de junio de 2010.', { kind: 'link', url: DLL_FIXES[1][2], label: 'Descargar DirectX' });
    }
    for (const d of missing) {
      const fix = DLL_FIXES.find(([re]) => re.test(d));
      if (fix && fix[1]) add('fail', `Falta ${d}`, `La instala «${fix[1]}».`, { kind: 'link', url: fix[2], label: `Descargar ${fix[1].split(' (')[0]}` });
      else if (fix) add('fail', `Falta ${d}`, 'Es un archivo del propio juego que ha desaparecido. Muchas veces lo borra el antivirus: mira la cuarentena de Defender o reinstala el juego.', { kind: 'defender', label: 'Abrir Seguridad de Windows' });
      else add('fail', `Falta ${d}`, 'Es una biblioteca que el juego necesita y no está ni en su carpeta ni en Windows. Reinstalar el juego suele arreglarlo.');
    }
    if (pe.admin) add('info', 'Pide permisos de administrador', game.runAsAdmin ? 'Arcalis ya lo abre como administrador.' : 'Windows mostrará un aviso al abrirlo.', game.runAsAdmin ? null : { kind: 'admin', label: 'Abrir como administrador' });
  }

  // 4. Archivo bloqueado por venir de internet.
  try {
    if (fs.existsSync(`${exe}:Zone.Identifier`)) add('warn', 'Windows lo marca como descargado de internet', 'A veces eso hace que SmartScreen lo bloquee o que fallen sus DLL. Se puede desbloquear toda la carpeta del juego.', { kind: 'unblock', label: 'Desbloquear archivos' });
  } catch {}

  // 5. Carpeta de trabajo y argumentos.
  const cwd = resolveVars(game.workDir, game);
  if (cwd && !fs.existsSync(cwd)) add('fail', 'La carpeta de trabajo no existe', cwd, { kind: 'fixcwd', label: 'Usar la carpeta del .exe' });
  else add('ok', 'Carpeta de trabajo', cwd || path.dirname(exe));
  if (game.args) add('info', 'Argumentos de lanzamiento', game.args);

  // 6. Permiso de escritura (partidas guardadas en la carpeta del juego).
  try {
    const probe = path.join(path.dirname(exe), `.arcalis-probe-${process.pid}`);
    fs.writeFileSync(probe, '');
    fs.rmSync(probe, { force: true });
  } catch {
    add('warn', 'No se puede escribir en la carpeta del juego', 'Si el juego guarda la partida o su configuración en su carpeta (habitual en Archivos de programa), necesitará administrador o moverse a otra carpeta.', game.runAsAdmin ? null : { kind: 'admin', label: 'Abrir como administrador' });
  }

  // 7. Espacio libre en el disco.
  try {
    const sf = await fsp.statfs(path.parse(exe).root);
    const free = sf.bavail * sf.bsize;
    if (free < 1024 ** 3) add('warn', 'Casi sin espacio en el disco', `Quedan ${(free / 1048576).toFixed(0)} MB libres. Muchos juegos fallan al no poder guardar o crear su caché.`);
  } catch {}

  // 8. ¿Ya está abierto?
  if (running.has(game.id)) add('info', 'Arcalis lo tiene marcado como abierto', 'Si no lo ves, pulsa «Detener» en la barra de abajo y vuelve a lanzarlo.', { kind: 'stop', label: 'Detener el contador' });

  if (!checks.some((c) => c.status === 'fail' || c.status === 'warn'))
    add('info', 'No se ve nada raro', 'Todo parece correcto. Prueba a abrirlo como administrador, revisa si el antivirus lo bloquea o actualiza los drivers de la gráfica.', game.runAsAdmin ? null : { kind: 'admin', label: 'Abrir como administrador' });
  return { game: { id: game.id, name: game.name }, checks };
}

async function diagnoseFix(gameId, fix) {
  const game = db.games.find((g) => g.id === gameId);
  if (!game || !fix) throw new Error('Nada que arreglar');
  const exe = resolveVars(game.exePath, game);
  switch (fix.kind) {
    case 'unblock': {
      const dir = trackingDir(game) || path.dirname(exe);
      await new Promise((resolve, reject) =>
        execFile('powershell.exe', ['-NoProfile', '-Command', `Get-ChildItem -LiteralPath '${dir.replace(/'/g, "''")}' -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue`], { windowsHide: true, timeout: 120000 }, (err) => (err ? reject(err) : resolve()))
      );
      return 'Archivos desbloqueados';
    }
    case 'admin':
      game.runAsAdmin = true;
      saveDb();
      broadcast('game:updated', game);
      await launchGame(gameId, { admin: true });
      return 'Lanzado como administrador';
    case 'relocate':
      if (!fix.path || !fs.existsSync(fix.path)) throw new Error('La ruta nueva ya no existe');
      Object.assign(game, { exePath: fix.path, installDir: path.dirname(fix.path), workDir: '', isInstalled: true });
      saveDb();
      broadcast('game:updated', game);
      return 'Ruta actualizada';
    case 'fixcwd':
      game.workDir = '';
      saveDb();
      broadcast('game:updated', game);
      return 'Carpeta de trabajo corregida';
    case 'stop':
      endSession(gameId);
      return 'Contador detenido';
    case 'defender':
      focusAway(60000);
      await shell.openExternal('windowsdefender://threat');
      return 'Abierto';
    default:
      throw new Error('Arreglo desconocido');
  }
}

// ---------------------------------------------------------------------------
// Importadores
// ---------------------------------------------------------------------------
const STATUS_MAP = {
  'not played': 'not_played',
  'plan to play': 'plan_to_play',
  playing: 'playing',
  played: 'played',
  beaten: 'beaten',
  completed: 'completed',
  'on hold': 'on_hold',
  abandoned: 'abandoned',
};

const PLAYNITE_PLUGINS = {
  'cb91dfc9-b977-43bf-8e70-55f46e410fab': { source: 'Steam', url: (id) => `steam://rungameid/${id}` },
  '00000002-dbd1-46c6-b5d0-b1ba559d10e4': {
    source: 'Epic',
    url: (id) => `com.epicgames.launcher://apps/${id}?action=launch&silent=true`,
  },
  'aebe8b7c-6dc3-4a66-af31-e7375c6b5e9e': { source: 'GOG', url: (id) => `goggalaxy://openGameView/${id}` },
  '7e4fbb5e-2ae3-48d4-8ba0-6b30e7a4e287': { source: 'Xbox', url: null },
  'c2f038e5-8b92-4877-91f1-da9094155fc5': { source: 'Ubisoft', url: (id) => `uplay://launch/${id}/0` },
  '85dd7072-2f20-4e76-a007-41035e390724': { source: 'EA', url: null },
  'e3c26a3d-d695-4cb7-a769-5ff7612c7edd': { source: 'Battle.net', url: null },
  '88409022-088a-4de8-805a-fdbac291f00a': { source: 'itch.io', url: null },
};

function guid(v) {
  return v && typeof v === 'object' ? String(v.$guid || '').toLowerCase() : String(v || '').toLowerCase();
}
function num(v) {
  if (v == null) return 0;
  if (typeof v === 'object') return Number(v.$numberLong ?? v.$numberDecimal ?? 0);
  return Number(v);
}
function date(v) {
  if (!v) return null;
  if (typeof v === 'object' && v.$date) return new Date(v.$date).toISOString();
  return String(v);
}

function playniteDirs() {
  const candidates = [path.join(process.env.APPDATA || '', 'Playnite'), path.join(process.env.LOCALAPPDATA || '', 'Playnite')];
  const install = [path.join(process.env.LOCALAPPDATA || '', 'Playnite'), 'C:\\Program Files\\Playnite', 'C:\\Program Files (x86)\\Playnite'];
  const dataDir = candidates.find((d) => fs.existsSync(path.join(d, 'library', 'games.db')));
  const dll = install.map((d) => path.join(d, 'LiteDB.dll')).find((f) => fs.existsSync(f));
  return { dataDir, dll };
}

function runPowerShellFile(file, args) {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file, ...args],
      { windowsHide: true, maxBuffer: 64 * 1024 * 1024 },
      (err, stdout, stderr) => (err ? reject(new Error(stderr || err.message)) : resolve(stdout))
    );
  });
}

async function importPlaynite(progress) {
  const { dataDir, dll } = playniteDirs();
  if (!dataDir) throw new Error('No se ha encontrado una biblioteca de Playnite en este equipo.');
  if (!dll) throw new Error('No se ha encontrado LiteDB.dll en la instalación de Playnite.');
  progress('Leyendo base de datos de Playnite…');

  const script = app.isPackaged
    ? path.join(process.resourcesPath, 'scripts', 'playnite-export.ps1')
    : path.join(__dirname, '..', 'scripts', 'playnite-export.ps1');
  const tmp = path.join(app.getPath('temp'), `arcalis-pn-${Date.now()}`);
  const out = path.join(tmp, 'export.json');
  await fsp.mkdir(tmp, { recursive: true });
  await runPowerShellFile(script, ['-LibraryDir', path.join(dataDir, 'library'), '-LiteDbDll', dll, '-OutFile', out, '-TempDir', tmp]);
  const data = JSON.parse(await fsp.readFile(out, 'utf8'));
  await fsp.rm(tmp, { recursive: true, force: true });

  const lookup = {};
  for (const [coll, items] of Object.entries(data)) {
    lookup[coll] = new Map(items.map((i) => [guid(i._id), i.Name]));
  }
  const names = (ids, coll) => (ids || []).map((id) => lookup[coll]?.get(guid(id))).filter(Boolean);

  let added = 0;
  let updated = 0;
  const filesDir = path.join(dataDir, 'library', 'files');
  for (const [i, pg] of data.games.entries()) {
    progress(`Importando ${pg.Name} (${i + 1}/${data.games.length})`);
    const pnId = guid(pg._id);
    let game = db.games.find((g) => g.playniteId === pnId);
    const isNew = !game;
    if (isNew) game = newGame({ playniteId: pnId });

    const plugin = PLAYNITE_PLUGINS[guid(pg.PluginId)];
    const action = (pg.GameActions || []).find((a) => a.IsPlayAction) || (pg.GameActions || [])[0];
    const installDir = pg.InstallDirectory || '';
    const sub = (s) => (s || '').replace(/\{InstallDir\}/gi, installDir);

    const statusName = (lookup.completionstatuses?.get(guid(pg.CompletionStatusId)) || '').toLowerCase();
    const fields = {
      name: pg.Name || game.name,
      sortName: pg.SortingName || '',
      description: pg.Description || '',
      installDir,
      isInstalled: !!pg.IsInstalled,
      favorite: !!pg.Favorite,
      hidden: !!pg.Hidden,
      releaseDate: typeof pg.ReleaseDate === 'string' ? pg.ReleaseDate : date(pg.ReleaseDate) || '',
      communityScore: pg.CommunityScore ?? null,
      criticScore: pg.CriticScore ?? null,
      genres: names(pg.GenreIds, 'genres'),
      developers: names(pg.DeveloperIds, 'companies'),
      publishers: names(pg.PublisherIds, 'companies'),
      platforms: names(pg.PlatformIds, 'platforms'),
      series: names(pg.SeriesIds, 'series'),
      features: names(pg.FeatureIds, 'features'),
      tags: names(pg.TagIds, 'tags'),
      categories: names(pg.CategoryIds, 'categories'),
      source: lookup.sources?.get(guid(pg.SourceId)) || plugin?.source || 'Playnite',
      links: (pg.Links || []).map((l) => ({ name: l.Name, url: l.Url })),
      installSize: num(pg.InstallSize),
      added: date(pg.Added) || game.added,
    };
    if (isNew || !game.notes) fields.notes = pg.Notes || '';
    if (STATUS_MAP[statusName] && (isNew || game.status === 'not_played')) fields.status = STATUS_MAP[statusName];
    if (pg.UserScore != null && game.userScore == null) fields.userScore = pg.UserScore;

    if (action && action.Type === 'File') {
      fields.exePath = sub(action.Path);
      fields.args = sub(action.Arguments);
      fields.workDir = sub(action.WorkingDir);
    } else if (action && action.Type === 'URL') {
      fields.launchUrl = action.Path;
    } else if (plugin?.url && pg.GameId) {
      fields.launchUrl = plugin.url(pg.GameId);
    }

    // El tiempo de juego se fusiona: se queda el mayor para no perder sesiones.
    const pnPlaytime = num(pg.Playtime);
    fields.playtime = Math.max(game.playtime || 0, pnPlaytime);
    fields.playCount = Math.max(game.playCount || 0, num(pg.PlayCount));
    const pnLast = date(pg.LastActivity);
    if (pnLast && (!game.lastPlayed || pnLast > game.lastPlayed)) fields.lastPlayed = pnLast;

    Object.assign(game, fields);
    for (const [kind, key] of [['cover', 'CoverImage'], ['background', 'BackgroundImage'], ['icon', 'Icon']]) {
      const rel = pg[key];
      if (!rel || game[kind]) continue;
      if (/^https?:/i.test(rel)) {
        try {
          game[kind] = await storeImageFromUrl(game.id, kind, rel);
        } catch {}
      } else {
        game[kind] = await storeImageFromFile(game.id, kind, path.join(filesDir, rel));
      }
    }
    if (isNew) {
      db.games.push(game);
      added++;
    } else updated++;
  }
  saveDb();
  enrichLibrary().catch(() => {});
  return { added, updated };
}

function readRegistry(key, value) {
  return new Promise((resolve) => {
    execFile('reg', ['query', key, '/v', value], { windowsHide: true }, (err, stdout) => {
      if (err) return resolve(null);
      const m = stdout.match(new RegExp(`${value}\\s+REG_\\w+\\s+(.+)`));
      resolve(m ? m[1].trim() : null);
    });
  });
}

// Parser mínimo del formato VDF/ACF de Valve.
function parseVdf(text) {
  const tokens = text.match(/"(?:[^"\\]|\\.)*"|[{}]/g) || [];
  let i = 0;
  function obj() {
    const o = {};
    while (i < tokens.length) {
      const t = tokens[i++];
      if (t === '}') return o;
      const key = t.slice(1, -1).toLowerCase();
      const next = tokens[i++];
      o[key] = next === '{' ? obj() : next.slice(1, -1).replace(/\\\\/g, '\\');
    }
    return o;
  }
  return obj();
}

async function importSteam(progress) {
  let steamPath = (await readRegistry('HKCU\\Software\\Valve\\Steam', 'SteamPath')) || 'C:\\Program Files (x86)\\Steam';
  steamPath = steamPath.replace(/\//g, '\\');
  const lf = path.join(steamPath, 'steamapps', 'libraryfolders.vdf');
  if (!fs.existsSync(lf)) throw new Error('No se ha encontrado una instalación de Steam.');
  const folders = Object.values(parseVdf(await fsp.readFile(lf, 'utf8')).libraryfolders || {})
    .map((f) => (typeof f === 'object' ? f.path : f))
    .filter(Boolean);
  let added = 0;
  for (const folder of folders) {
    const appsDir = path.join(folder, 'steamapps');
    let files = [];
    try {
      files = (await fsp.readdir(appsDir)).filter((f) => /^appmanifest_\d+\.acf$/.test(f));
    } catch {
      continue;
    }
    for (const f of files) {
      const st = parseVdf(await fsp.readFile(path.join(appsDir, f), 'utf8')).appstate;
      if (!st || !st.appid || /redistributable|steamworks common|proton|steam linux runtime/i.test(st.name)) continue;
      if (db.games.some((g) => g.steamAppId === st.appid)) continue;
      progress(`Steam: ${st.name}`);
      const game = newGame({
        name: st.name,
        steamAppId: st.appid,
        source: 'Steam',
        launchUrl: `steam://rungameid/${st.appid}`,
        installDir: path.join(appsDir, 'common', st.installdir || ''),
        installSize: Number(st.sizeondisk || 0),
        links: [{ name: 'Tienda de Steam', url: `https://store.steampowered.com/app/${st.appid}` }],
      });
      db.games.push(game);
      added++;
    }
  }
  saveDb();
  enrichLibrary().catch(() => {});
  return { added, updated: 0 };
}

async function importEpic(progress) {
  const dir = 'C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests';
  if (!fs.existsSync(dir)) throw new Error('No se ha encontrado Epic Games Launcher.');
  let added = 0;
  for (const f of (await fsp.readdir(dir)).filter((x) => x.endsWith('.item'))) {
    const m = JSON.parse(await fsp.readFile(path.join(dir, f), 'utf8'));
    if (!m.AppName || (m.AppCategories || []).includes('plugins') || db.games.some((g) => g.epicAppName === m.AppName)) continue;
    progress(`Epic: ${m.DisplayName}`);
    const game = newGame({
      name: m.DisplayName,
      epicAppName: m.AppName,
      source: 'Epic',
      installDir: m.InstallLocation,
      launchUrl: `com.epicgames.launcher://apps/${m.CatalogNamespace}%3A${m.CatalogItemId}%3A${m.AppName}?action=launch&silent=true`,
      installSize: Number(m.InstallSize || 0),
    });
    game.icon = await extractExeIcon(game.id, path.join(m.InstallLocation, m.LaunchExecutable || ''));
    db.games.push(game);
    added++;
  }
  saveDb();
  enrichLibrary().catch(() => {});
  return { added, updated: 0 };
}

const EXE_BLOCKLIST = /unins|uninst|setup|install|crash|report|redist|vcredist|dxsetup|directx|dotnet|launcherhelper|unitycrash|ue4prereq|helper|update|easyanticheat|be_service|7z|python|java/i;

async function pickMainExe(dir, depth = 0) {
  let best = null;
  let entries = [];
  try {
    entries = await fsp.readdir(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isFile() && e.name.toLowerCase().endsWith('.exe') && !EXE_BLOCKLIST.test(e.name)) {
      const size = (await fsp.stat(full)).size;
      // Penaliza por profundidad para preferir el ejecutable de la raíz.
      const score = size / (depth + 1) ** 2;
      if (!best || score > best.score) best = { path: full, score };
    }
  }
  if (depth < 2) {
    for (const e of entries) {
      if (e.isDirectory() && !/^(_|\.|redist|directx|engine|support|tools|plugins|mono)/i.test(e.name)) {
        const sub = await pickMainExe(path.join(dir, e.name), depth + 1);
        if (sub && (!best || sub.score > best.score)) best = sub;
      }
    }
  }
  return best;
}

function prettifyName(raw) {
  return raw
    .replace(/[._]+/g, ' ')
    .replace(/\b(v?\d+(\.\d+){1,3}[a-z]?)\b/gi, '')
    .replace(/\b(repack|gog|portable|build \d+|x64|win64|win32)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function importFolder(folder, progress) {
  let added = 0;
  const entries = await fsp.readdir(folder, { withFileTypes: true });
  const known = new Set(db.games.map((g) => (g.exePath || '').toLowerCase()));
  for (const e of entries.filter((x) => x.isDirectory())) {
    const dir = path.join(folder, e.name);
    progress(`Analizando ${e.name}…`);
    const exe = await pickMainExe(dir);
    if (!exe || known.has(exe.path.toLowerCase())) continue;
    const game = newGame({ name: prettifyName(e.name), nameFromFile: true, installDir: dir, exePath: exe.path, source: 'Carpeta local' });
    game.icon = await extractExeIcon(game.id, exe.path);
    db.games.push(game);
    broadcast('import:item', game);
    added++;
  }
  saveDb();
  enrichLibrary().catch(() => {});
  return { added, updated: 0 };
}

async function addFromExe(exePath) {
  const dir = path.dirname(exePath);
  const base = path.basename(dir).length > 2 ? path.basename(dir) : path.basename(exePath, '.exe');
  const game = newGame({ name: prettifyName(base), nameFromFile: true, installDir: dir, exePath, source: 'Manual' });
  game.icon = await extractExeIcon(game.id, exePath);
  db.games.push(game);
  saveDb();
  enrichLibrary().catch(() => {});
  return game;
}

// --- Accesos directos (.lnk / .url) ------------------------------------------
const SHORTCUT_SKIP = /playnite|arcadia|arcalis|uninstall|desinstalar|unins|readme|manual|setup|config(uration)?$|launcher settings|website|soporte|support/i;

function readUrlShortcut(file) {
  const text = fs.readFileSync(file, 'utf8');
  const url = text.match(/^URL=(.+)$/im)?.[1]?.trim();
  const icon = text.match(/^IconFile=(.+)$/im)?.[1]?.trim();
  return url ? { url, icon } : null;
}

// Carpetas donde buscar juegos que se han movido: alrededor de los accesos
// directos y junto a los juegos que sí se encuentran.
function relocationRoots(extra = []) {
  const roots = new Set();
  const addWithChildren = (dir) => {
    if (!dir || !fs.existsSync(dir)) return;
    roots.add(dir);
    try {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory() && !/^\./.test(e.name)) roots.add(path.join(dir, e.name));
    } catch {}
  };
  for (const d of extra) addWithChildren(d);
  for (const g of db.games) {
    if (g.shortcutPath) addWithChildren(path.dirname(path.dirname(g.shortcutPath)));
    const exe = resolveVars(g.exePath, g);
    if (exe && fs.existsSync(exe)) {
      roots.add(path.dirname(path.dirname(exe)));
      roots.add(path.dirname(path.dirname(path.dirname(exe))));
    }
  }
  return [...roots];
}

// Busca el mismo final de ruta ("Carpeta\Juego.exe") dentro de las carpetas raíz.
function relocateExe(target, roots) {
  const parts = path.resolve(target).split(path.sep);
  for (let k = Math.min(parts.length - 1, 6); k >= 2; k--) {
    const tail = parts.slice(-k);
    for (const r of roots) {
      const cand = path.join(r, ...tail);
      if (fs.existsSync(cand)) return cand;
    }
  }
  return null;
}

// Convierte un acceso directo en los campos de un juego (o null si no sirve).
function shortcutToFields(file) {
  const ext = path.extname(file).toLowerCase();
  const base = path.basename(file, ext);
  if (SHORTCUT_SKIP.test(base)) return null;
  const fields = { name: base, nameFromFile: true, shortcutPath: file, source: 'Acceso directo' };
  if (ext === '.lnk') {
    let link;
    try {
      link = shell.readShortcutLink(file);
    } catch {
      return null;
    }
    const target = link.target || '';
    if (!/\.exe$/i.test(target)) {
      // Accesos a URL de lanzadores (steam://, com.epicgames…) guardados como .lnk
      if (/^[a-z][\w+.-]*:\/\//i.test(target)) return { ...fields, launchUrl: target, isInstalled: true };
      return null;
    }
    if (SHORTCUT_SKIP.test(path.basename(target))) return null;
    let exe = target;
    let cwd = link.cwd || '';
    if (!fs.existsSync(exe)) {
      const moved = relocateExe(target, relocationRoots([path.dirname(file), path.dirname(path.dirname(file))]));
      if (moved) {
        exe = moved;
        cwd = '';
      }
    }
    Object.assign(fields, {
      exePath: exe,
      args: link.args || '',
      workDir: cwd && fs.existsSync(cwd) ? cwd : '',
      installDir: cwd && fs.existsSync(cwd) ? cwd : path.dirname(exe),
      isInstalled: fs.existsSync(exe),
      iconSource: link.icon || exe,
    });
  } else if (ext === '.url') {
    const u = readUrlShortcut(file);
    if (!u || /^https?:/i.test(u.url)) return null;
    Object.assign(fields, { launchUrl: u.url, isInstalled: true, iconSource: u.icon });
    const steam = u.url.match(/steam:\/\/rungameid\/(\d+)/i);
    if (steam) Object.assign(fields, { steamAppId: steam[1], source: 'Steam' });
  } else return null;
  return fields;
}

async function listShortcuts(folder, depth = 0) {
  let out = [];
  let entries = [];
  try {
    entries = await fsp.readdir(folder, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = path.join(folder, e.name);
    if (e.isFile() && /\.(lnk|url)$/i.test(e.name)) out.push(full);
    else if (e.isDirectory() && depth < 2 && !/^\./.test(e.name)) out = out.concat(await listShortcuts(full, depth + 1));
  }
  return out;
}

// Busca un juego ya existente que sea el mismo que el del acceso directo.
function findExisting(fields) {
  const exe = (fields.exePath || '').toLowerCase();
  return db.games.find(
    (g) =>
      (exe && (g.exePath || '').toLowerCase() === exe) ||
      (fields.launchUrl && g.launchUrl === fields.launchUrl) ||
      (fields.steamAppId && g.steamAppId === fields.steamAppId) ||
      (g.shortcutPath && g.shortcutPath === fields.shortcutPath) ||
      similarity(g.name, cleanTitle(fields.name)) >= 0.92
  );
}

async function addFromShortcut(file) {
  const fields = shortcutToFields(file);
  if (!fields) return null;
  const existing = findExisting(fields);
  if (existing) {
    // Si el juego existía (p. ej. de Playnite) pero su ruta ya no vale, usa la del acceso.
    const oldExe = resolveVars(existing.exePath, existing);
    if (fields.exePath && fields.isInstalled && (!oldExe || !fs.existsSync(oldExe))) {
      Object.assign(existing, { exePath: fields.exePath, args: fields.args, workDir: fields.workDir, installDir: fields.installDir, isInstalled: true, launchUrl: '' });
    }
    existing.shortcutPath = existing.shortcutPath || file;
    return { game: existing, isNew: false };
  }
  const { iconSource, ...rest } = fields;
  const game = newGame(rest);
  if (rest.nameFromFile) game.name = cleanTitle(game.name) || game.name;
  // El icono se extrae luego, en segundo plano (tarda ~0,4 s por juego).
  game.iconSource = iconSource && fs.existsSync(iconSource) ? iconSource : '';
  db.games.push(game);
  return { game, isNew: true };
}

// --- Color dominante de cada juego (para teñir la interfaz) ----------------
function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

// Elige el tono vivo más abundante de la portada (o del fondo).
function computeGameColor(game) {
  const rel = game.cover || game.background;
  if (!rel) return null;
  try {
    const img = nativeImage.createFromPath(path.join(MEDIA_DIR, rel));
    if (img.isEmpty()) return null;
    const small = img.resize({ width: 40, quality: 'good' });
    const buf = small.toBitmap(); // BGRA
    const buckets = new Array(24).fill(0).map(() => ({ w: 0, s: 0, l: 0 }));
    for (let i = 0; i < buf.length; i += 4) {
      const [h, sat, l] = rgbToHsl(buf[i + 2], buf[i + 1], buf[i]);
      if (sat < 0.25 || l < 0.12 || l > 0.9) continue;
      const w = sat * (1 - Math.abs(l - 0.5) * 1.4);
      const b = buckets[Math.floor(h / 15) % 24];
      b.w += w;
      b.s += sat * w;
      b.l += l * w;
    }
    let best = 0;
    for (let i = 1; i < 24; i++) if (buckets[i].w > buckets[best].w) best = i;
    if (buckets[best].w < 2) return null; // Portada casi gris.
    const hue = Math.round(best * 15 + 7);
    return { h: hue, s: Math.round(Math.min(100, Math.max(70, (buckets[best].s / buckets[best].w) * 110))) };
  } catch {
    return null;
  }
}

function fillGameColors() {
  let n = 0;
  for (const g of db.games) {
    if (g.colorFor === (g.cover || g.background)) continue;
    g.color = computeGameColor(g);
    g.colorFor = g.cover || g.background || null;
    n++;
  }
  if (n) saveDb();
  return n;
}

// Al arrancar: recoloca los juegos cuyo ejecutable ya no está donde estaba.
function relocateMissing() {
  let roots = null;
  let changed = 0;
  for (const g of db.games) {
    const exe = resolveVars(g.exePath, g);
    if (!exe || fs.existsSync(exe)) continue;
    roots = roots || relocationRoots();
    const moved = relocateExe(exe, roots);
    if (moved) {
      Object.assign(g, { exePath: moved, installDir: path.dirname(moved), workDir: '', isInstalled: true });
      changed++;
    } else g.isInstalled = false;
  }
  if (changed) saveDb();
  return changed;
}

async function importShortcuts(folder, progress) {
  const files = await listShortcuts(folder);
  if (!files.length) throw new Error('No hay accesos directos (.lnk o .url) en esa carpeta.');
  let added = 0;
  let updated = 0;
  const fresh = [];
  for (const [i, f] of files.entries()) {
    progress(`Leyendo ${path.basename(f)} (${i + 1}/${files.length})`);
    const r = await addFromShortcut(f);
    if (!r) continue;
    broadcast('import:item', r.game);
    if (r.isNew) {
      added++;
      fresh.push(r.game);
    } else updated++;
  }
  saveDb();
  // La info (portadas, logos, capturas…) se descarga en segundo plano.
  enrichLibrary().catch(() => {});
  return { added, updated };
}

// --- Carpetas de biblioteca (se recuerdan, se vigilan y se reescanean) -------
// Una carpeta puede tener accesos directos o una subcarpeta por juego.
async function importLibraryFolder(folder, progress = () => {}) {
  if (!folder || !fs.existsSync(folder)) throw new Error('La carpeta no existe.');
  folder = path.resolve(folder);
  const shortcuts = await listShortcuts(folder);
  let res;
  if (shortcuts.length) res = await importShortcuts(folder, progress);
  else {
    res = await importFolder(folder, progress);
    if (!res.added) throw new Error('En esa carpeta no hay accesos directos (.lnk / .url) ni carpetas con juegos (.exe).');
  }
  const folders = db.settings.libraryFolders || [];
  if (!folders.some((f) => f.toLowerCase() === folder.toLowerCase())) db.settings.libraryFolders = [...folders, folder];
  saveDb();
  watchFolders();
  return { ...res, folder, kind: shortcuts.length ? 'shortcuts' : 'folders' };
}

let rescanning = false;
async function rescanFolders({ notify = true } = {}) {
  if (rescanning) return 0;
  rescanning = true;
  const fresh = [];
  try {
    for (const folder of db.settings.libraryFolders || []) {
      if (!fs.existsSync(folder)) continue;
      const known = new Set(db.games.map((g) => (g.shortcutPath || '').toLowerCase()));
      for (const file of await listShortcuts(folder)) {
        if (known.has(file.toLowerCase())) continue;
        const r = await addFromShortcut(file);
        if (r?.isNew) fresh.push(r.game);
      }
    }
  } finally {
    rescanning = false;
  }
  if (fresh.length) {
    saveDb();
    broadcast('library:reload');
    if (notify) broadcast('toast', { type: 'success', text: fresh.length === 1 ? `Nuevo juego detectado: ${fresh[0].name}` : `${fresh.length} juegos nuevos detectados en tus carpetas` });
    enrichLibrary().catch(() => {});
  }
  return fresh.length;
}

const watchers = new Map();
function watchFolders() {
  const wanted = new Set((db.settings.libraryFolders || []).filter((f) => fs.existsSync(f)));
  for (const [f, w] of watchers) {
    if (!wanted.has(f)) {
      w.close();
      watchers.delete(f);
    }
  }
  for (const f of wanted) {
    if (watchers.has(f)) continue;
    let timer = null;
    try {
      const w = fs.watch(f, { recursive: true }, (_ev, name) => {
        if (name && !/\.(lnk|url)$/i.test(name)) return;
        clearTimeout(timer);
        timer = setTimeout(() => rescanFolders().catch(() => {}), 1500);
      });
      w.on('error', () => {});
      watchers.set(f, w);
    } catch {}
  }
}

// Sugerencias de carpetas con accesos directos de juegos en el escritorio.
async function suggestShortcutFolders() {
  const desktops = [app.getPath('desktop'), path.join(process.env.USERPROFILE || '', 'Desktop'), path.join(process.env.PUBLIC || 'C:\\Users\\Public', 'Desktop')];
  const out = [];
  for (const d of [...new Set(desktops)]) {
    if (!fs.existsSync(d)) continue;
    const walk = async (dir, depth) => {
      let entries = [];
      try {
        entries = await fsp.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      const lnks = entries.filter((e) => e.isFile() && /\.(lnk|url)$/i.test(e.name)).length;
      if (lnks >= 3 && /juego|game|accesos|shortcut/i.test(dir)) out.push({ path: dir, count: lnks });
      if (depth < 2) for (const e of entries) if (e.isDirectory() && !/^\./.test(e.name)) await walk(path.join(dir, e.name), depth + 1);
    };
    await walk(d, 0);
  }
  return out.sort((a, b) => b.count - a.count).slice(0, 4);
}

// ---------------------------------------------------------------------------
// Metadatos (Steam Store sin clave de API, con Wikipedia como respaldo)
// ---------------------------------------------------------------------------
const UA = { 'User-Agent': 'Arcalis/1.1 (game library)' };
const STEAM_CDN = 'https://shared.steamstatic.com/store_item_assets/steam/apps';

async function steamSearch(term) {
  const res = await net.fetch(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(term)}&l=spanish&cc=ES`
  );
  if (!res.ok) throw new Error(`Steam respondió ${res.status}`);
  const j = await res.json();
  return (j.items || []).map((i) => ({ id: String(i.id), name: i.name, image: i.tiny_image }));
}

function normalize(s) {
  return (s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

// Coeficiente de Dice sobre bigramas: 1 = idénticos.
function similarity(a, b) {
  a = normalize(a);
  b = normalize(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const grams = (s) => {
    const m = new Map();
    for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) || 0) + 1);
    return m;
  };
  const ga = grams(a);
  const gb = grams(b);
  let hit = 0;
  for (const [k, n] of ga) hit += Math.min(n, gb.get(k) || 0);
  return (2 * hit) / (a.length + b.length - 2 || 1);
}

const RELEASE_JUNK =
  /\b(pivigames|blog|steamrip|com|elamigos|elenemigos|pgme|yjg|games?|gog|win|repack|portable|incl|all|dlcs?|drm|free|drmfree|build|early|access|complete|edition|goty|x64|x86|win64|win32|es|spa|multi\d*)\b/gi;

function splitCamel(s) {
  return s.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
}

function cleanTitle(raw) {
  return splitCamel(raw)
    .replace(/[™®©]/g, '')
    .replace(/[._()\[\]-]+/g, ' ')
    .replace(/\b(v?\d+(\.\d+){1,4}[a-z]?|b\d{5,}|\d{6,})\b/gi, '')
    .replace(RELEASE_JUNK, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// Nombres con los que buscar un juego: el suyo, el de su carpeta y el del ejecutable.
function searchCandidates(game) {
  const out = [game.name, game.name.replace(/[:\-–].*$/, '')];
  const exe = resolveVars(game.exePath, game);
  if (exe) {
    out.push(cleanTitle(path.basename(exe, path.extname(exe))));
    let dir = path.dirname(exe);
    for (let i = 0; i < 3 && dir && path.basename(dir); i++) {
      const base = path.basename(dir);
      if (!/^(bin|binaries|win64|win32|x64|game|_windows|windows)$/i.test(base)) out.push(cleanTitle(base));
      dir = path.dirname(dir);
    }
  }
  if (game.installDir) out.push(cleanTitle(path.basename(game.installDir)));
  return [...new Set(out.map((s) => s.trim()).filter((s) => s.length >= 2))];
}

async function findSteamApp(game) {
  const names = searchCandidates(game);
  let best = null;
  let failures = 0;
  const terms = names.slice(0, 5);
  for (const term of terms) {
    let results = [];
    try {
      results = await steamSearch(term);
    } catch {
      failures++;
      continue;
    }
    for (const r of results) {
      if (/soundtrack|\bost\b|artbook|demo$|dlc|season pass/i.test(r.name)) continue;
      const short = r.name.replace(/\s*[:\-–]\s.*$/, '');
      const score = Math.max(...names.map((n) => Math.max(similarity(n, r.name), similarity(n, short) * 0.97)));
      if (!best || score > best.score) best = { ...r, score };
    }
    if (best && best.score >= 0.95) break;
  }
  // Si Steam no respondió a nada, es un fallo de red: mejor reintentar más tarde.
  if (failures === terms.length) throw new Error('offline');
  return best && best.score >= 0.72 ? best : null;
}

async function fetchSteamMetadata(game, appId, { overwrite = false } = {}) {
  const res = await net.fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&l=spanish&cc=ES`);
  const j = await res.json();
  const d = j?.[appId]?.data;
  if (!d) throw new Error('Sin datos en Steam');
  const set = (k, v) => {
    const empty = game[k] == null || game[k] === '' || (Array.isArray(game[k]) && game[k].length === 0);
    if (v != null && v !== '' && !(Array.isArray(v) && !v.length) && (overwrite || empty)) game[k] = v;
  };
  set('description', d.detailed_description || d.about_the_game || d.short_description);
  set('developers', d.developers || []);
  set('publishers', d.publishers || []);
  set('genres', (d.genres || []).map((g) => g.description));
  set('features', (d.categories || []).map((c) => c.description).slice(0, 8));
  if (d.release_date?.date) set('releaseDate', parseSteamDate(d.release_date.date));
  if (d.metacritic?.score) set('criticScore', d.metacritic.score);
  game.shortDescription = plainShort(d.short_description) || game.shortDescription || '';
  game.steamAppId = String(appId);
  if (!game.links.some((l) => /steampowered/.test(l.url))) {
    game.links.push({ name: 'Tienda de Steam', url: `https://store.steampowered.com/app/${appId}` });
  }
  if (d.website && !game.links.some((l) => l.url === d.website)) game.links.push({ name: 'Web oficial', url: d.website });

  // Capturas y tráiler se guardan como URL: se ven en línea y no ocupan disco.
  if (overwrite || !game.screenshots?.length) {
    game.screenshots = (d.screenshots || []).slice(0, 14).map((s) => ({ thumb: s.path_thumbnail, full: s.path_full }));
  }
  const movie = (d.movies || []).find((m) => m.highlight) || (d.movies || [])[0];
  if (movie && (overwrite || !game.trailer)) {
    game.trailer = { hls: movie.hls_h264 || null, mp4: movie.mp4?.max || movie.mp4?.['480'] || null, thumb: movie.thumbnail, name: movie.name };
  }

  await fetchSteamReviews(game, appId);

  const cdn = `${STEAM_CDN}/${appId}`;
  const assets = await steamAssets(appId);
  const tryImages = async (kind, urls) => {
    if (game[kind] && !overwrite) return;
    for (const u of urls) {
      try {
        const rel = await storeImageFromUrl(game.id, kind, u);
        if (game[kind]) await removeImage(game[kind]);
        game[kind] = rel;
        return;
      } catch {}
    }
  };
  await tryImages('cover', [...assets.cover, `${cdn}/library_600x900_2x.jpg`, `${cdn}/library_600x900.jpg`, d.header_image].filter(Boolean));
  await tryImages('background', [...assets.hero, `${cdn}/library_hero.jpg`, d.background_raw, d.screenshots?.[0]?.path_full, d.background].filter(Boolean));
  await tryImages('logo', [...assets.logo, `${cdn}/logo.png`]);
  if (!game.icon) game.icon = await extractExeIcon(game.id, resolveVars(game.exePath, game));
  return game;
}

// Imágenes oficiales de la biblioteca de Steam. Los juegos recientes las tienen
// en rutas con hash que solo da esta API (portada vertical, logo y fondo).
async function steamAssets(appId) {
  const out = { cover: [], hero: [], logo: [] };
  try {
    const input = { ids: [{ appid: +appId }], context: { language: 'spanish', country_code: 'ES' }, data_request: { include_assets: true } };
    const res = await net.fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=${encodeURIComponent(JSON.stringify(input))}`);
    const a = (await res.json())?.response?.store_items?.[0]?.assets;
    if (!a?.asset_url_format) return out;
    const url = (file) => file && `https://shared.fastly.steamstatic.com/store_item_assets/${a.asset_url_format.replace('${FILENAME}', file)}`;
    out.cover = [url(a.library_capsule_2x), url(a.library_capsule)].filter(Boolean);
    out.hero = [url(a.library_hero_2x), url(a.library_hero)].filter(Boolean);
    out.logo = [url(a.library_logo_2x), url(a.library_logo)].filter(Boolean);
  } catch {}
  return out;
}

// Arregla portadas apaisadas (recortes de la cabecera) y logos que faltan
// cuando Steam tiene las imágenes oficiales. Se hace una vez por juego.
async function repairSteamArt() {
  let fixed = 0;
  const isWide = (rel) => {
    const size = rel ? nativeImage.createFromPath(path.join(MEDIA_DIR, rel)).getSize() : null;
    return !!size && size.width > size.height;
  };
  // Portadas apaisadas: la interfaz las enseña enteras en vez de recortarlas.
  for (const game of db.games) {
    if (game.cover && game.coverWideFor !== game.cover) {
      game.coverWide = isWide(game.cover);
      game.coverWideFor = game.cover;
    }
  }
  for (const game of db.games) {
    if (!game.steamAppId || game.artCheckedAt) continue;
    let landscape = false;
    if (game.cover) {
      const size = nativeImage.createFromPath(path.join(MEDIA_DIR, game.cover)).getSize();
      landscape = size.width > size.height;
    }
    if (game.cover && !landscape && game.logo) {
      game.artCheckedAt = new Date().toISOString();
      continue;
    }
    const assets = await steamAssets(game.steamAppId);
    const swap = async (kind, urls) => {
      for (const u of urls) {
        try {
          const rel = await storeImageFromUrl(game.id, kind, u);
          if (game[kind]) await removeImage(game[kind]);
          game[kind] = rel;
          fixed++;
          return;
        } catch {}
      }
    };
    if (!game.cover || landscape) await swap('cover', assets.cover);
    if (!game.logo) await swap('logo', assets.logo);
    game.coverWide = isWide(game.cover);
    game.coverWideFor = game.cover;
    game.color = computeGameColor(game);
    game.colorFor = game.cover || game.background || null;
    game.artCheckedAt = new Date().toISOString();
    broadcast('game:updated', game);
    saveDb();
    await new Promise((r) => setTimeout(r, 300));
  }
  saveDb();
  return fixed;
}

async function fetchSteamReviews(game, appId) {
  game.reviewsCheckedAt = new Date().toISOString();
  try {
    const res = await net.fetch(`https://store.steampowered.com/appreviews/${appId}?json=1&language=all&purchase_type=all&num_per_page=0`);
    if (!/json/.test(res.headers.get('content-type') || '')) return false;
    const q = (await res.json())?.query_summary;
    if (!(q?.total_reviews > 0)) return false;
    game.communityScore = Math.round((q.total_positive / q.total_reviews) * 100);
    game.reviewDesc = REVIEW_ES[q.review_score_desc] || q.review_score_desc || '';
    game.reviewCount = q.total_reviews;
    return true;
  } catch {
    return false;
  }
}

const REVIEW_ES = {
  'Overwhelmingly Positive': 'Extremadamente positivas',
  'Very Positive': 'Muy positivas',
  Positive: 'Positivas',
  'Mostly Positive': 'Mayormente positivas',
  Mixed: 'Variadas',
  'Mostly Negative': 'Mayormente negativas',
  Negative: 'Negativas',
  'Very Negative': 'Muy negativas',
  'Overwhelmingly Negative': 'Extremadamente negativas',
};

function plainShort(html) {
  return (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const MONTHS = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };
function parseSteamDate(s) {
  const m = s.toLowerCase().match(/(\d{1,2})\s+(\w{3})\w*\.?,?\s+(\d{4})/);
  if (m && MONTHS[m[2]]) return `${m[3]}-${String(MONTHS[m[2]]).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  const d = new Date(s);
  return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}

// Respaldo para juegos que no están en Steam: resumen e imagen de Wikipedia.
async function fetchWikiMetadata(game) {
  for (const lang of ['es', 'en']) {
    const hint = lang === 'es' ? 'videojuego' : 'video game';
    for (const term of searchCandidates(game).slice(0, 3)) {
      try {
        const q = await (
          await net.fetch(
            `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=${encodeURIComponent(`${term} ${hint}`)}`,
            { headers: UA }
          )
        ).json();
        for (const hit of q?.query?.search || []) {
          const title = hit.title.replace(/\s*\(.*\)$/, '');
          if (similarity(title, term) < 0.72) continue;
          const sum = await (
            await net.fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`, { headers: UA })
          ).json();
          const isGame = /videojuego|video game|juego de/i.test(`${sum.description} ${sum.extract}`);
          if (!isGame) continue;
          if (!game.description && sum.extract) game.description = `<p>${sum.extract.replace(/</g, '&lt;')}</p>`;
          if (!game.shortDescription && sum.extract) game.shortDescription = sum.extract;
          const img = sum.originalimage?.source;
          if (img && !/\.svg$/i.test(img)) {
            const portrait = sum.originalimage.height > sum.originalimage.width * 1.05;
            const kind = portrait ? 'cover' : 'background';
            if (!game[kind]) {
              try {
                game[kind] = await storeImageFromUrl(game.id, kind, img);
              } catch {}
            }
          }
          const url = sum.content_urls?.desktop?.page;
          if (url && !game.links.some((l) => l.url === url)) game.links.push({ name: 'Wikipedia', url });
          return true;
        }
      } catch {}
    }
  }
  return false;
}

function needsMetadata(g) {
  return (g.metaVersion || 0) < META_VERSION;
}

// Las reseñas de Steam tienen límite de peticiones: se reintentan cada día.
function needsReviews(g) {
  return g.steamAppId && g.reviewCount == null && (!g.reviewsCheckedAt || Date.now() - new Date(g.reviewsCheckedAt) > 86400000);
}

async function enrichGame(game, { overwrite = false } = {}) {
  let found = false;
  let offline = false;
  if (!game.icon) {
    game.icon = await extractExeIcon(game.id, resolveVars(game.exePath, game) || game.iconSource);
    if (game.icon) broadcast('game:updated', game);
  }
  try {
    let appId = game.steamAppId;
    if (!appId) {
      const hit = await findSteamApp(game);
      if (hit) {
        appId = hit.id;
        // Los nombres sacados de archivos ("BloonsTD6") se cambian por el oficial.
        if (game.nameFromFile && hit.score >= 0.8) {
          game.name = hit.name.replace(/[™®©]/g, '').trim();
          game.nameFromFile = false;
        }
      }
    }
    if (appId) {
      await fetchSteamMetadata(game, appId, { overwrite });
      found = true;
    }
  } catch (err) {
    offline = err.message === 'offline';
  }
  if (!found || !game.cover || !game.description) {
    try {
      found = (await fetchWikiMetadata(game)) || found;
    } catch {}
  }
  if (!game.icon) game.icon = await extractExeIcon(game.id, resolveVars(game.exePath, game));
  if (!offline) game.metaVersion = META_VERSION;
  return found;
}

// ---------------------------------------------------------------------------
// Ranking: juegos que no están en la biblioteca (los que jugaste en otra
// consola, hace años…) y que se añaden solo para puntuarlos. Van aparte, en
// db.rankGames, pero se enriquecen con la misma búsqueda que la biblioteca
// (Steam y, si no está, Wikipedia). Sus imágenes van a media/rk-<id>.
// ---------------------------------------------------------------------------
const RANK_META_FIELDS = ['cover', 'background', 'logo', 'icon', 'description', 'shortDescription', 'genres', 'developers', 'publishers', 'features', 'releaseDate', 'criticScore', 'communityScore', 'reviewDesc', 'reviewCount', 'reviewsCheckedAt', 'screenshots', 'trailer', 'links', 'color', 'colorFor', 'metaVersion'];

function clampScore(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(10, Math.round(n * 10) / 10)) : null;
}

function cleanRankFields(f, game = {}) {
  const out = {};
  if ('name' in f) out.name = String(f.name || '').replace(/\s+/g, ' ').trim().slice(0, 120) || game.name;
  // Estado: 'rated' (con nota), 'notrec' (jugado y no lo recomiendas) o 'pending'.
  if ('status' in f) out.status = ['rated', 'notrec', 'pending'].includes(f.status) ? f.status : 'rated';
  if ('score' in f) out.score = f.score == null || f.score === '' ? null : clampScore(f.score);
  if ('platform' in f) out.platform = String(f.platform || '').trim().slice(0, 30);
  if ('note' in f) out.note = String(f.note || '').trim().slice(0, 120);
  if ('playedYear' in f) {
    const y = parseInt(f.playedYear, 10);
    out.playedYear = y >= 1970 && y <= new Date().getFullYear() + 1 ? y : null;
  }
  return out;
}

function newRankGame(f) {
  return {
    id: f.id || `rk-${uid()}`,
    name: '',
    score: null,
    status: 'rated',
    platform: '',
    note: '',
    playedYear: null,
    added: f.added || new Date().toISOString(),
    steamAppId: f.appId ? String(f.appId) : null,
    links: [],
    description: '',
    genres: [],
    developers: [],
    publishers: [],
    features: [],
    screenshots: [],
    metaVersion: 0,
    metaState: 'pending',
    ...cleanRankFields({ name: f.name, score: f.score, status: f.status || (f.score == null ? 'pending' : 'rated'), platform: f.platform, note: f.note, playedYear: f.playedYear }),
  };
}

// Borra lo descargado (al cambiar de juego en Steam o al volver a buscar).
async function resetRankMeta(game) {
  await fsp.rm(path.join(MEDIA_DIR, game.id), { recursive: true, force: true }).catch(() => {});
  for (const k of RANK_META_FIELDS) delete game[k];
  Object.assign(game, { links: [], description: '', genres: [], developers: [], publishers: [], features: [], screenshots: [], metaVersion: 0, metaState: 'pending' });
}

// Los de la versión 2.3 se guardaban en los ajustes (settings.rankExtra).
function migrateRankExtra() {
  db.rankGames = db.rankGames || [];
  // Una búsqueda cortada a medias (la app se cerró) vuelve a la cola.
  for (const g of db.rankGames) if (g.metaState === 'loading') g.metaState = 'pending';
  const old = db.settings.rankExtra;
  if (!Array.isArray(old) || !old.length) return;
  db.rankGames = db.rankGames || [];
  for (const e of old) {
    if (!e?.name || db.rankGames.some((r) => r.id === `rk-${e.id}`)) continue;
    db.rankGames.push(newRankGame({ ...e, id: `rk-${e.id}` }));
  }
  db.settings.rankExtra = [];
  saveDb();
}

function sameGame(a, b) {
  return (a.steamAppId && b.steamAppId && String(a.steamAppId) === String(b.steamAppId)) || (normalize(a.name) && normalize(a.name) === normalize(b.name));
}

// Si un juego del ranking acaba en la biblioteca (lo instalas o lo importas),
// su nota y su comentario pasan a la ficha de la biblioteca.
async function mergeRankIntoLibrary() {
  const merged = [];
  for (const r of [...(db.rankGames || [])]) {
    if (r.metaState === 'loading') continue;
    const g = db.games.find((x) => sameGame(x, r));
    if (!g) continue;
    if (g.userScore == null && r.score != null && (r.status || 'rated') === 'rated') g.userScore = Math.round(r.score * 10);
    else if (g.userScore == null && r.status && r.status !== 'rated') g.rankStatus = r.status;
    if (!g.rankNote && r.note) g.rankNote = r.note;
    db.rankGames = db.rankGames.filter((x) => x.id !== r.id);
    await fsp.rm(path.join(MEDIA_DIR, r.id), { recursive: true, force: true }).catch(() => {});
    merged.push({ id: r.id, name: g.name, gameId: g.id });
    broadcast('game:updated', g);
  }
  if (merged.length) {
    saveDb();
    broadcast('rank:merged', merged);
  }
  return merged;
}

// Juegos de consola que no están en Steam: la imagen de la ficha de Wikipedia
// (casi siempre la carátula) y, de Wikidata, año, géneros y estudio.
async function fetchWikiExtras(game) {
  const getJson = async (url) => (await net.fetch(url, { headers: UA })).json();
  let lang = 'en';
  let title = null;
  const wl = (game.links || []).find((l) => /wikipedia\.org\/wiki\//.test(l.url));
  if (wl) {
    const m = wl.url.match(/^https:\/\/(\w+)\.wikipedia\.org\/wiki\/(.+)$/);
    if (m) [lang, title] = [m[1], decodeURIComponent(m[2]).replace(/_/g, ' ')];
  }
  if (!title) {
    for (const [lg, hint] of [['en', 'video game'], ['es', 'videojuego']]) {
      const q = await getJson(`https://${lg}.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=${encodeURIComponent(`${game.name} ${hint}`)}`).catch(() => null);
      const hit = (q?.query?.search || []).find((h) => similarity(h.title.replace(/\s*\(.*\)$/, ''), game.name) >= 0.72);
      if (hit) {
        [lang, title] = [lg, hit.title];
        break;
      }
    }
  }
  if (!title) return false;
  // pilicense=any: las carátulas son imágenes no libres y sin esto no salen.
  const page = async (lg, t) => {
    const j = await getJson(`https://${lg}.wikipedia.org/w/api.php?action=query&format=json&prop=pageimages|pageprops|langlinks&piprop=original&pilicense=any&lllang=en&redirects=1&titles=${encodeURIComponent(t)}`).catch(() => null);
    return Object.values(j?.query?.pages || {})[0] || null;
  };
  let p = await page(lang, title);
  if (!p) return false;
  // La carátula suele estar en la versión inglesa aunque la española no la tenga.
  if (!p.original && lang !== 'en' && p.langlinks?.[0]?.['*']) {
    const en = await page('en', p.langlinks[0]['*']);
    if (en?.original) p = { ...p, original: en.original };
  }
  let got = false;
  const img = p.original;
  if (img?.source && !/\.svg$/i.test(img.source)) {
    const kind = img.height >= img.width * 0.9 ? 'cover' : 'background';
    if (!game[kind]) {
      try {
        game[kind] = await storeImageFromUrl(game.id, kind, img.source);
        got = true;
      } catch {}
    }
  }
  const qid = p.pageprops?.wikibase_item;
  if (qid) {
    try {
      const claims = (await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${qid}`))?.entities?.[qid]?.claims || {};
      const ids = (prop, n) => (claims[prop] || []).map((c) => c.mainsnak?.datavalue?.value?.id).filter(Boolean).slice(0, n);
      const genreIds = ids('P136', 4);
      const devIds = ids('P178', 2);
      const pubIds = ids('P123', 2);
      const all = [...new Set([...genreIds, ...devIds, ...pubIds])];
      const labels = {};
      if (all.length) {
        const ents = (await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=es|en&ids=${all.join('|')}`))?.entities || {};
        for (const [id, e] of Object.entries(ents)) labels[id] = e.labels?.es?.value || e.labels?.en?.value;
      }
      const names = (list) => list.map((id) => labels[id]).filter(Boolean).map((s) => s.charAt(0).toUpperCase() + s.slice(1));
      if (!game.genres?.length && genreIds.length) game.genres = names(genreIds).map((g) => g.replace(/^Videojuego de /i, '').replace(/^\w/, (c) => c.toUpperCase()));
      if (!game.developers?.length && devIds.length) game.developers = names(devIds);
      if (!game.publishers?.length && pubIds.length) game.publishers = names(pubIds);
      // La fecha más antigua: el lanzamiento original, no las reediciones.
      const dates = (claims.P577 || []).map((c) => c.mainsnak?.datavalue?.value?.time).filter(Boolean).map((t) => t.slice(1, 11).replace(/-00/g, '-01')).sort();
      if (!game.releaseDate && dates[0]) game.releaseDate = dates[0];
      got = got || genreIds.length > 0 || dates.length > 0;
    } catch {}
  }
  return got;
}

let rankBusy = false;
let rankAgain = false;
async function enrichRankGames() {
  if (rankBusy) return void (rankAgain = true);
  rankBusy = true;
  try {
    // Cada uno se intenta una vez por pasada: sin conexión se queda pendiente
    // y se reintenta en el próximo arranque o al añadir otro.
    const todo = (db.rankGames || []).filter((g) => (g.metaVersion || 0) < META_VERSION);
    for (const game of todo) {
      if (!db.rankGames.includes(game)) continue;
      game.metaState = 'loading';
      broadcast('rank:updated', game);
      let found = false;
      try {
        found = await enrichGame(game);
      } catch {}
      if (!game.steamAppId && (!game.cover || !game.genres?.length || !game.releaseDate)) {
        found = (await fetchWikiExtras(game).catch(() => false)) || found;
      }
      game.color = computeGameColor(game);
      game.colorFor = game.cover || game.background || null;
      game.metaState = found ? 'ok' : game.metaVersion === META_VERSION ? 'none' : 'offline';
      broadcast('rank:updated', game);
      saveDb();
      await new Promise((r) => setTimeout(r, 250));
    }
    await mergeRankIntoLibrary();
  } finally {
    rankBusy = false;
    if (rankAgain) {
      rankAgain = false;
      setTimeout(() => enrichRankGames().catch(() => {}), 200);
    }
  }
}

// Cola en segundo plano: completa uno a uno los juegos que lo necesitan.
// ---------------------------------------------------------------------------
// Miniaturas de imágenes (se generan una vez y se guardan en data/thumbs)
// ---------------------------------------------------------------------------
const THUMB_DIR = path.join(DATA_DIR, 'thumbs');
const thumbJobs = new Map();
// Miniaturas huérfanas (juego borrado o imagen cambiada): se borran al arrancar.
async function cleanThumbs() {
  let removed = 0;
  let names = [];
  try {
    names = await fsp.readdir(THUMB_DIR);
  } catch {
    return 0;
  }
  // Cada miniatura se llama como su imagen con «/» cambiadas por «_» más «.w640.jpg».
  const valid = new Set();
  const walk = async (dir, rel) => {
    for (const e of await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const r = rel ? `${rel}_${e.name}` : e.name;
      if (e.isDirectory()) await walk(path.join(dir, e.name), r);
      else valid.add(r);
    }
  };
  await walk(MEDIA_DIR, '');
  if (!valid.size) return 0;
  for (const name of names) {
    const src = name.replace(/\.w\d+\.(png|jpg)$/, '');
    if (src === name || valid.has(src)) continue;
    await fsp.rm(path.join(THUMB_DIR, name), { force: true }).catch(() => {});
    removed++;
  }
  return removed;
}

function thumbFor(file, rel, width) {
  const w = Math.min(1600, Math.ceil(width / 80) * 80);
  const png = /\.png$/i.test(file);
  const out = path.join(THUMB_DIR, `${rel.replace(/[\\/]/g, '_')}.w${w}.${png ? 'png' : 'jpg'}`);
  if (thumbJobs.has(out)) return thumbJobs.get(out);
  const job = (async () => {
    try {
      await fsp.access(out);
      return out;
    } catch {}
    try {
      const img = nativeImage.createFromPath(file);
      if (img.isEmpty() || img.getSize().width <= w) return file;
      const small = img.resize({ width: w, quality: 'good' });
      await fsp.mkdir(THUMB_DIR, { recursive: true });
      await fsp.writeFile(out, png ? small.toPNG() : small.toJPEG(86));
      return out;
    } catch {
      return file;
    }
  })();
  thumbJobs.set(out, job);
  job.finally(() => setTimeout(() => thumbJobs.delete(out), 5000));
  return job;
}

// ---------------------------------------------------------------------------
// Logros de Steam por juego: lista pública con nombre, descripción, icono y
// porcentaje global. Se guarda en disco una semana.
// ---------------------------------------------------------------------------
const ACH_DIR = path.join(DATA_DIR, 'achievements');
const ACH_TTL = 7 * 86400000;

async function fetchSteamAchievements(game, force = false) {
  if (!game?.steamAppId) return null;
  const file = path.join(ACH_DIR, `${game.steamAppId}.json`);
  let cached = null;
  try {
    cached = JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch {}
  if (cached && !force && Date.now() - cached.fetched < ACH_TTL) return cached;
  try {
    const res = await net.fetch(`https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/?appid=${game.steamAppId}&language=spanish`);
    if (!res.ok) throw new Error(`Steam respondió ${res.status}`);
    const json = await res.json();
    const base = `https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/${game.steamAppId}/`;
    const list = (json.response?.achievements || [])
      .filter((a) => !a.archived)
      .map((a) => ({
        id: a.internal_name,
        name: a.localized_name || a.internal_name,
        desc: a.localized_desc || '',
        icon: a.icon ? base + a.icon : '',
        iconGray: a.icon_gray ? base + a.icon_gray : '',
        hidden: !!a.hidden,
        pct: parseFloat(a.player_percent_unlocked) || 0,
      }));
    const data = { appId: game.steamAppId, fetched: Date.now(), list };
    await fsp.mkdir(ACH_DIR, { recursive: true });
    await fsp.writeFile(file, JSON.stringify(data));
    achListCache.set(String(game.steamAppId), list);
    if (game.achTotal !== list.length) {
      game.achTotal = list.length;
      saveDb();
      broadcast('game:updated', game);
    }
    return data;
  } catch (err) {
    // Sin conexión: mejor la copia vieja que nada.
    if (cached) return cached;
    throw err;
  }
}

// En segundo plano, poco a poco, para tener el total de logros de cada juego.
async function prefetchAchievements() {
  for (const g of db.games.filter((x) => x.steamAppId && x.achTotal == null)) {
    try {
      await fetchSteamAchievements(g);
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
}

// ---------------------------------------------------------------------------
// Detector de logros: lee los archivos donde los emuladores de Steam (GSE /
// Goldberg, CODEX, RUNE, OnlineFix, EMPRESS) apuntan lo que vas consiguiendo,
// y los vigila para avisar en cuanto desbloqueas uno.
// ---------------------------------------------------------------------------
function emuAchRoots() {
  const A = process.env.APPDATA || '';
  const P = process.env.PUBLIC || 'C:\\Users\\Public';
  return [
    ['GSE', path.join(A, 'GSE Saves')],
    ['Goldberg', path.join(A, 'Goldberg SteamEmu Saves')],
    ['CODEX', path.join(P, 'Documents', 'Steam', 'CODEX')],
    ['RUNE', path.join(P, 'Documents', 'Steam', 'RUNE')],
    ['CODEX', path.join(A, 'Steam', 'CODEX')],
    ['OnlineFix', path.join(P, 'Documents', 'OnlineFix')],
    ['EMPRESS', path.join(A, 'EMPRESS')],
  ];
}

// AppIDs con los que el emulador puede guardar el juego: el de Steam y el
// de steam_appid.txt junto al ejecutable (a veces no coinciden).
function emuAppIds(game) {
  const ids = new Set(game.steamAppId ? [String(game.steamAppId)] : []);
  const dir = game.installDir || (game.exePath && path.dirname(game.exePath));
  if (dir) {
    for (const f of [path.join(dir, 'steam_appid.txt'), path.join(dir, 'steam_settings', 'steam_appid.txt')]) {
      try {
        const id = fs.readFileSync(f, 'utf8').trim();
        if (/^\d+$/.test(id)) ids.add(id);
      } catch {}
    }
  }
  return [...ids];
}

function parseIni(text) {
  const out = {};
  let sec = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const m = line.match(/^\[(.+)\]$/);
    if (m) out[(sec = m[1])] = {};
    else if (sec && line.includes('=')) {
      const i = line.indexOf('=');
      out[sec][line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    }
  }
  return out;
}

// { nombreInterno: msDesbloqueo } de un archivo de logros, sea JSON o INI.
function readAchFile(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  } catch {
    return null;
  }
  const out = {};
  const when = (t) => (+t > 0 ? (+t < 1e12 ? +t * 1000 : +t) : Date.now());
  if (file.endsWith('.json')) {
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      return null;
    }
    // GSE/Goldberg: { "ACH": { earned, earned_time } }. Su steam_settings
    // trae una lista (array) con las definiciones: eso no son desbloqueos.
    if (!json || Array.isArray(json)) return null;
    for (const [id, v] of Object.entries(json)) if (v && (v.earned === true || v.earned === 1)) out[id] = when(v.earned_time);
    return out;
  }
  for (const [id, v] of Object.entries(parseIni(text))) {
    if (/^steamachievements$/i.test(id)) continue;
    const got = v.achieved ?? v.unlocked;
    if (got === '1' || /^true$/i.test(got || '')) out[id] = when(v.unlocktime ?? v.timestamp ?? v.time);
  }
  return out;
}

// Qué AppIDs tiene cada emulador: se lista cada carpeta una vez por lectura
// en vez de probar todas las rutas posibles de todos los juegos.
function emuAchIndex() {
  return emuAchRoots().map(([name, root]) => {
    let ids = new Set();
    try {
      ids = new Set(fs.readdirSync(root));
    } catch {}
    return [name, root, ids];
  });
}

function readEmuAch(game, index = emuAchIndex()) {
  const found = {};
  let source = null;
  for (const appId of emuAppIds(game)) {
    for (const [name, root, ids] of index) {
      if (!ids.has(appId)) continue;
      const base = path.join(root, appId);
      for (const f of [
        path.join(base, 'achievements.json'),
        path.join(base, 'achievements.ini'),
        path.join(base, 'Stats', 'Achievements.ini'),
        path.join(base, 'remote', appId, 'achievements.json'),
      ]) {
        const got = readAchFile(f);
        if (!got) continue;
        source = source || name;
        for (const [id, t] of Object.entries(got)) found[id] = Math.min(found[id] || Infinity, t);
      }
    }
  }
  return source ? { source, found } : null;
}

// Listas de Steam en memoria: el inicio las consulta en cada refresco.
const achListCache = new Map();
async function cachedAchList(game) {
  const key = String(game.steamAppId);
  if (achListCache.has(key)) return achListCache.get(key);
  let list = null;
  try {
    list = JSON.parse(await fsp.readFile(path.join(ACH_DIR, `${key}.json`), 'utf8')).list;
  } catch {
    try {
      list = (await fetchSteamAchievements(game))?.list || null;
    } catch {}
  }
  if (list) achListCache.set(key, list);
  return list;
}

let achSyncing = null;
async function syncEmuAchievements({ notify = true } = {}) {
  if (achSyncing) return achSyncing;
  achSyncing = (async () => {
    const news = [];
    const index = emuAchIndex();
    for (const game of db.games) {
      const r = readEmuAch(game, index);
      if (!r) continue;
      const list = game.steamAppId ? await cachedAchList(game) : null;
      // Los nombres internos se comparan sin mayúsculas con la lista de Steam.
      const byLower = new Map((list || []).map((a) => [a.id.toLowerCase(), a]));
      const have = { ...(game.achUnlocked || {}) };
      const fresh = [];
      for (const [raw, t] of Object.entries(r.found)) {
        const a = byLower.get(raw.toLowerCase());
        const id = a ? a.id : raw;
        if (list && !a) continue;
        if (have[id]) continue;
        have[id] = new Date(t).toISOString();
        fresh.push(a || { id, name: id, desc: '', icon: '' });
      }
      const changed = fresh.length || game.achSource !== r.source;
      game.achSource = r.source;
      if (!changed) continue;
      game.achUnlocked = have;
      saveDb();
      broadcast('game:updated', game);
      if (fresh.length) news.push({ game, fresh });
    }
    if (news.length) announceAch(news, notify);
    return news.reduce((n, x) => n + x.fresh.length, 0);
  })().finally(() => (achSyncing = null));
  return achSyncing;
}

function announceAch(news, notify) {
  const total = news.reduce((n, x) => n + x.fresh.length, 0);
  // Al arrancar se ponen al día de golpe: un resumen, no cien avisos.
  if (!notify) {
    broadcast('ach:synced');
    broadcast('toast', { type: 'success', text: `🏆 Detectados ${total} logros nuevos en ${news.length} ${news.length === 1 ? 'juego' : 'juegos'}` });
    return;
  }
  for (const { game, fresh } of news) {
    broadcast('ach:unlocked', { gameId: game.id, gameName: game.name, items: fresh.slice(0, 6) });
    if (db.settings.achNotify === false || !Notification.isSupported()) continue;
    // Con el juego delante, Arcalis está minimizada: aviso de Windows.
    if (win && !win.isDestroyed() && win.isFocused()) continue;
    for (const a of fresh.slice(0, 3)) {
      (async () => {
        let icon;
        try {
          if (a.icon) icon = nativeImage.createFromBuffer(Buffer.from(await (await net.fetch(a.icon)).arrayBuffer()));
        } catch {}
        new Notification({ title: `🏆 ¡Logro desbloqueado! · ${game.name}`, body: a.desc ? `${a.name}\n${a.desc}` : a.name, icon }).show();
      })();
    }
  }
}

const achWatchers = [];
function watchEmuAchievements() {
  let timer = null;
  for (const [, root] of emuAchRoots()) {
    if (!fs.existsSync(root) || achWatchers.some((w) => w.root === root)) continue;
    try {
      const w = fs.watch(root, { recursive: true }, (_ev, name) => {
        if (name && !/achievements\.(json|ini)$/i.test(name)) return;
        clearTimeout(timer);
        timer = setTimeout(() => syncEmuAchievements().catch(() => {}), 1200);
      });
      w.on('error', () => {});
      w.root = root;
      achWatchers.push(w);
    } catch {}
  }
}

// Logros de juegos desbloqueados más recientes, con nombre e icono de Steam.
async function recentGameAch(limit = 12) {
  const all = [];
  for (const g of db.games) for (const [id, at] of Object.entries(g.achUnlocked || {})) all.push({ g, id, at });
  all.sort((a, b) => b.at.localeCompare(a.at));
  const out = [];
  const lists = new Map();
  for (const x of all) {
    if (out.length >= limit) break;
    if (!x.g.steamAppId) continue;
    if (!lists.has(x.g.id)) lists.set(x.g.id, await cachedAchList(x.g));
    const a = lists.get(x.g.id)?.find((y) => y.id === x.id);
    if (a) out.push({ gameId: x.g.id, gameName: x.g.name, at: x.at, name: a.name, desc: a.desc, icon: a.icon, pct: a.pct });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Analizador de virus: Microsoft Defender por línea de comandos. Solo informa;
// no borra ni pone nada en cuarentena por su cuenta.
// ---------------------------------------------------------------------------
function defenderExe() {
  const plat = path.join(process.env.PROGRAMDATA || 'C:\\ProgramData', 'Microsoft', 'Windows Defender', 'Platform');
  try {
    const vers = fs.readdirSync(plat).filter((d) => fs.existsSync(path.join(plat, d, 'MpCmdRun.exe'))).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (vers.length) return path.join(plat, vers.at(-1), 'MpCmdRun.exe');
  } catch {}
  const pf = path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Windows Defender', 'MpCmdRun.exe');
  return fs.existsSync(pf) ? pf : null;
}

let scanChild = null;
let scanCancelled = false;
function defenderScan(target) {
  const exe = defenderExe();
  if (!exe) return Promise.reject(new Error('Microsoft Defender no está disponible en este equipo'));
  return new Promise((resolve, reject) => {
    scanChild = execFile(exe, ['-Scan', '-ScanType', '3', '-File', target, '-DisableRemediation'], { windowsHide: true, maxBuffer: 8 << 20, timeout: 3600_000 }, (err, stdout) => {
      scanChild = null;
      const code = err ? err.code : 0;
      const out = String(stdout || '');
      if (scanCancelled) return reject(new Error('cancelado'));
      if (code !== 0 && code !== 2) {
        const why = out.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).pop();
        return reject(new Error(why || `Defender no pudo analizar (código ${code}). ¿Usas otro antivirus?`));
      }
      const threats = [];
      for (const line of out.split(/\r?\n/)) {
        const t = line.match(/^\s*Threat\s*:\s*(.+)$/i);
        if (t) threats.push({ name: t[1].trim(), files: [] });
        const f = line.match(/^\s*(?:file|containerfile)\s*:\s*(.+)$/i);
        if (f && threats.length) threats.at(-1).files.push(f[1].trim());
      }
      if (code === 2 && !threats.length) threats.push({ name: 'Amenaza detectada', files: [] });
      resolve(threats);
    });
  });
}

function gameDir(game) {
  return game.installDir || (game.exePath && path.dirname(game.exePath)) || '';
}

// Carpetas de la biblioteca, sin repetir (varios juegos pueden compartir una).
function libraryScanTargets() {
  const seen = new Set();
  return db.games
    .filter((g) => gameDir(g))
    .filter((g) => {
      const dir = path.resolve(gameDir(g)).toLowerCase();
      if (seen.has(dir)) return false;
      seen.add(dir);
      return true;
    })
    .map((g) => ({ gameId: g.id }));
}

// targets: [{ gameId } | { folder }]. Va uno a uno, contando el progreso.
// auto: el análisis semanal en segundo plano; se aparta si juegas o si
// pides un análisis a mano.
let scanJob = null;
let scanAuto = false;
async function runScan(targets, { auto = false } = {}) {
  if (scanJob) {
    if (!scanAuto || auto) throw new Error('Ya hay un análisis en marcha');
    scanCancelled = true;
    try {
      scanChild?.kill();
    } catch {}
    await scanJob.catch(() => {});
  }
  scanAuto = auto;
  scanJob = scanTargets(targets, auto);
  try {
    return await scanJob;
  } finally {
    scanJob = null;
    scanAuto = false;
  }
}

async function scanTargets(targets, auto) {
  scanCancelled = false;
  const results = [];
  for (let i = 0; i < targets.length; i++) {
    if (scanCancelled || (auto && running.size)) break;
    const t = targets[i];
    const game = t.gameId && db.games.find((g) => g.id === t.gameId);
    const dir = (game ? gameDir(game) : t.folder || '').replace(/[\\/]+$/, '');
    const res = { ...t, name: game ? game.name : path.basename(t.folder || '') || t.folder, dir, auto };
    broadcast('scan:progress', { i, total: targets.length, ...res });
    if (!dir || !fs.existsSync(dir)) res.error = 'La carpeta no existe';
    else {
      try {
        res.threats = await defenderScan(dir);
      } catch (err) {
        if (scanCancelled || (auto && running.size)) break;
        res.error = err.message;
      }
    }
    if (game && res.threats) {
      game.scan = { at: new Date().toISOString(), threats: res.threats };
      saveDb();
      broadcast('game:updated', game);
    }
    results.push(res);
    broadcast('scan:item', res);
  }
  const cancelled = scanCancelled || results.length < targets.length;
  return { results, cancelled };
}

// Análisis semanal: se comprueba al abrir y cada hora; solo arranca si
// Arcalis lleva un rato abierta y no estás jugando.
const AUTO_SCAN_EVERY = 7 * 86400000;
function autoScanDue() {
  if (db.settings.autoScan === false || !defenderExe()) return false;
  return Date.now() - new Date(db.settings.lastAutoScan || 0) >= AUTO_SCAN_EVERY;
}

async function autoScanTick() {
  if (!autoScanDue() || scanJob || running.size) return;
  // Avanza por partes: lo analizado esta semana (también a mano) no se repite,
  // así cada rato libre suma aunque te pongas a jugar enseguida.
  const fresh = (g) => g?.scan && Date.now() - new Date(g.scan.at) < AUTO_SCAN_EVERY;
  const all = libraryScanTargets();
  const targets = all.filter((t) => !fresh(db.games.find((g) => g.id === t.gameId)));
  if (!all.length) return;
  broadcast('scan:auto', { state: 'start', total: targets.length });
  let res;
  try {
    res = await runScan(targets, { auto: true });
  } catch {
    return;
  }
  // Interrumpido (has abierto un juego o un análisis a mano): se reintenta luego.
  if (res.cancelled) return broadcast('scan:auto', { state: 'paused' });
  db.settings.lastAutoScan = new Date().toISOString();
  saveDb();
  // El resumen cubre toda la biblioteca, también lo analizado en otros ratos.
  const bad = all
    .map((t) => db.games.find((g) => g.id === t.gameId))
    .filter((g) => g?.scan?.threats.length)
    .map((g) => ({ gameId: g.id, name: g.name, threats: g.scan.threats }));
  broadcast('scan:auto', { state: 'done', total: all.length, threats: bad });
  if (bad.length && Notification.isSupported()) {
    new Notification({ title: '⚠ Arcalis · análisis semanal', body: `Microsoft Defender ha encontrado amenazas en: ${bad.map((r) => r.name).join(', ')}` }).show();
  }
}

let enrichRunning = false;
let enrichAgain = false;
async function enrichLibrary({ force = false, progress } = {}) {
  if (enrichRunning) {
    enrichAgain = true;
    return { added: 0, updated: 0 };
  }
  enrichRunning = true;
  let updated = 0;
  try {
    const todo = db.games.filter((g) => force ? !g.cover || !g.background || !g.description || !g.logo || !g.screenshots?.length : needsMetadata(g));
    let next = 0;
    let done = 0;
    // Tres juegos a la vez: bastante más rápido sin llegar al límite de Steam.
    const worker = async () => {
      while (next < todo.length) {
        const game = todo[next++];
        const text = `Descargando info de ${game.name}`;
        progress?.(`${text} (${done + 1}/${todo.length})`);
        broadcast('meta:progress', { text, done, total: todo.length, gameId: game.id });
        const before = JSON.stringify([game.cover, game.background, game.logo, game.description.length, game.screenshots?.length]);
        await enrichGame(game);
        game.color = computeGameColor(game);
        game.colorFor = game.cover || game.background || null;
        done++;
        if (JSON.stringify([game.cover, game.background, game.logo, game.description.length, game.screenshots?.length]) !== before) updated++;
        broadcast('game:updated', game);
        saveDb();
        await new Promise((r) => setTimeout(r, 200));
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    await mergeRankIntoLibrary().catch(() => {});
    // Lo importante ya está; las reseñas siguen sin barra de progreso.
    broadcast('meta:progress', null);
    if (todo.length) await repairGenericIcons().catch(() => {});
    for (const game of db.games.filter(needsReviews)) {
      if (await fetchSteamReviews(game, game.steamAppId)) broadcast('game:updated', game);
      else if (!game.reviewCount) break;
      saveDb();
      await new Promise((r) => setTimeout(r, 400));
    }
  } finally {
    enrichRunning = false;
    broadcast('meta:progress', null);
    if (enrichAgain) {
      enrichAgain = false;
      setTimeout(() => enrichLibrary().catch(() => {}), 200);
    }
  }
  return { added: 0, updated };
}

async function fillMissingMetadata(progress) {
  return enrichLibrary({ force: true, progress });
}

async function autoMetadata(game) {
  return enrichGame(game);
}

// ---------------------------------------------------------------------------
// IPC
// ---------------------------------------------------------------------------
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  });
}

function registerIpc() {
  handle('db:load', () => ({ games: db.games, sessions: db.sessions, rankGames: db.rankGames || [], settings: db.settings, running: runningSnapshot(), timer: timerSnapshot(), mediaRoot: 'media://local/' }));

  handle('game:update', (id, patch) => {
    const game = db.games.find((g) => g.id === id);
    if (!game) throw new Error('Juego no encontrado');
    Object.assign(game, patch);
    saveDb();
    return game;
  });

  handle('ach:get', (id, force) => fetchSteamAchievements(db.games.find((g) => g.id === id), force));
  handle('ach:sync', () => syncEmuAchievements());
  handle('ach:recent', (limit) => recentGameAch(limit));
  handle('scan:run', (targets) => runScan(targets));
  handle('scan:status', () => ({ available: !!defenderExe(), auto: db.settings.autoScan !== false, last: db.settings.lastAutoScan || null, next: db.settings.lastAutoScan ? new Date(new Date(db.settings.lastAutoScan).getTime() + AUTO_SCAN_EVERY).toISOString() : null, running: scanAuto ? 'auto' : scanJob ? 'manual' : null }));
  handle('scan:cancel', () => {
    scanCancelled = true;
    try {
      scanChild?.kill();
    } catch {}
  });
  handle('scan:available', () => !!defenderExe());

  handle('game:create', (fields) => {
    const game = newGame(fields);
    db.games.push(game);
    saveDb();
    return game;
  });

  handle('game:delete', async (ids) => {
    const kept = [];
    for (const id of ids) {
      // Un juego con nota no desaparece del ranking al quitarlo de la biblioteca.
      const g = db.games.find((x) => x.id === id);
      if (g && (g.userScore != null || g.rankStatus) && db.settings.rankKeepDeleted !== false && !(db.rankGames || []).some((r) => sameGame(r, g))) {
        db.rankGames.push(newRankGame({ name: g.name, appId: g.steamAppId, score: g.userScore != null ? g.userScore / 10 : null, status: g.userScore != null ? 'rated' : g.rankStatus, note: g.rankNote, platform: 'PC' }));
        kept.push(g.name);
      }
      db.games = db.games.filter((g) => g.id !== id);
      db.sessions = db.sessions.filter((s) => s.gameId !== id);
      await fsp.rm(path.join(MEDIA_DIR, id), { recursive: true, force: true }).catch(() => {});
    }
    saveDb();
    if (kept.length) {
      broadcast('rank:reload', kept);
      enrichRankGames().catch(() => {});
    }
    return true;
  });

  handle('rank:add', (fields) => {
    const game = newRankGame(fields || {});
    if (!game.name) throw new Error('Falta el nombre del juego');
    db.rankGames.push(game);
    saveDb();
    enrichRankGames().catch(() => {});
    return game;
  });
  handle('rank:update', async (id, patch = {}) => {
    const game = (db.rankGames || []).find((g) => g.id === id);
    if (!game) throw new Error('Ese juego ya no está en el ranking');
    Object.assign(game, cleanRankFields(patch, game));
    // Otro juego de Steam (o «volver a buscar»): fuera lo descargado y a buscar de nuevo.
    const newApp = 'appId' in patch ? (patch.appId ? String(patch.appId) : null) : game.steamAppId;
    if (patch.refresh || newApp !== game.steamAppId) {
      await resetRankMeta(game);
      game.steamAppId = newApp;
      enrichRankGames().catch(() => {});
    }
    saveDb();
    return game;
  });
  handle('rank:delete', async (id) => {
    db.rankGames = (db.rankGames || []).filter((g) => g.id !== id);
    await fsp.rm(path.join(MEDIA_DIR, id), { recursive: true, force: true }).catch(() => {});
    saveDb();
    return true;
  });

  handle('game:launch', (id) => launchGame(id));
  handle('game:stopTracking', (id) => {
    const r = running.get(id);
    if (r) r.stoppedByUser = true;
    endSession(id);
  });
  handle('diag:run', (id, failure) => diagnoseGame(id, failure || {}));
  handle('diag:fix', (id, fix) => diagnoseFix(id, fix));

  handle('timer:start', (opts) => startTimer(opts || {}));
  handle('timer:cancel', () => clearTimer());
  handle('timer:get', () => timerSnapshot());

  handle('focus:set', (on) => {
    db.settings.focusMode = !!on;
    saveDb();
    applyFocusMode();
    return db.settings.focusMode;
  });
  handle('app:loginItem', (on) => {
    if (on != null) app.setLoginItemSettings({ openAtLogin: !!on });
    return app.getLoginItemSettings().openAtLogin;
  });
  handle('app:quit', () => {
    quitting = true;
    app.quit();
  });

  handle('game:openFolder', (id) => {
    const game = db.games.find((g) => g.id === id);
    const dir = game && (game.installDir || (game.exePath && path.dirname(game.exePath)));
    if (!dir || !fs.existsSync(dir)) throw new Error('La carpeta de instalación no existe');
    focusLeftOnPurpose = true;
    shell.openPath(dir);
  });

  handle('game:setImage', async (id, kind, source) => {
    const game = db.games.find((g) => g.id === id);
    if (!game) throw new Error('Juego no encontrado');
    let rel = null;
    if (source?.type === 'file') rel = await storeImageFromFile(id, kind, source.value);
    else if (source?.type === 'url') rel = await storeImageFromUrl(id, kind, source.value);
    else if (source?.type === 'exe') rel = await extractExeIcon(id, resolveVars(game.exePath, game));
    await removeImage(game[kind]);
    game[kind] = rel;
    fillGameColors();
    saveDb();
    return game;
  });

  handle('game:addExe', (exePath) => addFromExe(exePath));
  handle('game:addShortcut', async (file) => {
    const r = await addFromShortcut(file);
    if (!r) throw new Error(`${path.basename(file)} no apunta a un juego`);
    saveDb();
    enrichLibrary().catch(() => {});
    return r.game;
  });
  handle('meta:refresh', async (id) => {
    const game = db.games.find((g) => g.id === id);
    if (!game) throw new Error('Juego no encontrado');
    const found = await enrichGame(game, { overwrite: true });
    fillGameColors();
    saveDb();
    if (!found) throw new Error(`No se ha encontrado información de ${game.name}. Prueba a buscarlo con otro nombre.`);
    return game;
  });

  handle('meta:search', (term) => steamSearch(term));
  handle('meta:apply', async (id, appId, overwrite) => {
    const game = db.games.find((g) => g.id === id);
    await fetchSteamMetadata(game, appId, { overwrite });
    fillGameColors();
    saveDb();
    return game;
  });

  handle('session:add', (gameId, seconds, when) => {
    const game = db.games.find((g) => g.id === gameId);
    if (!game) throw new Error('Juego no encontrado');
    const end = when ? new Date(when) : new Date();
    db.sessions.push({ gameId, start: new Date(end - seconds * 1000).toISOString(), end: end.toISOString(), seconds, manual: true });
    game.playtime = (game.playtime || 0) + seconds;
    saveDb();
    return game;
  });

  handle('settings:set', (patch) => {
    Object.assign(db.settings, patch);
    if ('fullscreen' in patch && win) win.setFullScreen(patch.fullscreen !== false);
    saveDb();
    return db.settings;
  });

  handle('import:run', async (kind, arg) => {
    const progress = (text) => broadcast('import:progress', text);
    let res;
    if (kind === 'playnite') res = await importPlaynite(progress);
    else if (kind === 'steam') res = await importSteam(progress);
    else if (kind === 'epic') res = await importEpic(progress);
    else if (kind === 'metadata') res = await fillMissingMetadata(progress);
    else if (kind === 'shortcuts') {
      let folder = arg;
      if (!folder) {
        const r = await dialog.showOpenDialog(win, { title: 'Carpeta con accesos directos de juegos', defaultPath: app.getPath('desktop'), properties: ['openDirectory'] });
        if (r.canceled) return null;
        folder = r.filePaths[0];
      }
      res = await importLibraryFolder(folder, progress);
    }
    else if (kind === 'folder') {
      const r = await dialog.showOpenDialog(win, { title: 'Carpeta con juegos (una subcarpeta por juego)', properties: ['openDirectory'] });
      if (r.canceled) return null;
      res = await importFolder(r.filePaths[0], progress);
    }
    progress('');
    return res;
  });

  handle('library:addFolder', async (folder) => {
    if (!folder) {
      const r = await dialog.showOpenDialog(win, {
        title: 'Elige la carpeta donde tienes tus juegos o sus accesos directos',
        defaultPath: app.getPath('desktop'),
        properties: ['openDirectory'],
      });
      if (r.canceled) return null;
      folder = r.filePaths[0];
    }
    const res = await importLibraryFolder(folder, (text) => broadcast('import:progress', text));
    return res;
  });
  handle('library:removeFolder', (folder) => {
    db.settings.libraryFolders = (db.settings.libraryFolders || []).filter((f) => f !== folder);
    saveDb();
    watchFolders();
    return db.settings.libraryFolders;
  });
  handle('library:rescan', () => rescanFolders({ notify: false }));

  handle('import:available', async () => {
    const { dataDir, dll } = playniteDirs();
    return {
      shortcutFolders: await suggestShortcutFolders().catch(() => []),
      playnite: !!(dataDir && dll),
      epic: fs.existsSync('C:\\ProgramData\\Epic\\EpicGamesLauncher\\Data\\Manifests'),
    };
  });

  handle('dialog:open', async (opts) => {
    const r = await dialog.showOpenDialog(win, opts);
    return r.canceled ? null : r.filePaths;
  });

  // Solo webs, enlaces de Steam/Seguridad de Windows y carpetas: nunca ejecutables.
  handle('shell:open', (url) => {
    const u = new URL(String(url));
    // En el modo no molestar, abrir algo fuera es una salida voluntaria: el
    // guardián espera a que vuelvas tú a Arcalis.
    if (['http:', 'https:', 'steam:', 'windowsdefender:'].includes(u.protocol)) {
      if (u.protocol !== 'steam:') focusLeftOnPurpose = true;
      return shell.openExternal(u.href);
    }
    if (u.protocol === 'file:') {
      const dir = decodeURIComponent(u.pathname).replace(/^\/([a-z]:)/i, '$1');
      focusLeftOnPurpose = true;
      if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) return shell.openPath(dir);
    }
    throw new Error('Enlace no permitido');
  });

  handle('library:export', async () => {
    const r = await dialog.showSaveDialog(win, {
      title: 'Exportar biblioteca',
      defaultPath: `arcalis-${new Date().toISOString().slice(0, 10)}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (r.canceled) return null;
    await fsp.writeFile(r.filePath, JSON.stringify({ games: db.games, sessions: db.sessions }, null, 2));
    return r.filePath;
  });

  handle('app:dataDir', () => shell.openPath(DATA_DIR));

  ipcMain.on('win', (_e, action) => {
    if (!win) return;
    const focus = !!db.settings.focusMode;
    if (action === 'min') !focus && win.minimize();
    else if (action === 'max') !focus && (win.isMaximized() ? win.unmaximize() : win.maximize());
    else if (action === 'close') win.close();
    else if (action === 'fullscreen-on') win.setFullScreen(true);
    // Con la pantalla completa global (o el modo no molestar), salir de la sala no la quita.
    else if (action === 'fullscreen-off') win.setFullScreen(focus || db.settings.fullscreen !== false);
    else if (action === 'fullscreen-toggle') !focus && win.setFullScreen(!win.isFullScreen());
  });
}

// ---------------------------------------------------------------------------
// Ventana y bandeja
// ---------------------------------------------------------------------------
function updateTray() {
  if (!tray) return;
  const recent = [...db.games]
    .filter((g) => g.lastPlayed && !g.hidden)
    .sort((a, b) => (b.lastPlayed > a.lastPlayed ? 1 : -1))
    .slice(0, 8);
  const menu = Menu.buildFromTemplate([
    { label: 'Abrir Arcalis', click: () => (win.show(), win.focus()) },
    { type: 'separator' },
    ...(running.size
      ? [...running.keys()].map((id) => ({ label: `▶ Jugando: ${db.games.find((g) => g.id === id)?.name}`, enabled: false }))
      : []),
    ...(running.size ? [{ type: 'separator' }] : []),
    ...recent.map((g) => ({ label: g.name, click: () => launchGame(g.id).catch(() => {}) })),
    { type: 'separator' },
    { label: 'Salir', click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip(running.size ? `Arcalis — jugando ${running.size} juego(s)` : 'Arcalis');
}

function createWindow() {
  win = new BrowserWindow({
    width: 1480,
    height: 900,
    minWidth: 1000,
    minHeight: 640,
    frame: false,
    fullscreen: !TEST_FILE && (db.settings.fullscreen !== false || !!db.settings.focusMode),
    kiosk: !TEST_FILE && !!db.settings.focusMode,
    backgroundColor: '#0d0e14',
    icon: path.join(__dirname, 'renderer', 'icon.ico'),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      autoplayPolicy: 'no-user-gesture-required',
      offscreen: !!TEST_FILE,
    },
  });
  // Descargas desde la interfaz (p. ej. la imagen de tu personaje): se
  // proponen en la carpeta Imágenes. En modo de prueba se guardan sin preguntar.
  win.webContents.session.on('will-download', (_e, item) => {
    if (TEST_FILE) return item.setSavePath(path.join(app.getPath('userData'), item.getFilename()));
    item.setSaveDialogOptions({ title: 'Guardar imagen', defaultPath: path.join(app.getPath('pictures'), item.getFilename()) });
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  if (TEST_FILE) {
    win.webContents.once('did-finish-load', () => runTestSteps().finally(() => app.quit()));
    return;
  }
  win.once('ready-to-show', () => win.show());
  win.webContents.once('did-finish-load', () => {
    try {
      const moved = relocateMissing();
      if (fillGameColors() || moved) broadcast('library:reload');
    } catch {}
    watchFolders();
    rescanFolders().catch(() => {});
    if (db.settings.autoMetadata !== false) setTimeout(() => enrichLibrary().catch(() => {}), 2500);
    setTimeout(() => prefetchAchievements().catch(() => {}), 9000);
    setTimeout(() => repairSteamArt().catch(() => {}), 6000);
    setTimeout(() => repairGenericIcons().catch(() => {}), 12000);
    setTimeout(() => cleanThumbs().catch(() => {}), 30000);
    setTimeout(() => syncEmuAchievements({ notify: false }).catch(() => {}), 3500);
    watchEmuAchievements();
    setTimeout(() => autoScanTick().catch(() => {}), 120_000);
    setInterval(() => autoScanTick().catch(() => {}), 3600_000);
  });
  // Modo no molestar: Alt+F4 no cierra (se sale desde Arcalis), no se minimiza
  // y, si pierde el foco sin un juego abierto, vuelve delante.
  win.on('close', (e) => {
    if (db.settings.focusMode && !quitting) {
      e.preventDefault();
      broadcast('focus:blocked', 'close');
    }
  });
  win.on('minimize', () => {
    if (db.settings.focusMode && running.size === 0 && !quitting) setTimeout(() => bringToFront(), 300);
  });
  win.on('blur', () => setTimeout(focusGuard, 900));
  win.on('focus', () => {
    focusLeftOnPurpose = false;
    win.flashFrame(false);
  });
  setInterval(focusGuard, 4000);
  win.on('enter-full-screen', () => broadcast('win:fullscreen', true));
  win.on('leave-full-screen', () => broadcast('win:fullscreen', false));
  win.on('maximize', () => broadcast('win:max', true));
  win.on('unmaximize', () => broadcast('win:max', false));
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });
}

// Pasos: [{ js?: string, ipc?: [canal, ...args], wait?: ms, shot?: ruta.png }]
async function runTestSteps() {
  const steps = JSON.parse(fs.readFileSync(TEST_FILE, 'utf8'));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const step of steps) {
    try {
      if (step.import) console.log('import', JSON.stringify(await importPlaynite(() => {})));
      if (step.shortcuts) console.log('shortcuts', JSON.stringify(await importShortcuts(step.shortcuts, () => {})));
      if (step.enrich) {
        while (enrichRunning) await sleep(500);
        console.log('enrich', JSON.stringify(await enrichLibrary()));
      }
      if (step.dump) console.log(db.games.map((g) => [g.name, g.steamAppId || '-', g.cover ? 'C' : '_', g.background ? 'B' : '_', g.logo ? 'L' : '_', g.screenshots?.length || 0, g.trailer ? 'T' : '_', g.communityScore ?? '-', g.isInstalled ? 'inst' : 'NO'].join(' | ')).join('\n'));
      if (step.main) console.log('main', JSON.stringify(await eval(`(async () => { ${step.main} })()`)));
      if (step.reload) await win.webContents.executeJavaScript('location.reload()').catch(() => {});
      if (step.js) console.log('js', JSON.stringify(await win.webContents.executeJavaScript(step.js)));
      if (step.wait) await sleep(step.wait);
      if (step.shot) {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(step.shot, img.toPNG());
        console.log('shot', step.shot);
      }
    } catch (err) {
      console.log('step error', err.message);
    }
  }
  if (saveTimer) saveDbNow();
}

const gotLock = TEST_FILE ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.show();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('com.arcalis.launcher');
    loadDb();
    restoreTimer();
    protocol.handle('media', async (req) => {
      const url = new URL(req.url);
      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '');
      const file = path.normalize(path.join(MEDIA_DIR, rel));
      if (!file.startsWith(MEDIA_DIR)) return new Response('Forbidden', { status: 403 });
      // «?w=400»: miniatura cacheada en disco. Mucha menos memoria de GPU que
      // decodificar portadas de 1200×1800 para verlas a 200 px.
      const w = +url.searchParams.get('w');
      const target = w > 0 ? await thumbFor(file, rel, w) : file;
      // Con CORS abierto el renderer puede leer los píxeles (recorte de logos).
      return net.fetch(pathToFileURL(target).toString()).then((res) => {
        const headers = new Headers(res.headers);
        headers.set('Access-Control-Allow-Origin', '*');
        return new Response(res.body, { status: res.status, headers });
      });
    });
    registerIpc();
    migrateRankExtra();
    createWindow();
    setTimeout(() => mergeRankIntoLibrary().then(() => enrichRankGames()).catch(() => {}), 5000);
    try {
      tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'renderer', 'icon.png')).resize({ width: 16, height: 16 }));
      tray.on('click', () => (win.show(), win.focus()));
      updateTray();
    } catch {}
  });

  app.on('before-quit', () => {
    quitting = true;
    for (const id of [...running.keys()]) endSession(id);
    if (saveTimer) saveDbNow();
  });
  app.on('window-all-closed', () => {
    if (saveTimer) saveDbNow();
    app.quit();
  });
}
