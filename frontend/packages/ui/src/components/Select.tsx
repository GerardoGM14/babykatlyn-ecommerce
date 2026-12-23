import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '../lib/cn';
import { CheckIcon, ChevronDownIcon } from '../icons';

export type SelectOption<T extends string = string> = { value: T; label: string; hint?: string };

type Props<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  id?: string;
  disabled?: boolean;
  /** 'field': campo de formulario (alto 48, esquinas suaves). 'pill': filtros de barra (píldora). */
  variant?: 'field' | 'pill';
  className?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

const triggerBase =
  'flex w-full items-center justify-between gap-2 border-[1.5px] bg-white text-left text-cacao transition-colors focus:outline-none focus-visible:border-rosa disabled:cursor-not-allowed disabled:bg-crema disabled:text-cacao-suave aria-[invalid=true]:border-rosa-oscuro';
const variants = {
  field: 'h-12 rounded-2xl px-4 text-[15px]',
  pill: 'h-11 rounded-full px-4 text-[14.5px]',
};

/**
 * Lista desplegable de la marca. Reemplaza al <select> nativo, que cada sistema dibuja distinto
 * (franja azul en Windows, letra del sistema). Accesible: flechas, Enter, Esc, Inicio/Fin y
 * escribir la primera letra. Se abre hacia arriba si no hay espacio abajo.
 */
export function Select<T extends string>({ value, onChange, options, id, disabled, variant = 'field', className, ...aria }: Props<T>) {
  const autoId = useId();
  const triggerId = id ?? autoId;
  const listId = `${triggerId}-lista`;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const [active, setActive] = useState(selectedIndex);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
    };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function show() {
    if (disabled) return;
    const rect = trigger.current?.getBoundingClientRect();
    // Hacia arriba si abajo quedan menos de 260 px y arriba hay más espacio.
    setUp(Boolean(rect && window.innerHeight - rect.bottom < 260 && rect.top > window.innerHeight - rect.bottom));
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
    trigger.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    const last = options.length - 1;
    const move = (i: number) => {
      e.preventDefault();
      if (!open) show();
      setActive(Math.min(last, Math.max(0, i)));
    };
    switch (e.key) {
      case 'ArrowDown':
        return move(open ? active + 1 : selectedIndex);
      case 'ArrowUp':
        return move(open ? active - 1 : selectedIndex);
      case 'Home':
        return move(0);
      case 'End':
        return move(last);
      case 'Enter':
      case ' ':
        e.preventDefault();
        return open ? choose(active) : show();
      case 'Escape':
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        return;
      case 'Tab':
        return setOpen(false);
      default:
        if (e.key.length === 1) {
          const letter = e.key.toLowerCase();
          const start = open ? active + 1 : selectedIndex + 1;
          const order = [...options.slice(start), ...options.slice(0, start)];
          const found = order.find((o) => o.label.toLowerCase().startsWith(letter));
          if (found) move(options.indexOf(found));
        }
    }
  }

  return (
    <div ref={root} className={cn('relative', className)}>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={cn(triggerBase, variants[variant], open ? 'border-rosa' : 'border-linea hover:border-rosa-corazon')}
        {...aria}
      >
        <span className={cn('truncate', !selected && 'text-cacao-suave')}>{selected?.label ?? 'Elegir…'}</span>
        <ChevronDownIcon size={18} className={cn('shrink-0 text-cacao-suave transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-labelledby={triggerId}
          tabIndex={-1}
          className={cn(
            'absolute right-0 left-0 z-40 max-h-64 min-w-full overflow-y-auto overscroll-contain rounded-2xl border-[1.5px] border-linea bg-white p-1.5',
            up ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
          )}
        >
          {options.map((option, i) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-[15px]',
                  i === active ? 'bg-rosa-niebla' : '',
                  isSelected ? 'font-semibold text-cacao' : 'text-cacao',
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate">{option.label}</span>
                  {option.hint && <span className="block text-xs font-normal text-cacao-suave">{option.hint}</span>}
                </span>
                {isSelected && <CheckIcon size={16} strokeWidth={2.4} className="shrink-0 text-rosa" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
