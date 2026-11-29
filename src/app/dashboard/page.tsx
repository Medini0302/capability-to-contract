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
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#D6C8BC]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7E3DC] border border-[#E2B2A3] text-[#7E2F1E] text-xs font-semibold mb-2">
            <span className="w-2 h-2 rounded-full bg-[#B85D43]" />
            Live Contract Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1512]">
            Proposals &amp; Contracts
          </h1>
          <p className="text-sm text-[#4E4039] mt-1">
            Buyer money overview, proposal counts, and SHA-256 integrity status in INR.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#C6B5A7] bg-white text-xs sm:text-sm font-semibold text-[#1C1512] hover:bg-[#F7F3EE] transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/builder"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1C1512] text-white text-xs sm:text-sm font-semibold hover:bg-[#332620] transition-colors"
          >
            + New Proposal
          </Link>
        </div>
      </div>

      {loading && (
        <div className="bg-white border border-[#D6C8BC] rounded-xl p-8 text-sm font-medium text-[#4E4039]">
          Loading dashboard data...
        </div>
      )}

      {error && (
        <div className="bg-[#FCECE8] border border-[#DF9F90] rounded-xl p-6 text-sm text-[#7E1F16] space-y-1">
          <p className="font-bold">Could not load live records:</p>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Tamper Alert Banner */}
          {stats.tamperedCount > 0 && (
            <div className="bg-[#FCECE8] border border-[#DF9F90] rounded-xl p-4 flex items-center gap-3 text-[#7E1F16]">
              <ShieldAlert className="w-5 h-5 text-[#A6261B] shrink-0" />
              <p className="text-sm font-semibold">
                Security Alert: {stats.tamperedCount}{' '}
                {stats.tamperedCount === 1 ? 'contract has' : 'contracts have'} failed SHA-256
                integrity verification and been excluded from verified revenue.
              </p>
            </div>
          )}

          {/* Top KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#D6C8BC] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#4E4039]">
                <span>Total Pipeline Value</span>
                <IndianRupee className="w-4 h-4 text-[#B85D43]" />
              </div>
              <p className="text-2xl font-bold text-[#1C1512] mt-2.5 tabular-nums">
                {formatINR(stats.totalPipeline)}
              </p>
              <p className="text-xs font-medium text-[#5A4B44] mt-1">
                Across {stats.totalProposalsCount}{' '}
                {stats.totalProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className="bg-white border border-[#D6C8BC] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#1E462E]">
                <span>Signed &amp; Sealed Money</span>
                <FileCheck2 className="w-4 h-4 text-[#2C6E49]" />
              </div>
              <p className="text-2xl font-bold text-[#1E462E] mt-2.5 tabular-nums">
                {formatINR(stats.signedValue)}
              </p>
              <p className="text-xs font-medium text-[#5A4B44] mt-1">
                {stats.signedCount} verified {stats.signedCount === 1 ? 'deal' : 'deals'}
              </p>
            </div>

            <div className="bg-white border border-[#D6C8BC] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7E2F1E]">
                <span>Pending Buyer Sign-Off</span>
                <Clock className="w-4 h-4 text-[#B85D43]" />
              </div>
              <p className="text-2xl font-bold text-[#7E2F1E] mt-2.5 tabular-nums">
                {formatINR(stats.pendingValue)}
              </p>
              <p className="text-xs font-medium text-[#5A4B44] mt-1">
                {stats.openProposalsCount} open{' '}
                {stats.openProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className="bg-white border border-[#D6C8BC] rounded-xl p-5">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#4E4039]">
                <span>Overall Proposals Done</span>
                <FileStack className="w-4 h-4 text-[#1C1512]" />
              </div>
              <p className="text-2xl font-bold text-[#1C1512] mt-2.5 tabular-nums">
                {stats.totalProposalsCount}
              </p>
              <p className="text-xs font-medium text-[#5A4B44] mt-1">
                {stats.tamperedCount > 0 ? (
                  <span className="text-[#A6261B] font-bold">
                    {stats.tamperedCount} tampered
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#1E462E] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {stats.buyers.length} {stats.buyers.length === 1 ? 'buyer' : 'buyers'} total
                  </span>
                )}
              </p>
            </div>
          </section>

          {/* Stacked Pipeline Health Bar */}
          {stats.totalPipeline > 0 && (
            <section className="bg-white border border-[#D6C8BC] rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-[#4E4039]">
                  Pipeline Integrity Breakdown
                </span>
                <div className="flex flex-wrap items-center gap-4 font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#1E462E]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2C6E49]" />
                    Sealed ({stats.sealedLabel})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#7E2F1E]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#B85D43]" />
                    Pending ({stats.pendingLabel})
                  </span>
                  {stats.tamperedValue > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[#A6261B]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#A6261B]" />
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
                    className="bg-[#B85D43] h-full transition-all duration-500"
                  />
                )}
                {stats.tamperedPct > 0 && (
                  <div
                    style={{ width: `${Math.max(stats.tamperedPct, 1.5)}%` }}
                    className="bg-[#A6261B] h-full transition-all duration-500"
                  />
                )}
              </div>
            </section>
          )}

          {/* Buyer Overall Money Breakdown */}
          <section className="bg-white border border-[#D6C8BC] rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#1C1512]">
                Buyer Overall Money Breakdown
              </h2>
              <p className="text-sm text-[#4E4039]">
                Total rupee value proposed vs. sealed per buyer.
              </p>
            </div>

            {stats.buyers.length === 0 ? (
              <p className="text-sm text-[#4E4039] py-4">
                No proposals found yet. Create one in Proposal Builder to populate buyer totals.
              </p>
            ) : (
              <div className="overflow-x-auto border border-[#E2D6CA] rounded-lg">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#F6F1EB] border-b border-[#D6C8BC] text-[11px] font-bold uppercase tracking-wider text-[#4E4039]">
                    <tr>
                      <th className="py-3 px-4">Buyer</th>
                      <th className="py-3 px-4">Proposals</th>
                      <th className="py-3 px-4">Total Buyer Money</th>
                      <th className="py-3 px-4 text-right">Sealed Money</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8DDD3] bg-white">
                    {stats.buyers.map((buyer) => (
                      <tr
                        key={buyer.clientName.toLowerCase()}
                        className="hover:bg-[#FAF7F3] transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#1C1512]">{buyer.clientName}</p>
                          {buyer.clientEmail && (
                            <p className="text-xs text-[#5A4B44]">{buyer.clientEmail}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#2E231D] tabular-nums">
                          {buyer.sealedCount}/{buyer.proposalCount} sealed
                          {buyer.tamperedCount > 0 && (
                            <span className="ml-2 text-xs font-bold text-[#A6261B]">
                              ({buyer.tamperedCount} tampered)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#1C1512] tabular-nums">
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
          <section className="bg-white border border-[#D6C8BC] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#1C1512] flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#B85D43]" />
                  All Proposals Created ({stats.totalProposalsCount} Overall)
                </h2>
                <p className="text-sm text-[#4E4039]">
                  Complete table of every proposal created, its buyer, integrity status, INR value, and Deal Room link.
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-2.5 bg-[#F6F1EB] border border-[#D6C8BC] rounded-lg px-3.5 py-2 text-xs font-semibold text-[#2E231D] tabular-nums">
                <span>Total: {stats.totalProposalsCount}</span>
                <span>•</span>
                <span className="text-[#1E462E] font-bold">Sealed: {stats.signedCount}</span>
                <span>•</span>
                <span className="text-[#7E2F1E] font-bold">Open: {stats.openProposalsCount}</span>
                {stats.tamperedCount > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-[#A6261B] font-bold">
                      Tampered: {stats.tamperedCount}
                    </span>
                  </>
                )}
              </div>
            </div>

            {stats.items.length === 0 ? (
              <p className="text-sm text-[#4E4039] py-4">No proposals created yet.</p>
            ) : (
              <div className="overflow-x-auto border border-[#D6C8BC] rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-[#F6F1EB] border-b border-[#D6C8BC] text-[11px] font-bold uppercase tracking-wider text-[#4E4039]">
                    <tr>
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Proposal</th>
                      <th className="py-3 px-4">Buyer</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Value (INR)</th>
                      <th className="py-3 px-4 text-right">Deal Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8DDD3] bg-white">
                    {stats.items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={
                          item.isTampered
                            ? 'bg-[#FCECE8]'
                            : 'hover:bg-[#FAF7F3] transition-colors'
                        }
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#5A4B44] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-[#1C1512]">{item.title}</p>
                          {item.signedAt && (
                            <p className="text-xs text-[#5A4B44]">
                              Signed {new Date(item.signedAt).toLocaleString('en-IN')}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-[#2E231D]">
                          {item.clientName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                              item.isTampered
                                ? 'bg-[#F7D5CE] text-[#7E1F16] border-[#DF9F90]'
                                : item.isSigned
                                ? 'bg-[#DCECE2] text-[#1E462E] border-[#A8CEB6]'
                                : 'bg-[#F7E3DC] text-[#7E2F1E] border-[#E2B2A3]'
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-[#1C1512] tabular-nums">
                          {formatINR(item.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {item.dealRoomId ? (
                            <Link
                              href={`/deal-room/${item.dealRoomId}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C1512] hover:text-[#7E2F1E] bg-[#F6F1EB] hover:bg-[#F7E3DC] border border-[#C6B5A7] px-3 py-1.5 rounded-lg transition-colors"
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
                  <tfoot className="bg-[#1C1512] text-white text-sm font-bold tabular-nums">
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