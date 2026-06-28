import { getLocale, getTranslations } from 'next-intl/server';
import { Mail, MapPin, Phone, Instagram, Facebook } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Logo } from '@/components/ui/logo';
import { Container } from '@/components/ui/container';
import { footerNav } from '@/lib/config/site';
import { getSiteSettings } from '@/lib/server/settings';
import { pick } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

function TikTok({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.5 3c.3 2.1 1.6 3.6 3.5 3.9v2.5c-1.3.1-2.5-.3-3.6-.9v6.1c0 3.2-2.6 5.4-5.5 5.4-2.9 0-5.4-2.2-5.4-5.1 0-3 2.5-5.2 5.6-4.9v2.6c-.4-.1-.8-.2-1.2-.2-1.3 0-2.4 1-2.4 2.5s1.1 2.5 2.5 2.5 2.5-1 2.5-2.7V3h3.5z" />
    </svg>
  );
}

export async function Footer() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('footer');
  const settings = await getSiteSettings();
  const year = 2026;

  const columns = [footerNav.quick, footerNav.service];

  return (
    <footer className="bg-ink text-sand-100">
      <Container className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand + newsletter */}
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="text-sm leading-relaxed text-sand-100/70">{t('brandDescription')}</p>
          <form className="flex max-w-xs overflow-hidden rounded-full bg-white/10">
            <input
              type="email"
              placeholder={t('newsletterPlaceholder')}
              className="w-full bg-transparent px-4 py-2.5 text-sm text-white placeholder:text-sand-100/50 focus:outline-none"
            />
            <button
              type="button"
              className="bg-clay px-4 py-2.5 text-sm font-medium text-white hover:bg-clay-dark"
            >
              {t('subscribe')}
            </button>
          </form>
        </div>

        {/* Link columns */}
        {columns.map((col) => (
          <div key={pick(col.title, locale)}>
            <h3 className="mb-4 font-medium text-white">{pick(col.title, locale)}</h3>
            <ul className="space-y-2.5 text-sm text-sand-100/70">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-clay">
                    {pick(link.label, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Contact + social */}
        <div className="space-y-4">
          <h3 className="mb-4 font-medium text-white">{t('contactTitle')}</h3>
          <ul className="space-y-3 text-sm text-sand-100/70">
            <li>
              <a href={`mailto:${settings.email}`} className="flex items-center gap-2 hover:text-clay">
                <Mail size={16} /> {settings.email}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={16} /> {pick(settings.location, locale)}
            </li>
            <li>
              <a href={`tel:${settings.phone}`} className="flex items-center gap-2 hover:text-clay">
                <Phone size={16} /> {settings.phone}
              </a>
            </li>
          </ul>
          <div className="pt-2">
            <h3 className="mb-3 font-medium text-white">{t('socialTitle')}</h3>
            <div className="flex items-center gap-3">
              {settings.social.facebook && (
                <a href={settings.social.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-clay">
                  <Facebook size={18} />
                </a>
              )}
              {settings.social.instagram && (
                <a href={settings.social.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-clay">
                  <Instagram size={18} />
                </a>
              )}
              {settings.social.tiktok && (
                <a href={settings.social.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-clay">
                  <TikTok />
                </a>
              )}
            </div>
          </div>
        </div>
      </Container>

      <div className="border-t border-white/10 py-5 text-center text-xs text-sand-100/60">
        © {year} {settings.name}. {t('rights')}.
      </div>
    </footer>
  );
}
