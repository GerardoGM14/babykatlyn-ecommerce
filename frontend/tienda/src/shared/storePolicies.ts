/**
 * Reglas de la tienda definidas por la dueña.
 * TODO(contenido): se editarán desde Configuración en el admin.
 */
export const storePolicies = {
  /** Envío gratis desde este monto, sumando solo ropa (accesorios y juguetes no cuentan). */
  freeShippingFrom: 200,
  limaDeliveryFee: 10,
  provinceCarriers: ['Shalom', 'Olva'],
  provinceDeliveryTime: '3 días hábiles',
  paymentMethods: 'Yape o transferencia bancaria',
} as const;
