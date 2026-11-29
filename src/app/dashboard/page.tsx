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
      {/* Dark Gradient Hero Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 md:p-7 shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-emerald-300 mb-3">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            Live Cryptographic Ledger • SHA-256 Verified
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Deal Flow &amp; Buyer Money Overview
          </h1>
          <p className="text-sm text-slate-300 mt-1.5">
            Real-time INR pipeline, tamper detection alerts, and verified contract totals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 bg-white/10 text-sm font-medium text-white hover:bg-white/20 transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            href="/builder"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 text-white text-sm font-semibold hover:bg-indigo-400 transition shadow-sm"
          >
            + New Proposal
          </Link>
        </div>
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-sm text-slate-600 shadow-sm">
          Loading live ledger data...
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-700 space-y-1">
          <p className="font-semibold">Could not load live records:</p>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {/* Tamper Alert Banner */}
          {stats.tamperedCount > 0 && (
            <div className="bg-red-600 text-white rounded-2xl p-4 px-5 shadow-md flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-white/15 shrink-0">
                  <ShieldAlert className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold tracking-wide uppercase">
                    Cryptographic Integrity Breach Detected
                  </p>
                  <p className="text-xs text-red-100 mt-0.5">
                    {stats.tamperedCount}{' '}
                    {stats.tamperedCount === 1 ? 'contract has' : 'contracts have'} failed SHA-256
                    verification ({formatINR(stats.tamperedValue)} quarantined from verified revenue).
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-semibold bg-white/15 px-3 py-1 rounded-full">
                ACTION REQUIRED
              </span>
            </div>
          )}

          {/* Top KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 border-t-4 border-t-indigo-600 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>TOTAL PIPELINE VALUE</span>
                <div className="p-2 rounded-lg bg-indigo-50">
                  <IndianRupee className="w-4 h-4 text-indigo-600" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-3 tracking-tight">
                {formatINR(stats.totalPipeline)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Across {stats.totalProposalsCount}{' '}
                {stats.totalProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 border-t-4 border-t-emerald-500 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                <span>SIGNED &amp; SEALED MONEY</span>
                <div className="p-2 rounded-lg bg-emerald-50">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-emerald-700 mt-3 tracking-tight">
                {formatINR(stats.signedValue)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats.signedCount} verified {stats.signedCount === 1 ? 'deal' : 'deals'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 border-t-4 border-t-amber-400 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
                <span>PENDING BUYER SIGN-OFF</span>
                <div className="p-2 rounded-lg bg-amber-50">
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-amber-700 mt-3 tracking-tight">
                {formatINR(stats.pendingValue)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats.openProposalsCount} open{' '}
                {stats.openProposalsCount === 1 ? 'proposal' : 'proposals'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 border-t-4 border-t-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>OVERALL PROPOSALS DONE</span>
                <div className="p-2 rounded-lg bg-slate-100">
                  <FileStack className="w-4 h-4 text-slate-700" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-3 tracking-tight">
                {stats.totalProposalsCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {stats.tamperedCount > 0 ? (
                  <span className="text-red-600 font-semibold">
                    {stats.tamperedCount} tampered alert{stats.tamperedCount > 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    All {stats.buyers.length} {stats.buyers.length === 1 ? 'buyer' : 'buyers'} clean
                  </span>
                )}
              </p>
            </div>
          </section>

          {/* Stacked Pipeline Integrity Health Bar */}
          {stats.totalPipeline > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="uppercase tracking-wider text-slate-600">
                  Pipeline Integrity Breakdown
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Sealed: {stats.sealedPct.toFixed(0)}% ({formatINR(stats.signedValue)})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    Pending: {stats.pendingPct.toFixed(0)}% ({formatINR(stats.pendingValue)})
                  </span>
                  {stats.tamperedValue > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-red-700">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                      Tampered: {stats.tamperedPct.toFixed(0)}% ({formatINR(stats.tamperedValue)})
                    </span>
                  )}
                </div>
              </div>
              <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex">
                {stats.sealedPct > 0 && (
                  <div
                    style={{ width: `${stats.sealedPct}%` }}
                    className="bg-emerald-500 h-full transition-all duration-500"
                  />
                )}
                {stats.pendingPct > 0 && (
                  <div
                    style={{ width: `${stats.pendingPct}%` }}
                    className="bg-amber-400 h-full transition-all duration-500"
                  />
                )}
                {stats.tamperedPct > 0 && (
                  <div
                    style={{ width: `${stats.tamperedPct}%` }}
                    className="bg-red-500 h-full transition-all duration-500"
                  />
                )}
              </div>
            </section>
          )}

          {/* Buyer Overall Money Breakdown */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Buyer Overall Money Breakdown
              </h2>
              <p className="text-sm text-slate-600">
                Total rupee value proposed vs. verified sealed revenue per buyer.
              </p>
            </div>

            {stats.buyers.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No proposals found yet. Create one in Proposal Builder to populate buyer totals.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Buyer</th>
                      <th className="py-3 px-4">Proposals</th>
                      <th className="py-3 px-4">Total Buyer Money</th>
                      <th className="py-3 pl-4 text-right">Sealed Money</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.buyers.map((buyer) => (
                      <tr key={buyer.clientName.toLowerCase()} className="hover:bg-slate-50/70">
                        <td className="py-3.5 pr-4">
                          <p className="font-semibold text-slate-900">{buyer.clientName}</p>
                          {buyer.clientEmail && (
                            <p className="text-xs text-slate-500">{buyer.clientEmail}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          {buyer.sealedCount}/{buyer.proposalCount} sealed
                          {buyer.tamperedCount > 0 && (
                            <span className="ml-2 inline-block text-xs font-semibold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                              {buyer.tamperedCount} tampered
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {formatINR(buyer.totalValue)}
                        </td>
                        <td className="py-3.5 pl-4 text-right font-bold text-emerald-700">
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
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600" />
                  All Proposals Created ({stats.totalProposalsCount} Overall)
                </h2>
                <p className="text-sm text-slate-600">
                  Complete audit trail of every proposal, buyer, SHA-256 status, INR value, and Deal Room.
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700">
                <span>Total: {stats.totalProposalsCount}</span>
                <span>•</span>
                <span className="text-emerald-700">Sealed: {stats.signedCount}</span>
                <span>•</span>
                <span className="text-amber-700">Open: {stats.openProposalsCount}</span>
                {stats.tamperedCount > 0 && (
                  <>
                    <span>•</span>
                    <span className="text-red-700">Tampered: {stats.tamperedCount}</span>
                  </>
                )}
              </div>
            </div>

            {stats.items.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No proposals created yet.</p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Proposal</th>
                      <th className="py-3 px-4">Buyer</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Value (INR)</th>
                      <th className="py-3 px-4 text-right">Deal Room</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {stats.items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={
                          item.isTampered
                            ? 'bg-red-50/70 hover:bg-red-50'
                            : 'hover:bg-slate-50/70'
                        }
                      >
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {item.signedAt && (
                            <p className="text-xs text-slate-500">
                              Signed {new Date(item.signedAt).toLocaleString('en-IN')}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          {item.clientName}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                              item.isTampered
                                ? 'bg-red-100 text-red-700 border border-red-200'
                                : item.isSigned
                                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-100 text-amber-700 border border-amber-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.isTampered
                                  ? 'bg-red-600'
                                  : item.isSigned
                                  ? 'bg-emerald-600'
                                  : 'bg-amber-500'
                              }`}
                            />
                            {item.statusLabel}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {formatINR(item.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {item.dealRoomId ? (
                            <Link
                              href={`/deal-room/${item.dealRoomId}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-white bg-indigo-50 hover:bg-indigo-600 px-3 py-1.5 rounded-lg transition"
                            >
                              Open
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-900 text-white text-sm font-semibold">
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
