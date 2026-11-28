import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Mini CTF Generatics • TDI HMIF',
  description: 'Kompetisi kuis cepat dan teka-teki IT antar mahasiswa untuk acara Generatics TDI HMIF.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: '#111827',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`dark ${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-[#111827] text-slate-100 antialiased font-sans min-h-[100dvh] flex justify-center selection:bg-[#A3EA2A] selection:text-[#111827]">
        {children}
      </body>
    </html>
  );
}
