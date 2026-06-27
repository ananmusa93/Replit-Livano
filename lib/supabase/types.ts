import type { DiscountType, LocalizedText } from '@/lib/utils';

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
  discountType?: DiscountType | null;
  discountValue?: number | null;
  /** @deprecated legacy percentage-only field; kept for seed / back-compat. Read via resolveDiscount(). */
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

/* ──────────────────────────────────────────────────────────────────────────
 * Media Library (migration 0006)
 * App-facing shapes for the central media registry. Entities still store an
 * image by VALUE (a bucket-relative `storagePath` string) — these types power
 * the CMS Media Library + picker, not the storefront render path.
 * ────────────────────────────────────────────────────────────────────────── */

export type MediaKind = 'image' | 'video' | 'document' | 'audio' | 'other';

/** A registered asset in the `media` bucket (one row per original file). */
export type MediaAsset = {
  id: string;
  bucket: string;
  /** Bucket-relative path — THE value stored on entity image columns. */
  storagePath: string;
  externalUrl: string | null;
  filename: string | null;
  alt: LocalizedText | null;
  title: LocalizedText | null;
  caption: LocalizedText | null;
  mimeType: string | null;
  kind: MediaKind;
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
  focalX: number | null;
  focalY: number | null;
  folderId: string | null;
  tags: string[];
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};

/** A folder node in the media tree (organization only — decoupled from storage path). */
export type MediaFolder = {
  id: string;
  parentId: string | null;
  name: LocalizedText;
  slug: string;
  position: number;
};

/** A "where used" link (advisory — see the 0006 CMS-owns-media_usages contract). */
export type MediaUsage = {
  id: string;
  assetId: string;
  entityTable: string;
  entityId: string;
  field: string;
  position: number;
};
