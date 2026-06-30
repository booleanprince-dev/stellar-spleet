import { readAgreement, readPayout } from "@/lib/stellar";
import ReceiptCard from "@/components/ReceiptCard";
import SplitBreakdown from "@/components/SplitBreakdown";
import { CONFIG } from "@/lib/config";

export default async function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let agreement;
  let payout;
  let fetchError = "";

  try {
    [agreement, payout] = await Promise.all([readAgreement(id), readPayout(id)]);
  } catch (e) {
    fetchError = e instanceof Error ? e.message : "Failed to load receipt";
  }

  if (fetchError || !agreement || !payout) {
    return (
      <div className="py-12 text-center space-y-4">
        <p className="text-[#ff4a6e]">{fetchError || "Receipt not found"}</p>
        <p className="text-sm text-[#8888aa]">
          This agreement may not have been paid yet.{" "}
          <a href={`/pay/${id}`} className="text-[#4a9eff] hover:underline">
            Go to payment page
          </a>
        </p>
      </div>
    );
  }

  // Build a wallet→amount map for the breakdown
  const payoutAmounts: Record<string, string> = {};
  payout.payouts.forEach((p) => {
    payoutAmounts[p.wallet] = p.amount;
  });

  const totalXlm = (Number(payout.totalPaid) / 10_000_000).toFixed(7);
  const paidDate = new Date(Number(payout.paidAt) * 1000).toLocaleString();

  return (
    <div className="space-y-6">
      {/* Steps */}
      <div className="flex items-center gap-2 text-xs">
        {["Create", "Pay", "Receipt"].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span className={i === 2 ? "text-white font-semibold" : "text-[#00c896]"}>
              {i < 2 ? "✓ " : ""}{s}
            </span>
            {i < 2 && <div className="w-6 h-px bg-white/10" />}
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="bg-[#00c89611] border border-[#00c89633] rounded-xl px-5 py-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#00c896] flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <p className="font-bold text-white">Payment Complete</p>
            <p className="text-xs text-[#8888aa]">{paidDate}</p>
          </div>
        </div>
        <div className="flex items-baseline gap-2">
          <p className="font-mono text-3xl font-bold text-[#00c896]">{totalXlm}</p>
          <p className="text-[#8888aa] text-sm">XLM</p>
        </div>
        <div>
          <p className="text-xs text-[#8888aa]">Agreement ID</p>
          <p className="font-mono text-sm text-white">{payout.agreementId}</p>
        </div>
      </div>

      {/* Payouts */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider">
          Payouts
        </h2>
        {payout.payouts.map((p, i) => {
          const member = agreement.members.find((m: { wallet: string }) => m.wallet === p.wallet);
          return (
            <ReceiptCard
              key={i}
              payout={p}
              index={i}
              bps={member?.bps ?? 0}
            />
          );
        })}
      </div>

      {/* Split breakdown */}
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider">
          Agreement Details
        </h2>
        <SplitBreakdown agreement={agreement} payoutAmounts={payoutAmounts} />
      </div>

      <div className="text-center pt-2">
        <a href="/" className="text-sm text-[#4a9eff] hover:underline">
          Create a new split agreement
        </a>
      </div>
    </div>
  );
}
