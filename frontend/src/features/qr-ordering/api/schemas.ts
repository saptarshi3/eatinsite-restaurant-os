import { z } from 'zod';

export const sessionStatusSchema = z.enum([
  'BROWSING',
  'OCCUPIED',
  'PAYMENT_PENDING',
  'NEEDS_CLEANING',
  'CLOSED',
]);

export const orderStatusSchema = z.enum([
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'SERVED',
  'CANCELLED',
]);

export const serviceRequestStatusSchema = z.enum(['SENT', 'ACKNOWLEDGED', 'RESOLVED']);

export const dietaryPreferenceSchema = z.enum(['VEG', 'NON_VEG', 'EGG', 'VEGAN']);

export const spiceLevelSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

export const restaurantBrandingSchema = z.object({
  name: z.string(),
  logoUrl: z.string().nullable().optional(),
  accentColor: z.string().nullable().optional(),
  currencyCode: z.string().nullable().optional(),
  currencyLocale: z.string().nullable().optional(),
  tagline: z.string().nullable().optional(),
});

export const sessionInfoSchema = z.object({
  sessionId: z.string(),
  tableId: z.string(),
  tableLabel: z.string(),
  restaurantId: z.string(),
  status: sessionStatusSchema,
  branding: restaurantBrandingSchema,
  guestCount: z.number().optional(),
  joinCode: z.string().optional(),
  startedAt: z.string().optional(),
  expiresAt: z.string().optional(),
});

export const joinCodeResponseSchema = z.object({
  joinCode: z.string(),
  expiresAt: z.string().optional(),
  shareUrl: z.string().optional(),
});

export const entryResponseSchema = z.object({
  valid: z.boolean(),
  joinRequired: z.boolean(),
  token: z.string().optional(),
  session: sessionInfoSchema.optional(),
  tableLabel: z.string().optional(),
  branding: restaurantBrandingSchema.optional(),
  reason: z.string().optional(),
});

export const joinTableInputSchema = z.object({
  joinCode: z
    .string()
    .trim()
    .regex(/^[A-Z2-9]{6}$/, 'Enter the six-character table code (A–Z, 2–9)'),
});

export const addCartItemInputSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(99),
  notes: z.string().max(240).optional(),
  selectedModifiers: z
    .array(
      z.object({
        groupId: z.string(),
        groupName: z.string().optional(),
        optionId: z.string(),
        optionName: z.string(),
        priceDelta: z.number(),
      }),
    )
    .optional(),
});

export const updateCartItemInputSchema = z.object({
  quantity: z.number().int().min(0).max(99),
  notes: z.string().max(240).optional(),
});

export const placeOrderInputSchema = z.object({
  notes: z.string().max(300).optional(),
});

export const createServiceRequestInputSchema = z.object({
  type: z.string().min(1, 'Select a request type'),
  note: z.string().max(240).optional(),
});

export const initPaymentInputSchema = z.object({
  paymentMethodId: z.string().min(1, 'Select a payment method'),
  tipAmount: z.number().min(0).optional(),
  returnUrl: z.string().optional(),
});

export const apiErrorPayloadSchema = z.object({
  code: z.string().optional(),
  message: z.string().optional(),
  error: z.string().optional(),
  fieldErrors: z.record(z.string()).optional(),
  errors: z.record(z.string()).optional(),
});

export const webSocketEventSchema = z.object({
  type: z.enum([
    'SESSION_UPDATED',
    'CART_UPDATED',
    'ORDER_CREATED',
    'ORDER_STATUS_UPDATED',
    'SERVICE_REQUEST_UPDATED',
    'BILL_UPDATED',
    'PAYMENT_UPDATED',
    'MENU_UPDATED',
  ]),
  sessionId: z.string(),
  timestamp: z.string(),
  payload: z.unknown().optional(),
});

export const selectedModifierSchema = z.object({
  groupId: z.string(),
  groupName: z.string().optional(),
  optionId: z.string(),
  optionName: z.string(),
  priceDelta: z.number(),
});

export const menuItemSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  price: z.number(),
  taxNote: z.string().nullable().optional(),
  dietary: dietaryPreferenceSchema,
  spiceLevel: spiceLevelSchema,
  prepTimeMinutes: z.number().nullable().optional(),
  nutritionTags: z.array(z.string()).optional(),
  calories: z.number().nullable().optional(),
  allergens: z.array(z.string()).optional(),
  available: z.boolean(),
  soldOut: z.boolean(),
  featured: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
});

export const menuResponseSchema = z.object({
  categories: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      description: z.string().nullable().optional(),
      sortOrder: z.number().optional(),
      items: z.array(menuItemSchema),
    }),
  ),
  dietaryFilters: z.array(dietaryPreferenceSchema).optional(),
  updatedAt: z.string().optional(),
});

export const cartWarningSchema = z.object({
  code: z.string(),
  message: z.string(),
  itemId: z.string().optional(),
  severity: z.enum(['info', 'warning', 'danger']).optional(),
});

export const cartResponseSchema = z.object({
  cartId: z.string().optional(),
  version: z.number().optional(),
  items: z.array(
    z.object({
      id: z.string(),
      menuItemId: z.string(),
      name: z.string(),
      imageUrl: z.string().nullable().optional(),
      unitPrice: z.number(),
      originalPrice: z.number().nullable().optional(),
      quantity: z.number(),
      lineTotal: z.number(),
      notes: z.string().nullable().optional(),
      dietary: dietaryPreferenceSchema.optional(),
      available: z.boolean().optional(),
      soldOut: z.boolean().optional(),
      selectedModifiers: z.array(selectedModifierSchema).optional(),
      addedBy: z
        .union([
          z.string(),
          z.object({
            name: z.string().optional(),
            initial: z.string().optional(),
            avatarUrl: z.string().nullable().optional(),
          }),
        ])
        .nullable()
        .optional(),
    }),
  ),
  itemCount: z.number(),
  subtotal: z.number(),
  taxEstimate: z.number().optional(),
  totalEstimate: z.number().optional(),
  warnings: z.array(cartWarningSchema).optional(),
  updatedAt: z.string().optional(),
});

export const billTaxLineSchema = z.object({
  label: z.string(),
  ratePercent: z.number().optional(),
  amount: z.number(),
});

export const orderQuoteResponseSchema = z.object({
  subtotal: z.number(),
  taxes: z.array(billTaxLineSchema),
  serviceCharge: z.number().optional(),
  discount: z.number().optional(),
  total: z.number(),
  estimatedPrepMinutes: z.number().optional(),
  warnings: z.array(cartWarningSchema).optional(),
});

export const orderBatchSchema = z.object({
  id: z.string(),
  batchNumber: z.number().optional(),
  status: orderStatusSchema,
  items: z.array(
    z.object({
      id: z.string(),
      menuItemId: z.string(),
      name: z.string(),
      quantity: z.number(),
      unitPrice: z.number(),
      lineTotal: z.number(),
      notes: z.string().nullable().optional(),
      dietary: dietaryPreferenceSchema.optional(),
      status: orderStatusSchema.optional(),
      selectedModifiers: z.array(selectedModifierSchema).optional(),
    }),
  ),
  subtotal: z.number(),
  total: z.number(),
  placedAt: z.string(),
  acceptedAt: z.string().nullable().optional(),
  preparingAt: z.string().nullable().optional(),
  readyAt: z.string().nullable().optional(),
  servedAt: z.string().nullable().optional(),
  estimatedReadyAt: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const serviceRequestSchema = z.object({
  id: z.string(),
  type: z.string(),
  label: z.string().optional(),
  note: z.string().nullable().optional(),
  status: serviceRequestStatusSchema,
  createdAt: z.string(),
  acknowledgedAt: z.string().nullable().optional(),
  resolvedAt: z.string().nullable().optional(),
});

export const billResponseSchema = z.object({
  billId: z.string().optional(),
  sessionId: z.string(),
  tableLabel: z.string().optional(),
  status: z.string(),
  items: orderBatchSchema.shape.items,
  subtotal: z.number(),
  taxes: z.array(billTaxLineSchema),
  serviceCharge: z.number().optional(),
  otherCharges: z.array(billTaxLineSchema).optional(),
  discount: z.number().optional(),
  tipAmount: z.number().optional(),
  total: z.number(),
  paidAmount: z.number().optional(),
  balanceDue: z.number(),
  currencyCode: z.string().optional(),
  paymentMethods: z
    .array(
      z.object({
        id: z.string(),
        type: z.string(),
        label: z.string(),
        description: z.string().nullable().optional(),
        enabled: z.boolean(),
        recommended: z.boolean().optional(),
      }),
    )
    .optional(),
  receiptUrl: z.string().nullable().optional(),
  transactionRef: z.string().nullable().optional(),
  generatedAt: z.string().optional(),
});

export const paymentInitResponseSchema = z.object({
  paymentId: z.string(),
  status: z.string(),
  amount: z.number(),
  currencyCode: z.string(),
  redirectUrl: z.string().nullable().optional(),
  upiIntentUrl: z.string().nullable().optional(),
  clientSecret: z.string().nullable().optional(),
  qrPayload: z.string().nullable().optional(),
  provider: z.string().optional(),
  expiresAt: z.string().optional(),
});

export const paymentStatusResponseSchema = z.object({
  paymentId: z.string(),
  status: z.enum(['PENDING', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'CANCELLED']),
  amount: z.number(),
  currencyCode: z.string().optional(),
  paidAt: z.string().nullable().optional(),
  receiptUrl: z.string().nullable().optional(),
  failureReason: z.string().nullable().optional(),
  transactionRef: z.string().nullable().optional(),
});
