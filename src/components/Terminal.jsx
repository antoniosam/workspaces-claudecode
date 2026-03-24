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
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0 });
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

    // Crear instancia de xterm con tema warm del template
    const term = new XTerm({
      fontSize: 14,
      fontFamily: '"JetBrains Mono", "Fira Code", "Consolas", monospace',
      theme: {
        background: '#1C1917', // Stone-900 warm dark
        foreground: '#D4C5A0', // Amber apagado (20% más gris)
        cursor: '#F59E0B', // Amber-500
        cursorAccent: '#1C1917',
        selection: 'rgba(245, 158, 11, 0.2)', // Amber-500 con opacidad
        black: '#78716C', // Stone-500
        red: '#EF4444', // Red-500
        green: '#10B981', // Emerald-500
        yellow: '#FBBF24', // Amber-400
        blue: '#38BDF8', // Sky-400
        magenta: '#D946EF', // Fuchsia-500
        cyan: '#06B6D4', // Cyan-500
        white: '#E7E5E4', // Stone-200
        brightBlack: '#A8A29E', // Stone-400
        brightRed: '#F87171', // Red-400
        brightGreen: '#34D399', // Emerald-400
        brightYellow: '#FCD34D', // Amber-300
        brightBlue: '#7DD3FC', // Sky-300
        brightMagenta: '#E879F9', // Fuchsia-400
        brightCyan: '#22D3EE', // Cyan-400
        brightWhite: '#F5F5F4', // Stone-100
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

    // Manejar clic derecho para menú contextual
    const handleContextMenu = (e) => {
      e.preventDefault();
      setContextMenu({
        visible: true,
        x: e.clientX,
        y: e.clientY,
      });
    };

    // Agregar evento de clic derecho al contenedor
    const container = containerRef.current;
    if (container) {
      container.addEventListener('contextmenu', handleContextMenu);
    }

    // Cerrar menú contextual al hacer clic fuera
    const handleClickOutside = () => {
      setContextMenu({ visible: false, x: 0, y: 0 });
    };
    document.addEventListener('click', handleClickOutside);

    // Manejar atajos de teclado para copiar/pegar
    const handleKeyDown = async (e) => {
      // Ctrl+C o Cmd+C para copiar (solo si hay texto seleccionado)
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const selection = term.getSelection();
        if (selection) {
          e.preventDefault();
          navigator.clipboard.writeText(selection);
        }
        // Si no hay selección, dejar que Ctrl+C funcione normalmente (enviar señal)
      }

      // Ctrl+V o Cmd+V para pegar
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        e.preventDefault();
        try {
          const text = await navigator.clipboard.readText();
          if (text) {
            window.electronAPI.pty.input({ sessionId, data: text });
          }
        } catch (err) {
          console.error('Error al pegar:', err);
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);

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
      if (container) {
        container.removeEventListener('contextmenu', handleContextMenu);
        container.removeEventListener('keydown', handleKeyDown);
      }
      document.removeEventListener('click', handleClickOutside);
      // NO matamos el PTY aquí, solo limpiamos el terminal visual
      // El PTY sigue vivo en el backend para cuando volvamos a este proyecto
      term.dispose();
      ptyCreatedRef.current = false;
    };
  }, [sessionId, directory, setCommandState, markClaudeStarted, playSound, getWindowFocused, getActiveProject]);

  // Función para copiar texto seleccionado
  const handleCopy = () => {
    if (xtermRef.current) {
      const selection = xtermRef.current.getSelection();
      if (selection) {
        navigator.clipboard.writeText(selection);
      }
    }
    setContextMenu({ visible: false, x: 0, y: 0 });
  };

  // Función para pegar desde el clipboard
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && xtermRef.current && window.electronAPI) {
        window.electronAPI.pty.input({ sessionId, data: text });
      }
    } catch (err) {
      console.error('Error al pegar:', err);
    }
    setContextMenu({ visible: false, x: 0, y: 0 });
  };

  // Función para seleccionar todo
  const handleSelectAll = () => {
    if (xtermRef.current) {
      xtermRef.current.selectAll();
    }
    setContextMenu({ visible: false, x: 0, y: 0 });
  };

  return (
    <>
      <div
        ref={containerRef}
        className="w-full h-full bg-terminal-bg"
        style={{
          padding: '8px',
          overflow: 'hidden',
          position: 'relative'
        }}
      />

      {/* Menú contextual */}
      {contextMenu.visible && (
        <div
          className="fixed z-50 bg-stone-800 border border-stone-700 rounded-lg shadow-xl py-1 min-w-[180px]"
          style={{
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`,
          }}
        >
          <button
            onClick={handleCopy}
            className="w-full px-4 py-2 text-left text-sm text-stone-200 hover:bg-stone-700 flex items-center gap-2"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              content_copy
            </span>
            Copiar
          </button>
          <button
            onClick={handlePaste}
            className="w-full px-4 py-2 text-left text-sm text-stone-200 hover:bg-stone-700 flex items-center gap-2"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              content_paste
            </span>
            Pegar
          </button>
          <div className="border-t border-stone-700 my-1"></div>
          <button
            onClick={handleSelectAll}
            className="w-full px-4 py-2 text-left text-sm text-stone-200 hover:bg-stone-700 flex items-center gap-2"
          >
            <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
              select_all
            </span>
            Seleccionar todo
          </button>
        </div>
      )}
    </>
  );
}
