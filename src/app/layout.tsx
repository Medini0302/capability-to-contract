import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Capability-to-Contract | B2B SaaS Deal Room',
  description: 'Connected B2B workflow from Capability Passport to SHA-256 verified contracts',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen">
        <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-indigo-600">
              <ShieldCheck className="w-6 h-6" />
              <span>DealBridge B2B</span>
            </Link>
            <div className="flex items-center gap-6 text-sm font-medium">
              <Link href="/" className="hover:text-indigo-600 transition">
                Capability Passport
              </Link>
              <Link href="/builder" className="hover:text-indigo-600 transition">
                Proposal Builder
              </Link>
              <Link href="/dashboard" className="hover:text-indigo-600 transition">
                Dashboard
              </Link>
              <Link
                href="/builder"
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
              >
                + New Proposal
              </Link>
            </div>
          </div>
        </nav>
        <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
        <Analytics />
      </body>
    </html>
  );
}