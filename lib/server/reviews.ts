import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

/**
 * Storefront review submission. Public + unauthenticated (open site), so it runs
 * through a server action using the SERVICE-ROLE client (product_reviews has no
 * anon-insert policy) and inserts is_visible=FALSE — PENDING moderation. The admin
 * Reviews module approves/hides/deletes; public reads only return is_visible=true.
 * Customer text is stored for both locales (not machine-translated). Abuse /
 * rate-limiting is a follow-up (same as the order endpoint).
 */

export interface SubmitReviewInput {
  productId: string;
  name: string;
  email?: string;
  city: string;
  rating: number;
  text: string;
}

export async function submitReview(input: SubmitReviewInput): Promise<void> {
  const name = input.name?.trim();
  const city = input.city?.trim();
  const text = input.text?.trim();
  if (!input.productId) throw new Error('Missing product.');
  if (!name) throw new Error('Name is required.');
  if (!city) throw new Error('City is required.');
  if (!text) throw new Error('Please write your review.');
  if (text.length > 2000) throw new Error('Review is too long.');

  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const admin = getSupabaseAdmin();
  const { error } = await admin.from('product_reviews').insert({
    product_id: input.productId,
    author: name.slice(0, 120),
    email: input.email?.trim() ? input.email.trim().slice(0, 160) : null,
    city: city.slice(0, 120),
    rating,
    body: { he: text, en: text },
    status: 'pending', // moderation queue; nothing public until approved
    is_visible: false, // kept in sync with status (approved ⇔ true)
  });
  if (error) throw new Error(error.message || 'Could not submit the review.');
}
