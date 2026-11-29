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

function formatSlicePct(value: number, total: number): string {
  if (total <= 0 || value <= 0) return '0%';
  const raw = (value / total) * 100;
  if (raw < 1) return '<1%';
  return `${Math.round(raw)}%`;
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

const CARD_SURFACE =
  'bg-white border border-[#C8B5A6] rounded-xl shadow-[0_1px_3px_rgba(25,18,15,0.05)]';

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
      sealedLabel: formatSlicePct(signedValue, totalPipeline),
      pendingLabel: formatSlicePct(pendingValue, totalPipeline),
      tamperedLabel: formatSlicePct(tamperedValue, totalPipeline),
      totalProposalsCount,
      openProposalsCount,
      signedCount,
      tamperedCount,
      buyers,
      items,
    };
  }, [rooms, proposals]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#C8B5A6]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#19120F]">
              Proposals &amp; Contracts
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F7E3DC] border border-[#E2B2A3] text-[#8C3B28] text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C78878]" />
              Live
            </span>
          </div>
          <p className="text-sm text-[#5C4C44] mt-1">
            Buyer money overview, proposal counts, and SHA-256 integrity status in INR.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#C8B5A6] bg-white text-xs sm:text-sm font-semibold text-[#19120F] hover:bg-[#F3ECE4] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/builder"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#19120F] text-white text-xs sm:text-sm font-semibold hover:bg-[#2E221D] transition-colors"
          >
            + New Proposal
          </Link>
        </div>
      </div>

      {loading && (
        <div className={`${CARD_SURFACE} p-8 text-sm font-medium text-[#5C4C44]`}>
          Loading dashboard data...
        </div>
      )}

      {error && (
        <div className="bg-[#FCE7E2] border border-[#D98A79] rounded-xl p-6 text-sm text-[#7A1910] space-y-1">
          <p className="font-bold">Could not load live records:</p>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Tamper Alert Banner */}
          {stats.tamperedCount > 0 && (
            <div className="bg-[#FCE7E2] border border-[#D98A79] rounded-xl p-4 flex items-center gap-3 text-[#7A1910]">
              <ShieldAlert className="w-5 h-5 text-[#A82014] shrink-0" />
              <p className="text-sm font-semibold">
                Security Alert: {stats.tamperedCount}{' '}
                {stats.tamperedCount === 1 ? 'contract has' : 'contracts have'} failed SHA-256
                integrity verification and been excluded from verified revenue.
              </p>
            </div>
          )}

          {/* Top KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`${CARD_SURFACE} p-5`}>
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C4C44]">
                <span>Total Pipeline Value</span>
                <IndianRupee className="w-4 h-4 text-[#8C3B28]" />
              </div>
              <p className="text-2xl font-bold text-[#19120F] mt-2.5 tabular-nums">
                {formatINR(stats.totalPipeline)}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                Across {stats.totalProposalsCount}{' '}
                {stats.totalProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className={`${CARD_SURFACE} p-5`}>
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E462E]">
                <span>Signed &amp; Sealed Money</span>
                <FileCheck2 className="w-4 h-4 text-[#2C6E49]" />
              </div>
              <p className="text-2xl font-bold text-[#1E462E] mt-2.5 tabular-nums">
                {formatINR(stats.signedValue)}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                {stats.signedCount} verified {stats.signedCount === 1 ? 'deal' : 'deals'}
              </p>
            </div>

            <div className={`${CARD_SURFACE} p-5`}>
              <div className="flex items-center justify-between text-xs font-semibold text-[#8C3B28]">
                <span>Pending Buyer Sign-Off</span>
                <Clock className="w-4 h-4 text-[#C78878]" />
              </div>
              <p className="text-2xl font-bold text-[#8C3B28] mt-2.5 tabular-nums">
                {formatINR(stats.pendingValue)}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                {stats.openProposalsCount} open{' '}
                {stats.openProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className={`${CARD_SURFACE} p-5`}>
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C4C44]">
                <span>Overall Proposals Done</span>
                <FileStack className="w-4 h-4 text-[#19120F]" />
              </div>
              <p className="text-2xl font-bold text-[#19120F] mt-2.5 tabular-nums">
                {stats.totalProposalsCount}
              </p>
              <p className="text-xs text-[#6E5E56] mt-1">
                {stats.tamperedCount > 0 ? (
                  <span className="text-[#A82014] font-semibold">
                    {stats.tamperedCount} tampered
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#1E462E] font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {stats.buyers.length} {stats.buyers.length === 1 ? 'buyer' : 'buyers'} total
                  </span>
                )}
              </p>
            </div>
          </section>

          {/* Stacked Pipeline Health Bar */}
          {stats.totalPipeline > 0 && (
            <section className={`${CARD_SURFACE} p-4 space-y-2.5`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#5C4C44]">
                  Pipeline Integrity Breakdown
                </span>
                <div className="flex flex-wrap items-center gap-4 font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#1E462E]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2C6E49]" />
                    Sealed ({stats.sealedLabel})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#8C3B28]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C78878]" />
                    Pending ({stats.pendingLabel})
                  </span>
                  {stats.tamperedValue > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[#A82014]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#A82014]" />
                      Tampered ({stats.tamperedLabel})
                    </span>
                  )}
                </div>
              </div>
              <div className="w-full h-3 rounded-full bg-[#E5DDD4] overflow-hidden flex">
                {stats.sealedPct > 0 && (
                  <div
                    style={{ width: `${stats.sealedPct}%` }}
                    className="bg-[#2C6E49] h-full transition-all duration-500"
                  />
                )}
                {stats.pendingPct > 0 && (
                  <div
                    style={{ width: `${stats.pendingPct}%` }}
                    className="bg-[#C78878] h-full transition-all duration-500"
                  />
                )}
                {stats.tamperedPct > 0 && (
                  <div
                    style={{ width: `${Math.max(stats.tamperedPct, 1.5)}%` }}
                    className="bg-[#A82014] h-full transition-all duration-500"
                  />
                )}
              </div>
            </section>
          )}

          {/* Buyer Overall Money Breakdown */}
          <section className={`${CARD_SURFACE} p-6 space-y-4`}>
            <div>
              <h2 className="text-lg font-bold text-[#19120F]">
                Buyer Overall Money Breakdown
              </h2>
              <p className="text-sm text-[#5C4C44]">
                Total rupee value proposed vs. sealed per buyer.
              </p>
            </div>

            {stats.buyers.length === 0 ? (
              <p className="text-sm text-[#5C4C44] py-4">
                No proposals found yet. Create one in Proposal Builder to populate buyer totals.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#C8B5A6] rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#F5EFE8] border-b border-[#C8B5A6] text-[11px] font-bold uppercase tracking-wider text-[#5C4C44]">
                    <tr>
                      <th className="py-3 px-4">Buyer</th>
                      <th className="py-3 px-4">Proposals</th>
                      <th className="py-3 px-4">Total Buyer Money</th>
                      <th className="py-3 px-4 text-right">Sealed Money</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D8CC] bg-white">
                    {stats.buyers.map((buyer) => (
                      <tr
                        key={buyer.clientName.toLowerCase()}
                        className="hover:bg-[#FAF6F1] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#19120F]">{buyer.clientName}</p>
                          {buyer.clientEmail && (
                            <p className="text-xs text-[#6E5E56]">{buyer.clientEmail}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#19120F] tabular-nums">
                          {buyer.sealedCount}/{buyer.proposalCount} sealed
                          {buyer.tamperedCount > 0 && (
                            <span className="ml-2 text-xs font-semibold text-[#A82014]">
                              ({buyer.tamperedCount} tampered)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#19120F] tabular-nums">
                          {formatINR(buyer.totalValue)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-[#1E462E] tabular-nums">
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
          <section className={`${CARD_SURFACE} p-6 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#19120F] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#8C3B28]" />
                  All Proposals Created ({stats.totalProposalsCount} Overall)
                </h2>
                <p className="text-sm text-[#5C4C44]">
                  Complete table of every proposal created, its buyer, integrity status, INR value, and Deal Room link.
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-2.5 bg-[#F5EFE8] border border-[#C8B5A6] rounded-xl px-3.5 py-2 text-xs font-semibold text-[#19120F] tabular-nums">
                <span>Total: {stats.totalProposalsCount}</span>
                <span>•</span>
                <span className="text-[#1E462E] font-bold">Sealed: {stats.signedCount}</span>
                <span>•</span>
                <span className="text-[#8C3B28] font-bold">Open: {stats.openProposalsCount}</span>
                {stats.tamperedCount > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-[#A82014] font-bold">
                      Tampered: {stats.tamperedCount}
                    </span>
                  </>
                )}
              </div>
            </div>

            {stats.items.length === 0 ? (
              <p className="text-sm text-[#5C4C44] py-4">No proposals created yet.</p>
            ) : (
              <div className="overflow-x-auto border border-[#C8B5A6] rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#F5EFE8] border-b border-[#C8B5A6] text-[11px] font-bold uppercase tracking-wider text-[#5C4C44]">
                    <tr>
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Proposal</th>
                      <th className="py-3 px-4">Buyer</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Currency</th>
                      <th className="py-3 px-4 text-right">Deal Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4D8CC] bg-white">
                    {stats.items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={
                          item.isTampered
                            ? 'bg-[#FCE7E2]'
                            : 'hover:bg-[#FAF6F1] transition-colors'
                        }
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#6E5E56] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#19120F]">{item.title}</p>
                          {item.signedAt && (
                            <p className="text-xs text-[#6E5E56]">
                              Signed {new Date(item.signedAt).toLocaleString('en-IN')}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#19120F]">
                          {item.clientName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-xs font-semibold px-3 py-0.5 rounded-full border ${
                              item.isTampered
                                ? 'bg-[#F8D0C8] text-[#7A1910] border-[#D98A79]'
                                : item.isSigned
                                ? 'bg-[#F7E3DC] text-[#8C3B28] border-[#E2B2A3]'
                                : 'bg-[#F5EFE8] text-[#5C4C44] border-[#C8B5A6]'
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#19120F] tabular-nums">
                          {formatINR(item.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {item.dealRoomId ? (
                            <Link
                              href={`/deal-room/${item.dealRoomId}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E5E56] hover:text-[#19120F] transition-colors"
                            >
                              Open
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : (
                            <span className="text-xs text-[#8C7B72]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-[#19120F] text-white text-sm font-semibold tabular-nums">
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
