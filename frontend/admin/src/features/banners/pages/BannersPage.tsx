import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftIcon, ArrowRightIcon, EditIcon, ImageIcon, PlusIcon, Skeleton, TrashIcon, buttonClasses } from '@bk/ui';
import { ConfirmDialog } from '@/shared/ui/Dialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Switch } from '@/shared/ui/form';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { bannersApi } from '../api/bannersApi';
import { BannerDialog } from '../components/BannerDialog';
import { BannerPreview } from '../components/BannerPreview';
import type { Banner, BannerInput } from '../model/types';

const iconBtn = 'grid size-10 place-items-center rounded-full text-cacao-suave transition-colors hover:bg-rosa-niebla hover:text-cacao disabled:opacity-30 disabled:hover:bg-transparent';

export function BannersPage() {
  const { toast } = useToast();
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Banner | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Banner | null>(null);

  const load = useCallback(() => {
    setError(null);
    bannersApi
      .list()
      .then(setBanners)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'No pudimos cargar los banners.'));
  }, []);

  useEffect(load, [load]);

  const fail = (title: string, e: unknown) => toast({ title, description: e instanceof Error ? e.message : undefined, tone: 'error' });

  async function save(body: BannerInput) {
    if (editing === 'new') await bannersApi.create(body);
    else if (editing) await bannersApi.update(editing.id, body);
    toast({ title: editing === 'new' ? 'Banner creado' : 'Banner guardado', description: body.active ? 'Ya se ve en el inicio de la tienda.' : 'Está oculto.' });
    setEditing(null);
    load();
  }

  async function toggle(b: Banner) {
    const { id, ...rest } = b;
    try {
      await bannersApi.update(id, { ...rest, active: !b.active });
      load();
    } catch (e) {
      fail('No se pudo cambiar', e);
    }
  }

  async function move(index: number, delta: number) {
    if (!banners) return;
    const next = [...banners];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    setBanners(next);
    try {
      setBanners(await bannersApi.reorder(next.map((b) => b.id)));
    } catch (e) {
      fail('No se pudo cambiar el orden', e);
      load();
    }
  }

  async function remove() {
    if (!deleting) return;
    try {
      await bannersApi.remove(deleting.id);
      toast({ title: 'Banner eliminado', description: deleting.title });
      setDeleting(null);
      load();
    } catch (e) {
      fail('No se pudo eliminar', e);
    }
  }

  const activeCount = banners?.filter((b) => b.active).length ?? 0;

  return (
    <>
      <PageHeader
        title="Banners"
        description="Las imágenes del carrusel del inicio, en este orden. Solo se muestran las visibles."
        actions={
          <button type="button" onClick={() => setEditing('new')} className={buttonClasses({ size: 'sm' })}>
            <PlusIcon size={18} /> Nuevo banner
          </button>
        }
      />

      {error ? (
        <EmptyState
          icon={<ImageIcon size={26} />}
          title="No pudimos cargar los banners"
          text={error}
          action={
            <button type="button" onClick={load} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
              Reintentar
            </button>
          }
        />
      ) : banners !== null && banners.length === 0 ? (
        <EmptyState
          icon={<ImageIcon size={26} />}
          title="Aún no hay banners"
          text="Sin banners, el inicio de la tienda empieza directo en las categorías."
          action={
            <button type="button" onClick={() => setEditing('new')} className={buttonClasses({ size: 'sm' })}>
              <PlusIcon size={18} /> Crear el primero
            </button>
          }
        />
      ) : (
        <>
          {banners !== null && activeCount === 0 && (
            <p className="mb-4 rounded-2xl bg-rosa-niebla px-4 py-3 text-sm font-medium text-rosa-oscuro">Todos los banners están ocultos: el carrusel no se muestra en la tienda.</p>
          )}
          <ol className="grid gap-4 md:grid-cols-2" aria-busy={banners === null}>
            {banners === null
              ? Array.from({ length: 2 }, (_, i) => (
                  <li key={i} className="rounded-3xl border border-linea bg-white p-4">
                    <Skeleton className="aspect-[16/7] w-full rounded-3xl" />
                    <Skeleton className="mt-4 h-4 w-40" />
                  </li>
                ))
              : banners.map((b, i) => (
                  <li key={b.id} className={`flex flex-col gap-4 rounded-3xl border border-linea bg-white p-4 ${b.active ? '' : 'opacity-70'}`}>
                    <BannerPreview banner={b} compact />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-[160px] flex-1">
                        <Switch checked={b.active} onChange={() => void toggle(b)} label={`${i + 1}. ${b.tag}`} description={b.active ? 'Visible' : 'Oculto'} />
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button type="button" className={iconBtn} disabled={i === 0} onClick={() => void move(i, -1)} aria-label={`Mover antes: ${b.title}`}>
                          <ArrowLeftIcon size={17} />
                        </button>
                        <button type="button" className={iconBtn} disabled={i === banners.length - 1} onClick={() => void move(i, 1)} aria-label={`Mover después: ${b.title}`}>
                          <ArrowRightIcon size={17} />
                        </button>
                        <button type="button" className={iconBtn} onClick={() => setEditing(b)} aria-label={`Editar ${b.title}`}>
                          <EditIcon size={17} />
                        </button>
                        <button type="button" className={iconBtn} onClick={() => setDeleting(b)} aria-label={`Eliminar ${b.title}`}>
                          <TrashIcon size={17} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
          </ol>
        </>
      )}

      <BannerDialog banner={editing} onClose={() => setEditing(null)} onSave={save} />
      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar banner?"
        text={`«${deleting?.title ?? ''}» se quitará del carrusel. Si solo quieres esconderlo, apaga «Visible».`}
        confirmLabel="Eliminar"
        onConfirm={remove}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
