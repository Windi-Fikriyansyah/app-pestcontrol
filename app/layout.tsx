import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PESTCONTROL — Biosecurity & Pest Control Dispatch',
  description: 'Enterprise Pest Control Management & Inspection Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#090a0f] text-zinc-100 font-sans">
        {children}
      </body>
    </html>
  );
}
