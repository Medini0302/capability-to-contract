'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Fingerprint,
  RotateCcw,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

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
  const [originalPayload, setOriginalPayload] = useState('');
  const [contractText, setContractText] = useState('');
  const [sealedHash, setSealedHash] = useState<string | null>(null);
  const [recomputedHash, setRecomputedHash] = useState<string | null>(null);
  const [tamperStatus, setTamperStatus] = useState<'idle' | 'valid' | 'tampered'>('idle');
  const [syncingStatus, setSyncingStatus] = useState(false);

  useEffect(() => {
    async function loadDealRoom() {
      if (!id) return;
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('deal_rooms')
        .select(
          'id, proposal_id, access_code, otp_verified, signed_at, proposals(id, title, client_name, total_amount, status)'
        )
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

      setOriginalPayload(canonicalPayload);
      setContractText(canonicalPayload);

      if (room.otp_verified) {
        const hash = await computeSha256(canonicalPayload);
        setSealedHash(hash);
        setRecomputedHash(hash);
      }

      if (proposal?.status?.toLowerCase() === 'tampered') {
        setTamperStatus('tampered');
      } else if (room.otp_verified) {
        setTamperStatus('valid');
      }

      setLoading(false);
    }

    void loadDealRoom();
  }, [id]);

  const proposal = dealRoom
    ? Array.isArray(dealRoom.proposals)
      ? dealRoom.proposals[0]
      : dealRoom.proposals
    : null;

  const isTampered =
    tamperStatus === 'tampered' || proposal?.status?.toLowerCase() === 'tampered';

  async function syncProposalStatus(newStatus: 'Signed' | 'Tampered') {
    const targetProposalId = proposal?.id ?? dealRoom?.proposal_id;
    if (!targetProposalId || !dealRoom) return;

    setSyncingStatus(true);
    await supabase
      .from('proposals')
      .update({ status: newStatus })
      .eq('id', targetProposalId);

    setDealRoom({
      ...dealRoom,
      proposals: proposal ? { ...proposal, status: newStatus } : dealRoom.proposals,
    });
    setSyncingStatus(false);
  }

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
    setOriginalPayload(contractText);
    setSealedHash(hash);
    setTamperStatus('valid');
    setRecomputedHash(hash);
    setSealing(false);
  }

  async function handleVerifyIntegrity(payloadOverride?: string) {
    if (!sealedHash) return;
    const textToVerify = payloadOverride ?? contractText;
    const currentHash = await computeSha256(textToVerify);
    setRecomputedHash(currentHash);

    if (currentHash === sealedHash) {
      setTamperStatus('valid');
      await syncProposalStatus('Signed');
    } else {
      setTamperStatus('tampered');
      await syncProposalStatus('Tampered');
    }
  }

  async function handleSimulateTamper() {
    if (!sealedHash) return;
    const tamperedText = contractText.includes('[TAMPERED]')
      ? `${contractText} `
      : `${contractText}\n[TAMPERED]: Unauthorized +₹1,00,000 clause injected`;
    setContractText(tamperedText);
    await handleVerifyIntegrity(tamperedText);
  }

  async function handleRestoreOriginal() {
    if (!sealedHash) return;
    setContractText(originalPayload);
    await handleVerifyIntegrity(originalPayload);
  }

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-600 shadow-sm">
        Loading Digital Deal Room...
      </div>
    );
  }

  if (error || !dealRoom) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Deal Room Unavailable</h1>
        <p className="text-slate-600">{error ?? 'Could not load this deal room.'}</p>
        <Link
          href="/dashboard"
          className="inline-block px-4 py-2 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Dark Gradient Proposal Summary Hero */}
      <section className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 md:p-7 shadow-lg border border-slate-800">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 mb-3">
              <Lock className="w-3.5 h-3.5" />
              Secure Digital Deal Room
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {proposal?.title ?? 'B2B Service Proposal'}
            </h1>
            <p className="text-sm text-slate-300 mt-1.5">
              Buyer:{' '}
              <span className="font-semibold text-white">
                {proposal?.client_name ?? 'N/A'}
              </span>
              {dealRoom.access_code ? ` • Access Code: ${dealRoom.access_code}` : ''}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs uppercase tracking-wider text-slate-400">Contract Value</p>
            <p className="text-3xl font-extrabold tracking-tight mt-0.5">
              ₹{Number(proposal?.total_amount ?? 0).toLocaleString('en-IN')}
            </p>
            <span
              className={`inline-flex items-center gap-1.5 mt-2.5 text-xs font-semibold px-3 py-1 rounded-full ${
                isTampered
                  ? 'bg-red-500/20 text-red-200 border border-red-400/40'
                  : dealRoom.otp_verified
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                  : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
              }`}
            >
              {isTampered ? (
                <ShieldAlert className="w-3.5 h-3.5" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              {isTampered
                ? 'Tampered — Hash Mismatch'
                : dealRoom.otp_verified
                ? 'OTP Verified & Sealed'
                : 'Awaiting Buyer Signature'}
            </span>
          </div>
        </div>
      </section>

      {/* 1. OTP Verification & SHA-256 Sealing */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Fingerprint className="w-5 h-5 text-indigo-600" />
          1. Buyer OTP Verification &amp; Cryptographic Seal
        </h2>

        {!dealRoom.otp_verified ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleSendOtp}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition cursor-pointer"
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
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono w-48 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={sealing}
                onClick={() => void handleVerifyAndSeal()}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition cursor-pointer"
              >
                {sealing ? 'Sealing...' : 'Verify OTP & Seal with SHA-256'}
              </button>
            </div>

            {otpError && <p className="text-sm text-red-600 font-medium">{otpError}</p>}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-emerald-800">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              <p className="text-sm font-semibold">
                Contract signed and sealed on{' '}
                {dealRoom.signed_at
                  ? new Date(dealRoom.signed_at).toLocaleString('en-IN')
                  : 'record'}
                .
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-700 bg-white px-3 py-1 rounded-full border border-emerald-200">
              SHA-256 LOCKED
            </span>
          </div>
        )}
      </section>

      {/* 2. Live Tamper Detection Verifier with Side-by-Side Terminal Hash Comparison */}
      {dealRoom.otp_verified && sealedHash && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                2. Live SHA-256 Tamper Detection Verifier
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Modify any character below (or click <strong>Simulate Tampering</strong>) to watch
                the cryptographic hashes diverge in real time.
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${
                isTampered
                  ? 'bg-red-100 text-red-700 border border-red-200'
                  : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isTampered ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  HASH MISMATCH
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  HASH MATCH VERIFIED
                </>
              )}
            </span>
          </div>

          {/* Side-by-Side Dark Terminal Hash Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-slate-400">
                  Original Sealed Hash
                </span>
                <span className="text-emerald-400 font-mono">IMMUTABLE</span>
              </div>
              <p className="font-mono text-xs break-all text-emerald-400 leading-relaxed">
                {sealedHash}
              </p>
            </div>

            <div
              className={`rounded-xl p-4 border space-y-2 transition-colors ${
                isTampered
                  ? 'bg-red-950 border-red-800'
                  : 'bg-slate-950 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span
                  className={`font-semibold uppercase tracking-wider ${
                    isTampered ? 'text-red-300' : 'text-slate-400'
                  }`}
                >
                  Current Recomputed Hash
                </span>
                <span
                  className={`font-mono font-bold ${
                    isTampered ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {isTampered ? 'TAMPERED' : 'IDENTICAL'}
                </span>
              </div>
              <p
                className={`font-mono text-xs break-all leading-relaxed ${
                  isTampered ? 'text-red-300' : 'text-emerald-400'
                }`}
              >
                {recomputedHash ?? sealedHash}
              </p>
            </div>
          </div>

          <textarea
            rows={6}
            value={contractText}
            onChange={(e) => {
              setContractText(e.target.value);
              setTamperStatus('idle');
            }}
            className="w-full p-3.5 rounded-xl border border-slate-300 font-mono text-xs text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={syncingStatus}
              onClick={() => void handleVerifyIntegrity()}
              className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition cursor-pointer"
            >
              Re-Hash &amp; Verify Integrity
            </button>

            <button
              type="button"
              disabled={syncingStatus}
              onClick={() => void handleSimulateTamper()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50 transition cursor-pointer shadow-sm"
            >
              <AlertTriangle className="w-4 h-4" />
              Simulate Tampering
            </button>

            <button
              type="button"
              disabled={syncingStatus}
              onClick={() => void handleRestoreOriginal()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Restore Original Contract
            </button>
          </div>

          {isTampered && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-bold text-red-700">
                TAMPER ALERT — Contract payload modified and quarantined on the live Dashboard.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 px-3.5 py-2 rounded-lg transition"
              >
                View Tamper Alert on Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function DealRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-600">
          Loading Digital Deal Room...
        </div>
      }
    >
      <DealRoomContent />
    </Suspense>
  );
}
