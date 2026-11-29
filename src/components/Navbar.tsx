'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Plus,
  ShieldCheck,
  FilePlus2,
  LayoutDashboard,
  Settings,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Passport', icon: ShieldCheck },
  { href: '/builder', label: 'Proposal Builder', icon: FilePlus2 },
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

function CurvedBridgeLogo() {
  return (
    <svg
      viewBox="0 0 44 30"
      fill="none"
      className="w-10 h-7 shrink-0"
      aria-hidden="true"
    >
      {/* Slightly bent/arched bridge span */}
      <path
        d="M3 19C10 7 34 7 41 19"
        stroke="#F7F3EE"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M7 22C13.5 13 30.5 13 37 22"
        stroke="#C78878"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M14 12V22M22 10.5V22M30 12V22"
        stroke="#F7F3EE"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M2 23.5H42"
        stroke="#C78878"
        strokeWidth="1.8"
        strokeLinecap="round"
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
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#362923] text-white font-semibold border border-[#4E3C34]'
                : 'text-[#D8C8C0] hover:text-white hover:bg-white/5'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0 text-[#D8C8C0]" />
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
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#D8C8C0] whitespace-nowrap"
          >
            <Icon className="w-4 h-4 shrink-0 text-[#D8C8C0]" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default function Navbar() {
  return (
    <aside className="w-full md:w-64 md:min-h-screen shrink-0 bg-[#19120F] text-[#F7F3EE] border-b md:border-b-0 md:border-r border-[#2E221D] flex flex-col justify-between">
      <div className="p-5 md:p-6 space-y-5 md:space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-3 text-white">
            <CurvedBridgeLogo />
            <span className="leading-tight">
              <span className="block text-xl font-bold tracking-tight">
                DealBridge
              </span>
              <span className="block text-xs font-medium text-[#C8B5A6]">
                B2B
              </span>
            </span>
          </Link>

          <Link
            href="/builder"
            className="md:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C78878] text-[#19120F] text-xs font-bold shrink-0"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            New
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

      <div className="hidden md:block p-5 pt-4 border-t border-[#2E221D] space-y-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm text-[#D8C8C0] hover:text-white hover:bg-white/5 transition-colors"
        >
          <Settings className="w-4 h-4 shrink-0 text-[#D8C8C0]" />
          <span>Settings</span>
        </Link>

        <Link
          href="/builder"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#C78878] hover:bg-[#D49788] text-[#19120F] text-sm font-bold transition-colors"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          New Proposal
        </Link>
      </div>
    </aside>
  );
}
