import { cn } from '@bk/ui';

/** Foto del producto o, si aún no tiene, un espacio con la marca (las fotos se suben luego desde el admin). */
export function ProductImage({
  src,
  alt,
  eager,
  className,
}: {
  src: string | null;
  alt: string;
  eager?: boolean;
  className?: string;
}) {
  if (!src) {
    return (
      <span className={cn('flex size-full flex-col items-center justify-center gap-2 bg-rosa-niebla text-rosa-oscuro', className)}>
        <img src="/logo.png" alt="" width={72} height={72} className="size-[72px] rounded-full object-cover opacity-80" />
        <span className="text-xs font-semibold tracking-[0.12em] uppercase">Foto pronto</span>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={900}
      height={900}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('size-full object-cover', className)}
    />
  );
}
