const { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, screen, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { display } = require('./display.mjs');
const { profile } = require('./profile.mjs');
const { connect, installed, share, terms, unlock } = __STEAM__ ? require('./steam.mjs') : {};
const edition = __EDITION__;
const ids = __IDS__;
const atlas = __GAME__ === 'odbrana' && !__DEMO__;
const medals = __MEDALS__;
const location = path.join(app.getPath('appData'), 'Montenegro1876', edition.sku);
const slot = __STEAM__ ? '' : app.commandLine.getSwitchValue('local-profile');
const base = /^[a-zA-Z0-9-]{1,28}$/.test(slot) ? path.join(location, 'Players', slot) : location;
fs.mkdirSync(base, { recursive: true });
app.setName(edition.title);
app.setPath('userData', base);
app.setAppUserModelId('me.bogosavljevic.1876.' + edition.sku);
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
app.commandLine.appendSwitch('disable-sync');
app.commandLine.appendSwitch('disable-http-cache');
let main;
const resource = path.join(__dirname, 'index.html');
const home = pathToFileURL(resource).href;
function trusted(event) {
  return !!(
    main &&
    !main.isDestroyed() &&
    event.sender === main.webContents &&
    event.senderFrame === main.webContents.mainFrame &&
    event.senderFrame.url === home
  );
}
function tell(kind) {
  if (main && !main.isDestroyed()) main.webContents.send('game:notice', kind);
}
function run() {
  const connection = __STEAM__
    ? connect(() => require(path.join(process.resourcesPath, 'steamworks', 'index.js')), ids, process.env)
    : null;
  const api = connection?.api;
  const workshop = Boolean(atlas && api && ids.workshop);
  const folder = path.join(base, 'Profiles', connection?.user ?? 'local');
  const game = profile(folder, edition.sku, api, tell);
  const boot = () => ({ ...game.boot(), connected: !!api, store: !!api && __DEMO__, workshop });
  ipcMain.on('game:boot', (e) => {
    e.returnValue = trusted(e) ? boot() : null;
  });
  ipcMain.on('game:save', (e, k, v) => {
    if (trusted(e) && !game.set(k, v)) tell('disk');
  });
  ipcMain.on('game:award', (e, name) => {
    if (__STEAM__ && trusted(e) && !__DEMO__) unlock(api, medals, name);
  });
  ipcMain.on('game:window', (e, mode) => {
    if (!trusted(e)) return;
    try {
      switch (mode) {
        case 'quit':
          main.close();
          break;
        case 'reload':
          game.disk();
          main.webContents.reload();
          break;
        case 'toggle':
          main.setFullScreen(!main.isFullScreen());
          break;
        case 'window':
        case 'full':
          main.setFullScreen(mode === 'full');
          break;
        case 'store':
          if (__STEAM__ && api && __DEMO__) api.overlay.activateToStore(ids.parent, 0);
          break;
        case 'terms':
          if (__STEAM__ && workshop) api.overlay.activateToWebPage(terms);
          break;
        case 'browse':
          if (__STEAM__ && workshop)
            api.overlay.activateToWebPage('https://steamcommunity.com/app/' + ids.app + '/workshop');
          break;
      }
    } catch {
      tell('overlay');
    }
  });
  if (__GAME__ === 'odbrana' && !__DEMO__) {
    const { parseChart, chartSize } = require('../odbrana/chart.ts');
    const filters = [{ name: 'Odbrana', extensions: ['json'] }];
    ipcMain.handle('chart:open', async (e) => {
      if (!trusted(e)) return null;
      const res = await dialog.showOpenDialog(main, { filters, properties: ['openFile'] });
      if (res.canceled || !res.filePaths.length) return null;
      const file = res.filePaths[0],
        st = fs.lstatSync(file);
      if (st.size > chartSize || !st.isFile()) throw Error('Bad chart file');
      return JSON.stringify(parseChart(fs.readFileSync(file, 'utf8')));
    });
    ipcMain.handle('chart:write', async (e, data) => {
      if (!trusted(e)) return false;
      const text = JSON.stringify(parseChart(data), null, 2);
      const res = await dialog.showSaveDialog(main, {
        defaultPath: 'Odbrana.json',
        filters,
        properties: ['showOverwriteConfirmation'],
      });
      if (res.canceled || !res.filePath) return false;
      fs.writeFileSync(res.filePath, text, 'utf8');
      return true;
    });
    if (__STEAM__ && workshop) {
      ipcMain.handle('chart:list', (e) => (trusted(e) ? installed(api, parseChart, chartSize) : []));
      ipcMain.handle('chart:share', async (e, data, thumb, previous) => {
        if (
          !trusted(e) ||
          typeof thumb !== 'string' ||
          thumb.length > 1450000 ||
          !thumb.startsWith('data:image/png;base64,')
        )
          throw Error('Invalid submission');
        const map = parseChart(data),
          img = nativeImage.createFromDataURL(thumb);
        const dim = img.getSize();
        if (dim.width !== 768 || dim.height !== 432) throw Error('Invalid preview');
        return share(api, ids.app, folder, map, img.toPNG(), previous);
      });
    }
  }
  app.on('second-instance', () => {
    if (main && !main.isDestroyed()) {
      if (main.isMinimized()) main.restore();
      main.focus();
    }
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => game.flush());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    const system = session.defaultSession;
    system.setPermissionRequestHandler((_c, _p, cb) => cb(false));
    system.setPermissionCheckHandler(() => false);
    system.on('will-download', (e, item, sender) => {
      // A local ghost is the only download the racing edition offers.
      if (
        __GAME__ === 'galop' &&
        sender === main?.webContents &&
        sender.getURL() === home &&
        item.getURL().startsWith('blob:') &&
        item.getMimeType() === 'application/json' &&
        /^Galop-[-\p{L} ]+\.json$/u.test(item.getFilename())
      ) {
        item.setSaveDialogOptions({ filters: [{ name: 'Galop', extensions: ['json'] }] });
        return;
      }
      e.preventDefault();
    });
    system.webRequest.onBeforeRequest(
      { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
      (_data, cb) => cb({ cancel: true }),
    );
    const windowState = display(base, screen.getPrimaryDisplay().workAreaSize);
    main = new BrowserWindow({
      ...windowState.options,
      backgroundColor: '#142832',
      show: false,
      useContentSize: true,
      autoHideMenuBar: true,
      title: edition.title,
      icon: path.join(__dirname, 'icon.png'),
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: false,
        devTools: false,
        spellcheck: false,
        preload: path.join(__dirname, 'preload.cjs'),
        webSecurity: true,
        allowRunningInsecureContent: false,
      },
    });
    windowState.bind(main);
    main.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    main.webContents.on('will-navigate', (e, url) => {
      if (url !== home) e.preventDefault();
    });
    main.webContents.on('will-attach-webview', (e) => e.preventDefault());
    main.webContents.on('before-input-event', (e, input) => {
      if (__GAME__ === 'galop' && input.type === 'keyDown' && input.code === 'F11' && !input.isAutoRepeat) {
        e.preventDefault();
        main.setFullScreen(!main.isFullScreen());
      }
      if (
        input.type === 'keyDown' &&
        input.control &&
        ['KeyR', 'KeyP', 'KeyO', 'Minus', 'Equal', 'Digit0'].includes(input.code)
      )
        e.preventDefault();
    });
    main.on('blur', () => game.disk());
    main.on('closed', () => {
      game.flush();
      main = null;
    });
    main.once('ready-to-show', () => main?.show());
    main.loadFile(resource);
  });
}
if (app.requestSingleInstanceLock()) run();
else app.quit();
