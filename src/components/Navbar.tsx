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

function BrandMark() {
  return (
    <svg
      viewBox="0 0 36 24"
      fill="none"
      className="w-8 h-6 text-white shrink-0"
      aria-hidden="true"
    >
      <path
        d="M2 14L11 6L18 11L25 6L34 14"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 14L14 19L18 16L22 19L28 14"
        stroke="#C47762"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#332722] text-white font-semibold border border-[#4A3932]'
                : 'text-[#D6C7C0] hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0 text-[#C47762]" />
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
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm text-[#D6C7C0] whitespace-nowrap"
          >
            <Icon className="w-4 h-4 shrink-0 text-[#C47762]" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default function Navbar() {
  return (
    <aside className="w-full md:w-64 md:min-h-screen shrink-0 bg-[#19120F] text-white border-b md:border-b-0 md:border-r border-[#2E221D] flex flex-col justify-between">
      <div className="p-5 md:p-6 space-y-5 md:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex flex-col gap-1 text-white">
            <BrandMark />
            <span className="text-xl font-bold tracking-tight leading-none">
              DealBridge
            </span>
            <span className="text-xs font-medium text-[#B8A69E]">
              B2B Contract Suite
            </span>
          </Link>

          <Link
            href="/builder"
            className="md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C47762] text-[#19120F] text-xs font-bold shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            New
          </Link>
        </div>

        <div className="hidden md:block">
          <Link
            href="/builder"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C47762] hover:bg-[#D18570] text-[#19120F] text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            New Proposal
          </Link>
        </div>

        <nav
          aria-label="Primary Sidebar Navigation"
          className="overflow-x-auto md:overflow-visible"
        >
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </nav>
      </div>

      <div className="hidden md:block p-5 border-t border-[#2E221D] text-xs text-[#B8A69E] space-y-1">
        <p className="font-semibold text-[#E5A996]">Integrity Engine</p>
        <p>OTP Sealing + SHA-256 Hash</p>
      </div>
    </aside>
  );
}