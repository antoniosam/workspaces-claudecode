import { create } from 'zustand';

// Store global de terminales que persiste entre cambios de proyecto
export const useTerminalStore = create((set, get) => ({
  // Map de terminales: projectId -> array de tabs
  projectTerminals: {},
  // Map de estados de comandos: sessionId -> { isRunning, lastPrompt }
  commandStates: {},
  // Flag para indicar si se ha iniciado Claude al menos una vez
  hasClaudeStarted: false,
  // Estado de foco de la ventana
  isWindowFocused: true,

  // Obtener tabs de un proyecto
  getProjectTabs: (projectId) => {
    if (!projectId) return [];
    return get().projectTerminals[projectId] || [];
  },

  // Agregar o actualizar tabs de un proyecto
  setProjectTabs: (projectId, tabs) => {
    set((state) => ({
      projectTerminals: {
        ...state.projectTerminals,
        [projectId]: tabs,
      },
    }));
  },

  // Actualizar estado de comando para una sesión
  setCommandState: (sessionId, isRunning) => {
    set((state) => ({
      commandStates: {
        ...state.commandStates,
        [sessionId]: {
          isRunning,
          timestamp: Date.now(),
        },
      },
    }));
  },

  // Obtener estado de comando
  getCommandState: (sessionId) => {
    return get().commandStates[sessionId] || { isRunning: false };
  },

  // Limpiar sesión
  cleanupSession: (sessionId) => {
    set((state) => {
      const newStates = { ...state.commandStates };
      delete newStates[sessionId];
      return { commandStates: newStates };
    });
  },

  // Limpiar proyecto completo
  cleanupProject: (projectId) => {
    set((state) => {
      const newTerminals = { ...state.projectTerminals };
      delete newTerminals[projectId];
      return { projectTerminals: newTerminals };
    });
  },

  // Marcar que Claude ha sido iniciado
  markClaudeStarted: () => {
    set({ hasClaudeStarted: true });
  },

  // Verificar si Claude ha sido iniciado
  getHasClaudeStarted: () => {
    return get().hasClaudeStarted;
  },

  // Actualizar estado de foco de ventana
  setWindowFocused: (isFocused) => {
    set({ isWindowFocused: isFocused });
  },

  // Obtener estado de foco
  getWindowFocused: () => {
    return get().isWindowFocused;
  },
}));
