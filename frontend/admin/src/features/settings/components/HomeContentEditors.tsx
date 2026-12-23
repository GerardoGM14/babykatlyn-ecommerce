import { PlusIcon, StarIcon, TrashIcon, buttonClasses, cn } from '@bk/ui';
import { TextArea, TextInput } from '@/shared/ui/form';
import type { FaqItem, Testimonial } from '../model/types';

const MAX_TESTIMONIALS = 6;
const MAX_FAQS = 8;
const removeBtn = 'grid size-10 shrink-0 place-items-center rounded-full text-cacao-suave hover:bg-rosa-niebla hover:text-cacao';

/** Lista de opiniones de clientas: nombre, estrellas y texto. */
export function TestimonialsEditor({ items, onChange }: { items: Testimonial[]; onChange: (items: Testimonial[]) => void }) {
  const update = (i: number, patch: Partial<Testimonial>) => onChange(items.map((t, k) => (k === i ? { ...t, ...patch } : t)));

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 && <p className="text-sm text-cacao-suave">Aún no hay opiniones.</p>}
      {items.map((t, i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-2xl border border-linea p-3.5">
          <div className="flex items-center gap-2">
            <TextInput aria-label={`Nombre de la clienta ${i + 1}`} value={t.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="Ana M." maxLength={60} className="h-11" />
            <button type="button" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={`Quitar la opinión ${i + 1}`} className={removeBtn}>
              <TrashIcon size={16} />
            </button>
          </div>
          <div className="flex gap-0.5" role="radiogroup" aria-label={`Estrellas de la opinión ${i + 1}`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={t.rating === n} aria-label={`${n} estrellas`} onClick={() => update(i, { rating: n })} className={cn('grid size-9 place-items-center rounded-full', n <= t.rating ? 'text-rosa' : 'text-linea')}>
                <StarIcon size={20} fill={n <= t.rating ? 'currentColor' : 'none'} />
              </button>
            ))}
          </div>
          <TextArea aria-label={`Texto de la opinión ${i + 1}`} rows={2} value={t.text} onChange={(e) => update(i, { text: e.target.value })} placeholder="La atención por WhatsApp fue rapidísima y llegó súper bien empacado." maxLength={300} className="min-h-20" />
        </div>
      ))}
      {items.length < MAX_TESTIMONIALS && (
        <button type="button" onClick={() => onChange([...items, { name: '', text: '', rating: 5 }])} className={buttonClasses({ variant: 'outline', size: 'sm', className: 'self-start' })}>
          <PlusIcon size={16} /> Agregar opinión
        </button>
      )}
    </div>
  );
}

/** Lista de preguntas frecuentes: pregunta y respuesta. */
export function FaqEditor({ items, onChange }: { items: FaqItem[]; onChange: (items: FaqItem[]) => void }) {
  const update = (i: number, patch: Partial<FaqItem>) => onChange(items.map((f, k) => (k === i ? { ...f, ...patch } : f)));

  return (
    <div className="flex flex-col gap-3">
      {items.length === 0 && <p className="text-sm text-cacao-suave">Se usan las preguntas automáticas (envío, demora, pago y tallas).</p>}
      {items.map((f, i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-2xl border border-linea p-3.5">
          <div className="flex items-center gap-2">
            <TextInput aria-label={`Pregunta ${i + 1}`} value={f.question} onChange={(e) => update(i, { question: e.target.value })} placeholder="¿Hacen cambios de talla?" maxLength={140} className="h-11" />
            <button type="button" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={`Quitar la pregunta ${i + 1}`} className={removeBtn}>
              <TrashIcon size={16} />
            </button>
          </div>
          <TextArea aria-label={`Respuesta ${i + 1}`} rows={2} value={f.answer} onChange={(e) => update(i, { answer: e.target.value })} placeholder="Sí, dentro de los 7 días con la etiqueta puesta." maxLength={600} className="min-h-20" />
        </div>
      ))}
      {items.length < MAX_FAQS && (
        <button type="button" onClick={() => onChange([...items, { question: '', answer: '' }])} className={buttonClasses({ variant: 'outline', size: 'sm', className: 'self-start' })}>
          <PlusIcon size={16} /> Agregar pregunta
        </button>
      )}
    </div>
  );
}
