import { getLocale, getTranslations } from 'next-intl/server';
import { Search, Heart, ShoppingBag, MessageCircle, Phone } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitcher } from './language-switcher';
import { MobileMenu } from './mobile-menu';
import { Container } from '@/components/ui/container';
import { mainNav, siteConfig } from '@/lib/config/site';
import { pick } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

export async function Header() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('header');

  const navItems = mainNav.map((n) => ({ label: pick(n.label, locale), href: n.href }));

  return (
    <header className="sticky top-0 z-40">
      {/* Utility bar */}
      <div className="hidden bg-sand-200/80 text-xs text-ink-muted sm:block">
        <Container className="flex h-9 items-center justify-between">
          <a href={`tel:${siteConfig.phone}`} className="flex items-center gap-1.5 hover:text-clay">
            <Phone size={13} /> {siteConfig.phone}
          </a>
          <div className="flex items-center gap-4">
            <Link href="/account" className="hover:text-clay">
              {t('account')}
            </Link>
            <LanguageSwitcher />
          </div>
        </Container>
      </div>

      {/* Main bar */}
      <div className="border-b border-sand-300 bg-sand-50/95 backdrop-blur">
        <Container className="flex items-center justify-between gap-4 py-3">
          <Link href="/" aria-label={siteConfig.name}>
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm text-ink transition-colors hover:text-clay"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              href="/search"
              aria-label={t('search')}
              className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200"
            >
              <Search size={20} />
            </Link>
            <Link
              href="/wishlist"
              aria-label={t('wishlist')}
              className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200"
            >
              <Heart size={20} />
            </Link>
            <Link
              href="/cart"
              aria-label={t('cart')}
              className="relative grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200"
            >
              <ShoppingBag size={20} />
              <span className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[10px] font-semibold text-white">
                0
              </span>
            </Link>
            <a
              href={`https://wa.me/${siteConfig.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="hidden h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200 sm:grid"
            >
              <MessageCircle size={20} />
            </a>
            <MobileMenu items={navItems} closeLabel={t('close')} />
          </div>
        </Container>
      </div>
    </header>
  );
}
