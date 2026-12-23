import { SearchIcon, Select, type SelectOption } from '@bk/ui';
import type { CategoryOption, StatusFilter } from '../model/types';

type Props = {
  search: string;
  onSearch: (v: string) => void;
  category: string;
  categories: CategoryOption[];
  onCategory: (v: string) => void;
  status: StatusFilter;
  onStatus: (v: StatusFilter) => void;
};

const STATUS_OPTIONS: SelectOption<StatusFilter>[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'activos', label: 'Visibles en la tienda' },
  { value: 'ocultos', label: 'Ocultos' },
  { value: 'exclusivos', label: 'Exclusivos' },
  { value: 'rebajados', label: 'Rebajados' },
  { value: 'sin-foto', label: 'Sin foto' },
];

const field =
  'h-11 rounded-full border-[1.5px] border-linea bg-white px-4 text-[14.5px] text-cacao focus:border-rosa focus:outline-none';

export function ProductsToolbar({ search, onSearch, category, categories, onCategory, status, onStatus }: Props) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <label className="relative min-w-0 flex-[1_1_260px]">
        <span className="sr-only">Buscar por nombre, código o subcategoría</span>
        <SearchIcon size={18} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-cacao-suave" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Buscar por nombre, código o subcategoría"
          className={`${field} w-full pl-11 placeholder:text-cacao-suave`}
        />
      </label>
      <Select
        variant="pill"
        aria-label="Categoría"
        value={category}
        onChange={onCategory}
        options={[{ value: '', label: 'Todas las categorías' }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
        className="min-w-[200px] flex-[1_1_200px] sm:flex-none"
      />
      <Select
        variant="pill"
        aria-label="Estado"
        value={status}
        onChange={onStatus}
        options={STATUS_OPTIONS}
        className="min-w-[200px] flex-[1_1_200px] sm:flex-none"
      />
    </div>
  );
}
