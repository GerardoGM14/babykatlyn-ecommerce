import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertIcon, CheckIcon, FileSheetIcon, RetryIcon, UploadIcon, buttonClasses, cn } from '@bk/ui';
import { saveFile } from '@/shared/lib/saveFile';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { importApi, type ImportResult, type ImportRow } from '../api/importApi';

const ACTION_STYLE: Record<ImportRow['action'], { label: string; className: string }> = {
  crear: { label: 'Nuevo', className: 'bg-rosa-logo text-rosa-oscuro' },
  actualizar: { label: 'Actualiza', className: 'bg-osito text-cacao' },
  error: { label: 'Con error', className: 'bg-rosa text-white' },
};

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 rounded-3xl border border-linea bg-white p-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rosa-niebla font-bold text-rosa-oscuro">{n}</span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{title}</h2>
        <div className="mt-1 text-sm text-cacao-suave">{children}</div>
      </div>
    </li>
  );
}

export function ImportPage() {
  const { toast } = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState<'preview' | 'apply' | 'download' | null>(null);
  const [onlyErrors, setOnlyErrors] = useState(false);

  const fail = (title: string, e: unknown) => toast({ title, description: e instanceof Error ? e.message : undefined, tone: 'error' });

  async function downloadFile(kind: 'template' | 'export') {
    setBusy('download');
    try {
      saveFile(kind === 'template' ? await importApi.template() : await importApi.export());
    } catch (e) {
      fail('No se pudo descargar', e);
    } finally {
      setBusy(null);
    }
  }

  async function choose(selected: File | undefined) {
    if (!selected) return;
    setFile(selected);
    setPreview(null);
    setBusy('preview');
    try {
      setPreview(await importApi.run(selected, false));
    } catch (e) {
      fail('No pudimos leer el archivo', e);
      setFile(null);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = '';
    }
  }

  async function apply() {
    if (!file) return;
    setBusy('apply');
    try {
      const result = await importApi.run(file, true);
      toast({
        title: 'Importación lista',
        description: `${result.created} nuevos y ${result.updated} actualizados${result.errors ? `; ${result.errors} filas con error no se guardaron` : ''}.`,
      });
      setFile(null);
      setPreview(null);
    } catch (e) {
      fail('No se pudo importar', e);
    } finally {
      setBusy(null);
    }
  }

  const rows = preview ? (onlyErrors ? preview.rows.filter((r) => r.action === 'error') : preview.rows) : [];
  const valid = preview ? preview.created + preview.updated : 0;

  return (
    <>
      <PageHeader
        title="Importar Excel"
        description="Crea o actualiza muchos productos a la vez. Nada se guarda hasta que revises la vista previa y confirmes."
        actions={
          <button type="button" disabled={busy !== null} onClick={() => void downloadFile('export')} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            <FileSheetIcon size={18} /> Exportar catálogo
          </button>
        }
      />

      <ol className="mb-6 grid gap-3 lg:grid-cols-3">
        <Step n={1} title="Descarga la plantilla">
          <p>O exporta el catálogo para editar lo que ya tienes.</p>
          <button type="button" disabled={busy !== null} onClick={() => void downloadFile('template')} className="mt-2 font-semibold text-rosa-oscuro underline underline-offset-4">
            Descargar plantilla
          </button>
        </Step>
        <Step n={2} title="Llénala en Excel">
          Una fila por producto. Las tallas van separadas por comas. La hoja «Categorías» lista las subcategorías válidas.
        </Step>
        <Step n={3} title="Súbela y revisa">
          Si el código (o el ID del Excel exportado) ya existe, se actualiza; si no, se crea.
        </Step>
      </ol>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void choose(e.dataTransfer.files[0]);
        }}
        className="mb-6 flex flex-col items-center gap-3 rounded-3xl border-[1.5px] border-dashed border-rosa-corazon bg-white px-6 py-10 text-center"
      >
        <span className="grid size-14 place-items-center rounded-full bg-rosa-niebla text-rosa">
          {busy === 'preview' ? <RetryIcon size={26} className="animate-spin" /> : <UploadIcon size={26} />}
        </span>
        <p className="font-semibold">{file ? file.name : 'Arrastra tu Excel aquí'}</p>
        <p className="text-sm text-cacao-suave">Archivo .xlsx de hasta 5 MB.</p>
        <button type="button" disabled={busy !== null} onClick={() => input.current?.click()} className={buttonClasses({ size: 'sm' })}>
          {file ? 'Elegir otro archivo' : 'Elegir archivo'}
        </button>
        <input ref={input} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" aria-label="Archivo de Excel" onChange={(e) => void choose(e.target.files?.[0])} />
      </div>

      {preview && (
        <section aria-labelledby="vista-previa" className="rounded-3xl border border-linea bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linea p-5">
            <div>
              <h2 id="vista-previa" className="text-lg font-semibold">
                Vista previa
              </h2>
              <p className="text-sm text-cacao-suave">
                <strong className="text-cacao">{preview.created}</strong> nuevos · <strong className="text-cacao">{preview.updated}</strong> se actualizan ·{' '}
                <strong className={preview.errors ? 'text-rosa-oscuro' : 'text-cacao'}>{preview.errors}</strong> con error
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {preview.errors > 0 && (
                <button type="button" onClick={() => setOnlyErrors((v) => !v)} aria-pressed={onlyErrors} className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
                  {onlyErrors ? 'Ver todas' : 'Ver solo errores'}
                </button>
              )}
              <button type="button" disabled={busy !== null || valid === 0} onClick={() => void apply()} className={buttonClasses({ size: 'sm' })}>
                {busy === 'apply' ? 'Importando…' : `Importar ${valid} productos`}
              </button>
            </div>
          </div>
          {preview.errors > 0 && (
            <p className="flex items-start gap-2 border-b border-linea bg-rosa-niebla px-5 py-3 text-sm text-rosa-oscuro">
              <AlertIcon size={18} className="mt-0.5 shrink-0" /> Las filas con error no se guardan. Corrígelas en el Excel y vuelve a subirlo, o importa solo las válidas.
            </p>
          )}
          <ul className="max-h-[520px] divide-y divide-linea overflow-y-auto">
            {rows.map((r) => (
              <li key={r.row} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3">
                <span className="w-14 shrink-0 text-sm text-cacao-suave">Fila {r.row}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {r.name || <span className="text-cacao-suave">Sin nombre</span>}
                    {r.code && <span className="ml-2 text-sm text-cacao-suave">{r.code}</span>}
                  </p>
                  {r.messages.map((m) => (
                    <p key={m} className="text-sm text-rosa-oscuro">
                      {m}
                    </p>
                  ))}
                </div>
                <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', ACTION_STYLE[r.action].className)}>
                  {r.action !== 'error' && <CheckIcon size={12} className="mr-1 inline" />}
                  {ACTION_STYLE[r.action].label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!preview && !file && (
        <p className="text-sm text-cacao-suave">
          ¿Solo uno o dos productos? Es más rápido con{' '}
          <Link to="/productos/nuevo" className="font-semibold text-rosa-oscuro underline underline-offset-4">
            Nuevo producto
          </Link>
          .
        </p>
      )}
    </>
  );
}
