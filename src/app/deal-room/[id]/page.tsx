'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

interface Proposal {
  id?: string;
  title: string;
  client_name: string;
  total_amount: number;
  status: string;
}

interface DealRoom {
  id: string;
  proposal_id?: string;
  access_code?: string;
  otp_verified: boolean;
  signed_at: string | null;
  proposals: Proposal | Proposal[] | null;
}

async function computeSha256(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function DealRoomContent() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [dealRoom, setDealRoom] = useState<DealRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // OTP & Sealing state
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [sealing, setSealing] = useState(false);

  // SHA-256 & Tamper Detection state
  const [contractText, setContractText] = useState('');
  const [sealedHash, setSealedHash] = useState<string | null>(null);
  const [recomputedHash, setRecomputedHash] = useState<string | null>(null);
  const [tamperStatus, setTamperStatus] = useState<'idle' | 'valid' | 'tampered'>('idle');

  useEffect(() => {
    async function loadDealRoom() {
      if (!id) return;
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('deal_rooms')
        .select('id, proposal_id, access_code, otp_verified, signed_at, proposals(id, title, client_name, total_amount, status)')
        .eq('id', id)
        .single();

      if (fetchError || !data) {
        setError(fetchError?.message || 'Deal Room not found.');
        setLoading(false);
        return;
      }

      const room = data as DealRoom;
      setDealRoom(room);

      const proposal = Array.isArray(room.proposals) ? room.proposals[0] : room.proposals;
      const canonicalPayload = [
        `DEAL_ROOM_ID: ${room.id}`,
        `PROPOSAL: ${proposal?.title ?? 'Untitled Proposal'}`,
        `CLIENT: ${proposal?.client_name ?? 'Client'}`,
        `TOTAL_AMOUNT: ₹${Number(proposal?.total_amount ?? 0).toLocaleString('en-IN')}`,
        `ACCESS_CODE: ${room.access_code ?? 'N/A'}`,
      ].join('\n');

      setContractText(canonicalPayload);

      if (room.otp_verified) {
        const hash = await computeSha256(canonicalPayload);
        setSealedHash(hash);
      }

      setLoading(false);
    }

    loadDealRoom();
  }, [id]);

  const proposal = dealRoom
    ? Array.isArray(dealRoom.proposals)
      ? dealRoom.proposals[0]
      : dealRoom.proposals
    : null;

  function handleSendOtp() {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpError(null);
  }

  async function handleVerifyAndSeal() {
    if (!dealRoom) return;
    if (!generatedOtp || otpInput.trim() !== generatedOtp) {
      setOtpError('Invalid 6-digit OTP. Please enter the code shown above.');
      return;
    }

    setSealing(true);
    setOtpError(null);

    const signedAt = new Date().toISOString();
    const hash = await computeSha256(contractText);

    const { error: updateRoomError } = await supabase
      .from('deal_rooms')
      .update({ otp_verified: true, signed_at: signedAt })
      .eq('id', dealRoom.id);

    if (updateRoomError) {
      setOtpError(`Failed to save signature: ${updateRoomError.message}`);
      setSealing(false);
      return;
    }

    if (proposal?.id || dealRoom.proposal_id) {
      await supabase
        .from('proposals')
        .update({ status: 'Signed' })
        .eq('id', proposal?.id ?? dealRoom.proposal_id);
    }

    setDealRoom({
      ...dealRoom,
      otp_verified: true,
      signed_at: signedAt,
      proposals: proposal ? { ...proposal, status: 'Signed' } : dealRoom.proposals,
    });
    setSealedHash(hash);
    setTamperStatus('idle');
    setRecomputedHash(null);
    setSealing(false);
  }

  async function handleVerifyIntegrity() {
    if (!sealedHash) return;
    const currentHash = await computeSha256(contractText);
    setRecomputedHash(currentHash);
    setTamperStatus(currentHash === sealedHash ? 'valid' : 'tampered');
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600">
        Loading Digital Deal Room...
      </div>
    );
  }

  if (error || !dealRoom) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Deal Room Unavailable</h1>
        <p className="text-slate-600 mb-6">{error ?? 'Could not load this deal room.'}</p>
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
        >
          Back to Capability Passport
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="font-bold text-lg text-indigo-600">
            DealBridge B2B
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-600 hover:text-slate-900">
              Capability Passport
            </Link>
            <Link href="/builder" className="text-slate-600 hover:text-slate-900">
              Proposal Builder
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {/* Proposal Summary Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 mb-2">
                Digital Deal Room
              </span>
              <h1 className="text-2xl font-bold text-slate-900">
                {proposal?.title ?? 'B2B Service Proposal'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Client: <span className="font-medium text-slate-900">{proposal?.client_name ?? 'N/A'}</span>
                {dealRoom.access_code ? ` • Access Code: ${dealRoom.access_code}` : ''}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-slate-500">Contract Value</p>
              <p className="text-3xl font-bold text-slate-900">
                ₹{Number(proposal?.total_amount ?? 0).toLocaleString('en-IN')}
              </p>
              <span
                className={`inline-block mt-2 text-xs font-semibold px-3 py-1 rounded-full ${
                  dealRoom.otp_verified
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {dealRoom.otp_verified ? 'OTP Verified & Sealed' : 'Awaiting Buyer Signature'}
              </span>
            </div>
          </div>
        </section>

        {/* OTP Verification & SHA-256 Sealing */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            1. Buyer OTP Verification &amp; Cryptographic Seal
          </h2>

          {!dealRoom.otp_verified ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleSendOtp}
                className="px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Send Simulated OTP to Buyer
              </button>

              {generatedOtp && (
                <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 text-sm text-indigo-900">
                  Simulated Buyer OTP Code:{' '}
                  <span className="font-mono font-bold text-lg tracking-widest ml-1">
                    {generatedOtp}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono w-48 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  disabled={sealing}
                  onClick={handleVerifyAndSeal}
                  className="px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {sealing ? 'Sealing...' : 'Verify OTP & Seal with SHA-256'}
                </button>
              </div>

              {otpError && <p className="text-sm text-red-600 font-medium">{otpError}</p>}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <p className="text-sm font-semibold text-emerald-800">
                Contract signed and sealed on{' '}
                {dealRoom.signed_at ? new Date(dealRoom.signed_at).toLocaleString('en-IN') : 'record'}.
              </p>
              {sealedHash && (
                <div>
                  <p className="text-xs font-semibold uppercase text-emerald-700">
                    Sealed SHA-256 Fingerprint
                  </p>
                  <p className="font-mono text-xs break-all bg-white p-2.5 rounded-lg border border-emerald-200 mt-1 text-slate-800">
                    {sealedHash}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Tamper Detection Simulator */}
        {dealRoom.otp_verified && sealedHash && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                2. Live Tamper Detection Verifier
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Edit any single character in the contract payload below and re-hash to verify
                cryptographic integrity.
              </p>
            </div>

            <textarea
              rows={6}
              value={contractText}
              onChange={(e) => {
                setContractText(e.target.value);
                setTamperStatus('idle');
              }}
              className="w-full p-3.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              type="button"
              onClick={handleVerifyIntegrity}
              className="px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Re-Hash &amp; Verify Integrity
            </button>

            {tamperStatus === 'valid' && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium">
                Integrity Verified — Recomputed SHA-256 matches the sealed fingerprint exactly.
              </div>
            )}

            {tamperStatus === 'tampered' && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-2">
                <p className="text-sm font-bold text-red-700">
                  TAMPER ALERT — Contract payload has been modified!
                </p>
                <p className="text-xs font-mono break-all text-red-800">
                  Recomputed Hash: {recomputedHash}
                </p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default function DealRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600">
          Loading Digital Deal Room...
        </div>
      }
    >
      <DealRoomContent />
    </Suspense>
  );
}