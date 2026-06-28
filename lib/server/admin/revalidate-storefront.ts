import 'server-only';
import { revalidatePath } from 'next/cache';

/**
 * Bust the statically-rendered storefront CATALOG surfaces after a catalog write
 * (product / category / collection). These routes are static or ISR, so an admin edit
 * won't appear until revalidated. Uses the ROUTE-PATTERN form for the dynamic [locale]
 * segment (a literal path no-ops). Covers both locales (he + en render from one file).
 */
export function revalidateStorefrontCatalog(): void {
  revalidatePath('/[locale]', 'page'); // home (best-sellers / featured categories + collections)
  revalidatePath('/[locale]/shop', 'page'); // shop index + its category/collection filters
  revalidatePath('/[locale]/shop/[category]', 'page'); // category listing
  revalidatePath('/[locale]/product/[slug]', 'page'); // product detail (ISR)
}
