import type { DiscountType, LocalizedText } from '@/lib/utils';
import type { Selections } from '@/lib/configurator/types';

/** A single item stored in the cart. */
export interface CartItem {
  cartId: string;
  productId: string;
  productSlug: string;
  name: LocalizedText;
  image: string;
  basePrice: number;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountPct?: number | null;  // legacy fallback (older persisted carts); read via resolveDiscount()
  quantity: number;
  unitPrice: number;            // final price per unit (after discount + options); 0 when priceOnRequest
  /** Custom ("Other") size → no auto price. unitPrice is 0 and the UI shows "price on request". */
  priceOnRequest?: boolean;
  configSummary: LocalizedText; // pre-computed config lines joined by ' · ', stored per-locale
  selections: Selections;
}

/** A single item saved in the wishlist. */
export interface WishlistItem {
  wishlistId: string;
  productId: string;
  productSlug: string;
  name: LocalizedText;
  image: string;
  basePrice: number;
  discountType?: DiscountType | null;
  discountValue?: number | null;
  discountPct?: number | null;  // legacy fallback (older persisted wishlists); read via resolveDiscount()
  unitPrice: number;       // discounted per-unit price (matches cart); 0 when priceOnRequest
  listUnit?: number;       // pre-discount per-unit price incl. options (the struck-through "original")
  priceOnRequest?: boolean;
  configSummary?: LocalizedText;
  selections?: Selections;
  addedAt: string; // ISO date
}

export type PaymentMethod = 'cod' | 'card' | 'apple_pay' | 'google_pay';

export interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  address: string;
  paymentMethod: PaymentMethod;
  agreeToTerms: boolean;
}

export interface PlacedOrder {
  orderNumber: string;
  placedAt: string;
  items: CartItem[];
  customer: Omit<CheckoutFormData, 'agreeToTerms'>;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  /** Whether any line item is priced on request (custom size). */
  hasPriceOnRequest?: boolean;
  /** Pre-built wa.me link so the confirmation page can re-send the order if the popup was blocked. */
  whatsappOrderUrl?: string;
}
