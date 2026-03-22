const pty = require('node-pty');
const os = require('os');
const path = require('path');

class PtyManager {
  constructor() {
    this.sessions = new Map(); // sessionId -> ptyProcess
    this.sessionWebContents = new Map(); // sessionId -> webContents
    this.createdSessions = new Set(); // Track de sesiones ya creadas
    this.sessionBuffers = new Map(); // sessionId -> buffer de output (últimas 5000 líneas)
    this.bufferMaxSize = 500000; // Máximo 500KB por buffer
    this.promptCounts = new Map(); // sessionId -> número de veces que apareció el prompt
    this.outputBuffers = new Map(); // sessionId -> buffer para detectar prompts (últimos 500 chars)
  }

  create(sessionId, directory, webContents, isWindowFocused) {
    // Si ya existe esta sesión, solo actualizamos el webContents y reenviamos el buffer
    if (this.sessions.has(sessionId)) {
      console.log(`PTY ${sessionId} already exists, updating webContents and resending buffer`);
      this.sessionWebContents.set(sessionId, webContents);

      // Reenviar el buffer existente al nuevo webContents
      const buffer = this.sessionBuffers.get(sessionId);
      if (buffer && !webContents.isDestroyed()) {
        webContents.send(`pty:data:${sessionId}`, buffer);
      }

      return sessionId;
    }
    // Detectar el shell según el sistema operativo
    let shell;
    let shellArgs = [];

    if (os.platform() === 'win32') {
      // En Windows, usar PowerShell
      shell = 'powershell.exe';
      shellArgs = ['-NoLogo'];
    } else {
      // En Linux/Mac, usar bash o el shell por defecto
      shell = process.env.SHELL || 'bash';
    }

    // Verificar que el directorio existe, sino usar home
    const cwd = directory || os.homedir();

    try {
      const ptyOptions = {
        name: 'xterm-color',
        cols: 80,
        rows: 24,
        cwd: cwd,
        env: process.env,
      };

      // En Windows, usar winpty en lugar de conpty para evitar errores de AttachConsole
      if (os.platform() === 'win32') {
        ptyOptions.useConpty = false;
      }

      const ptyProcess = pty.spawn(shell, shellArgs, ptyOptions);

      // Guardar webContents para esta sesión
      this.sessionWebContents.set(sessionId, webContents);

      // Auto-lanzar claude solo la primera vez que se crea esta sesión
      const isFirstTime = !this.createdSessions.has(sessionId);
      if (isFirstTime) {
        this.createdSessions.add(sessionId);
        setTimeout(() => {
          ptyProcess.write('claude\r');
        }, 500);
      }

      // Inicializar buffers para esta sesión
      this.sessionBuffers.set(sessionId, '');
      this.outputBuffers.set(sessionId, '');
      this.promptCounts.set(sessionId, 0);

      // Variables para rastrear el estado de Claude
      let lastDataTime = 0;
      let idleTimer = null;
      let notificationCount = 0;
      let isFirstLoad = true;

      // Función para detectar cuando Claude termina (basado en silencio)
      const detectClaudeIdle = () => {
        const now = Date.now();
        const timeSinceLastData = now - lastDataTime;

        // Si han pasado más de 2 segundos sin datos, Claude probablemente terminó
        if (timeSinceLastData >= 2000) {
          notificationCount++;

          // Solo notificar desde la segunda vez (ignorar el primer idle cuando inicia Claude)
          if (notificationCount >= 2) {
            const currentWebContents = this.sessionWebContents.get(sessionId);
            if (currentWebContents && !currentWebContents.isDestroyed()) {
              currentWebContents.send(`pty:claude-prompt:${sessionId}`, {
                count: notificationCount,
                timestamp: now,
              });
            }
          }
        }
      };

      // Enviar output del shell al renderer - usar el webContents guardado
      ptyProcess.onData((data) => {
        // Guardar en el buffer
        let buffer = this.sessionBuffers.get(sessionId) || '';
        buffer += data;

        // Limitar el tamaño del buffer
        if (buffer.length > this.bufferMaxSize) {
          buffer = buffer.slice(-this.bufferMaxSize);
        }
        this.sessionBuffers.set(sessionId, buffer);

        // Actualizar el tiempo del último dato recibido
        lastDataTime = Date.now();

        // Cancelar el timer anterior si existe
        if (idleTimer) {
          clearTimeout(idleTimer);
        }

        // Configurar nuevo timer para detectar cuando Claude termina
        // Si no llegan más datos en 2 segundos, asumimos que Claude terminó
        idleTimer = setTimeout(detectClaudeIdle, 2000);

        // Enviar al webContents actual
        const currentWebContents = this.sessionWebContents.get(sessionId);
        if (currentWebContents && !currentWebContents.isDestroyed()) {
          currentWebContents.send(`pty:data:${sessionId}`, data);
        }
      });

      // Manejar cuando el proceso termina
      ptyProcess.onExit(({ exitCode, signal }) => {
        console.log(`PTY ${sessionId} exited with code ${exitCode}, signal ${signal}`);
        const currentWebContents = this.sessionWebContents.get(sessionId);
        if (currentWebContents && !currentWebContents.isDestroyed()) {
          currentWebContents.send(`pty:exit:${sessionId}`, { exitCode, signal });
        }
        this.sessions.delete(sessionId);
        this.sessionWebContents.delete(sessionId);
        this.sessionBuffers.delete(sessionId);
        this.createdSessions.delete(sessionId);
        this.promptCounts.delete(sessionId);
        this.outputBuffers.delete(sessionId);
      });

      this.sessions.set(sessionId, ptyProcess);
      console.log(`PTY created: ${sessionId} in ${cwd}`);
      return sessionId;
    } catch (error) {
      console.error(`Error creating PTY for ${sessionId}:`, error);
      throw error;
    }
  }

  write(sessionId, data) {
    const ptyProcess = this.sessions.get(sessionId);
    if (ptyProcess) {
      ptyProcess.write(data);
    } else {
      console.warn(`PTY ${sessionId} not found for write`);
    }
  }

  resize(sessionId, cols, rows) {
    const ptyProcess = this.sessions.get(sessionId);
    if (ptyProcess) {
      try {
        ptyProcess.resize(cols, rows);
      } catch (error) {
        console.error(`Error resizing PTY ${sessionId}:`, error);
      }
    }
  }

  kill(sessionId) {
    const ptyProcess = this.sessions.get(sessionId);
    if (ptyProcess) {
      try {
        ptyProcess.kill();
        this.sessions.delete(sessionId);
        this.sessionWebContents.delete(sessionId);
        this.sessionBuffers.delete(sessionId);
        this.createdSessions.delete(sessionId);
        this.promptCounts.delete(sessionId);
        this.outputBuffers.delete(sessionId);
        console.log(`PTY killed: ${sessionId}`);
      } catch (error) {
        console.error(`Error killing PTY ${sessionId}:`, error);
      }
    }
  }

  killAll() {
    console.log(`Killing all ${this.sessions.size} PTY sessions`);
    for (const [sessionId, ptyProcess] of this.sessions) {
      try {
        ptyProcess.kill();
      } catch (error) {
        console.error(`Error killing PTY ${sessionId}:`, error);
      }
    }
    this.sessions.clear();
  }
}

module.exports = { PtyManager };
