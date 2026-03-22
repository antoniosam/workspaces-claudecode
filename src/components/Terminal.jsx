import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import '@xterm/xterm/css/xterm.css';
import { useTerminalStore } from '../store/terminals';
import { useNotificationSound } from '../hooks/useNotificationSound';
import { useProjectStore } from '../store/projects';

export function Terminal({ sessionId, directory, onExit }) {
  const containerRef = useRef(null);
  const xtermRef = useRef(null);
  const fitAddonRef = useRef(null);
  const [commandRunning, setCommandRunning] = useState(false);
  const { setCommandState, markClaudeStarted, getWindowFocused } = useTerminalStore();
  const { getActiveProject } = useProjectStore();
  const { playSound } = useNotificationSound();

  // Buffer para detectar prompts
  const outputBufferRef = useRef('');
  // Tracking si ya creamos el PTY
  const ptyCreatedRef = useRef(false);
  // Tracking del último sessionId procesado
  const lastSessionIdRef = useRef(null);
  // Referencia a onExit para evitar re-renders
  const onExitRef = useRef(onExit);

  // Actualizar la referencia cuando onExit cambie
  useEffect(() => {
    onExitRef.current = onExit;
  }, [onExit]);

  useEffect(() => {
    if (!containerRef.current || !window.electronAPI) {
      return;
    }

    // Crear instancia de xterm (siempre necesitamos el terminal visual)
    const term = new XTerm({
      fontSize: 14,
      fontFamily: '"JetBrains Mono", "Fira Code", "Consolas", monospace',
      theme: {
        background: '#0d1117',
        foreground: '#c9d1d9',
        cursor: '#58a6ff',
        cursorAccent: '#0d1117',
        selection: 'rgba(88, 166, 255, 0.3)',
        black: '#484f58',
        red: '#ff7b72',
        green: '#3fb950',
        yellow: '#d29922',
        blue: '#58a6ff',
        magenta: '#bc8cff',
        cyan: '#39c5cf',
        white: '#b1bac4',
        brightBlack: '#6e7681',
        brightRed: '#ffa198',
        brightGreen: '#56d364',
        brightYellow: '#e3b341',
        brightBlue: '#79c0ff',
        brightMagenta: '#d2a8ff',
        brightCyan: '#56d4dd',
        brightWhite: '#f0f6fc',
      },
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 10000,
      tabStopWidth: 4,
      smoothScrollDuration: 100,
      fastScrollSensitivity: 5,
      scrollSensitivity: 1,
    });

    // Addons
    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);

    // Montar terminal en el DOM
    term.open(containerRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Detectar si un comando está corriendo basado en el output
    const detectCommandState = (data) => {
      outputBufferRef.current += data;

      // Mantener solo los últimos 500 caracteres en el buffer
      if (outputBufferRef.current.length > 500) {
        outputBufferRef.current = outputBufferRef.current.slice(-500);
      }

      // Patrones de prompt que indican que el comando terminó
      // PowerShell: "PS C:\path>"
      // Bash/Zsh: "$", "#", "%"
      // Claude Code: ">" al final de línea
      const promptPatterns = [
        /PS\s+[A-Z]:\\[^>]*>\s*$/m,  // PowerShell prompt
        /\$\s*$/m,                     // Bash/Zsh prompt
        /#\s*$/m,                      // Root prompt
        /%\s*$/m,                      // Zsh prompt
        />\s*$/m,                      // Claude prompt
      ];

      const hasPrompt = promptPatterns.some(pattern => pattern.test(outputBufferRef.current));

      if (hasPrompt && commandRunning) {
        setCommandRunning(false);
        setCommandState(sessionId, false);
        console.log(`[${sessionId}] Command finished`);
      } else if (!hasPrompt && !commandRunning && outputBufferRef.current.trim().length > 0) {
        // Si hay output pero no hay prompt, probablemente hay un comando corriendo
        const isExecuting = !outputBufferRef.current.endsWith('\r\n');
        if (isExecuting) {
          setCommandRunning(true);
          setCommandState(sessionId, true);
          console.log(`[${sessionId}] Command running`);
        }
      }
    };

    // Recibir output del shell (siempre necesitamos registrar esto)
    const cleanupData = window.electronAPI.pty.onData(sessionId, (data) => {
      term.write(data);
      // Scroll al final cuando hay nueva data
      term.scrollToBottom();
      // Detectar estado del comando
      detectCommandState(data);
    });

    // Escuchar cuando el PTY termina
    const cleanupExit = window.electronAPI.pty.onExit(sessionId, ({ exitCode }) => {
      console.log(`PTY exited with code ${exitCode}`);
      term.writeln(`\r\n\x1b[0;90mSesión terminada (código ${exitCode})\x1b[0m`);
      if (onExitRef.current) {
        onExitRef.current(sessionId, exitCode);
      }
    });

    // Escuchar cuando Claude muestra el prompt (2da vez en adelante)
    const cleanupClaudePrompt = window.electronAPI.pty.onClaudePrompt(sessionId, async ({ count }) => {
      console.log(`Claude prompt detected (count: ${count}) for session ${sessionId}`);

      // Reproducir sonido siempre (con o sin foco)
      playSound();

      // Si la ventana no tiene foco, mostrar notificación
      const isFocused = getWindowFocused();
      if (!isFocused) {
        const activeProject = getActiveProject();
        const projectName = activeProject ? activeProject.name : 'Proyecto';

        window.electronAPI.notification.show({
          title: 'Claude Code - Tarea completada',
          body: `${projectName} necesita tu atención`,
          sessionId: sessionId,
        });
      }
    });

    // Enviar input al shell cuando el usuario escribe
    const disposable = term.onData((data) => {
      window.electronAPI.pty.input({ sessionId, data });
    });

    // Crear o reconectar al PTY
    // Solo reconectamos si es un sessionId diferente al anterior, o si es la primera vez
    const shouldConnect = !ptyCreatedRef.current || lastSessionIdRef.current !== sessionId;

    if (shouldConnect) {
      ptyCreatedRef.current = true;
      lastSessionIdRef.current = sessionId;

      window.electronAPI.pty
        .create({ sessionId, directory })
        .then(() => {
          console.log(`PTY session created/connected: ${sessionId}`);
          // Marcar que Claude ha sido iniciado (solo se marca una vez)
          markClaudeStarted();
        })
        .catch((error) => {
          console.error('Error creating PTY:', error);
          term.writeln('\r\n\x1b[1;31mError: No se pudo iniciar la terminal\x1b[0m');
          term.writeln(`\x1b[0;90m${error.message}\x1b[0m`);
          ptyCreatedRef.current = false;
        });
    }

    // Ajustar tamaño cuando el contenedor cambia
    const resizeObserver = new ResizeObserver(() => {
      if (fitAddonRef.current && xtermRef.current) {
        // Usar requestAnimationFrame para evitar resize loops
        requestAnimationFrame(() => {
          fitAddon.fit();
          window.electronAPI.pty.resize({
            sessionId,
            cols: term.cols,
            rows: term.rows,
          });
        });
      }
    });

    resizeObserver.observe(containerRef.current);

    // Re-fit inicial después de un pequeño delay
    const fitTimeout = setTimeout(() => {
      fitAddon.fit();
    }, 100);

    // Cleanup al desmontar
    return () => {
      clearTimeout(fitTimeout);
      cleanupData();
      cleanupExit();
      cleanupClaudePrompt();
      disposable.dispose();
      resizeObserver.disconnect();
      // NO matamos el PTY aquí, solo limpiamos el terminal visual
      // El PTY sigue vivo en el backend para cuando volvamos a este proyecto
      term.dispose();
      ptyCreatedRef.current = false;
    };
  }, [sessionId, directory, setCommandState, markClaudeStarted, playSound, getWindowFocused, getActiveProject]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full bg-terminal-bg"
      style={{
        padding: '8px',
        overflow: 'hidden',
        position: 'relative'
      }}
    />
  );
}
