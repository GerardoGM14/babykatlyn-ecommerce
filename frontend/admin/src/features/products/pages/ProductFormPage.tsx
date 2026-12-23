import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BoxIcon, buttonClasses } from '@bk/ui';
import { categoriesApi } from '@/features/categories/api/categoriesApi';
import type { AdminCategory } from '@/features/categories/model/types';
import { ApiError } from '@/shared/api/apiError';
import { money } from '@/shared/lib/money';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ChipsInput, Field, FormSection, Select, Switch, TextInput, parseMoney } from '@/shared/ui/form';
import { ImageUpload } from '@/shared/ui/ImageUpload';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { productsApi } from '../api/productsApi';
import type { AdminProduct, ProductInput } from '../model/types';

const SIZE_SUGGESTIONS = ['0 - 3 meses', '3 - 6 meses', '6 - 9 meses', '9 - 12 meses', '1 año', '2 años', '3 años', '4 años', '6 años', '8 años', '10 años', '12 años'];

type FormState = {
  name: string;
  code: string;
  categorySlug: string;
  subcategory: string;
  price: string;
  compareAt: string;
  sizes: string[];
  material: string;
  imageUrl: string | null;
  exclusive: boolean;
  visible: boolean;
};

type Errors = Partial<Record<keyof FormState, string>>;

const EMPTY: FormState = {
  name: '',
  code: '',
  categorySlug: '',
  subcategory: '',
  price: '',
  compareAt: '',
  sizes: [],
  material: '',
  imageUrl: null,
  exclusive: false,
  visible: true,
};

function fromProduct(p: AdminProduct): FormState {
  return {
    name: p.name,
    code: p.code ?? '',
    categorySlug: p.categorySlug,
    subcategory: p.subcategory ?? '',
    price: p.price.toFixed(2),
    compareAt: p.compareAt !== null ? p.compareAt.toFixed(2) : '',
    sizes: p.sizes,
    material: p.material ?? '',
    imageUrl: p.imageUrl,
    exclusive: p.exclusive,
    visible: p.status === 'activo',
  };
}

/** Validación en el navegador (el servidor vuelve a validar todo). */
export function validateProduct(form: FormState): Errors {
  const errors: Errors = {};
  const price = parseMoney(form.price);
  const compareAt = parseMoney(form.compareAt);
  if (form.name.trim().length < 2) errors.name = 'Escribe el nombre del producto.';
  if (!form.categorySlug) errors.categorySlug = 'Elige una categoría.';
  if (price === null || price <= 0) errors.price = 'Escribe un precio mayor que 0.';
  if (form.compareAt.trim() && (compareAt === null || price === null || compareAt <= price)) {
    errors.compareAt = 'Debe ser mayor que el precio de venta (o déjalo vacío).';
  }
  return errors;
}

function toInput(form: FormState): ProductInput {
  return {
    name: form.name.trim(),
    code: form.code.trim() || null,
    categorySlug: form.categorySlug,
    subcategory: form.subcategory || null,
    price: parseMoney(form.price) ?? 0,
    compareAt: form.compareAt.trim() ? parseMoney(form.compareAt) : null,
    sizes: form.sizes,
    material: form.material.trim() || null,
    imageUrl: form.imageUrl,
    exclusive: form.exclusive,
    status: form.visible ? 'activo' : 'oculto',
  };
}

const SERVER_FIELDS: Record<string, keyof FormState> = {
  name: 'name',
  code: 'code',
  categorySlug: 'categorySlug',
  subcategory: 'subcategory',
  price: 'price',
  compareAt: 'compareAt',
  sizes: 'sizes',
  material: 'material',
  imageUrl: 'imageUrl',
};

/** Crear (/productos/nuevo) o editar (/productos/:id) un producto. */
export function ProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { toast } = useToast();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([categoriesApi.list(), id ? productsApi.get(id) : Promise.resolve(null)])
      .then(([cats, product]) => {
        if (cancelled) return;
        setCategories(cats);
        setForm(product ? fromProduct(product) : { ...EMPTY, categorySlug: cats[0]?.slug ?? '' });
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else toast({ title: 'No pudimos cargar el formulario', description: e instanceof Error ? e.message : undefined, tone: 'error' });
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, toast]);

  const category = categories.find((c) => c.slug === form.categorySlug);
  const price = parseMoney(form.price);
  const compareAt = parseMoney(form.compareAt);
  const onSale = price !== null && compareAt !== null && compareAt > price;
  const percent = onSale ? Math.max(1, Math.round((1 - price / compareAt) * 100)) : null;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const subcategories = useMemo(() => category?.subcategories.map((s) => s.name) ?? [], [category]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const found = validateProduct(form);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById('formulario-producto')?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    setSaving(true);
    try {
      const saved = id ? await productsApi.update(id, toInput(form)) : await productsApi.create(toInput(form));
      toast({
        title: editing ? 'Cambios guardados' : 'Producto creado',
        description: saved.status === 'activo' ? `${saved.name} ya se ve en la tienda.` : `${saved.name} está oculto en la tienda.`,
      });
      navigate('/productos');
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        const mapped: Errors = {};
        for (const [field, message] of Object.entries(err.fields)) {
          const key = SERVER_FIELDS[field.split('.')[0] ?? ''];
          if (key) mapped[key] = message;
        }
        setErrors(mapped);
      }
      toast({ title: 'No se pudo guardar', description: err instanceof Error ? err.message : undefined, tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  if (notFound) {
    return (
      <EmptyState
        icon={<BoxIcon size={26} />}
        title="Este producto ya no existe"
        text="Puede que lo hayan eliminado. Vuelve a la lista de productos."
        action={
          <Link to="/productos" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            Ir a productos
          </Link>
        }
      />
    );
  }

  const actions = (
    <>
      <Link to="/productos" className={buttonClasses({ variant: 'outline', size: 'sm' })}>
        Cancelar
      </Link>
      <button type="submit" form="formulario-producto" disabled={saving || loading} className={buttonClasses({ size: 'sm' })}>
        {saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Crear producto'}
      </button>
    </>
  );

  return (
    <>
      <PageHeader
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        description={editing ? form.name : 'Foto, categoría, tallas por edad y precio. Puedes dejarlo oculto hasta terminarlo.'}
        actions={<div className="hidden gap-2.5 sm:flex">{actions}</div>}
      />

      <form id="formulario-producto" onSubmit={onSubmit} noValidate aria-busy={loading} className="grid gap-5 pb-24 sm:pb-0 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <FormSection title="Datos del producto">
            <Field label="Nombre" error={errors.name}>
              {(a) => <TextInput {...a} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Vestido de tul rosado" maxLength={200} disabled={loading} />}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Código" optional hint="El del catálogo, p. ej. VES001." error={errors.code}>
                {(a) => <TextInput {...a} value={form.code} onChange={(e) => set('code', e.target.value.toUpperCase())} maxLength={30} disabled={loading} />}
              </Field>
              <Field label="Material" optional error={errors.material}>
                {(a) => <TextInput {...a} value={form.material} onChange={(e) => set('material', e.target.value)} placeholder="Algodón" maxLength={120} disabled={loading} />}
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Categoría" error={errors.categorySlug}>
                {(a) => (
                  <Select
                    {...a}
                    value={form.categorySlug}
                    disabled={loading}
                    onChange={(e) => {
                      set('categorySlug', e.target.value);
                      set('subcategory', '');
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.shortName}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Subcategoría" optional error={errors.subcategory}>
                {(a) => (
                  <Select {...a} value={form.subcategory} onChange={(e) => set('subcategory', e.target.value)} disabled={loading || subcategories.length === 0}>
                    <option value="">Sin subcategoría</option>
                    {subcategories.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
            <Field label="Tallas por edad" optional hint="Escribe una talla y presiona Enter, o toca una sugerencia." error={errors.sizes}>
              {(a) => <ChipsInput {...a} values={form.sizes} onChange={(v) => set('sizes', v)} placeholder="6 - 9 meses" suggestions={SIZE_SUGGESTIONS} />}
            </Field>
          </FormSection>

          <FormSection title="Precio" description="Si llenas el precio anterior, la tienda lo muestra tachado con el % de descuento.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Precio de venta (S/)" error={errors.price}>
                {(a) => <TextInput {...a} inputMode="decimal" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="59.90" disabled={loading} />}
              </Field>
              <Field label="Precio anterior (S/)" optional error={errors.compareAt}>
                {(a) => <TextInput {...a} inputMode="decimal" value={form.compareAt} onChange={(e) => set('compareAt', e.target.value)} placeholder="79.90" disabled={loading} />}
              </Field>
            </div>
            <div className="rounded-2xl bg-crema px-4 py-3">
              <p className="mb-1 text-xs font-semibold tracking-[0.1em] text-cacao-suave uppercase">Así se verá en la tienda</p>
              {price !== null && price > 0 ? (
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className={onSale ? 'text-lg font-semibold text-rosa' : 'text-lg font-semibold'}>{money(price)}</span>
                  {onSale && (
                    <>
                      <span className="rounded-md bg-rosa-niebla px-1.5 py-0.5 text-xs font-bold text-rosa-oscuro">-{percent}%</span>
                      <span className="text-sm text-cacao-suave line-through">{money(compareAt)}</span>
                    </>
                  )}
                </p>
              ) : (
                <p className="text-sm text-cacao-suave">Escribe el precio para ver la vista previa.</p>
              )}
            </div>
          </FormSection>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <FormSection title="Foto" description="Cuadrada se ve mejor. Se optimiza sola para la web.">
            <ImageUpload value={form.imageUrl} onChange={(url) => set('imageUrl', url)} folder="productos" label="Foto del producto" />
          </FormSection>
          <FormSection title="En la tienda">
            <Switch checked={form.visible} onChange={(v) => set('visible', v)} label="Visible" description="Apágalo para ocultarlo mientras lo terminas." disabled={loading} />
            <Switch checked={form.exclusive} onChange={(v) => set('exclusive', v)} label="Exclusivo" description="Se vende por serie y tiene precio propio." disabled={loading} />
          </FormSection>
        </div>
      </form>

      {/* En el celular las acciones quedan fijas abajo, siempre a mano. */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex justify-end gap-2.5 border-t border-linea bg-white/95 px-4 py-3 backdrop-blur sm:hidden">{actions}</div>
    </>
  );
}
