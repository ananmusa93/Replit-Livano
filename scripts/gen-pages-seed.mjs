// Generate the `pages` seed block (static + blog-index chrome) from the EXACT
// data in lib/data/pages.ts — the same object the seam uses as its seed fallback.
//
// Why a generator: it guarantees the DB seed matches the fallback byte-for-byte
// and escapes SQL quotes correctly, instead of hand-transcribing ~9 pages of
// bilingual JSON. Re-run after editing lib/data/pages.ts:
//
//   node scripts/gen-pages-seed.mjs
//
// It compiles pages.ts to JS (its only import is a type, erased at runtime),
// reads the exported page objects, and splices a delimited, idempotent block
// into supabase/seed.sql (replacing any previous generated block in place).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const genDir = path.join(root, 'scripts', '.gen');
const seedPath = path.join(root, 'supabase', 'seed.sql');

// 1) temp .ts without the `@/` type-only import (replaced by a local alias) so it
//    compiles standalone, then compile to CommonJS JS.
mkdirSync(genDir, { recursive: true });
const srcTs = readFileSync(path.join(root, 'lib', 'data', 'pages.ts'), 'utf8').replace(
  /^import type \{ LocalizedText \} from '@\/lib\/utils';\s*$/m,
  'type LocalizedText = { he: string; en: string };',
);
const tmpTs = path.join(genDir, 'pages.src.ts');
writeFileSync(tmpTs, srcTs, 'utf8');
execFileSync(
  process.execPath,
  [
    path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
    tmpTs,
    '--module', 'commonjs',
    '--target', 'es2019',
    '--skipLibCheck',
    '--outDir', genDir,
  ],
  { stdio: 'inherit' },
);
const require = createRequire(import.meta.url);
const d = require(path.join(genDir, 'pages.src.js'));

// 2) SQL literal helpers (jsonb-cast; straight quotes doubled).
const jb = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`;
const txt = (s) => (s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`);

// 3) one row per page. seo column = integrated-SEO bag; content = the rest.
const seoBag = (seo) => ({
  metaTitle: seo.title,
  metaDescription: seo.description,
  ...(seo.ogImage ? { ogImage: seo.ogImage } : {}),
});
const legalSlugs = ['returns', 'shipping', 'terms', 'privacy', 'warranty'];
const defs = [
  { slug: 'about', src: d.aboutData, content: (p) => ({ story: p.story, values: p.values, whyChoose: p.whyChoose, cta: p.cta }) },
  { slug: 'faq', src: d.faqData, content: (p) => ({ categories: p.categories }) },
  { slug: 'contact', src: d.contactData, content: (p) => ({ subjects: p.subjects, hours: p.hours, ...(p.mapEmbedSrc ? { mapEmbedSrc: p.mapEmbedSrc } : {}) }) },
  { slug: 'blog', src: d.blogMeta, content: (p) => ({ categories: p.categories, newsletter: p.newsletter }) },
  ...legalSlugs.map((slug) => ({
    slug,
    src: d.legalPages[slug],
    content: (p) => ({ sections: p.sections, ...(p.updated ? { updated: p.updated } : {}), ...(p.support ? { support: p.support } : {}) }),
  })),
];

const tuples = defs.map((def, i) => {
  const p = def.src;
  const cols = [
    txt(def.slug),
    `'static'`,
    jb(p.hero.title),
    p.hero.intro ? jb(p.hero.intro) : 'null',
    jb(def.content(p)),
    txt(p.hero.image ?? null),
    jb(seoBag(p.seo)),
    `'published'`,
    'true',
    String(i + 1),
    'now()',
  ];
  return `(${cols.join(', ')})`;
});

const block = [
  '-- >>> GENERATED static pages — DO NOT EDIT BY HAND. Regenerate: node scripts/gen-pages-seed.mjs',
  '-- Static + blog-index content for the `pages` table (migration 0003). Mirrors',
  '-- lib/data/pages.ts (the seam fallback) so the DB matches it byte-for-byte.',
  '-- Idempotent: ON CONFLICT (slug) DO NOTHING — re-running never clobbers admin edits.',
  'insert into pages (slug, kind, title, excerpt, content, banner_path, seo, status, is_system, position, published_at) values',
  tuples.join(',\n'),
  'on conflict (slug) do nothing;',
  '-- <<< END GENERATED static pages',
].join('\n');

// 4) splice into seed.sql: replace a prior generated block, else insert before
//    the "-- Hero slides" anchor (keeps content grouped above home data).
const BEGIN = '-- >>> GENERATED static pages';
const END = '-- <<< END GENERATED static pages';
let seed = readFileSync(seedPath, 'utf8');
const re = new RegExp(`${BEGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${END.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n?`, 'm');
if (re.test(seed)) {
  seed = seed.replace(re, `${block}\n`);
} else {
  const anchor = '-- Hero slides';
  const idx = seed.indexOf(anchor);
  if (idx === -1) throw new Error(`anchor "${anchor}" not found in seed.sql`);
  seed = `${seed.slice(0, idx)}${block}\n\n${seed.slice(idx)}`;
}
writeFileSync(seedPath, seed, 'utf8');
rmSync(genDir, { recursive: true, force: true });
console.log(`Wrote ${defs.length} pages rows into ${path.relative(root, seedPath)}`);
