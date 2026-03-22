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

  const handleSelectProject = (id) => {
    setActiveProject(id);
  };

  return (
    <div className="w-64 bg-sidebar-bg text-white flex flex-col h-full border-r border-gray-700">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <p className="text-xs text-gray-400">Workspace Manager</p>
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-6 h-6 bg-blue-600 hover:bg-blue-700 rounded flex items-center justify-center transition-colors"
            title="Nuevo proyecto"
          >
            <span className="text-lg leading-none">+</span>
          </button>
        )}
      </div>

      {/* Lista de proyectos */}
      <div className="flex-1 overflow-y-auto">
        {projects.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No hay proyectos.
            <br />
            Agrega uno para comenzar.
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
      </div>

      {/* Formulario de nuevo proyecto - ahora arriba */}
      {showAddForm && (
        <div className="p-4 bg-sidebar-hover border-b border-gray-700">
          <input
            type="text"
            placeholder="Nombre del proyecto"
            className="w-full px-3 py-2 mb-2 bg-gray-800 border border-gray-600 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            value={newProject.name}
            onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
            autoFocus
          />
          <input
            type="text"
            placeholder="C:/ruta/al/proyecto"
            className="w-full px-3 py-2 mb-3 bg-gray-800 border border-gray-600 rounded text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            value={newProject.directory}
            onChange={(e) => setNewProject({ ...newProject, directory: e.target.value })}
          />
          <div className="flex gap-2">
            <button
              onClick={handleAddProject}
              className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium transition-colors"
            >
              Agregar
            </button>
            <button
              onClick={() => {
                setShowAddForm(false);
                setNewProject({ name: '', directory: '' });
              }}
              className="flex-1 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-sm font-medium transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
