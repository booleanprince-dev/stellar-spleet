"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import WalletConnect from "@/components/WalletConnect";
import SplitBreakdown from "@/components/SplitBreakdown";
import PayButton from "@/components/PayButton";
import type { SplitAgreement } from "@/lib/types";

export default function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [agreement, setAgreement] = useState<SplitAgreement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [amount, setAmount] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch(`/api/agreements/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setAgreement(data);
          setAmount(data.expectedAmount);
        }
      })
      .catch(() => setError("Failed to load agreement"))
      .finally(() => setLoading(false));
  }, [id]);

  function handleConnect(pk: string, sk: string) {
    setPublicKey(pk);
    setSecretKey(sk);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border border-[#8888aa] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !agreement) {
    return (
      <div className="py-12 text-center space-y-4">
        <p className="text-[#ff4a6e]">{error || "Agreement not found"}</p>
        <a href="/" className="text-sm text-[#4a9eff] hover:underline">
          Create a new agreement
        </a>
      </div>
    );
  }

  if (agreement.status === 1) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8 space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#00c89622] flex items-center justify-center mx-auto">
            <svg className="w-6 h-6 text-[#00c896]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="font-semibold text-white">Already Paid</p>
          <p className="text-sm text-[#8888aa]">This agreement has been settled.</p>
          <a
            href={`/receipt/${id}`}
            className="inline-block mt-2 px-4 py-2 rounded-lg bg-[#00c896] text-black text-sm font-semibold"
          >
            View Receipt
          </a>
        </div>
        <SplitBreakdown agreement={agreement} />
      </div>
    );
  }

  if (agreement.status === 2) {
    return (
      <div className="text-center py-12 space-y-2">
        <p className="text-[#ff4a6e] font-semibold">Agreement Cancelled</p>
        <p className="text-sm text-[#8888aa]">This agreement was cancelled by the team lead.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Steps */}
      <div className="flex items-center gap-2 text-xs">
        {["Create", "Pay", "Receipt"].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span className={i === 1 ? "text-white font-semibold" : "text-[#555577]"}>{s}</span>
            {i < 2 && <div className="w-6 h-px bg-white/10" />}
          </div>
        ))}
      </div>

      <SplitBreakdown agreement={agreement} />

      <div className="space-y-4">
        <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider">
          Your Wallet
        </h2>
        <WalletConnect onConnect={handleConnect} publicKey={publicKey} />
      </div>

      {publicKey && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[#8888aa] mb-1">
              Amount (stroops — 1 XLM = 10,000,000)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-[#1a1a2e] border border-white/5 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#4a9eff]"
            />
            {amount && (
              <p className="text-xs text-[#8888aa] mt-1">
                = {(Number(amount) / 10_000_000).toFixed(7)} XLM
              </p>
            )}
          </div>

          <PayButton
            agreementId={id}
            payerPublicKey={publicKey}
            payerSecretKey={secretKey}
            amount={amount}
          />
        </div>
      )}
    </div>
  );
}
