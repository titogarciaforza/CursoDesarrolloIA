import { useEffect } from 'react';
import { toast } from 'sonner';
import { useFiltersStore } from '../../store/filters.store';
import { FilterConfig } from '../../types/filter.types';

interface SavedFiltersListProps {
  onApply: (config: FilterConfig) => void;
}

export function SavedFiltersList({ onApply }: SavedFiltersListProps) {
  const savedFilters  = useFiltersStore((s) => s.savedFilters);
  const fetchFilters  = useFiltersStore((s) => s.fetchSavedFilters);
  const deleteFilter  = useFiltersStore((s) => s.deleteFilter);

  useEffect(() => { fetchFilters().catch(() => {}); }, [fetchFilters]);

  if (savedFilters.length === 0) return null;

  return (
    <div className="border-t border-gray-100 pt-3">
      <p className="text-xs font-medium text-gray-500 mb-2">Filtros guardados</p>
      <div className="space-y-1.5">
        {savedFilters.map((f) => (
          <div key={f.id} className="flex items-center gap-1">
            <button
              onClick={() => onApply(f.filterConfig)}
              className="flex-1 text-left text-xs text-blue-600 hover:text-blue-800 truncate py-1"
            >
              {f.name}
            </button>
            <button
              onClick={async () => {
                try { await deleteFilter(f.id); toast.success('Filtro eliminado'); }
                catch { toast.error('Error al eliminar filtro'); }
              }}
              className="text-gray-300 hover:text-red-400 transition-colors text-xs p-0.5"
              title="Eliminar"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
