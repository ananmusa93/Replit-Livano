import { getCrossSellProducts } from '@/lib/server/catalog';
import { CartView } from '@/components/shopping/cart-view';

/**
 * Cart route (server). Fetches cross-sell products from the catalog seam
 * (Postgres source of truth, seed fallback) and hands them to the client cart.
 */
export default async function CartPage() {
  const crossSell = await getCrossSellProducts(4);
  return <CartView crossSell={crossSell} />;
}
