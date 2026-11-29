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
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="pb-2 border-b border-[#E6DDD5]">
        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#F5E5E0] text-[#7A3E30] text-xs font-semibold mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#C87D6B]" />
          Modular Scope Builder
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#241C18]">
          Reusable Proposal Builder
        </h1>
        <p className="text-sm text-[#6E5E56] mt-1">
          Select verified capability blocks to assemble a proposal and launch a shared Digital Deal Room.
        </p>
      </div>

      <form onSubmit={handleCreateDealRoom} className="space-y-6">
        <div className="bg-white p-6 rounded-xl border border-[#E6DDD5] grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C4D46] mb-1.5">
              Proposal Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full border border-[#D8CEC5] bg-[#FAF7F4] focus:bg-white rounded-lg px-3 py-2 text-sm text-[#241C18] focus:outline-none focus:border-[#C87D6B] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4D46] mb-1.5">
              Client Company
            </label>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              className="w-full border border-[#D8CEC5] bg-[#FAF7F4] focus:bg-white rounded-lg px-3 py-2 text-sm text-[#241C18] focus:outline-none focus:border-[#C87D6B] transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4D46] mb-1.5">
              Buyer Email
            </label>
            <input
              type="email"
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
              required
              className="w-full border border-[#D8CEC5] bg-[#FAF7F4] focus:bg-white rounded-lg px-3 py-2 text-sm text-[#241C18] focus:outline-none focus:border-[#C87D6B] transition-colors"
            />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-bold text-[#241C18]">
            Select Capability Blocks ({selectedIds.length} selected)
          </h2>
          <div className="grid md:grid-cols-2 gap-3.5">
            {blocks.map((block) => {
              const isSelected = selectedIds.includes(block.id);
              const priceInINR = toINR(block.estimated_price);
              return (
                <div
                  key={block.id}
                  onClick={() => toggleBlock(block.id)}
                  className={`cursor-pointer p-4 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-[#C87D6B] bg-[#F5E5E0]/55 ring-1 ring-[#C87D6B]'
                      : 'border-[#E6DDD5] bg-white hover:border-[#C87D6B]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A3E30]">
                        {(block.block_type || 'capability').replace(/_/g, ' ')}
                      </span>
                      <h3 className="font-bold text-[#241C18] mt-0.5">{block.title}</h3>
                    </div>
                    <div
                      className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-[#241C18] border-[#241C18] text-white'
                          : 'border-[#C9B9AF] bg-white'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </div>
                  <p className="text-xs text-[#6E5E56] mt-1.5 leading-relaxed">
                    {block.summary}
                  </p>
                  {priceInINR > 0 && (
                    <p className="text-sm font-bold text-[#241C18] mt-2.5 tabular-nums">
                      ₹{priceInINR.toLocaleString('en-IN')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#241C18] text-[#F7F4F0] p-5 rounded-xl border border-[#3A2D26] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#C7B7AF]">Estimated Contract Total</p>
            <p className="text-2xl font-bold tabular-nums mt-0.5">
              ₹{totalAmount.toLocaleString('en-IN')}
            </p>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 bg-[#C87D6B] hover:bg-[#D58C7A] text-[#241C18] px-6 py-3 rounded-lg text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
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

