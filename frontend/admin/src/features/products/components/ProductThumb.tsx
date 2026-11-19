import { CameraIcon, cn } from '@bk/ui';

/** Miniatura del producto; si aún no tiene foto, un recuadro que lo indica. */
export function ProductThumb({ src, size = 48 }: { src: string | null; size?: number }) {
  const box = { width: size, height: size };
  if (!src) {
    return (
      <span
        style={box}
        title="Sin foto"
        className="grid shrink-0 place-items-center rounded-xl border border-dashed border-rosa-corazon bg-rosa-niebla text-rosa"
      >
        <CameraIcon size={Math.round(size * 0.42)} />
        <span className="sr-only">Sin foto</span>
      </span>
    );
  }
  return <img src={src} alt="" width={size} height={size} loading="lazy" style={box} className={cn('shrink-0 rounded-xl bg-rosa-logo object-cover')} />;
}
