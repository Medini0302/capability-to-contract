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
      const isSigned =
        Boolean(matchedRoom?.otp_verified) ||
        norm.status.toLowerCase() === 'signed';

      return {
        id: norm.id,
        title: norm.title,
        clientName: norm.clientName,
        clientEmail: norm.clientEmail,
        amount: norm.amount,
        isSigned,
        statusLabel: isSigned ? 'Signed & Sealed' : norm.status,
        dealRoomId: matchedRoom?.id ?? null,
        signedAt: matchedRoom?.signed_at ?? null,
        createdAt: norm.createdAt,
      };
    });

    const totalPipeline = items.reduce((sum, i) => sum + i.amount, 0);
    const signedValue = items
      .filter((i) => i.isSigned)
      .reduce((sum, i) => sum + i.amount, 0);
    const pendingValue = Math.max(0, totalPipeline - signedValue);

    const buyerMap = new Map<string, BuyerSummary>();
    for (const item of items) {
      const key = item.clientName.toLowerCase();
      const existing = buyerMap.get(key) ?? {
        clientName: item.clientName,
        clientEmail: item.clientEmail,
        proposalCount: 0,
        sealedCount: 0,
        totalValue: 0,
        sealedValue: 0,
      };
      existing.proposalCount += 1;
      existing.totalValue += item.amount;
      if (item.isSigned) {
        existing.sealedCount += 1;
        existing.sealedValue += item.amount;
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
    const openProposalsCount = Math.max(0, totalProposalsCount - signedCount);

    return {
      totalPipeline,
      signedValue,
      pendingValue,
      totalProposalsCount,
      openProposalsCount,
      signedCount,
      buyers,
      items,
    };
  }, [rooms, proposals]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-bold text-lg text-indigo-600">
            DealBridge B2B
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <Link href="/" className="text-slate-600 hover:text-slate-900">
              Capability Passport
            </Link>
            <Link href="/builder" className="text-slate-600 hover:text-slate-900">
              Proposal Builder
            </Link>
            <Link href="/dashboard" className="font-semibold text-indigo-600">
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Deal Flow &amp; Buyer Money Overview
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Overall proposal counts, sealed vs. pending status, and total buyer money in INR.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
            <Link
              href="/builder"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
            >
              + New Proposal
            </Link>
          </div>
        </div>

        {loading && (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-sm text-slate-600">
            Loading dashboard data...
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
            {/* Top KPI Cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>TOTAL PIPELINE VALUE</span>
                  <IndianRupee className="w-4 h-4 text-indigo-600" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {formatINR(stats.totalPipeline)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Across {stats.totalProposalsCount}{' '}
                  {stats.totalProposalsCount === 1 ? 'proposal' : 'proposals'}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                  <span>SIGNED &amp; SEALED MONEY</span>
                  <FileCheck2 className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-bold text-emerald-700 mt-2">
                  {formatINR(stats.signedValue)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.signedCount} sealed {stats.signedCount === 1 ? 'deal' : 'deals'}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
                  <span>PENDING BUYER SIGN-OFF</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-2xl font-bold text-amber-700 mt-2">
                  {formatINR(stats.pendingValue)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.openProposalsCount} open{' '}
                  {stats.openProposalsCount === 1 ? 'proposal' : 'proposals'}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-700">
                  <span>OVERALL PROPOSALS DONE</span>
                  <FileStack className="w-4 h-4 text-indigo-600" />
                </div>
                <p className="text-2xl font-bold text-indigo-700 mt-2">
                  {stats.totalProposalsCount}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats.buyers.length} {stats.buyers.length === 1 ? 'buyer' : 'buyers'} total
                </p>
              </div>
            </section>

            {/* Buyer Overall Money Breakdown */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Buyer Overall Money Breakdown
                </h2>
                <p className="text-sm text-slate-600">
                  Total rupee value proposed vs. sealed per buyer.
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
                        <tr key={buyer.clientName.toLowerCase()}>
                          <td className="py-3.5 pr-4">
                            <p className="font-semibold text-slate-900">{buyer.clientName}</p>
                            {buyer.clientEmail && (
                              <p className="text-xs text-slate-500">{buyer.clientEmail}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {buyer.sealedCount}/{buyer.proposalCount} sealed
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
                    Complete table of every proposal created, its buyer, status, INR value, and Deal Room link.
                  </p>
                </div>
                <div className="inline-flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700">
                  <span>Total: {stats.totalProposalsCount}</span>
                  <span>•</span>
                  <span className="text-emerald-700">Sealed: {stats.signedCount}</span>
                  <span>•</span>
                  <span className="text-amber-700">Open: {stats.openProposalsCount}</span>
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
                        <tr key={item.id} className="hover:bg-slate-50/60">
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
                          <td className="py-3.5 px-4 text-slate-700">{item.clientName}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                item.isSigned
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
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
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg"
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
                        <td className="py-3 px-4" colSpan={4}>
                          Overall Proposals Done: {stats.totalProposalsCount}
                        </td>
                        <td className="py-3 px-4" colSpan={2}>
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
      </main>
    </div>
  );
}