'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  IndianRupee,
  FileCheck2,
  Clock,
  Users,
  ArrowUpRight,
  RefreshCw,
  FileStack,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

interface RawProposal {
  id: string;
  title?: string | null;
  client_name?: string | null;
  clientName?: string | null;
  client_email?: string | null;
  clientEmail?: string | null;
  total_amount?: number | string | null;
  totalAmount?: number | string | null;
  status?: string | null;
  created_at?: string | null;
}

interface RawDealRoom {
  id: string;
  proposal_id?: string | null;
  proposalId?: string | null;
  access_code?: string | null;
  otp_verified?: boolean | null;
  signed_at?: string | null;
}

interface BuyerSummary {
  clientName: string;
  clientEmail: string;
  proposalCount: number;
  sealedCount: number;
  tamperedCount: number;
  totalValue: number;
  sealedValue: number;
}

interface ProposalSummaryItem {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string;
  amount: number;
  isSigned: boolean;
  isTampered: boolean;
  statusLabel: string;
  dealRoomId: string | null;
  signedAt: string | null;
  createdAt: string | null;
}

function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

function parseAmount(raw: number | string | null | undefined): number {
  const n = typeof raw === 'number' ? raw : Number(raw ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function normalizeProposal(p: RawProposal) {
  return {
    id: p.id,
    title: p.title || 'Untitled Proposal',
    clientName: (p.client_name || p.clientName || 'Unknown Buyer').trim(),
    clientEmail: (p.client_email || p.clientEmail || '').trim(),
    amount: parseAmount(p.total_amount ?? p.totalAmount),
    status: p.status || 'Sent',
    createdAt: p.created_at ?? null,
  };
}

export default function DashboardPage() {
  const [rooms, setRooms] = useState<RawDealRoom[]>([]);
  const [proposals, setProposals] = useState<RawProposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    const [propRes, roomRes] = await Promise.all([
      supabase.from('proposals').select('*'),
      supabase.from('deal_rooms').select('*'),
    ]);

    if (propRes.error || roomRes.error) {
      return {
        rooms: [] as RawDealRoom[],
        proposals: [] as RawProposal[],
        errorMessage:
          propRes.error?.message ||
          roomRes.error?.message ||
          'Unable to fetch proposals or deal rooms from Supabase.',
      };
    }

    return {
      rooms: Array.isArray(roomRes.data) ? (roomRes.data as RawDealRoom[]) : [],
      proposals: Array.isArray(propRes.data) ? (propRes.data as RawProposal[]) : [],
      errorMessage: null as string | null,
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchData();
    if (res.errorMessage) {
      setError(res.errorMessage);
    } else {
      setRooms(res.rooms);
      setProposals(res.proposals);
    }
    setLoading(false);
  }, [fetchData]);

  useEffect(() => {
    let active = true;
    async function init() {
      const res = await fetchData();
      if (!active) return;
      if (res.errorMessage) {
        setError(res.errorMessage);
      } else {
        setRooms(res.rooms);
        setProposals(res.proposals);
      }
      setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [fetchData]);

  const stats = useMemo(() => {
    const roomByProposalId = new Map<string, RawDealRoom>();
    for (const r of rooms) {
      const pid = r.proposal_id || r.proposalId;
      if (pid) roomByProposalId.set(pid, r);
    }

    const items: ProposalSummaryItem[] = proposals.map((raw) => {
      const norm = normalizeProposal(raw);
      const matchedRoom = roomByProposalId.get(raw.id);
      const isTampered = norm.status.toLowerCase() === 'tampered';
      const isSigned =
        !isTampered &&
        (Boolean(matchedRoom?.otp_verified) ||
          norm.status.toLowerCase() === 'signed');

      return {
        id: norm.id,
        title: norm.title,
        clientName: norm.clientName,
        clientEmail: norm.clientEmail,
        amount: norm.amount,
        isSigned,
        isTampered,
        statusLabel: isTampered
          ? 'Tampered — Hash Mismatch'
          : isSigned
          ? 'Signed & Sealed'
          : norm.status,
        dealRoomId: matchedRoom?.id ?? null,
        signedAt: matchedRoom?.signed_at ?? null,
        createdAt: norm.createdAt,
      };
    });

    const totalPipeline = items.reduce((sum, i) => sum + i.amount, 0);
    const signedValue = items
      .filter((i) => i.isSigned)
      .reduce((sum, i) => sum + i.amount, 0);
    const pendingValue = items
      .filter((i) => !i.isSigned && !i.isTampered)
      .reduce((sum, i) => sum + i.amount, 0);
    const tamperedValue = items
      .filter((i) => i.isTampered)
      .reduce((sum, i) => sum + i.amount, 0);

    const buyerMap = new Map<string, BuyerSummary>();
    for (const item of items) {
      const key = item.clientName.toLowerCase();
      const existing = buyerMap.get(key) ?? {
        clientName: item.clientName,
        clientEmail: item.clientEmail,
        proposalCount: 0,
        sealedCount: 0,
        tamperedCount: 0,
        totalValue: 0,
        sealedValue: 0,
      };
      existing.proposalCount += 1;
      existing.totalValue += item.amount;
      if (item.isSigned) {
        existing.sealedCount += 1;
        existing.sealedValue += item.amount;
      }
      if (item.isTampered) {
        existing.tamperedCount += 1;
      }
      if (!existing.clientEmail && item.clientEmail) {
        existing.clientEmail = item.clientEmail;
      }
      buyerMap.set(key, existing);
    }

    const buyers = Array.from(buyerMap.values()).sort(
      (a, b) => b.totalValue - a.totalValue
    );

    const totalProposalsCount = items.length;
    const signedCount = items.filter((i) => i.isSigned).length;
    const tamperedCount = items.filter((i) => i.isTampered).length;
    const openProposalsCount = Math.max(
      0,
      totalProposalsCount - signedCount - tamperedCount
    );

    const sealedPct = totalPipeline > 0 ? (signedValue / totalPipeline) * 100 : 0;
    const pendingPct = totalPipeline > 0 ? (pendingValue / totalPipeline) * 100 : 0;
    const tamperedPct = totalPipeline > 0 ? (tamperedValue / totalPipeline) * 100 : 0;

    return {
      totalPipeline,
      signedValue,
      pendingValue,
      tamperedValue,
      sealedPct,
      pendingPct,
      tamperedPct,
      totalProposalsCount,
      openProposalsCount,
      signedCount,
      tamperedCount,
      buyers,
      items,
    };
  }, [rooms, proposals]);

  return (
    <div className="space-y-7">
      {/* Editorial Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-[#E6DDD5]">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#F5E5E0] text-[#7A3E30] text-xs font-semibold mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C87D6B]" />
            Live Contract Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#241C18]">
            Proposals &amp; Contracts
          </h1>
          <p className="text-sm text-[#6E5E56] mt-1">
            Buyer money overview, proposal counts, and SHA-256 integrity status in INR.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#D8CEC5] bg-white text-xs sm:text-sm font-medium text-[#241C18] hover:bg-[#EFE9E2] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/builder"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#241C18] text-white text-xs sm:text-sm font-medium hover:bg-[#3A2D26] transition-colors"
          >
            + New Proposal
          </Link>
        </div>
      </div>

      {loading && (
        <div className="bg-white border border-[#E6DDD5] rounded-xl p-8 text-sm text-[#6E5E56]">
          Loading dashboard data...
        </div>
      )}

      {error && (
        <div className="bg-[#FDF1EE] border border-[#E5B7AC] rounded-xl p-6 text-sm text-[#8F2D22] space-y-1">
          <p className="font-semibold">Could not load live records:</p>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Tamper Alert Banner */}
          {stats.tamperedCount > 0 && (
            <div className="bg-[#FDF1EE] border border-[#E2A89B] rounded-xl p-4 flex items-center gap-3 text-[#8F2D22]">
              <ShieldAlert className="w-5 h-5 text-[#B83227] shrink-0" />
              <p className="text-sm font-semibold">
                Security Alert: {stats.tamperedCount}{' '}
                {stats.tamperedCount === 1 ? 'contract has' : 'contracts have'} failed SHA-256
                integrity verification and been excluded from verified revenue.
              </p>
            </div>
          )}

          {/* Top KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E6DDD5] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#7A6A62]">
                <span>Total Pipeline Value</span>
                <IndianRupee className="w-4 h-4 text-[#C87D6B]" />
              </div>
              <p className="text-2xl font-bold text-[#241C18] mt-2.5 tabular-nums">
                {formatINR(stats.totalPipeline)}
              </p>
              <p className="text-xs text-[#7A6A62] mt-1">
                Across {stats.totalProposalsCount}{' '}
                {stats.totalProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className="bg-white border border-[#E6DDD5] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#3F624B]">
                <span>Signed &amp; Sealed Money</span>
                <FileCheck2 className="w-4 h-4 text-[#4B775A]" />
              </div>
              <p className="text-2xl font-bold text-[#2E543C] mt-2.5 tabular-nums">
                {formatINR(stats.signedValue)}
              </p>
              <p className="text-xs text-[#7A6A62] mt-1">
                {stats.signedCount} verified {stats.signedCount === 1 ? 'deal' : 'deals'}
              </p>
            </div>

            <div className="bg-white border border-[#E6DDD5] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#8C6239]">
                <span>Pending Buyer Sign-Off</span>
                <Clock className="w-4 h-4 text-[#A67647]" />
              </div>
              <p className="text-2xl font-bold text-[#7C532B] mt-2.5 tabular-nums">
                {formatINR(stats.pendingValue)}
              </p>
              <p className="text-xs text-[#7A6A62] mt-1">
                {stats.openProposalsCount} open{' '}
                {stats.openProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className="bg-white border border-[#E6DDD5] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#7A6A62]">
                <span>Overall Proposals Done</span>
                <FileStack className="w-4 h-4 text-[#241C18]" />
              </div>
              <p className="text-2xl font-bold text-[#241C18] mt-2.5 tabular-nums">
                {stats.totalProposalsCount}
              </p>
              <p className="text-xs text-[#7A6A62] mt-1">
                {stats.tamperedCount > 0 ? (
                  <span className="text-[#B83227] font-semibold">
                    {stats.tamperedCount} tampered
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#3F624B]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {stats.buyers.length} {stats.buyers.length === 1 ? 'buyer' : 'buyers'} total
                  </span>
                )}
              </p>
            </div>
          </section>

          {/* Stacked Pipeline Health Bar */}
          {stats.totalPipeline > 0 && (
            <section className="bg-white border border-[#E6DDD5] rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#7A6A62]">
                  Pipeline Integrity Breakdown
                </span>
                <div className="flex flex-wrap items-center gap-4 font-medium">
                  <span className="inline-flex items-center gap-1.5 text-[#2E543C]">
                    <span className="w-2 h-2 rounded-full bg-[#4B775A]" />
                    Sealed ({stats.sealedPct.toFixed(0)}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#7C532B]">
                    <span className="w-2 h-2 rounded-full bg-[#C89666]" />
                    Pending ({stats.pendingPct.toFixed(0)}%)
                  </span>
                  {stats.tamperedValue > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[#B83227]">
                      <span className="w-2 h-2 rounded-full bg-[#C85A4B]" />
                      Tampered ({stats.tamperedPct.toFixed(0)}%)
                    </span>
                  )}
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#F2ECE6] overflow-hidden flex">
                {stats.sealedPct > 0 && (
                  <div
                    style={{ width: `${stats.sealedPct}%` }}
                    className="bg-[#4B775A] h-full transition-all duration-500"
                  />
                )}
                {stats.pendingPct > 0 && (
                  <div
                    style={{ width: `${stats.pendingPct}%` }}
                    className="bg-[#C89666] h-full transition-all duration-500"
                  />
                )}
                {stats.tamperedPct > 0 && (
                  <div
                    style={{ width: `${stats.tamperedPct}%` }}
                    className="bg-[#C85A4B] h-full transition-all duration-500"
                  />
                )}
              </div>
            </section>
          )}

          {/* Buyer Overall Money Breakdown */}
          <section className="bg-white border border-[#E6DDD5] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#241C18]">
                Buyer Overall Money Breakdown
              </h2>
              <p className="text-sm text-[#6E5E56]">
                Total rupee value proposed vs. sealed per buyer.
              </p>
            </div>

            {stats.buyers.length === 0 ? (
              <p className="text-sm text-[#7A6A62] py-4">
                No proposals found yet. Create one in Proposal Builder to populate buyer totals.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E6DDD5] text-[11px] uppercase tracking-wider text-[#7A6A62]">
                      <th className="py-3 pr-4">Buyer</th>
                      <th className="py-3 px-4">Proposals</th>
                      <th className="py-3 px-4">Total Buyer Money</th>
                      <th className="py-3 pl-4 text-right">Sealed Money</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E9E2]">
                    {stats.buyers.map((buyer) => (
                      <tr
                        key={buyer.clientName.toLowerCase()}
                        className="hover:bg-[#FAF7F4] transition-colors"
                      >
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-[#241C18]">{buyer.clientName}</p>
                          {buyer.clientEmail && (
                            <p className="text-xs text-[#7A6A62]">{buyer.clientEmail}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[#5C4D46] tabular-nums">
                          {buyer.sealedCount}/{buyer.proposalCount} sealed
                          {buyer.tamperedCount > 0 && (
                            <span className="ml-2 text-xs font-semibold text-[#B83227]">
                              ({buyer.tamperedCount} tampered)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#241C18] tabular-nums">
                          {formatINR(buyer.totalValue)}
                        </td>
                        <td className="py-3.5 pl-4 text-right font-semibold text-[#2E543C] tabular-nums">
                          {formatINR(buyer.sealedValue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Bottom Table Box: Overall Proposals Count & Detailed List */}
          <section className="bg-white border border-[#E6DDD5] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#241C18] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C87D6B]" />
                  All Proposals Created ({stats.totalProposalsCount} Overall)
                </h2>
                <p className="text-sm text-[#6E5E56]">
                  Complete table of every proposal created, its buyer, integrity status, INR value, and Deal Room link.
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-2.5 bg-[#F7F4F0] border border-[#E6DDD5] rounded-lg px-3.5 py-2 text-xs font-medium text-[#5C4D46] tabular-nums">
                <span>Total: {stats.totalProposalsCount}</span>
                <span>•</span>
                <span className="text-[#2E543C] font-semibold">Sealed: {stats.signedCount}</span>
                <span>•</span>
                <span className="text-[#7C532B] font-semibold">Open: {stats.openProposalsCount}</span>
                {stats.tamperedCount > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-[#B83227] font-semibold">
                      Tampered: {stats.tamperedCount}
                    </span>
                  </>
                )}
              </div>
            </div>

            {stats.items.length === 0 ? (
              <p className="text-sm text-[#7A6A62] py-4">No proposals created yet.</p>
            ) : (
              <div className="overflow-x-auto border border-[#E6DDD5] rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#FAF7F4] border-b border-[#E6DDD5] text-[11px] uppercase tracking-wider text-[#7A6A62]">
                    <tr>
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Proposal</th>
                      <th className="py-3 px-4">Buyer</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Value (INR)</th>
                      <th className="py-3 px-4 text-right">Deal Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0E9E2] bg-white">
                    {stats.items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={
                          item.isTampered
                            ? 'bg-[#FDF1EE]/80'
                            : 'hover:bg-[#FAF7F4] transition-colors'
                        }
                      >
                        <td className="py-3.5 px-4 font-mono text-xs text-[#7A6A62] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-[#241C18]">{item.title}</p>
                          {item.signedAt && (
                            <p className="text-xs text-[#7A6A62]">
                              Signed {new Date(item.signedAt).toLocaleString('en-IN')}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[#5C4D46]">{item.clientName}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-xs font-medium px-2.5 py-0.5 rounded-full ${
                              item.isTampered
                                ? 'bg-[#F5D6D0] text-[#8F2D22]'
                                : item.isSigned
                                ? 'bg-[#E3EFE7] text-[#2E543C]'
                                : 'bg-[#F5E5E0] text-[#7A3E30]'
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-[#241C18] tabular-nums">
                          {formatINR(item.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {item.dealRoomId ? (
                            <Link
                              href={`/deal-room/${item.dealRoomId}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#241C18] hover:text-[#7A3E30] bg-[#F7F4F0] hover:bg-[#F5E5E0] border border-[#E6DDD5] px-3 py-1.5 rounded-lg transition-colors"
                            >
                              Open
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : (
                            <span className="text-xs text-[#B5A79F]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-[#241C18] text-[#F7F4F0] text-sm font-semibold tabular-nums">
                    <tr>
                      <td className="py-3.5 px-4" colSpan={4}>
                        Overall Proposals Done: {stats.totalProposalsCount}
                      </td>
                      <td className="py-3.5 px-4 text-right" colSpan={2}>
                        Total Pipeline: {formatINR(stats.totalPipeline)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
