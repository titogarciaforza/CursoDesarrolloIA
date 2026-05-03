import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Title, MultiSelect, MultiSelectItem, DateRangePicker, DateRangePickerValue, TextInput } from '@tremor/react';
import { useTicketsStore } from '../../store/tickets.store';
import { useFiltersStore } from '../../store/filters.store';
import { FilterConfig } from '../../types/filter.types';
import { TicketState, TicketPriority, TicketTag } from '../../types/ticket.types';
import { SavedFiltersList } from './SavedFiltersList';

const STATES: TicketState[]     = ['Por Hacer', 'En Progreso', 'Review', 'Bloqueado', 'Listo'];
const PRIORITIES: TicketPriority[] = ['Low', 'Medium', 'High', 'Urgent'];
const TAGS: TicketTag[]          = ['Bug', 'Feature', 'Improvement', 'Documentation'];

export function FilterSidebar() {
  const setFilter    = useTicketsStore((s) => s.setFilter);
  const saveFilter   = useFiltersStore((s) => s.saveFilter);

  const [states,     setStates]     = useState<string[]>([]);
  const [priorities, setPriorities] = useState<string[]>([]);
  const [tags,       setTags]       = useState<string[]>([]);
  const [search,     setSearch]     = useState('');
  const [dateRange,  setDateRange]  = useState<DateRangePickerValue>({});
  const [saveName,   setSaveName]   = useState('');

  const buildFilter = (): FilterConfig => ({
    states:      states.length     ? (states as TicketState[])         : undefined,
    priorities:  priorities.length ? (priorities as TicketPriority[])  : undefined,
    tags:        tags.length       ? (tags as TicketTag[])              : undefined,
    searchText:  search || undefined,
    dateRange:   dateRange.from && dateRange.to
      ? { from: dateRange.from.toISOString(), to: dateRange.to.toISOString() }
      : undefined,
  });

  const applyFilters = () => setFilter(buildFilter());

  const clearFilters = () => {
    setStates([]); setPriorities([]); setTags([]); setSearch(''); setDateRange({});
    setFilter({});
  };

  const handleSave = async () => {
    if (!saveName.trim()) return;
    try {
      await saveFilter(saveName.trim(), buildFilter());
      toast.success('Filtro guardado');
      setSaveName('');
    } catch { toast.error('Error al guardar filtro'); }
  };

  return (
    <aside className="w-64 shrink-0 border-r border-gray-200 bg-white flex flex-col h-full overflow-y-auto">
      <div className="p-4 border-b border-gray-100">
        <Title className="text-sm font-semibold text-gray-700">Filtros</Title>
      </div>

      <div className="p-4 space-y-4 flex-1">
        {/* Search */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Búsqueda</label>
          <TextInput
            placeholder="Buscar en título y descripción..."
            value={search}
            onValueChange={setSearch}
          />
        </div>

        {/* States */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Estado</label>
          <MultiSelect value={states} onValueChange={setStates} placeholder="Todos">
            {STATES.map((s) => <MultiSelectItem key={s} value={s}>{s}</MultiSelectItem>)}
          </MultiSelect>
        </div>

        {/* Priority */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Prioridad</label>
          <MultiSelect value={priorities} onValueChange={setPriorities} placeholder="Todas">
            {PRIORITIES.map((p) => <MultiSelectItem key={p} value={p}>{p}</MultiSelectItem>)}
          </MultiSelect>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Etiquetas</label>
          <MultiSelect value={tags} onValueChange={setTags} placeholder="Todas">
            {TAGS.map((t) => <MultiSelectItem key={t} value={t}>{t}</MultiSelectItem>)}
          </MultiSelect>
        </div>

        {/* Date range */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Rango de fechas</label>
          <DateRangePicker value={dateRange} onValueChange={setDateRange} />
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button size="xs" className="flex-1" onClick={applyFilters}>Aplicar</Button>
          <Button size="xs" variant="secondary" onClick={clearFilters}>Limpiar</Button>
        </div>

        {/* Save filter */}
        <div className="border-t border-gray-100 pt-3 space-y-2">
          <label className="block text-xs font-medium text-gray-500">Guardar filtro</label>
          <TextInput
            placeholder="Nombre del filtro"
            value={saveName}
            onValueChange={setSaveName}
          />
          <Button size="xs" variant="secondary" className="w-full" onClick={handleSave} disabled={!saveName.trim()}>
            Guardar
          </Button>
        </div>

        {/* Saved filters list */}
        <SavedFiltersList onApply={(config) => setFilter(config)} />
      </div>
    </aside>
  );
}
