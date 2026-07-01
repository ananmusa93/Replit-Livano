'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { LocalizedText } from '@/lib/utils';
import type { SiteSettings } from '@/lib/config/site';
import { TextField, NumberField, BilingualInput, BilingualTextarea } from './form-field';
import { MediaField } from './media-field';
import { Section } from './section';
import { PublishControls } from './publish-controls';
import { BackLink } from './back-link';
import { saveSettingsAction } from '@/app/admin/(protected)/settings/actions';

/**
 * Site Settings editor — one page PER section (General / Contact / Shipping /
 * Social Media / SEO Defaults). The editor always holds the FULL settings object
 * (seeded from `initial`) but renders only the requested `section`, and saves the
 * whole object — so editing one section never wipes another. On save the whole
 * storefront layout revalidates (settings feed header/footer/WhatsApp + shipping).
 */

export type SettingsSection = 'general' | 'contact' | 'shipping' | 'social' | 'seo';

const META: Record<SettingsSection, { title: string; description: string }> = {
  general: { title: 'General', description: 'Store name and basics.' },
  contact: { title: 'Contact', description: 'Email, phone, WhatsApp and location — shown in the footer and contact links.' },
  shipping: { title: 'Shipping', description: 'Shipping rules used at checkout.' },
  social: { title: 'Social media', description: 'Full profile URLs. Leave a network blank to hide it.' },
  seo: { title: 'SEO defaults', description: 'Site-wide search & social metadata. Per-page SEO (products, pages…) overrides these.' },
};

function parseNum(s: string): number {
  const n = Number.parseFloat(s.trim());
  return Number.isFinite(n) ? n : 0;
}

export function SettingsEditor({ initial, section }: { initial: SiteSettings; section: SettingsSection }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();

  const [name, setName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [phone, setPhone] = useState(initial.phone);
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp);
  const [location, setLocation] = useState<LocalizedText>(initial.location);
  const [instagram, setInstagram] = useState(initial.social.instagram);
  const [facebook, setFacebook] = useState(initial.social.facebook);
  const [tiktok, setTiktok] = useState(initial.social.tiktok);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(String(initial.freeShippingThreshold));
  const [shippingFee, setShippingFee] = useState(String(initial.shippingFee));

  const [metaTitle, setMetaTitle] = useState<LocalizedText>(initial.seo.metaTitle);
  const [titleSuffix, setTitleSuffix] = useState(initial.seo.titleSuffix);
  const [metaDescription, setMetaDescription] = useState<LocalizedText>(initial.seo.metaDescription);
  const [ogImage, setOgImage] = useState(initial.seo.ogImage);
  const [googleSiteVerification, setGoogleSiteVerification] = useState(initial.seo.googleSiteVerification);

  // Always build the FULL object (unchanged sections keep their initial values).
  const buildPayload = (): SiteSettings => ({
    name: name.trim(),
    email: email.trim(),
    phone: phone.trim(),
    whatsapp: whatsapp.replace(/\D/g, ''),
    location,
    social: { instagram: instagram.trim(), facebook: facebook.trim(), tiktok: tiktok.trim() },
    freeShippingThreshold: Math.max(0, parseNum(freeShippingThreshold)),
    shippingFee: Math.max(0, parseNum(shippingFee)),
    seo: {
      metaTitle,
      titleSuffix: titleSuffix.trim(),
      metaDescription,
      ogImage,
      googleSiteVerification: googleSiteVerification.trim(),
    },
  });

  const onSubmit = () => {
    if (!name.trim()) {
      toast.error('Store name is required.');
      return;
    }
    startSave(async () => {
      const result = await saveSettingsAction(buildPayload());
      if (result.ok) {
        toast.success('Settings saved.');
        router.refresh();
      } else toast.error(result.error);
    });
  };

  const meta = META[section];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BackLink href="/admin/settings" label="Settings" />
        <div>
          <h1 className="text-xl font-semibold text-ink">{meta.title}</h1>
          <p className="text-xs text-ink-muted">{meta.description}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          {section === 'general' && (
            <Section title="General">
              <TextField label="Store name" required value={name} onChange={setName} placeholder="LIVANO HOME" />
            </Section>
          )}

          {section === 'contact' && (
            <Section title="Contact" description="Shown in the footer and used for the contact links.">
              <TextField label="Email" type="email" dir="ltr" value={email} onChange={setEmail} placeholder="support@livanohome.co.il" />
              <TextField label="Phone" dir="ltr" value={phone} onChange={setPhone} placeholder="+972524463421" />
              <TextField
                label="WhatsApp number"
                dir="ltr"
                value={whatsapp}
                onChange={setWhatsapp}
                placeholder="972524463421"
                hint="Digits only (country code + number), used for wa.me links."
              />
              <BilingualInput label="Location" value={location} onChange={setLocation} placeholder="Based in Israel" />
            </Section>
          )}

          {section === 'shipping' && (
            <Section title="Shipping" description="Shipping rules used at checkout.">
              <NumberField
                label="Free shipping threshold (₪)"
                min={0}
                step={1}
                value={freeShippingThreshold}
                onChange={setFreeShippingThreshold}
                hint="Order subtotal at or above which shipping is free."
              />
              <NumberField label="Shipping fee (₪)" min={0} step={1} value={shippingFee} onChange={setShippingFee} hint="Flat delivery fee below the threshold." />
            </Section>
          )}

          {section === 'social' && (
            <Section title="Social media" description="Full profile URLs. Leave blank to hide a network.">
              <TextField label="Instagram URL" dir="ltr" value={instagram} onChange={setInstagram} placeholder="https://instagram.com/…" />
              <TextField label="Facebook URL" dir="ltr" value={facebook} onChange={setFacebook} placeholder="https://facebook.com/…" />
              <TextField label="TikTok URL" dir="ltr" value={tiktok} onChange={setTiktok} placeholder="https://tiktok.com/@…" />
            </Section>
          )}

          {section === 'seo' && (
            <Section title="SEO defaults" description="Site-wide search & social metadata. Per-page SEO (products, pages…) overrides these.">
              <BilingualInput label="Default title" value={metaTitle} onChange={setMetaTitle} placeholder="LIVANO HOME — Custom Luxury Furniture" />
              <TextField
                label="Title suffix"
                value={titleSuffix}
                onChange={setTitleSuffix}
                placeholder="LIVANO HOME"
                hint='Appended to page titles as "Page title | suffix".'
              />
              <BilingualTextarea label="Default description" value={metaDescription} onChange={setMetaDescription} rows={3} />
              <MediaField label="Default social share image (OG)" value={ogImage} onChange={setOgImage} />
              <TextField
                label="Google site verification"
                dir="ltr"
                value={googleSiteVerification}
                onChange={setGoogleSiteVerification}
                placeholder="google-site-verification token"
                hint="From Search Console — the content value of the verification meta tag."
              />
            </Section>
          )}
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <PublishControls title="Save" onSave={onSubmit} saving={saving} saveLabel="Save settings" />
        </div>
      </div>
    </div>
  );
}
