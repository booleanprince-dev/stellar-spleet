"use client";

import { useState } from "react";
import WalletConnect from "@/components/WalletConnect";
import SplitForm from "@/components/SplitForm";
import { signXdr } from "@/lib/wallet";
import type { SplitMember } from "@/lib/types";

type Step = 1 | 2 | 3;

export default function HomePage() {
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentLink, setPaymentLink] = useState("");
  const [agreementId, setAgreementId] = useState("");
  const [copied, setCopied] = useState(false);

  function handleConnect(pk: string, sk: string) {
    setPublicKey(pk);
    setSecretKey(sk);
    if (currentStep === 1) setCurrentStep(2);
  }

  async function handleCreateAgreement(
    members: SplitMember[],
    tokenAddress: string,
    expectedAmount: string
  ) {
    if (!publicKey || !secretKey) {
      setError("Connect your wallet first");
      return;
    }
    setLoading(true);
    setError("");
    try {
      // 1. Build unsigned XDR
      const buildRes = await fetch("/api/agreements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadPublicKey: publicKey,
          members,
          tokenAddress,
          expectedAmount,
        }),
      });
      const buildData = await buildRes.json();
      if (!buildRes.ok) throw new Error(buildData.error ?? "Failed to build transaction");

      // 2. Sign client-side
      const signed = signXdr(buildData.unsignedXdr, secretKey);

      // 3. Submit
      const submitRes = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedXdr: signed }),
      });
      const submitData = await submitRes.json();
      if (!submitRes.ok) throw new Error(submitData.error ?? "Submission failed");

      const id = buildData.agreementId;
      setAgreementId(id);
      setPaymentLink(`${window.location.origin}/pay/${id}`);
      setCurrentStep(3);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    await navigator.clipboard.writeText(paymentLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const steps = [
    { n: 1, label: "Wallet" },
    { n: 2, label: "Split" },
    { n: 3, label: "Share" },
  ];

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.n} className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 text-xs font-medium ${
                currentStep === s.n
                  ? "text-white"
                  : currentStep > s.n
                  ? "text-[#00c896]"
                  : "text-[#555577]"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                  currentStep > s.n
                    ? "bg-[#00c896] text-black"
                    : currentStep === s.n
                    ? "bg-white text-black"
                    : "bg-[#252540] text-[#555577]"
                }`}
              >
                {currentStep > s.n ? "✓" : s.n}
              </div>
              {s.label}
            </div>
            {i < steps.length - 1 && (
              <div className="w-8 h-px bg-white/10" />
            )}
          </div>
        ))}
      </div>

      {/* Step 1 */}
      {currentStep >= 1 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider">
            Step 1 — Your Wallet
          </h2>
          <WalletConnect onConnect={handleConnect} publicKey={publicKey} />
        </section>
      )}

      {/* Step 2 */}
      {currentStep >= 2 && currentStep < 3 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider">
            Step 2 — Define the Split
          </h2>
          <SplitForm onSubmit={handleCreateAgreement} loading={loading} />
          {error && (
            <p className="text-sm text-[#ff4a6e] bg-[#ff4a6e11] border border-[#ff4a6e33] rounded-lg px-4 py-3">
              {error}
            </p>
          )}
        </section>
      )}

      {/* Step 3 — Success */}
      {currentStep === 3 && (
        <section className="space-y-4">
          <div className="flex items-center gap-3 bg-[#00c89611] border border-[#00c89633] rounded-xl px-5 py-4">
            <div className="w-8 h-8 rounded-full bg-[#00c896] flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-white text-sm">Agreement Created</p>
              <p className="text-xs text-[#8888aa] font-mono">{agreementId}</p>
            </div>
          </div>

          <div className="bg-[#1a1a2e] border border-white/5 rounded-xl p-5 space-y-3">
            <p className="text-sm font-semibold text-white">Share Payment Link</p>
            <p className="text-xs text-[#8888aa]">
              Send this link to your client. They pay once, everyone gets their share instantly.
            </p>
            <div className="flex items-center gap-2 bg-[#0f0f1a] border border-white/10 rounded-lg px-3 py-2">
              <p className="font-mono text-xs text-[#00c896] flex-1 truncate">{paymentLink}</p>
              <button
                onClick={copyLink}
                className="text-xs px-3 py-1.5 rounded-lg bg-[#252540] hover:bg-[#303050] text-white border border-white/5 transition-colors flex-shrink-0"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          <button
            onClick={() => {
              setCurrentStep(2);
              setPaymentLink("");
              setAgreementId("");
            }}
            className="w-full py-3 rounded-xl border border-white/10 text-[#8888aa] hover:text-white text-sm transition-colors"
          >
            Create Another Agreement
          </button>
        </section>
      )}
    </div>
  );
}
