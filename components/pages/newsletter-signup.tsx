'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { Locale } from '@/lib/i18n/routing';

export function NewsletterSignup({ locale }: { locale: Locale }) {
  const he = locale === 'he';
  const [email, setEmail] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      return toast.error(he ? 'יש להזין אימייל תקין' : 'Please enter a valid email');
    }
    setEmail('');
    toast.success(he ? 'נרשמת בהצלחה!' : 'You’re subscribed!', {
      description: he ? 'תודה שהצטרפת לרשימת התפוצה.' : 'Thanks for joining our newsletter.',
    });
  };

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-md overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-sand-300 focus-within:ring-2 focus-within:ring-clay">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={he ? 'האימייל שלך' : 'Your email'}
        className="w-full bg-transparent px-5 py-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 bg-clay px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      >
        {he ? 'הרשמה' : 'Subscribe'}
      </button>
    </form>
  );
}
