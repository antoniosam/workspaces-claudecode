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
    <div
      className={`
        px-4 py-3 cursor-pointer transition-colors relative group
        ${isActive ? 'bg-sidebar-active border-l-4' : 'hover:bg-sidebar-hover border-l-4 border-transparent'}
      `}
      style={{
        borderLeftColor: isActive ? project.color : 'transparent',
      }}
      onClick={onSelect}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Indicador de color - solo visible si hay terminales iniciadas */}
          {hasTerminals && (
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: project.color }}
            />
          )}

          {/* Información del proyecto */}
          <div className="flex-1 min-w-0" style={{ marginLeft: hasTerminals ? '0' : '20px' }}>
            <div className="font-medium text-sm truncate">{project.name}</div>
            <div className="text-xs text-gray-400 truncate" title={project.directory}>
              {project.directory}
            </div>
          </div>
        </div>

        {/* Botón eliminar (visible al hover) */}
        <button
          onClick={handleDelete}
          className="opacity-0 group-hover:opacity-100 ml-2 p-1 hover:bg-red-600 rounded transition-all flex-shrink-0"
          title="Eliminar proyecto"
        >
          <svg
            className="w-4 h-4"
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
      </div>
    </div>
  );
}
