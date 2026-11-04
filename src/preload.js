const { contextBridge, ipcRenderer, webUtils, webFrame } = require('electron');

async function call(channel, ...args) {
  const res = await ipcRenderer.invoke(channel, ...args);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

contextBridge.exposeInMainWorld('api', {
  load: () => call('db:load'),
  updateGame: (id, patch) => call('game:update', id, patch),
  createGame: (fields) => call('game:create', fields),
  deleteGames: (ids) => call('game:delete', ids),
  launch: (id) => call('game:launch', id),
  stopTracking: (id) => call('game:stopTracking', id),
  openFolder: (id) => call('game:openFolder', id),
  setImage: (id, kind, source) => call('game:setImage', id, kind, source),
  addExe: (exePath) => call('game:addExe', exePath),
  addShortcut: (file) => call('game:addShortcut', file),
  metaRefresh: (id) => call('meta:refresh', id),
  achievements: (id, force) => call('ach:get', id, force),
  achSync: () => call('ach:sync'),
  achRecent: (limit) => call('ach:recent', limit),
  scanRun: (targets) => call('scan:run', targets),
  scanCancel: () => call('scan:cancel'),
  scanAvailable: () => call('scan:available'),
  scanStatus: () => call('scan:status'),
  metaSearch: (term) => call('meta:search', term),
  metaApply: (id, appId, overwrite) => call('meta:apply', id, appId, overwrite),
  addSession: (id, seconds, when) => call('session:add', id, seconds, when),
  setSettings: (patch) => call('settings:set', patch),
  addFolder: (folder) => call('library:addFolder', folder),
  removeFolder: (folder) => call('library:removeFolder', folder),
  rescan: () => call('library:rescan'),
  importRun: (kind, arg) => call('import:run', kind, arg),
  importAvailable: () => call('import:available'),
  openDialog: (opts) => call('dialog:open', opts),
  openExternal: (url) => call('shell:open', url),
  exportLibrary: () => call('library:export'),
  openDataDir: () => call('app:dataDir'),
  diagnose: (id, failure) => call('diag:run', id, failure),
  diagnoseFix: (id, fix) => call('diag:fix', id, fix),
  timerStart: (opts) => call('timer:start', opts),
  timerCancel: () => call('timer:cancel'),
  timerGet: () => call('timer:get'),
  setFocusMode: (on) => call('focus:set', on),
  loginItem: (on) => call('app:loginItem', on),
  quit: () => call('app:quit'),
  pathForFile: (file) => webUtils.getPathForFile(file),
  setZoom: (f) => webFrame.setZoomFactor(Math.max(0.7, Math.min(1.5, +f || 1))),
  win: (action) => ipcRenderer.send('win', action),
  on: (channel, fn) => ipcRenderer.on(channel, (_e, payload) => fn(payload)),
});
