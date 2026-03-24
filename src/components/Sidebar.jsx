import { useProjectStore } from '../store/projects';
import { ProjectItem } from './ProjectItem';
import { useState } from 'react';

export function Sidebar() {
  const { projects, addProject, activeProjectId, setActiveProject } = useProjectStore();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', directory: '' });

  const handleAddProject = () => {
    if (newProject.name.trim() && newProject.directory.trim()) {
      const id = addProject(newProject);
      setActiveProject(id);
      setNewProject({ name: '', directory: '' });
      setShowAddForm(false);
    }
  };

  const handleDirectorySelect = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      // Obtener la ruta completa de la carpeta desde el primer archivo
      const fullPath = files[0].path;
      const directory = fullPath.substring(0, fullPath.lastIndexOf('\\'));
      setNewProject({ ...newProject, directory });
    }
  };

  const handleSelectProject = (id) => {
    setActiveProject(id);
  };

  return (
    <div className="w-64 bg-sidebar-bg flex flex-col h-full border-r border-surface-container-high">
      {/* Header con logo */}
      <div className="p-4 border-b border-surface-container-high flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-outline flex items-center justify-center text-white">
          <span className="material-symbols-outlined text-lg">terminal</span>
        </div>
        <div className="flex-1 flex flex-col">
          <span className="font-black text-on-surface text-sm tracking-normal">Workspaces</span>
          <span className="text-[10px] text-on-surface-variant lowercase tracking-normal">claude</span>
        </div>
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-6 h-6 bg-primary hover:bg-outline rounded flex items-center justify-center transition-colors text-white"
            title="Nuevo proyecto"
          >
            <span className="text-lg leading-none">+</span>
          </button>
        )}
      </div>

      {/* Lista de proyectos */}
      <nav className="flex-1 overflow-y-auto space-y-1 px-2">
        {projects.length === 0 ? (
          <div className="p-6 text-center flex flex-col items-center gap-4">
            <div className="text-on-surface-variant text-sm">
              No tienes proyectos aún
            </div>
            <button
              onClick={() => setShowAddForm(true)}
              className="px-4 py-2 bg-primary hover:bg-outline rounded-lg text-sm font-medium transition-colors text-white flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              Crear primer proyecto
            </button>
          </div>
        ) : (
          <div className="py-2">
            {projects.map((project) => (
              <ProjectItem
                key={project.id}
                project={project}
                isActive={project.id === activeProjectId}
                onSelect={() => handleSelectProject(project.id)}
              />
            ))}
          </div>
        )}
      </nav>

      {/* Formulario de nuevo proyecto */}
      {showAddForm && (
        <div className="p-4 bg-surface-container border-t border-surface-container-high">
          <input
            type="text"
            placeholder="Nombre del proyecto"
            className="w-full px-3 py-2 mb-2 bg-surface border border-surface-container-high rounded text-sm text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:border-primary"
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
            autoFocus
          />
          <div className="mb-3 relative">
            <input
              type="text"
              placeholder="C:/ruta/al/proyecto"
              className="w-full px-3 py-2 pr-10 bg-surface border border-surface-container-high rounded text-sm text-on-surface placeholder-on-surface-variant/50 focus:outline-none focus:border-primary"
              value={newProject.directory}
              onChange={(e) => setNewProject({ ...newProject, directory: e.target.value })}
            />
            <label className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-on-surface-variant hover:text-primary transition-colors">
              <span className="material-symbols-outlined text-lg">folder_open</span>
              <input
                type="file"
                webkitdirectory="true"
                directory="true"
                multiple
                onChange={handleDirectorySelect}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAddProject}
              className="flex-1 px-3 py-1.5 bg-primary hover:bg-outline rounded text-sm font-medium transition-colors text-white"
            >
              Agregar
            </button>
            <button
              onClick={() => {
                setShowAddForm(false);
                setNewProject({ name: '', directory: '' });
              }}
              className="flex-1 px-3 py-1.5 bg-surface-container-high hover:bg-surface-container rounded text-sm font-medium transition-colors text-on-surface"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
