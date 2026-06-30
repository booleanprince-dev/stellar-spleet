"use client";

import { useState } from "react";
import { signXdr } from "@/lib/wallet";
import { useRouter } from "next/navigation";

interface Props {
  agreementId: string;
  payerPublicKey: string;
  payerSecretKey: string;
  amount: string;
}

type Step = "idle" | "building" | "signing" | "submitting" | "confirming" | "done" | "error";

const STEP_LABELS: Record<Step, string> = {
  idle: "Pay Now",
  building: "Building transaction…",
  signing: "Signing…",
  submitting: "Submitting…",
  confirming: "Confirming on-chain…",
  done: "Done!",
  error: "Retry",
};

export default function PayButton({ agreementId, payerPublicKey, payerSecretKey, amount }: Props) {
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handlePay() {
    setError("");
    try {
      setStep("building");
      const res = await fetch(`/api/agreements/${agreementId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payerPublicKey, amount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to build transaction");

      setStep("signing");
      const signedXdr = signXdr(data.unsignedXdr, payerSecretKey);

      setStep("submitting");
      const submitRes = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedXdr }),
      });
      const submitData = await submitRes.json();
      if (!submitRes.ok) throw new Error(submitData.error ?? "Submission failed");

      setStep("done");
      router.push(`/receipt/${agreementId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
      setStep("error");
    }
  }

  const isLoading = step !== "idle" && step !== "error" && step !== "done";

  return (
    <div className="space-y-2">
      <button
        onClick={handlePay}
        disabled={isLoading || step === "done"}
        className="w-full py-4 rounded-xl bg-[#00c896] hover:bg-[#00e6a8] text-black font-bold text-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {STEP_LABELS[step]}
      </button>

      {isLoading && (
        <div className="flex items-center justify-center gap-2 text-xs text-[#8888aa]">
          <div className="w-3 h-3 border border-[#8888aa] border-t-transparent rounded-full animate-spin" />
          {STEP_LABELS[step]}
        </div>
      )}

      {error && (
        <p className="text-xs text-[#ff4a6e] text-center">{error}</p>
      )}
    </div>
  );
}
