import { getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { ShopByLookInteractive, type HotspotView } from './shop-by-look-interactive';
import { getShopByLook, getProductsByIds } from '@/lib/server/home';
import { imageUrl } from '@/lib/storage';
import { formatPrice, pick, salePrice, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

export async function ShopByLook() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.shopByLook');
  const looks = await getShopByLook();
  const look = looks[0];
  if (!look) return null;

  const products = await getProductsByIds(look.hotspots.map((h) => h.productId));

  const hotspots: HotspotView[] = look.hotspots
    .map((h) => {
      const product = products.find((p) => p.id === h.productId);
      if (!product) return null;
      return {
        id: h.id,
        xPct: h.xPct,
        yPct: h.yPct,
        product: {
          slug: product.slug,
          name: pick(product.name as LocalizedText, locale),
          price: formatPrice(salePrice(product.basePrice, product.discountPct), locale),
          image: imageUrl(product.image),
        },
      };
    })
    .filter(Boolean) as HotspotView[];

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={t('title')} />
        <ShopByLookInteractive
          title={pick(look.title as LocalizedText, locale)}
          image={imageUrl(look.image)}
          hotspots={hotspots}
          viewProductLabel={t('viewProduct')}
        />
      </Container>
    </section>
  );
}
