import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PESTCONTROL — Biosecurity & Pest Control Dispatch',
  description: 'Enterprise Pest Control Management & Inspection Platform',
  icons: {
    icon: '/icon.png',
    shortcut: '/icon.png',
    apple: '/icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
