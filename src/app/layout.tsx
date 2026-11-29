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
      <body className="min-h-screen bg-[#F7F4F0] text-[#241C18] antialiased selection:bg-[#241C18] selection:text-[#F7F4F0]">
        <Navbar />
        <main className="max-w-6xl mx-auto px-5 sm:px-6 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}

