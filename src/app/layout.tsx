import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'DealBridge — B2B Contract & Deal Room',
  description:
    'Capability passport, modular proposal builder, and SHA-256 verified deal rooms.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#EFE9E1] text-[#1C1512] antialiased selection:bg-[#1C1512] selection:text-white">
        <div className="min-h-screen flex flex-col md:flex-row">
          <Navbar />
          <main className="flex-1 min-w-0 max-w-6xl mx-auto px-5 sm:px-8 py-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
