import { useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TerminalTabs } from './components/TerminalTabs';
import { useProjectStore } from './store/projects';
import { useTerminalStore } from './store/terminals';
import { useNotificationSound } from './hooks/useNotificationSound';

function App() {
  const { getActiveProject } = useProjectStore();
  const { setWindowFocused, isWindowFocused } = useTerminalStore();
  const activeProject = getActiveProject();
  const { playSound } = useNotificationSound();

  // Escuchar cambios de foco de la ventana
  useEffect(() => {
    if (!window.electronAPI?.window) return;

    const cleanup = window.electronAPI.window.onFocusChanged((isFocused) => {
      setWindowFocused(isFocused);
      console.log(`Window focus changed: ${isFocused}`);
    });

    // Obtener estado inicial de foco
    window.electronAPI.window.isFocused().then((isFocused) => {
      setWindowFocused(isFocused);
    });

    return cleanup;
  }, [setWindowFocused]);


  const handleMinimize = () => {
    if (window.electronAPI?.window) {
      window.electronAPI.window.minimize();
    }
  };

  const handleMaximize = () => {
    if (window.electronAPI?.window) {
      window.electronAPI.window.maximize();
    }
  };

  const handleClose = () => {
    if (window.electronAPI?.window) {
      window.electronAPI.window.close();
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-background">
      {/* Barra de título personalizada con drag region */}
      <div
        className={`h-8 border-b flex items-center justify-between px-4 transition-colors duration-200 ${
          isWindowFocused
            ? 'bg-surface-container-focused border-surface-container-high/50'
            : 'bg-surface-container-low border-surface-container-high'
        }`}
        style={{ WebkitAppRegion: 'drag' }}
      >
        <div className={`text-sm font-medium transition-colors duration-200 ${
          isWindowFocused ? 'text-on-surface-variant' : 'text-on-surface-variant/70'
        }`}>Workspaces-claude</div>
        <div className="flex gap-1" style={{ WebkitAppRegion: 'no-drag' }}>
          <button
            onClick={handleMinimize}
            className="w-8 h-6 flex items-center justify-center hover:bg-surface-container-high/50 transition-colors rounded text-on-surface-variant"
            title="Minimizar"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 12 12">
              <rect x="1" y="5" width="10" height="1" />
            </svg>
          </button>
          <button
            onClick={handleMaximize}
            className="w-8 h-6 flex items-center justify-center hover:bg-surface-container-high/50 transition-colors rounded text-on-surface-variant"
            title="Maximizar"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 12 12">
              <rect x="2" y="2" width="8" height="8" strokeWidth="1" />
            </svg>
          </button>
          <button
            onClick={handleClose}
            className="w-8 h-6 flex items-center justify-center hover:bg-red-600 hover:text-white transition-colors rounded text-on-surface-variant"
            title="Cerrar"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 12 12" strokeWidth="1.5">
              <path d="M2 2l8 8M10 2l-8 8" />
            </svg>
          </button>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <TerminalTabs project={activeProject} />
      </div>
    </div>
  );
}

export default App;
