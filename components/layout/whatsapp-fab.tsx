import { MessageCircle } from 'lucide-react';
import { getSiteSettings } from '@/lib/server/settings';

/** Floating WhatsApp contact button (fixed). */
export async function WhatsAppFab() {
  const settings = await getSiteSettings();
  return (
    <a
      href={`https://wa.me/${settings.whatsapp}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      className="fixed bottom-5 end-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-all duration-200 hover:scale-110 hover:shadow-xl active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 motion-safe:animate-[fade-up_0.5s_ease-out]"
    >
      <MessageCircle size={26} />
    </a>
  );
}
