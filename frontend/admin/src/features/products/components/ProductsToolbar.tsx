import { SearchIcon } from '@bk/ui';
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
      <label>
        <span className="sr-only">Categoría</span>
        <select value={category} onChange={(e) => onCategory(e.target.value)} className={`${field} pr-9`}>
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">Estado</span>
        <select value={status} onChange={(e) => onStatus(e.target.value as StatusFilter)} className={`${field} pr-9`}>
          <option value="todos">Todos</option>
          <option value="activos">Visibles en la tienda</option>
          <option value="ocultos">Ocultos</option>
          <option value="exclusivos">Exclusivos</option>
          <option value="rebajados">Rebajados</option>
          <option value="sin-foto">Sin foto</option>
        </select>
      </label>
    </div>
  );
}
