import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, EditIcon, ExternalIcon, PlusIcon, Skeleton, TagIcon, TrashIcon, buttonClasses } from '@bk/ui';
import { config } from '@/shared/config';
import { ConfirmDialog } from '@/shared/ui/Dialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { categoriesApi } from '../api/categoriesApi';
import { CategoryDialog } from '../components/CategoryDialog';
import type { AdminCategory, CategoryInput } from '../model/types';

const iconBtn = 'grid size-10 place-items-center rounded-full text-cacao-suave transition-colors hover:bg-rosa-niebla hover:text-cacao disabled:opacity-30 disabled:hover:bg-transparent';

export function CategoriesPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<AdminCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  const load = useCallback(() => {
    setError(null);
    categoriesApi
      .list()
      .then(setCategories)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No pudimos cargar las categorías.'));
  }, []);

  useEffect(load, [load]);

  async function save(body: CategoryInput) {
    if (editing === 'new') {
      const created = await categoriesApi.create(body);
      toast({ title: 'Categoría creada', description: `${created.shortName} ya aparece en el menú de la tienda.` });
    } else if (editing) {
      await categoriesApi.update(editing.slug, body);
      toast({ title: 'Cambios guardados', description: body.shortName });
    }
    setEditing(null);
    load();
  }

  async function move(index: number, delta: number) {
    if (!categories) return;
    const next = [...categories];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    setCategories(next);
    try {
      setCategories(await categoriesApi.reorder(next.map((c) => c.slug)));
    } catch (e) {
      toast({ title: 'No se pudo cambiar el orden', description: e instanceof Error ? e.message : undefined, tone: 'error' });
      load();
    }
  }

  async function remove() {
    if (!deleting) return;
    try {
      await categoriesApi.remove(deleting.slug);
      toast({ title: 'Categoría eliminada', description: deleting.shortName });
      setDeleting(null);
      load();
    } catch (e) {
      toast({ title: 'No se pudo eliminar', description: e instanceof Error ? e.message : undefined, tone: 'error' });
    }
  }

  return (
    <>
      <PageHeader
        title="Categorías"
        description="El orden aquí es el orden del menú de la tienda. Edita nombres, rango de edad y subcategorías."
        actions={
          <button type="button" onClick={() => setEditing('new')} className={buttonClasses({ size: 'sm' })}>
            <PlusIcon size={18} /> Nueva categoría
          </button>
        }
      />

      {error ? (
        <EmptyState
          icon={<TagIcon size={26} />}
          title="No pudimos cargar las categorías"
          text={error}
          action={
            <button type="button" onClick={load} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              Reintentar
            </button>
          }
        />
      ) : (
        <ol className="flex flex-col gap-3" aria-busy={categories === null}>
          {categories === null
            ? Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="rounded-3xl border border-linea bg-white p-5">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="mt-3 h-3.5 w-64" />
                  <div className="mt-4 flex gap-2">
                    {[0, 1, 2, 3].map((k) => (
                      <Skeleton key={k} className="h-7 w-24 rounded-full" />
                    ))}
                  </div>
                </li>
              ))
            : categories.map((c, i) => (
                <li key={c.slug} className="rounded-3xl border border-linea bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rosa-niebla text-sm font-bold text-rosa-oscuro">{i + 1}</span>
                      <div className="min-w-0">
                        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                          {c.shortName}
                          {c.ageRange && <span className="rounded-full bg-cacao px-2.5 py-0.5 text-xs font-semibold text-crema">{c.ageRange}</span>}
                          {!c.isClothing && <span className="rounded-full bg-osito px-2.5 py-0.5 text-xs font-semibold text-cacao-suave">No es ropa</span>}
                        </h2>
                        <p className="text-sm text-cacao-suave">
                          {c.name} · {c.productCount === 1 ? '1 producto' : `${c.productCount} productos`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button type="button" className={iconBtn} disabled={i === 0} onClick={() => void move(i, -1)} aria-label={`Subir ${c.shortName}`}>
                        <ArrowLeftIcon size={17} className="rotate-90" />
                      </button>
                      <button type="button" className={iconBtn} disabled={i === categories.length - 1} onClick={() => void move(i, 1)} aria-label={`Bajar ${c.shortName}`}>
                        <ArrowRightIcon size={17} className="rotate-90" />
                      </button>
                      <a href={`${config.storeUrl.replace(/\/$/, '')}/categoria/${c.slug}`} target="_blank" rel="noopener" className={iconBtn} aria-label={`Ver ${c.shortName} en la tienda`} title="Ver en la tienda">
                        <ExternalIcon size={17} />
                      </a>
                      <button type="button" className={iconBtn} onClick={() => setEditing(c)} aria-label={`Editar ${c.shortName}`} title="Editar">
                        <EditIcon size={17} />
                      </button>
                      <button
                        type="button"
                        className={iconBtn}
                        disabled={c.productCount > 0}
                        onClick={() => setDeleting(c)}
                        aria-label={`Eliminar ${c.shortName}`}
                        title={c.productCount > 0 ? 'Solo se puede eliminar sin productos' : 'Eliminar'}
                      >
                        <TrashIcon size={17} />
                      </button>
                    </div>
                  </div>
                  {c.subcategories.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {c.subcategories.map((s) => (
                        <li key={s.name} className="rounded-full border border-linea px-3 py-1 text-[13px]">
                          {s.name} <span className="text-cacao-suave">· {s.productCount}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
        </ol>
      )}

      <CategoryDialog category={editing} onClose={() => setEditing(null)} onSave={save} />
      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar categoría?"
        text={`Se quitará ${deleting?.shortName ?? ''} del menú de la tienda. Esto no se puede deshacer.`}
        confirmLabel="Eliminar"
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
