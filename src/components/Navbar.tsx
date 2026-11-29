'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Passport' },
  { href: '/builder', label: 'Proposal Builder' },
  { href: '/dashboard', label: 'Dashboard' },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1.5">
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === '/'
            ? pathname === '/'
            : pathname?.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`px-3.5 py-1.5 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-[#F5E5E0] text-[#241C18] font-semibold border border-[#E3C4BC]'
                : 'text-[#6E5E56] hover:text-[#241C18] hover:bg-[#F7F4F0]'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function NavLinksFallback() {
  return (
    <div className="flex items-center gap-1.5">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="px-3.5 py-1.5 rounded-lg text-sm text-[#6E5E56]"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-[#241C18] text-[#F7F4F0] border-b border-[#3A2D26]">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
          >
            <span className="w-7 h-7 rounded-lg bg-[#C87D6B] text-[#241C18] inline-flex items-center justify-center text-xs font-extrabold">
              DB
            </span>
            <span>
              DealBridge <span className="text-[#E6A898] font-medium text-xs">B2B</span>
            </span>
          </Link>

          <nav className="hidden sm:block">
            <Suspense fallback={<NavLinksFallback />}>
              <div className="[&_a]:text-[#D6C7C0] [&_a:hover]:text-white [&_a:hover]:bg-white/10">
                <NavLinks />
              </div>
            </Suspense>
          </nav>
        </div>

        <Link
          href="/builder"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C87D6B] text-[#241C18] text-xs font-bold hover:bg-[#D58C7A] transition-colors"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          New Proposal
        </Link>
      </div>
    </header>
  );
}

