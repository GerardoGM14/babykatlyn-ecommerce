import { useRef, useState, type DragEvent } from 'react';
import { CameraIcon, RetryIcon, TrashIcon, UploadIcon, buttonClasses, cn } from '@bk/ui';
import { mediaApi, type MediaFolder } from '@/shared/api/mediaApi';
import { useToast } from '@/shared/ui/toast/ToastProvider';

type Props = {
  value: string | null;
  onChange: (url: string | null) => void;
  folder: MediaFolder;
  /** Proporción del recuadro de vista previa (ancho / alto). */
  aspect?: string;
  /** Encuadre de la foto (CSS object-position) para la vista previa. */
  objectPosition?: string;
  label?: string;
};

/** Subir una foto: tocar para elegir (en el celular abre la cámara o la galería) o arrastrarla. */
export function ImageUpload({ value, onChange, folder, aspect = '1 / 1', objectPosition, label = 'Foto' }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const { toast } = useToast();

  async function upload(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Ese archivo no es una imagen', description: 'Usa una foto JPG, PNG o WebP.', tone: 'error' });
      return;
    }
    setUploading(true);
    try {
      onChange(await mediaApi.upload(file, folder));
    } catch (e) {
      toast({ title: 'No se pudo subir la foto', description: e instanceof Error ? e.message : undefined, tone: 'error' });
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    void upload(e.dataTransfer.files[0]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{ aspectRatio: aspect }}
        className={cn(
          'relative w-full overflow-hidden rounded-3xl border-[1.5px] border-dashed bg-rosa-niebla transition-colors',
          dragging ? 'border-rosa' : 'border-rosa-corazon',
        )}
      >
        {value ? (
          <img src={value} alt="" style={{ objectPosition }} className="size-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex size-full flex-col items-center justify-center gap-2 p-4 text-center text-rosa-oscuro"
          >
            <CameraIcon size={30} />
            <span className="text-sm font-semibold">Toca para subir una foto</span>
            <span className="text-xs text-cacao-suave">o arrástrala aquí · JPG, PNG o WebP, hasta 10 MB</span>
          </button>
        )}
        {uploading && (
          <div className="absolute inset-0 grid place-items-center bg-crema/80" role="status">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <RetryIcon size={18} className="animate-spin" /> Subiendo…
            </span>
          </div>
        )}
      </div>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label={label}
        className="sr-only"
        onChange={(e) => void upload(e.target.files?.[0])}
      />

      {value && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={uploading} onClick={() => input.current?.click()} className={buttonClasses({ variant: 'outline', size: 'sm' })}>
            <UploadIcon size={16} /> Cambiar foto
          </button>
          <button type="button" disabled={uploading} onClick={() => onChange(null)} className={buttonClasses({ variant: 'ghost', size: 'sm' })}>
            <TrashIcon size={16} /> Quitar
          </button>
        </div>
      )}
    </div>
  );
}
