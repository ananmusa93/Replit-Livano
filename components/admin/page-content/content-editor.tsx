'use client';

import type { PageContentKind } from '@/lib/config/admin-pages';
import type { ContentEditorProps } from './types';
import { AboutContent } from './about-content';
import { FaqContent } from './faq-content';
import { ContactContent } from './contact-content';
import { LegalContent } from './legal-content';
import { BlogMetaContent } from './blog-meta-content';

/** Dispatches to the right per-page content editor by registry kind. */
export function PageContentEditor({ kind, ...props }: { kind: PageContentKind } & ContentEditorProps) {
  switch (kind) {
    case 'about':
      return <AboutContent {...props} />;
    case 'faq':
      return <FaqContent {...props} />;
    case 'contact':
      return <ContactContent {...props} />;
    case 'legal':
      return <LegalContent {...props} />;
    case 'blogMeta':
      return <BlogMetaContent {...props} />;
  }
}
