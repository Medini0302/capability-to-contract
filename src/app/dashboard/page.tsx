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
} from 'lucide-react';

interface ProposalRow {
  id: string;
  title?: string | null;
  client_name?: string | null;
  client_email?: string | null;
  total_amount?: number | string | null;
  status?: string | null;
  created_at?: string | null;
}

interface DealRoomRow {
  id: string;
  proposal_id?: string | null;
  access_code?: string | null;
  otp_verified?: boolean | null;
  signed_at?: string | null;
  proposals?: ProposalRow | ProposalRow[] | null;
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
}

function formatINR(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safeAmount.toLocaleString('en-IN')}`;
}

function parseAmount(raw: number | string | null | undefined): number {
  const numeric = typeof raw === 'number' ? raw : Number(raw ?? 0);
  return Number.isFinite(numeric) ? numeric : 0;
}

export default function DashboardPage() {
  const [rooms, setRooms] = useState<DealRoomRow[]>([]);
  const [standaloneProposals, setStandaloneProposals] = useState<ProposalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardRecords = useCallback(async () => {
    const [{ data: roomData, error: roomErr }, { data: propData, error: propErr }] =
      await Promise.all([
        supabase
          .from('deal_rooms')
          .select(
            'id, proposal_id, access_code, otp_verified, signed_at, proposals(id, title, client_name, client_email, total_amount, status, created_at)'
          ),
        supabase
          .from('proposals')
          .select('id, title, client_name, client_email, total_amount, status, created_at'),
      ]);

    if (roomErr || propErr) {
      return {
        rooms: [] as DealRoomRow[],
        proposals: [] as ProposalRow[],
        errorMessage: roomErr?.message || propErr?.message || 'Failed to load dashboard data.',
      };
    }

    return {
      rooms: Array.isArray(roomData) ? (roomData as DealRoomRow[]) : [],
      proposals: Array.isArray(propData) ? (propData as ProposalRow[]) : [],
      errorMessage: null as string | null,
    };
  }, []);

  const handleManualRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchDashboardRecords();
    if (result.errorMessage) {
      setError(result.errorMessage);
    } else {
      setRooms(result.rooms);
      setStandaloneProposals(result.proposals);
    }
    setLoading(false);
  }, [fetchDashboardRecords]);

  useEffect(() => {
    let active = true;

    async function initLoad() {
      const result = await fetchDashboardRecords();
      if (!active) return;
      if (result.errorMessage) {
        setError(result.errorMessage);
      } else {
        setRooms(result.rooms);
        setStandaloneProposals(result.proposals);
      }
      setLoading(false);
    }

    void initLoad();

    return () => {
      active = false;
    };
  }, [fetchDashboardRecords]);

  const stats = useMemo(() => {
    const roomByProposalId = new Map<string, DealRoomRow>();
    for (const room of rooms) {
      if (room.proposal_id) {
        roomByProposalId.set(room.proposal_id, room);
      }
    }

    const proposalsList: ProposalSummaryItem[] = [];

    for (const p of standaloneProposals) {
      const matchedRoom = roomByProposalId.get(p.id);
      const amount = parseAmount(p.total_amount);
      const isSigned =
        Boolean(matchedRoom?.otp_verified) ||
        (p.status ?? '').toLowerCase() === 'signed';

      proposalsList.push({
        id: p.id,
        title: p.title || 'Untitled Proposal',
        clientName: p.client_name || 'Unknown Buyer',
        clientEmail: p.client_email || '',
        amount,
        isSigned,
        statusLabel: isSigned ? 'Signed & Sealed' : p.status || 'Sent',
        dealRoomId: matchedRoom?.id ?? null,
        signedAt: matchedRoom?.signed_at ?? null,
      });
    }

    for (const room of rooms) {
      const prop = Array.isArray(room.proposals) ? room.proposals[0] : room.proposals;
      if (prop && !proposalsList.some((item) => item.id === prop.id)) {
        const amount = parseAmount(prop.total_amount);
        const isSigned =
          Boolean(room.otp_verified) || (prop.status ?? '').toLowerCase() === 'signed';

        proposalsList.push({
          id: prop.id,
          title: prop.title || 'Untitled Proposal',
          clientName: prop.client_name || 'Unknown Buyer',
          clientEmail: prop.client_email || '',
          amount,
          isSigned,
          statusLabel: isSigned ? 'Signed & Sealed' : prop.status || 'Sent',
          dealRoomId: room.id,
          signedAt: room.signed_at ?? null,
        });
      }
    }

    const totalPipeline = proposalsList.reduce((sum, item) => sum + item.amount, 0);
    const signedValue = proposalsList
      .filter((item) => item.isSigned)
      .reduce((sum, item) => sum + item.amount, 0);
    const pendingValue = Math.max(0, totalPipeline - signedValue);

    const buyerMap = new Map<string, BuyerSummary>();
    for (const item of proposalsList) {
      const key = item.clientName.trim().toLowerCase();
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

    return {
      totalPipeline,
      signedValue,
      pendingValue,
      proposalCount: proposalsList.length,
      signedCount: proposalsList.filter((i) => i.isSigned).length,
      buyers,
      proposalsList,
    };
  }, [rooms, standaloneProposals]);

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
              Live rollup of proposals, sealed deal rooms, and total buyer commitment in INR.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void handleManualRefresh()}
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
            Loading overall deal and buyer metrics...
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-700">
            {error}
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
                  Across {stats.proposalCount}{' '}
                  {stats.proposalCount === 1 ? 'proposal' : 'proposals'}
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
                  {stats.signedCount} OTP &amp; SHA-256 verified{' '}
                  {stats.signedCount === 1 ? 'deal' : 'deals'}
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
                  Awaiting OTP verification
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>ACTIVE BUYERS</span>
                  <Users className="w-4 h-4 text-indigo-600" />
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {stats.buyers.length}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Unique client organizations
                </p>
              </div>
            </section>

            {/* Buyer Overall Money Table */}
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
                  No proposals yet. Create one in the Proposal Builder to see buyer totals here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-3 pr-4">Buyer</th>
                        <th className="py-3 px-4">Deals</th>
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

            {/* All Proposals & Deal Rooms */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  All Proposals &amp; Deal Rooms
                </h2>
                <p className="text-sm text-slate-600">
                  Jump straight into any Deal Room to inspect its SHA-256 status or run tamper verification.
                </p>
              </div>

              {stats.proposalsList.length === 0 ? (
                <p className="text-sm text-slate-500 py-4">No deal rooms created yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {stats.proposalsList.map((item) => (
                    <div
                      key={item.id}
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              item.isSigned
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Buyer:{' '}
                          <span className="font-medium text-slate-700">
                            {item.clientName}
                          </span>
                          {item.signedAt
                            ? ` • Signed ${new Date(item.signedAt).toLocaleString('en-IN')}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <p className="text-base font-bold text-slate-900">
                          {formatINR(item.amount)}
                        </p>
                        {item.dealRoomId && (
                          <Link
                            href={`/deal-room/${item.dealRoomId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-2 rounded-lg"
                          >
                            Open Deal Room
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}