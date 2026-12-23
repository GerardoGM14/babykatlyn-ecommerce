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
  whatsappChannelUrl: string;
  testimonials: Testimonial[];
  faqs: FaqItem[];
};

export type Testimonial = { name: string; text: string; rating: number };
export type FaqItem = { question: string; answer: string };
