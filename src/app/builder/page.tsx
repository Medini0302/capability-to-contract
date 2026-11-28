'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Check, FilePlus2, Loader2 } from 'lucide-react';

interface CapabilityBlock {
  id: string;
  block_type?: string | null;
  title: string;
  summary?: string | null;
  estimated_price?: number | string | null;
  [key: string]: unknown;
}

const USD_TO_INR = 93;

const toINR = (usd: number | string | null | undefined): number =>
  Math.round(Number(usd || 0) * USD_TO_INR);

export default function ProposalBuilderPage() {
  const router = useRouter();
  const [blocks, setBlocks] = useState<CapabilityBlock[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [title, setTitle] = useState('Q4 Cloud & Full-Stack Modernization Proposal');
  const [clientName, setClientName] = useState('Acme Corp');
  const [clientEmail, setClientEmail] = useState('procurement@acme.example.com');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadBlocks() {
      const { data, error } = await supabase.from('capability_blocks').select('*');
      if (!error && data) {
        setBlocks(data as CapabilityBlock[]);
      }
    }
    loadBlocks();
  }, []);

  const toggleBlock = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedBlocks = blocks.filter((b) => selectedIds.includes(b.id));
  const totalAmount = selectedBlocks.reduce((sum, b) => sum + toINR(b.estimated_price), 0);

  const handleCreateDealRoom = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedBlocks.length === 0) {
      alert('Please select at least one capability block.');
      return;
    }
    setLoading(true);

    const selectedBlocksInINR = selectedBlocks.map((b) => ({
      ...b,
      estimated_price: toINR(b.estimated_price),
    }));

    const contractText = `MASTER SERVICES AGREEMENT & PROPOSAL
Agency: ApexCloud Consulting
Client: ${clientName} (${clientEmail})
Proposal: ${title}
Total Value: ₹${totalAmount.toLocaleString('en-IN')}

INCLUDED SCOPE & CAPABILITIES:
${selectedBlocksInINR
  .map(
    (b, i) =>
      `${i + 1}. [${(b.block_type || 'CAPABILITY').toUpperCase()}] ${b.title} - ₹${Number(
        b.estimated_price || 0
      ).toLocaleString('en-IN')}\n   ${b.summary || ''}`
  )
  .join('\n\n')}

TERMS: Payment net 30 days. Contract integrity verified via SHA-256 cryptographic hash.`;

    const { data: proposal, error: propError } = await supabase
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
      .select()
      .single();

    if (propError || !proposal) {
      alert('Error creating proposal: ' + propError?.message);
      setLoading(false);
      return;
    }

    const accessCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const { data: room, error: roomError } = await supabase
      .from('deal_rooms')
      .insert({
        proposal_id: proposal.id,
        access_code: accessCode,
      })
      .select()
      .single();

    if (roomError || !room) {
      alert('Error creating deal room: ' + roomError?.message);
      setLoading(false);
      return;
    }

    router.push(`/deal-room/${room.id}`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reusable Proposal Builder</h1>
        <p className="text-slate-600 text-sm">
          Select verified capability blocks to assemble a proposal and launch a shared Digital Deal Room.
        </p>
      </div>

      <form onSubmit={handleCreateDealRoom} className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Proposal Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Client Company</label>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Buyer Email</label>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              required
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <h2 className="font-semibold mb-3">
            Select Capability Blocks ({selectedIds.length} selected)
          </h2>
          <div className="grid md:grid-cols-2 gap-3">
            {blocks.map((block) => {
              const isSelected = selectedIds.includes(block.id);
              const priceInINR = toINR(block.estimated_price);
              return (
                <div
                  key={block.id}
                  onClick={() => toggleBlock(block.id)}
                  className={`cursor-pointer p-4 rounded-xl border transition ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                        {(block.block_type || 'capability').replace(/_/g, ' ')}
                      </span>
                      <h3 className="font-semibold">{block.title}</h3>
                    </div>
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center border ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-300'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{block.summary}</p>
                  {priceInINR > 0 && (
                    <p className="text-sm font-bold text-indigo-700 mt-2">
                      ₹{priceInINR.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-slate-900 text-white p-5 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Estimated Contract Total</p>
            <p className="text-2xl font-bold">₹{totalAmount.toLocaleString('en-IN')}</p>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 px-6 py-3 rounded-xl font-semibold transition disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FilePlus2 className="w-4 h-4" />
            )}
            Generate Digital Deal Room
          </button>
        </div>
      </form>
    </div>
  );
}