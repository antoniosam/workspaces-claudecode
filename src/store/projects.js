import { create } from 'zustand';

// Generar ID único
const generateId = () => crypto.randomUUID();

// Cargar proyectos desde localStorage
const loadProjects = () => {
  try {
    const stored = localStorage.getItem('claude-launcher-projects');
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading projects:', error);
    return [];
  }
};

// Guardar proyectos en localStorage
const saveProjects = (projects) => {
  try {
    localStorage.setItem('claude-launcher-projects', JSON.stringify(projects));
  } catch (error) {
    console.error('Error saving projects:', error);
  }
};

// Store de proyectos con Zustand
export const useProjectStore = create((set, get) => ({
  // Estado
  projects: loadProjects(),
  activeProjectId: null,
  sessions: new Map(), // sessionId -> { projectId, tabIndex }

  // Agregar nuevo proyecto
  addProject: (project) => {
    const newProject = {
      id: generateId(),
      name: project.name,
      directory: project.directory,
      color: project.color || '#4f46e5',
      createdAt: new Date().toISOString(),
    };

    const updated = [...get().projects, newProject];
    saveProjects(updated);
    set({ projects: updated });
    return newProject.id;
  },

  // Eliminar proyecto
  removeProject: (id) => {
    const updated = get().projects.filter((p) => p.id !== id);
    saveProjects(updated);
    set({
      projects: updated,
      activeProjectId: get().activeProjectId === id ? null : get().activeProjectId
    });
  },

  // Actualizar proyecto
  updateProject: (id, updates) => {
    const updated = get().projects.map((p) =>
      p.id === id ? { ...p, ...updates } : p
    );
    saveProjects(updated);
    set({ projects: updated });
  },

  // Establecer proyecto activo
  setActiveProject: (id) => {
    set({ activeProjectId: id });
  },

  // Agregar sesión de terminal
  addSession: (sessionId, projectId, tabIndex) => {
    const sessions = new Map(get().sessions);
    sessions.set(sessionId, { projectId, tabIndex });
    set({ sessions });
  },

  // Eliminar sesión de terminal
  removeSession: (sessionId) => {
    const sessions = new Map(get().sessions);
    sessions.delete(sessionId);
    set({ sessions });
  },

  // Obtener proyecto por ID
  getProject: (id) => {
    return get().projects.find((p) => p.id === id);
  },

  // Obtener proyecto activo
  getActiveProject: () => {
    const { activeProjectId, projects } = get();
    return projects.find((p) => p.id === activeProjectId);
  },
}));
