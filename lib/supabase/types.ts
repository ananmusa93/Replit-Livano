import type { LocalizedText } from '@/lib/utils';

/**
 * App-facing domain types. The data layer (lib/server/*) maps DB rows OR seed
 * data into these, so components never depend on the storage source.
 */

export type Category = {
  id: string;
  slug: string;
  name: LocalizedText;
  image: string; // absolute URL or Supabase storage path
  productCount: number;
  position: number;
};

export type Product = {
  id: string;
  slug: string;
  name: LocalizedText;
  image: string;
  basePrice: number;
  discountPct?: number | null;
  rating: number; // 0–5
  reviewCount: number;
  isBestSeller?: boolean;
};

export type Collection = {
  id: string;
  slug: string;
  title: LocalizedText;
  image: string;
};

export type Testimonial = {
  id: string;
  author: string;
  rating: number;
  body: LocalizedText;
};

export type BlogPost = {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  cover: string;
  date: string; // ISO
};

export type HeroSlide = {
  id: string;
  image: string;
  headline: LocalizedText;
  subhead: LocalizedText;
  ctaPrimary: { label: LocalizedText; href: string };
  ctaSecondary?: { label: LocalizedText; href: string };
};

export type Announcement = { id: string; text: LocalizedText };

export type InstagramPost = { id: string; image: string; href: string };

export type LookHotspot = { id: string; xPct: number; yPct: number; productId: string };

export type ShopByLook = {
  id: string;
  title: LocalizedText;
  image: string;
  hotspots: LookHotspot[];
};

export type UgcPreview = { id: string; image: string; author: string; rating: number };

/** Admin / staff account (mirrors the `profiles` table). `role` gates capabilities. */
export type Profile = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: string; // 'owner' | 'admin' | future scoped roles (see lib/config/permissions.ts)
  isActive: boolean;
};
