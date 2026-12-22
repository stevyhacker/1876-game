const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld(
  'highlands',
  Object.freeze({
    boot: () => ipcRenderer.sendSync('game:boot'),
    put: (name, value) => ipcRenderer.send('game:save', name, value),
    setWindow: (action) => ipcRenderer.send('game:window', action),
    unlock: (name) => ipcRenderer.send('game:award', name),
    notice: (listener) => {
      ipcRenderer.on('game:notice', (_event, kind) => listener(kind));
    },
    ...(__GAME__ === 'odbrana' && !__DEMO__
      ? {
          importChart: () => ipcRenderer.invoke('chart:open'),
          exportChart: (contents) => ipcRenderer.invoke('chart:write', contents),
          ...(__STEAM__
            ? {
                library: () => ipcRenderer.invoke('chart:list'),
                shareChart: (map, thumbnail, id) => ipcRenderer.invoke('chart:share', map, thumbnail, id),
              }
            : {}),
        }
      : {}),
  }),
);
