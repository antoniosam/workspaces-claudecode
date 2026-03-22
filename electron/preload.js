const { contextBridge, ipcRenderer } = require('electron');

// Exponer API segura al renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  pty: {
    // Crear nueva sesión PTY
    create: (opts) => ipcRenderer.invoke('pty:create', opts),

    // Enviar input al PTY
    input: (opts) => ipcRenderer.send('pty:input', opts),

    // Redimensionar terminal
    resize: (opts) => ipcRenderer.send('pty:resize', opts),

    // Matar sesión PTY
    kill: (opts) => ipcRenderer.send('pty:kill', opts),

    // Escuchar data del PTY
    onData: (sessionId, callback) => {
      const channel = `pty:data:${sessionId}`;
      const listener = (_, data) => callback(data);
      ipcRenderer.on(channel, listener);

      // Retornar función de cleanup
      return () => {
        ipcRenderer.removeListener(channel, listener);
      };
    },

    // Escuchar cuando el PTY termina
    onExit: (sessionId, callback) => {
      const channel = `pty:exit:${sessionId}`;
      const listener = (_, data) => callback(data);
      ipcRenderer.on(channel, listener);

      return () => {
        ipcRenderer.removeListener(channel, listener);
      };
    },

    // Escuchar cuando Claude muestra el prompt
    onClaudePrompt: (sessionId, callback) => {
      const channel = `pty:claude-prompt:${sessionId}`;
      const listener = (_, data) => callback(data);
      ipcRenderer.on(channel, listener);

      return () => {
        ipcRenderer.removeListener(channel, listener);
      };
    },
  },

  // Control de ventana
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    isFocused: () => ipcRenderer.invoke('window:is-focused'),
    onFocusChanged: (callback) => {
      const listener = (_, isFocused) => callback(isFocused);
      ipcRenderer.on('window:focus-changed', listener);

      return () => {
        ipcRenderer.removeListener('window:focus-changed', listener);
      };
    },
  },

  // Notificaciones
  notification: {
    show: (opts) => ipcRenderer.send('notification:show', opts),
    onClicked: (callback) => {
      const listener = (_, data) => callback(data);
      ipcRenderer.on('notification:clicked', listener);

      return () => {
        ipcRenderer.removeListener('notification:clicked', listener);
      };
    },
  },
});
