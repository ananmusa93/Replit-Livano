import { getLocale, getTranslations } from 'next-intl/server';
import { Search, Heart, ShoppingBag, MessageCircle, Phone } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitcher } from './language-switcher';
import { MobileMenu } from './mobile-menu';
import { Container } from '@/components/ui/container';
import { mainNav } from '@/lib/config/site';
import { getSiteSettings } from '@/lib/server/settings';
import { pick } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';
import { CartCountBadge } from '@/components/shopping/cart-count-badge';
import { WishlistCountBadge } from '@/components/shopping/wishlist-count-badge';

export async function Header() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('header');
  const settings = await getSiteSettings();

  const navItems = mainNav.map((n) => ({ label: pick(n.label, locale), href: n.href }));

  return (
    <header className="sticky top-0 z-40">
      {/* Utility bar */}
      <div className="hidden bg-sand-200/80 text-xs text-ink-muted sm:block">
        <Container className="flex h-9 items-center justify-between">
          <a href={`tel:${settings.phone}`} className="flex items-center gap-1.5 rounded hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay">
            <Phone size={13} /> {settings.phone}
          </a>
          <div className="flex items-center gap-4">
            <Link href="/account" className="rounded hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay">
              {t('account')}
            </Link>
            <LanguageSwitcher />
          </div>
        </Container>
      </div>

      {/* Main bar */}
      <div className="border-b border-sand-300 bg-sand-50/95 backdrop-blur">
        <Container className="flex items-center justify-between gap-4 py-3">
          <Link href="/" aria-label={settings.name} className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded text-sm text-ink transition-colors hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              href="/search"
              aria-label={t('search')}
              className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              <Search size={20} />
            </Link>
            <Link
              href="/wishlist"
              aria-label={t('wishlist')}
              className="relative grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              <Heart size={20} />
              <WishlistCountBadge />
            </Link>
            <Link
              href="/cart"
              aria-label={t('cart')}
              className="relative grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              <ShoppingBag size={20} />
              <CartCountBadge />
            </Link>
            <a
              href={`https://wa.me/${settings.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="hidden h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 sm:grid"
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
