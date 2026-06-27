import {
  Gem,
  Hammer,
  Heart,
  Palette,
  Sparkles,
  Ruler,
  Headphones,
  Truck,
  ShieldCheck,
  Package,
  type LucideIcon,
} from 'lucide-react';
import type { FeatureCard } from '@/lib/data/pages';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

const ICONS: Record<string, LucideIcon> = {
  gem: Gem,
  hammer: Hammer,
  heart: Heart,
  palette: Palette,
  sparkles: Sparkles,
  ruler: Ruler,
  headphones: Headphones,
  truck: Truck,
  shield: ShieldCheck,
  package: Package,
};

/** Supported feature-card icon keys — single source of truth for the admin select. */
export const FEATURE_ICON_KEYS = Object.keys(ICONS);

export function FeatureGrid({ cards, locale }: { cards: FeatureCard[]; locale: Locale }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card, i) => {
        const Icon = ICONS[card.icon] ?? Sparkles;
        return (
          <div
            key={i}
            className="group rounded-2xl border border-sand-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-clay/30 hover:shadow-md"
          >
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-clay/10 text-clay transition-colors group-hover:bg-clay group-hover:text-white">
              <Icon className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-ink">{pick(card.title, locale)}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{pick(card.text, locale)}</p>
          </div>
        );
      })}
    </div>
  );
}
