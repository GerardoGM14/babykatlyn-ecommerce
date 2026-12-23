import { useId, useState, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { CloseIcon, cn } from '@bk/ui';

/** Campo de texto de la marca: alto cómodo para el dedo, borde rosado al enfocar o con error. */
export const inputClass =
  'h-12 w-full rounded-2xl border-[1.5px] border-linea bg-white px-4 text-[15px] text-cacao placeholder:text-cacao-suave/70 focus:border-rosa focus:outline-none aria-[invalid=true]:border-rosa-oscuro disabled:bg-crema disabled:text-cacao-suave';

type FieldProps = {
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
};

/** Etiqueta + control + ayuda o error, con los atributos de accesibilidad ya conectados. */
export function Field({ label, hint, error, optional, className, children }: FieldProps) {
  const id = useId();
  const describedBy = error || hint ? `${id}-desc` : undefined;
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="ml-1.5 font-normal text-cacao-suave">(opcional)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {(error || hint) && (
        <p id={describedBy} className={cn('text-[13px]', error ? 'font-medium text-rosa-oscuro' : 'text-cacao-suave')}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="text" {...props} className={cn(inputClass, className)} />;
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={4} {...props} className={cn(inputClass, 'h-auto min-h-28 py-3 leading-relaxed', className)} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={cn(inputClass, 'pr-10', className)}>
      {children}
    </select>
  );
}

/** Interruptor sí/no con texto. */
export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-[13px] text-cacao-suave">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50',
          checked ? 'bg-rosa' : 'bg-linea',
        )}
      >
        <span
          className={cn(
            'absolute top-1 left-1 size-5 rounded-full bg-white transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </div>
  );
}

/** Lista de valores cortos (tallas, agencias): Enter o coma agrega, la X quita. */
export function ChipsInput({
  id,
  values,
  onChange,
  placeholder,
  suggestions = [],
  ...aria
}: {
  id?: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const [draft, setDraft] = useState('');

  function add(raw: string) {
    const next = raw
      .split(/[,;]/)
      .map((v) => v.trim().replace(/\s+/g, ' '))
      .filter((v) => v && !values.includes(v));
    if (next.length) onChange([...values, ...next]);
    setDraft('');
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && values.length) {
      onChange(values.slice(0, -1));
    }
  }

  const unused = suggestions.filter((s) => !values.includes(s));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl border-[1.5px] border-linea bg-white px-2.5 py-2 focus-within:border-rosa">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-rosa-niebla py-1 pr-1 pl-3 text-sm font-medium">
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              aria-label={`Quitar ${v}`}
              className="grid size-6 place-items-center rounded-full text-cacao-suave hover:bg-rosa-logo hover:text-cacao"
            >
              <CloseIcon size={13} />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => draft && add(draft)}
          placeholder={values.length ? '' : placeholder}
          className="h-8 min-w-[120px] flex-1 bg-transparent px-1.5 text-[15px] placeholder:text-cacao-suave/70 focus:outline-none"
          {...aria}
        />
      </div>
      {unused.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {unused.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange([...values, s])}
              className="min-h-8 rounded-full border border-dashed border-rosa-corazon px-3 text-[13px] text-cacao-suave hover:border-rosa hover:text-rosa-oscuro"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tarjeta blanca con título para agrupar campos de un formulario. */
export function FormSection({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-3xl border border-linea bg-white p-5 sm:p-6', className)}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-cacao-suave">{description}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}

/** "12,50" o "12.50" → 12.5; vacío o inválido → null. */
export function parseMoney(value: string): number | null {
  const n = Number(value.replace(/[^\d.,]/g, '').replace(',', '.'));
  return value.trim() === '' || Number.isNaN(n) ? null : n;
}
