'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import {
  Check,
  FilePlus2,
  Loader2,
  Layers,
  Building2,
  Mail,
  FileText,
  ShieldCheck,
} from 'lucide-react';

interface CapabilityBlock {
  id: string;
  block_type?: string | null;
  title: string;
  summary?: string | null;
  estimated_price?: number | string | null;
}

interface ProposalRecord {
  id: string;
}

interface DealRoomRecord {
  id: string;
}

const USD_TO_INR = 93;

function toINR(usd: number | string | null | undefined): number {
  const numericValue = typeof usd === 'number' ? usd : Number(usd ?? 0);
  if (Number.isNaN(numericValue)) return 0;
  return Math.round(numericValue * USD_TO_INR);
}

function generateAccessCode(): string {
  const randomBytes = new Uint8Array(4);
  crypto.getRandomValues(randomBytes);
  return Array.from(randomBytes, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .substring(0, 6)
    .toUpperCase();
}

export default function ProposalBuilderPage() {
  const router = useRouter();
  const [blocks, setBlocks] = useState<CapabilityBlock[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [title, setTitle] = useState('Q4 Cloud & Full-Stack Modernization Proposal');
  const [clientName, setClientName] = useState('Acme Corp');
  const [clientEmail, setClientEmail] = useState('procurement@acme.example.com');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadBlocks() {
      const { data, error } = await supabase.from('capability_blocks').select('*');
      if (!active) return;
      if (!error && Array.isArray(data)) {
        setBlocks(data as CapabilityBlock[]);
      }
      setLoadingBlocks(false);
    }

    void loadBlocks();

    return () => {
      active = false;
    };
  }, []);

  const toggleBlock = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === blocks.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(blocks.map((b) => b.id));
    }
  };

  const selectedBlocks = blocks.filter((b) => selectedIds.includes(b.id));
  const totalAmount = selectedBlocks.reduce((sum, b) => sum + toINR(b.estimated_price), 0);

  const handleCreateDealRoom = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedBlocks.length === 0) {
      window.alert('Please select at least one capability block.');
      return;
    }

    setLoading(true);

    const selectedBlocksInINR = selectedBlocks.map((b) => ({
      ...b,
      estimated_price: toINR(b.estimated_price),
    }));

    const scopeLines = selectedBlocksInINR
      .map((b, i) => {
        const blockLabel = (b.block_type || 'CAPABILITY').toUpperCase();
        const formattedPrice = Number(b.estimated_price || 0).toLocaleString('en-IN');
        const summaryText = b.summary || '';
        return `${i + 1}. [${blockLabel}] ${b.title} - ₹${formattedPrice}\n   ${summaryText}`;
      })
      .join('\n\n');

    const contractText = `MASTER SERVICES AGREEMENT & PROPOSAL
Agency: ApexCloud Consulting
Client: ${clientName} (${clientEmail})
Proposal: ${title}
Total Value: ₹${totalAmount.toLocaleString('en-IN')}

INCLUDED SCOPE & CAPABILITIES:
${scopeLines}

TERMS: Payment net 30 days. Contract integrity verified via SHA-256 cryptographic hash.`;

    const { data: proposalData, error: propError } = await supabase
      .from('proposals')
      .insert({
        agency_id: '11111111-1111-1111-1111-111111111111',
        title,
        client_name: clientName,
        client_email: clientEmail,
        selected_blocks: selectedBlocksInINR,
        total_amount: totalAmount,
        contract_text: contractText,
        status: 'sent',
      })
      .select('id')
      .single();

    const proposal = proposalData as ProposalRecord | null;

    if (propError || !proposal) {
      window.alert(`Error creating proposal: ${propError?.message ?? 'Unknown error'}`);
      setLoading(false);
      return;
    }

    const accessCode = generateAccessCode();
    const { data: roomData, error: roomError } = await supabase
      .from('deal_rooms')
      .insert({
        proposal_id: proposal.id,
        access_code: accessCode,
      })
      .select('id')
      .single();

    const room = roomData as DealRoomRecord | null;

    if (roomError || !room) {
      window.alert(`Error creating deal room: ${roomError?.message ?? 'Unknown error'}`);
      setLoading(false);
      return;
    }

    router.push(`/deal-room/${room.id}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-7">
      {/* Dark Gradient Hero Header */}
      <section className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 md:p-7 shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-indigo-200 mb-3">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-400" />
            </span>
            Modular Scope Assembly • Live INR Pricing
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Reusable Proposal Builder
          </h1>
          <p className="text-sm text-slate-300 mt-1.5">
            Select verified capability blocks to generate an OTP-gated, SHA-256 sealed Digital Deal Room.
          </p>
        </div>

        <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-right">
          <p className="text-[11px] uppercase tracking-wider text-slate-300">Live Estimate</p>
          <p className="text-2xl font-extrabold tracking-tight text-white">
            ₹{totalAmount.toLocaleString('en-IN')}
          </p>
        </div>
      </section>

      <form onSubmit={handleCreateDealRoom} className="space-y-6">
        {/* 1. Buyer & Proposal Metadata */}
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="w-4 h-4 text-indigo-600" />
            1. Client &amp; Deal Details
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Proposal Title
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                Client Company
              </label>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 mb-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                Buyer Email
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                required
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
          </div>
        </section>

        {/* 2. Modular Capability Blocks */}
        <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                2. Select Capability Blocks ({selectedIds.length} selected)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any verified block to include it in the master services agreement.
              </p>
            </div>

            {blocks.length > 0 && (
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                {selectedIds.length === blocks.length ? 'Clear Selection' : 'Select All Blocks'}
              </button>
            )}
          </div>

          {loadingBlocks ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Loading verified capability blocks...
            </div>
          ) : blocks.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No capability blocks found in Supabase.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {blocks.map((block) => {
                const isSelected = selectedIds.includes(block.id);
                const priceInINR = toINR(block.estimated_price);
                return (
                  <div
                    key={block.id}
                    onClick={() => toggleBlock(block.id)}
                    className={`cursor-pointer p-5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-indigo-300 hover:shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-100/80 text-indigo-700">
                            {(block.block_type || 'capability').replace(/_/g, ' ')}
                          </span>
                          <h3 className="font-bold text-slate-900">{block.title}</h3>
                        </div>

                        <div
                          className={`w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition ${
                            isSelected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <Check className="w-4 h-4" />}
                        </div>
                      </div>

                      {block.summary && (
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                          {block.summary}
                        </p>
                      )}
                    </div>

                    {priceInINR > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-500">
                          Fixed Scope Price
                        </span>
                        <span className="text-sm font-extrabold text-indigo-700">
                          ₹{priceInINR.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 3. Contract Launch Footer Bar */}
        <section className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-2xl shadow-lg border border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Estimated Contract Total ({selectedIds.length}{' '}
              {selectedIds.length === 1 ? 'block' : 'blocks'})
            </p>
            <p className="text-3xl font-extrabold tracking-tight">
              ₹{totalAmount.toLocaleString('en-IN')}
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white px-6 py-3.5 rounded-xl text-sm font-semibold transition shadow-md disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FilePlus2 className="w-4 h-4" />
            )}
            {loading ? 'Generating Deal Room...' : 'Generate Digital Deal Room'}
          </button>
        </section>
      </form>
    </div>
  );
}
