import { useState, useEffect } from 'react';
import { Terminal } from './Terminal';
import { useProjectStore } from '../store/projects';
import { useTerminalStore } from '../store/terminals';

export function TerminalTabs({ project }) {
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const { addSession, removeSession, projects } = useProjectStore();
  const { getProjectTabs, setProjectTabs, getCommandState } = useTerminalStore();

  // Obtener tabs del proyecto actual (persisten entre cambios)
  const projectId = project?.id;
  const tabs = projectId ? getProjectTabs(projectId) : [];

  // Inicializar tabs si el proyecto no tiene ninguna
  useEffect(() => {
    if (projectId && tabs.length === 0) {
      const initialTab = { id: crypto.randomUUID(), name: 'Terminal 1' };
      setProjectTabs(projectId, [initialTab]);
    }
  }, [projectId, tabs.length, setProjectTabs]);

  // Función para actualizar tabs
  const updateTabs = (newTabs) => {
    if (projectId) {
      setProjectTabs(projectId, newTabs);
    }
  };

  const handleAddTab = () => {
    const newTab = {
      id: crypto.randomUUID(),
      name: `Terminal ${tabs.length + 1}`,
    };
    updateTabs([...tabs, newTab]);
    setActiveTabIndex(tabs.length);
  };

  const handleCloseTab = (index, e) => {
    e.stopPropagation();

    if (tabs.length === 1) {
      return; // No cerrar la última tab
    }

    const tabToRemove = tabs[index];

    // Matar el PTY explícitamente cuando cerramos la tab
    if (window.electronAPI) {
      window.electronAPI.pty.kill({ sessionId: tabToRemove.id });
    }

    removeSession(tabToRemove.id);

    const newTabs = tabs.filter((_, i) => i !== index);
    updateTabs(newTabs);

    if (activeTabIndex >= newTabs.length) {
      setActiveTabIndex(newTabs.length - 1);
    } else if (activeTabIndex === index && index > 0) {
      setActiveTabIndex(index - 1);
    }
  };

  const handleTabExit = (sessionId) => {
    console.log(`Terminal session ${sessionId} exited`);
    removeSession(sessionId);
  };

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background-light text-on-surface-variant">
        <div className="text-center flex flex-col items-center gap-4">
          {projects.length === 0 ? (
            <>
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-4xl text-primary">folder_open</span>
              </div>
              <p className="text-xl font-bold text-on-surface">¡Bienvenido!</p>
              <p className="text-sm">Crea tu primer proyecto para comenzar</p>
              <div className="flex items-center gap-2 text-xs text-on-surface-variant/70 mt-2">
                <span className="material-symbols-outlined text-base">arrow_back</span>
                <span>Usa el sidebar para crear un proyecto</span>
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <span className="material-symbols-outlined text-4xl text-primary">terminal</span>
              </div>
              <p className="text-xl font-bold text-on-surface">Selecciona un proyecto</p>
              <p className="text-sm">Elige uno del sidebar para trabajar</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Tabs bar */}
      <div className="h-12 bg-black/30 backdrop-blur-md flex items-center px-4 border-b border-white/5">
        <div className="flex items-center gap-1">
          {tabs.map((tab, index) => {
            const isRunning = getCommandState(tab.id)?.isRunning;

            return (
              <div
                key={tab.id}
                className={`
                  flex items-center gap-2 px-4 h-9 cursor-pointer transition-colors rounded-t-md
                  ${
                    activeTabIndex === index
                      ? 'bg-terminal-bg border-t-2 border-primary text-terminal-text'
                      : 'text-stone-500 hover:text-terminal-text'
                  }
                `}
                onClick={() => setActiveTabIndex(index)}
              >
                {/* Icono de terminal */}
                <span className="material-symbols-outlined text-sm">terminal</span>

                {/* Indicador de comando en ejecución */}
                {isRunning && (
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" title="Comando en ejecución" />
                )}

                <span className="text-xs font-medium">{tab.name}</span>

                {tabs.length > 1 && (
                  <button
                    onClick={(e) => handleCloseTab(index, e)}
                    className="material-symbols-outlined text-[14px] ml-2 opacity-40 hover:opacity-100 transition-opacity"
                    title="Cerrar terminal"
                  >
                    close
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Botón nueva tab */}
        <button
          onClick={handleAddTab}
          className="ml-4 p-1 hover:bg-white/5 rounded transition-colors"
          title="Nueva terminal"
        >
          <span className="material-symbols-outlined text-stone-500 text-sm">add</span>
        </button>

        {/* Controles de ventana estilo macOS */}
        <div className="ml-auto flex items-center gap-4 px-2">
          <div className="flex gap-1">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
          </div>
        </div>
      </div>

      {/* Terminal activa */}
      <div className="flex-1 relative">
        {tabs.map((tab, index) => (
          <div
            key={tab.id}
            className={`absolute inset-0 ${
              activeTabIndex === index ? 'block' : 'hidden'
            }`}
          >
            <Terminal
              sessionId={tab.id}
              directory={project.directory}
              onExit={handleTabExit}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
