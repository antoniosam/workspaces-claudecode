import { useProjectStore } from '../store/projects';
import { useTerminalStore } from '../store/terminals';

export function ProjectItem({ project, isActive, onSelect }) {
  const { removeProject } = useProjectStore();
  const { getProjectTabs } = useTerminalStore();

  // Verificar si este proyecto tiene terminales iniciadas
  const tabs = getProjectTabs(project.id);
  const hasTerminals = tabs && tabs.length > 0;

  const handleDelete = (e) => {
    e.stopPropagation();
    if (confirm(`¿Eliminar el proyecto "${project.name}"?`)) {
      removeProject(project.id);
    }
  };

  return (
    <a
      className={`
        flex items-center gap-3 px-3 py-2 cursor-pointer transition-all duration-300 ease-in-out rounded-lg group
        ${isActive
          ? `${hasTerminals ? 'bg-sidebar-active-with-terminal' : 'bg-surface'} text-primary shadow-sm font-bold border border-surface-container-high`
          : 'text-on-surface-variant hover:bg-surface/50'}
      `}
      onClick={onSelect}
    >
      {/* Icono del proyecto */}
      <span className={`material-symbols-outlined ${isActive ? 'text-primary' : 'text-on-surface-variant'}`}>
        {hasTerminals ? 'radio_button_checked' : 'folder'}
      </span>

      {/* Información del proyecto */}
      <div className="flex-1 min-w-0">
        <div className={`font-medium text-xs uppercase tracking-widest truncate ${isActive ? 'text-primary' : ''}`}>
          {project.name}
        </div>
      </div>

      {/* Botón eliminar (visible al hover) */}
      <button
        onClick={handleDelete}
        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-600 hover:text-white rounded transition-all flex-shrink-0"
        title="Eliminar proyecto"
      >
        <span className="material-symbols-outlined text-sm">close</span>
      </button>
    </a>
  );
}
