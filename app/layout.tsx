import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Cairo, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'نظام السيطرة على الخزين | إدارة المستودعات والمخزون',
  description:
    'نظام سطح مكتب متكامل للسيطرة على الخزين وإدارة المستودعات وحركات الإدخال والإخراج والجرد الفعلي.',
  openGraph: {
    title: 'نظام السيطرة على الخزين | إدارة المستودعات والمخزون',
    description:
      'نظام سطح مكتب متكامل للسيطرة على الخزين وإدارة المستودعات وحركات الإدخال والإخراج والجرد الفعلي.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'نظام السيطرة على الخزين',
    description:
      'نظام سطح مكتب متكامل للسيطرة على الخزين وإدارة المستودعات وحركات الإدخال والإخراج والجرد الفعلي.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmPlexSansArabic.variable} ${cairo.variable} ${ibmPlexMono.variable}`}
    >
      <body
        className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
