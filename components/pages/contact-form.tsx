'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import type { LocalizedText } from '@/lib/utils';
import { pick } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

/**
 * Contact form. No backend yet → composes a mailto to the support inbox and
 * confirms via toast. Swap for an API submit when the backend lands.
 */
export function ContactForm({
  subjects,
  email,
  locale,
}: {
  subjects: LocalizedText[];
  email: string;
  locale: Locale;
}) {
  const he = locale === 'he';
  const [name, setName] = useState('');
  const [mail, setMail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(pick(subjects[0], locale));
  const [message, setMessage] = useState('');

  const label = (s: string) => <span className="mb-1.5 block text-sm font-medium text-ink">{s}</span>;
  const inputClass =
    'w-full rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-sm text-ink transition-colors placeholder:text-ink-muted hover:border-sand-400 focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error(he ? 'יש להזין שם' : 'Name is required');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.trim()))
      return toast.error(he ? 'יש להזין אימייל תקין' : 'A valid email is required');
    if (!message.trim()) return toast.error(he ? 'יש לכתוב הודעה' : 'Message is required');

    const body =
      `${he ? 'שם' : 'Name'}: ${name}\n` +
      `${he ? 'אימייל' : 'Email'}: ${mail}\n` +
      (phone ? `${he ? 'טלפון' : 'Phone'}: ${phone}\n` : '') +
      `\n${message}`;
    const href = `mailto:${email}?subject=${encodeURIComponent(`[${subject}] ${name}`)}&body=${encodeURIComponent(body)}`;
    if (typeof window !== 'undefined') window.location.href = href;
    toast.success(he ? 'ההודעה מוכנה' : 'Your message is ready', {
      description: he ? 'נפתחת תוכנת הדוא״ל שלך לשליחה.' : 'Opening your email app to send.',
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          {label(he ? 'שם' : 'Name')}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputClass} />
        </label>
        <label className="block">
          {label(he ? 'אימייל' : 'Email')}
          <input type="email" value={mail} onChange={(e) => setMail(e.target.value)} maxLength={120} className={inputClass} />
        </label>
        <label className="block">
          {label(he ? 'טלפון' : 'Phone')}
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} className={inputClass} dir="ltr" />
        </label>
        <label className="block">
          {label(he ? 'נושא' : 'Subject')}
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className={`${inputClass} cursor-pointer`}>
            {subjects.map((s, i) => {
              const v = pick(s, locale);
              return (
                <option key={i} value={v}>
                  {v}
                </option>
              );
            })}
          </select>
        </label>
      </div>
      <label className="block">
        {label(he ? 'הודעה' : 'Message')}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          maxLength={2000}
          className={`resize-none ${inputClass}`}
        />
      </label>
      <button
        type="submit"
        className="inline-flex items-center gap-2 rounded-full bg-clay px-6 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-clay-dark hover:shadow-md hover:shadow-clay/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
      >
        <Send className="h-4 w-4" /> {he ? 'שליחת הודעה' : 'Send Message'}
      </button>
    </form>
  );
}
