'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

const NAV_STEPS = [
  { href: '/', label: '1. Capability Passport' },
  { href: '/builder', label: '2. Proposal Builder' },
  { href: '/dashboard', label: '3. Dashboard' },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <>
      {NAV_STEPS.map((step) => {
        const isActive =
          step.href === '/'
            ? pathname === '/'
            : pathname?.startsWith(step.href);

        return (
          <Link
            key={step.href}
            href={step.href}
            className={`px-3.5 py-2 rounded-xl font-medium transition ${
              isActive
                ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {step.label}
          </Link>
        );
      })}
    </>
  );
}

function NavLinksFallback() {
  return (
    <>
      {NAV_STEPS.map((step) => (
        <Link
          key={step.href}
          href={step.href}
          className="px-3.5 py-2 rounded-xl font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
        >
          {step.label}
        </Link>
      ))}
    </>
  );
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-bold text-lg text-slate-900 tracking-tight"
        >
          <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
            <ShieldCheck className="w-4 h-4" />
          </span>
          DealBridge <span className="text-indigo-600">B2B</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-2 text-sm">
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>

          <Link
            href="/builder"
            className="ml-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition shadow-sm"
          >
            + New Proposal
          </Link>
        </nav>
      </div>
    </header>
  );
}
