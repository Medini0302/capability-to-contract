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

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex flex-row md:flex-col gap-1">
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
            onClick={onNavigate}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-[#C87D6B] text-[#241C18] font-bold'
                : 'text-[#D6C7C0] hover:text-white hover:bg-white/10'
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
    <div className="flex flex-row md:flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm text-[#D6C7C0]"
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
    <aside className="w-full md:w-64 md:min-h-screen shrink-0 bg-[#241C18] text-[#F7F4F0] border-b md:border-b-0 md:border-r border-[#3A2D26] flex flex-col justify-between">
      <div className="p-4 md:p-5 space-y-4 md:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-white"
          >
            <span className="w-8 h-8 rounded-lg bg-[#C87D6B] text-[#241C18] inline-flex items-center justify-center text-xs font-extrabold">
              DB
            </span>
            <div>
              <span className="block leading-none">DealBridge</span>
              <span className="text-[11px] font-medium text-[#E6A898]">
                B2B Contract Suite
              </span>
            </div>
          </Link>

          <Link
            href="/builder"
            className="md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C87D6B] text-[#241C18] text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            New
          </Link>
        </div>

        <div className="hidden md:block">
          <Link
            href="/builder"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C87D6B] text-[#241C18] text-xs font-bold hover:bg-[#D58C7A] transition-colors"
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

      <div className="hidden md:block p-5 border-t border-[#3A2D26] text-xs text-[#B8A79E] space-y-1">
        <p className="font-semibold text-[#E6A898]">Integrity Engine</p>
        <p>OTP Sealing + SHA-256 Hash</p>
      </div>
    </aside>
  );
}