import { getTranslations } from 'next-intl/server';
import { Check } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { buttonClasses } from '@/components/ui/button';
import { StoreImage } from '@/components/ui/store-image';

const STORY_IMAGE =
  'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1100&q=80';

export async function BrandStory() {
  const t = await getTranslations('home.brandStory');
  const values = [t('value1'), t('value2'), t('value3')];

  return (
    <section className="bg-sand-100 py-14 sm:py-20">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative aspect-[5/4] overflow-hidden rounded-2xl">
            <StoreImage path={STORY_IMAGE} alt={t('title')} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <div className="space-y-5">
            <h2 className="font-serif text-3xl text-ink md:text-4xl">{t('title')}</h2>
            <p className="text-ink-muted leading-relaxed">{t('body')}</p>
            <ul className="space-y-2.5">
              {values.map((value) => (
                <li key={value} className="flex items-center gap-3 text-ink">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-clay/15 text-clay">
                    <Check size={14} />
                  </span>
                  {value}
                </li>
              ))}
            </ul>
            <Link href="/about" className={buttonClasses({ variant: 'secondary' })}>
              {t('cta')}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
