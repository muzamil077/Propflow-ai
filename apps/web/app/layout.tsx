import type { Metadata } from 'next';
import { LanguageProvider } from '@/components/language';
import { getLang } from '@/lib/lang-server';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'PropFlow AI — Dubai’s verified property marketplace',
    template: '%s · PropFlow AI',
  },
  description:
    'Search verified Dubai property listings from approved agencies, ask an AI that only quotes real prices, and book viewings around the clock.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3001'),
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await getLang();

  return (
    <html lang={lang} dir={lang === 'ur' ? 'rtl' : 'ltr'} data-scroll-behavior="smooth">
      <body>
        <LanguageProvider lang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
