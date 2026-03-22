const { app, BrowserWindow, ipcMain, Notification } = require('electron');
const path = require('path');
const { PtyManager } = require('./pty-manager');

const ptyManager = new PtyManager();
let mainWindow;
let isWindowFocused = true;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    frame: false, // Sin barra de título nativa
    backgroundColor: '#FFF4E0', // Color de fondo warm
    icon: path.join(__dirname, '../image.png'), // Icono de la aplicación
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Necesario para node-pty
    },
  });

  // En desarrollo, cargar desde Vite dev server
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Detectar cambios de foco
  mainWindow.on('focus', () => {
    isWindowFocused = true;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:focus-changed', true);
    }
  });

  mainWindow.on('blur', () => {
    isWindowFocused = false;
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:focus-changed', false);
    }
  });
}

app.whenReady().then(createWindow);

// Cerrar cuando todas las ventanas se cierren (excepto en macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handlers para PTY
ipcMain.handle('pty:create', async (event, { sessionId, directory }) => {
  try {
    return ptyManager.create(sessionId, directory, event.sender, isWindowFocused);
  } catch (error) {
    console.error('Error creating PTY:', error);
    throw error;
  }
});

ipcMain.on('pty:input', (_, { sessionId, data }) => {
  ptyManager.write(sessionId, data);
});

ipcMain.on('pty:resize', (_, { sessionId, cols, rows }) => {
  ptyManager.resize(sessionId, cols, rows);
});

ipcMain.on('pty:kill', (_, { sessionId }) => {
  ptyManager.kill(sessionId);
});

// IPC Handlers para control de ventana
ipcMain.on('window:minimize', () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

ipcMain.on('window:maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.on('window:close', () => {
  if (mainWindow) {
    mainWindow.close();
  }
});

// IPC Handler para mostrar notificación
ipcMain.on('notification:show', (_, { title, body, sessionId }) => {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title,
      body,
      icon: path.join(__dirname, '../image.png'), // Icono de la notificación
    });

    notification.on('click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
        // Opcional: enviar evento para cambiar a la terminal específica
        mainWindow.webContents.send('notification:clicked', { sessionId });
      }
    });

    notification.show();
  }
});

// IPC Handler para obtener estado de foco
ipcMain.handle('window:is-focused', () => {
  return isWindowFocused;
});

// Limpiar PTY al cerrar la app
app.on('before-quit', () => {
  ptyManager.killAll();
});
