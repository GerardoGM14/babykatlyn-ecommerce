/** Configuración de la tienda que la dueña edita en el admin (Configuración). */
export type StoreSettings = {
  whatsappNumber: string;
  instagramUrl: string;
  tiktokUrl: string;
  address: string;
  schedule: string;
  mapsUrl: string;
  pickupAvailable: boolean;
  freeShippingFrom: number;
  limaDeliveryFee: number;
  provinceCarriers: string[];
  provinceDeliveryTime: string;
  paymentMethods: string;
  paymentInstructions: string;
};

/** Una diapositiva del carrusel de la portada (admin → Banners). */
export type HeroSlide = {
  id: string;
  tag: string;
  title: string;
  text: string;
  cta: { label: string; href: string };
  image: { url: string; alt: string; position?: string };
};
