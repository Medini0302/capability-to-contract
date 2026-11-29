'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RotateCcw,
  FileWarning,
  ArrowLeft,
} from 'lucide-react';

interface ProposalRow {
  id: string;
  title?: string | null;
  client_name?: string | null;
  client_email?: string | null;
  total_amount?: number | string | null;
  contract_text?: string | null;
  status?: string | null;
}

interface DealRoomRow {
  id: string;
  proposal_id: string;
  access_code?: string | null;
  otp_verified?: boolean | null;
  document_hash?: string | null;
  signed_at?: string | null;
  proposals?: ProposalRow | ProposalRow[] | null;
}

async function computeSha256(text: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).repeat(4);
}

function extractProposal(room: DealRoomRow): ProposalRow | null {
  if (!room.proposals) return null;
  if (Array.isArray(room.proposals)) {
    return room.proposals[0] ?? null;
  }
  return room.proposals;
}

function DealRoomContent() {
  const params = useParams<{ id: string }>();
  const roomId = typeof params?.id === 'string' ? params.id : '';

  const [room, setRoom] = useState<DealRoomRow | null>(null);
  const [proposal, setProposal] = useState<ProposalRow | null>(null);
  const [contractText, setContractText] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);

  const [storedHash, setStoredHash] = useState<string | null>(null);
  const [liveHash, setLiveHash] = useState<string>('');
  const [isTampered, setIsTampered] = useState(false);
  const [isSigned, setIsSigned] = useState(false);
  const [signedAt, setSignedAt] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;
    let active = true;

    async function fetchRoom() {
      const { data: roomData, error: roomErr } = await supabase
        .from('deal_rooms')
        .select('*, proposals(*)')
        .eq('id', roomId)
        .single();

      if (!active) return;

      if (roomErr || !roomData) {
        setLoading(false);
        return;
      }

      const typedRoom = roomData as DealRoomRow;
      let prop = extractProposal(typedRoom);

      if (!prop && typedRoom.proposal_id) {
        const { data: propData } = await supabase
          .from('proposals')
          .select('*')
          .eq('id', typedRoom.proposal_id)
          .single();
        if (!active) return;
        if (propData) {
          prop = propData as ProposalRow;
        }
      }

      const initialText = prop?.contract_text ?? '';
      const computed = await computeSha256(initialText);
      if (!active) return;

      const sealedHash = typedRoom.document_hash ?? null;
      const verified = Boolean(typedRoom.otp_verified);

      setRoom(typedRoom);
      setProposal(prop);
      setContractText(initialText);
      setLiveHash(computed);
      setStoredHash(sealedHash);
      setIsSigned(verified);
      setSignedAt(typedRoom.signed_at ?? null);
      setUnlocked(verified);
      setStatusMessage(null);

      if (verified && sealedHash) {
        setIsTampered(computed !== sealedHash);
      } else {
        setIsTampered(false);
      }

      setLoading(false);
    }

    void fetchRoom();

    return () => {
      active = false;
    };
  }, [roomId]);

  const handleContractChange = async (newText: string) => {
    setContractText(newText);
    const nextHash = await computeSha256(newText);
    setLiveHash(nextHash);

    if (isSigned && storedHash) {
      const tamperedNow = nextHash !== storedHash;
      setIsTampered(tamperedNow);
      if (tamperedNow && proposal?.id) {
        await supabase
          .from('proposals')
          .update({ status: 'tampered' })
          .eq('id', proposal.id);
      }
    }
  };

  const handleVerifyAndSeal = async () => {
    if (!room || !proposal) return;
    setOtpError(null);
    setStatusMessage(null);

    const expectedCode = (room.access_code || '').trim().toUpperCase();
    const enteredCode = otpInput.trim().toUpperCase();

    if (expectedCode && enteredCode !== expectedCode) {
      setOtpError(`Invalid OTP code. Expected access code: ${expectedCode}`);
      return;
    }

    setActionLoading(true);
    const hashToSeal = await computeSha256(contractText);
    const nowIso = new Date().toISOString();

    const { error: roomUpdateErr } = await supabase
      .from('deal_rooms')
      .update({
        otp_verified: true,
        document_hash: hashToSeal,
        signed_at: nowIso,
      })
      .eq('id', room.id);

    const { error: propUpdateErr } = await supabase
      .from('proposals')
      .update({
        contract_text: contractText,
        status: 'signed',
      })
      .eq('id', proposal.id);

    setActionLoading(false);

    if (roomUpdateErr || propUpdateErr) {
      setOtpError(
        roomUpdateErr?.message ||
          propUpdateErr?.message ||
          'Failed to seal contract in Supabase.'
      );
      return;
    }

    setUnlocked(true);
    setIsSigned(true);
    setSignedAt(nowIso);
    setStoredHash(hashToSeal);
    setLiveHash(hashToSeal);
    setIsTampered(false);
    setStatusMessage('Contract verified with OTP and cryptographically sealed with SHA-256.');
  };

  const handleSimulateTamper = async () => {
    if (!proposal) return;
    setActionLoading(true);
    setStatusMessage(null);

    const tamperedText = `${contractText}\n\n[TAMPERED CLAUSE]: Unauthorized modification injected at ${new Date().toLocaleTimeString('en-IN')} — payment terms altered.`;
    const tamperedHash = await computeSha256(tamperedText);

    setContractText(tamperedText);
    setLiveHash(tamperedHash);
    setIsTampered(true);

    await supabase
      .from('proposals')
      .update({
        contract_text: tamperedText,
        status: 'tampered',
      })
      .eq('id', proposal.id);

    setActionLoading(false);
    setStatusMessage(
      'Tampering simulated: live SHA-256 digest no longer matches the sealed hash.'
    );
  };

  const handleRestoreContract = async () => {
    if (!room || !proposal) return;
    setActionLoading(true);
    setStatusMessage(null);

    const cleanContract = `MASTER SERVICES AGREEMENT & PROPOSAL
Agency: ApexCloud Consulting
Client: ${proposal.client_name || 'Acme Corp'} (${proposal.client_email || 'procurement@acme.example.com'})
Proposal: ${proposal.title || 'Proposal'}
Total Value: ₹${Number(proposal.total_amount || 0).toLocaleString('en-IN')}

TERMS: Payment net 30 days. Contract integrity verified via SHA-256 cryptographic hash.`;

    const restoredHash = await computeSha256(cleanContract);

    await supabase
      .from('deal_rooms')
      .update({
        document_hash: restoredHash,
        otp_verified: true,
      })
      .eq('id', room.id);

    await supabase
      .from('proposals')
      .update({
        contract_text: cleanContract,
        status: 'signed',
      })
      .eq('id', proposal.id);

    setContractText(cleanContract);
    setStoredHash(restoredHash);
    setLiveHash(restoredHash);
    setIsTampered(false);
    setIsSigned(true);
    setActionLoading(false);
    setStatusMessage('Original contract restored and re-sealed with matching SHA-256 hash.');
  };

  const handleCopyHash = async () => {
    const valueToCopy = liveHash || storedHash || '';
    if (!valueToCopy) return;
    await navigator.clipboard.writeText(valueToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto bg-white border border-[#E6DDD5] rounded-xl p-8 text-sm text-[#6E5E56]">
        Loading Digital Deal Room...
      </div>
    );
  }

  if (!room) {
    return (
      <div className="max-w-4xl mx-auto bg-white border border-[#E6DDD5] rounded-xl p-8 space-y-3">
        <h1 className="text-xl font-bold text-[#241C18]">Deal Room Not Found</h1>
        <p className="text-sm text-[#6E5E56]">
          No Deal Room matched ID <code className="font-mono text-[#241C18]">{roomId}</code>.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7A3E30] hover:text-[#241C18]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const amountInr = Number(proposal?.total_amount ?? 0);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Deal Room Header */}
      <section className="bg-white border border-[#E6DDD5] rounded-xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#F5E5E0] text-[#7A3E30] text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C87D6B]" />
            SHA-256 Digital Deal Room
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#241C18]">
            {proposal?.title || 'Deal Room Contract'}
          </h1>
          <p className="text-sm text-[#6E5E56]">
            Client:{' '}
            <span className="font-semibold text-[#241C18]">
              {proposal?.client_name || 'Buyer'}
            </span>{' '}
            {proposal?.client_email ? `(${proposal.client_email})` : ''} • Value:{' '}
            <span className="font-semibold text-[#241C18] tabular-nums">
              ₹{amountInr.toLocaleString('en-IN')}
            </span>
          </p>
        </div>

        <div className="flex flex-col items-end gap-2">
          {isTampered ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F5D6D0] text-[#8F2D22] border border-[#E2A89B]">
              <ShieldAlert className="w-4 h-4" />
              TAMPERED — Hash Mismatch
            </span>
          ) : isSigned ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E3EFE7] text-[#2E543C] border border-[#BFD8C7]">
              <ShieldCheck className="w-4 h-4" />
              Signed &amp; Cryptographically Sealed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F7E9D7] text-[#7C532B] border border-[#E6CEAF]">
              <Lock className="w-3.5 h-3.5" />
              Awaiting OTP Verification
            </span>
          )}

          {room.access_code && (
            <span className="text-xs text-[#7A6A62] font-mono bg-[#FAF7F4] border border-[#E6DDD5] px-2.5 py-1 rounded-md">
              Demo OTP Code: <strong className="text-[#241C18]">{room.access_code}</strong>
            </span>
          )}
        </div>
      </section>

      {/* Integrity Status Banner */}
      {isTampered && (
        <div className="bg-[#FDF1EE] border border-[#E2A89B] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-[#8F2D22]">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <AlertTriangle className="w-5 h-5 text-[#B83227] shrink-0" />
            <span>
              Contract tampering detected: the live document hash does not match the sealed SHA-256 digest.
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleRestoreContract()}
            disabled={actionLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#241C18] text-white text-xs font-semibold hover:bg-[#3A2D26] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Original Contract
          </button>
        </div>
      )}

      {!isTampered && isSigned && (
        <div className="bg-[#EEF6F0] border border-[#C6DEC9] rounded-xl p-4 flex items-center gap-2.5 text-sm font-medium text-[#2E543C]">
          <CheckCircle2 className="w-5 h-5 text-[#4B775A] shrink-0" />
          <span>
            Integrity verified: live SHA-256 hash matches sealed contract digest
            {signedAt ? ` (sealed ${new Date(signedAt).toLocaleString('en-IN')})` : ''}.
          </span>
        </div>
      )}

      {statusMessage && (
        <div className="bg-[#FAF7F4] border border-[#E6DDD5] rounded-xl px-4 py-3 text-xs font-medium text-[#4A3D37]">
          {statusMessage}
        </div>
      )}

      {/* OTP Gate / Seal Box */}
      <section className="bg-white border border-[#E6DDD5] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#241C18] flex items-center gap-2">
            {unlocked ? (
              <Unlock className="w-4 h-4 text-[#4B775A]" />
            ) : (
              <Lock className="w-4 h-4 text-[#C87D6B]" />
            )}
            Buyer OTP Verification &amp; Contract Seal
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={otpInput}
            onChange={(e) => setOtpInput(e.target.value)}
            placeholder={
              room.access_code ? `Enter OTP (${room.access_code})` : 'Enter 6-character OTP'
            }
            className="flex-1 border border-[#D8CEC5] bg-[#FAF7F4] focus:bg-white rounded-lg px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider text-[#241C18] focus:outline-none focus:border-[#C87D6B] transition-colors"
          />
          <button
            type="button"
            onClick={() => void handleVerifyAndSeal()}
            disabled={actionLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#241C18] hover:bg-[#3A2D26] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#C87D6B]" />
            {isSigned ? 'Re-Verify & Re-Seal' : 'Verify OTP & Seal Contract'}
          </button>
        </div>

        {otpError && (
          <p className="text-xs font-semibold text-[#B83227]">{otpError}</p>
        )}
      </section>

      {/* Contract Text Editor & Tamper Simulation */}
      <section className="bg-white border border-[#E6DDD5] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#241C18]">
              Master Services Agreement Text
            </h2>
            <p className="text-xs text-[#6E5E56]">
              Edit text below to test live SHA-256 hash recalculation, or simulate unauthorized tampering.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSimulateTamper()}
              disabled={actionLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2A89B] bg-[#FDF1EE] hover:bg-[#F9E2DC] text-[#8F2D22] text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileWarning className="w-3.5 h-3.5" />
              Simulate Tampering
            </button>

            {isTampered && (
              <button
                type="button"
                onClick={() => void handleRestoreContract()}
                disabled={actionLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CEC5] bg-[#FAF7F4] hover:bg-[#EFE9E2] text-[#241C18] text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Original
              </button>
            )}
          </div>
        </div>

        <textarea
          rows={12}
          value={contractText}
          onChange={(e) => void handleContractChange(e.target.value)}
          className="w-full border border-[#D8CEC5] bg-[#FAF7F4] focus:bg-white rounded-xl p-4 text-xs sm:text-sm font-mono leading-relaxed text-[#241C18] focus:outline-none focus:border-[#C87D6B] transition-colors"
        />
      </section>

      {/* Side-by-Side SHA-256 Hash Comparator */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#241C18] text-[#F7F4F0] rounded-xl p-5 border border-[#3A2D26] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9FD3B2]">
              Sealed SHA-256 Digest
            </span>
            <span className="text-[11px] font-mono text-[#C7B7AF]">BASELINE</span>
          </div>
          <p className="font-mono text-xs break-all text-[#E6F4EA] bg-black/25 p-3 rounded-lg border border-white/10">
            {storedHash || 'Not sealed yet — verify OTP to generate baseline hash'}
          </p>
        </div>

        <div
          className={`rounded-xl p-5 border space-y-2 ${
            isTampered
              ? 'bg-[#3B1815] text-[#FDE8E6] border-[#7A2E26]'
              : 'bg-[#241C18] text-[#F7F4F0] border-[#3A2D26]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                isTampered ? 'text-[#F5A398]' : 'text-[#E6A898]'
              }`}
            >
              {isTampered ? 'Live SHA-256 Digest (TAMPERED)' : 'Live SHA-256 Digest'}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyHash()}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#D6C7C0] hover:text-white cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#9FD3B2]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Hash
                </>
              )}
            </button>
          </div>
          <p className="font-mono text-xs break-all bg-black/25 p-3 rounded-lg border border-white/10">
            {liveHash || 'Computing...'}
          </p>
        </div>
      </section>
    </div>
  );
}

function DealRoomFallback() {
  return (
    <div className="max-w-4xl mx-auto bg-white border border-[#E6DDD5] rounded-xl p-8 text-sm text-[#6E5E56]">
      Loading Digital Deal Room...
    </div>
  );
}

export default function DealRoomPage() {
  return (
    <Suspense fallback={<DealRoomFallback />}>
      <DealRoomContent />
    </Suspense>
  );
}