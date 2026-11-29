'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Plus, ShieldCheck, FilePlus2, LayoutDashboard } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Passport', icon: ShieldCheck },
  { href: '/builder', label: 'Proposal Builder', icon: FilePlus2 },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <div className="flex flex-row md:flex-col gap-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === '/'
            ? pathname === '/'
            : pathname?.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#B85D43] text-white font-semibold'
                : 'text-[#DFD3CC] hover:text-white hover:bg-white/10'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function NavLinksFallback() {
  return (
    <div className="flex flex-row md:flex-col gap-1.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm text-[#DFD3CC] whitespace-nowrap"
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default function Navbar() {
  return (
    <aside className="w-full md:w-64 md:min-h-screen shrink-0 bg-[#1C1512] text-white border-b md:border-b-0 md:border-r border-[#332620] flex flex-col justify-between">
      <div className="p-4 md:p-5 space-y-4 md:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-3 min-w-0 text-white"
          >
            <span className="w-9 h-9 rounded-lg bg-[#B85D43] text-white inline-flex items-center justify-center text-xs font-bold tracking-wider shrink-0">
              DB
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-base font-bold tracking-tight truncate">
                DealBridge
              </span>
              <span className="block text-[11px] font-medium text-[#E5A996]">
                B2B Contract Suite
              </span>
            </span>
          </Link>

          <Link
            href="/builder"
            className="md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#B85D43] text-white text-xs font-semibold shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            New
          </Link>
        </div>

        <div className="hidden md:block">
          <Link
            href="/builder"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#B85D43] text-white text-xs font-semibold hover:bg-[#A34F37] transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Proposal
          </Link>
        </div>

        <nav aria-label="Primary Sidebar Navigation" className="overflow-x-auto md:overflow-visible">
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </nav>
      </div>

      <div className="hidden md:block p-5 border-t border-[#332620] text-xs text-[#C4B4AC] space-y-1">
        <p className="font-semibold text-[#E5A996]">Integrity Engine</p>
        <p>OTP Sealing + SHA-256 Hash</p>
      </div>
    </aside>
  );
}
