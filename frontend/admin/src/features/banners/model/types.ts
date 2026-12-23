export type BannerInput = {
  tag: string;
  title: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
  /** Encuadre de la foto (CSS object-position), p. ej. "center 30%". */
  imagePosition: string;
  active: boolean;
};

export type Banner = BannerInput & { id: number };
