import { useState, useEffect } from 'react';
import { Terminal } from './Terminal';
import { useProjectStore } from '../store/projects';
import { useTerminalStore } from '../store/terminals';

export function TerminalTabs({ project }) {
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const { addSession, removeSession } = useProjectStore();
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
      <div className="flex-1 flex items-center justify-center bg-gray-900 text-gray-400">
        <div className="text-center">
          <p className="text-xl mb-2">Selecciona un proyecto</p>
          <p className="text-sm">O crea uno nuevo desde el sidebar</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-900">
      {/* Tabs bar */}
      <div className="flex items-center bg-gray-800 border-b border-gray-700 px-2">
        {tabs.map((tab, index) => {
          const isRunning = getCommandState(tab.id)?.isRunning;

          return (
            <div
              key={tab.id}
              className={`
                flex items-center gap-2 px-4 py-2 cursor-pointer transition-colors relative
                ${
                  activeTabIndex === index
                    ? 'bg-terminal-bg text-white'
                    : 'bg-transparent text-gray-400 hover:text-white hover:bg-gray-700'
                }
              `}
              onClick={() => setActiveTabIndex(index)}
            >
              {/* Indicador de comando en ejecución */}
              {isRunning && (
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" title="Comando en ejecución" />
              )}

              <span className="text-sm">{tab.name}</span>

              {tabs.length > 1 && (
                <button
                  onClick={(e) => handleCloseTab(index, e)}
                  className="hover:bg-red-600 rounded p-0.5 transition-colors"
                  title="Cerrar terminal"
                >
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>
          );
        })}

        {/* Botón nueva tab */}
        <button
          onClick={handleAddTab}
          className="ml-2 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
          title="Nueva terminal"
        >
          <span className="text-lg leading-none">+</span>
        </button>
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
