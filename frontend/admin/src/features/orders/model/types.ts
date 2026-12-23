export type OrderStatus = 'nuevo' | 'pagado' | 'enviado' | 'entregado' | 'cancelado';
export type DeliveryType = 'lima' | 'provincia' | 'recojo';

export type OrderItem = {
  productSlug: string;
  productName: string;
  code: string | null;
  size: string | null;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
};

export type OrderSummary = {
  code: string;
  status: OrderStatus;
  createdAt: string;
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  itemsCount: number;
  total: number;
};

export type OrderPage = { items: OrderSummary[]; total: number; counts: Record<OrderStatus, number> };

export type OrderDetail = OrderSummary & {
  document: string | null;
  district: string | null;
  address: string | null;
  reference: string | null;
  city: string | null;
  carrier: string | null;
  notes: string | null;
  adminNote: string | null;
  hasVoucher: boolean;
  subtotal: number;
  shipping: number;
  items: OrderItem[];
};

export type OrderQuery = { status: OrderStatus | ''; search: string; page: number; pageSize: number };
