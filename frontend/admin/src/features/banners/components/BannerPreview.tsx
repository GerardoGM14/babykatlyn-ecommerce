import type { BannerInput } from '../model/types';

/** Vista previa del banner con el mismo estilo que el carrusel de la tienda. */
export function BannerPreview({ banner, compact = false }: { banner: BannerInput; compact?: boolean }) {
  return (
    <div className={`relative w-full overflow-hidden rounded-3xl bg-rosa-logo ${compact ? 'aspect-[16/7]' : 'aspect-[16/8]'}`}>
      {banner.imageUrl && (
        <img src={banner.imageUrl} alt="" style={{ objectPosition: banner.imagePosition || 'center' }} className="absolute inset-0 size-full object-cover" />
      )}
      <div className="absolute inset-y-0 left-0 flex w-[62%] flex-col justify-center gap-1.5 bg-crema/85 p-4 sm:p-6">
        {banner.tag && <span className="w-fit rounded-full bg-rosa-logo px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-rosa-oscuro uppercase">{banner.tag}</span>}
        <p className={`leading-tight font-semibold text-cacao ${compact ? 'text-[15px]' : 'text-lg sm:text-2xl'}`}>{banner.title || 'Título del banner'}</p>
        {!compact && banner.text && <p className="text-[13px] text-cacao-suave">{banner.text}</p>}
        {banner.ctaLabel && <span className="mt-1 w-fit rounded-full bg-rosa px-3 py-1 text-[11px] font-semibold text-white">{banner.ctaLabel}</span>}
      </div>
    </div>
  );
}
