import { MEMBER_COLORS } from "@/lib/types";
import type { SplitAgreement } from "@/lib/types";

interface Props {
  agreement: SplitAgreement;
  payoutAmounts?: Record<string, string>; // wallet → amount
}

const STATUS_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: "Open", color: "#4a9eff" },
  1: { label: "Paid", color: "#00c896" },
  2: { label: "Cancelled", color: "#ff4a6e" },
};

function truncate(addr: string) {
  return `${addr.slice(0, 8)}…${addr.slice(-6)}`;
}

export default function SplitBreakdown({ agreement, payoutAmounts }: Props) {
  const st = STATUS_LABELS[agreement.status] ?? STATUS_LABELS[0];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-[#8888aa]">Agreement</p>
          <p className="font-mono text-sm text-white">{agreement.agreementId}</p>
        </div>
        <div
          className="px-3 py-1 rounded-full text-xs font-semibold"
          style={{ backgroundColor: `${st.color}22`, color: st.color }}
        >
          {st.label}
        </div>
      </div>

      {/* Distribution bar */}
      <div className="flex h-2 rounded-full overflow-hidden gap-px">
        {agreement.members.map((m, i) => (
          <div
            key={i}
            style={{
              width: `${m.bps / 100}%`,
              backgroundColor: MEMBER_COLORS[i % MEMBER_COLORS.length],
            }}
          />
        ))}
      </div>

      {/* Members */}
      <div className="space-y-2">
        {agreement.members.map((m, i) => {
          const color = MEMBER_COLORS[i % MEMBER_COLORS.length];
          const pct = m.bps / 100;
          const amount = payoutAmounts?.[m.wallet];
          return (
            <div
              key={i}
              className="flex items-center gap-3 bg-[#1a1a2e] border border-white/5 rounded-lg px-4 py-3"
            >
              <div
                className="w-2 h-full min-h-[2rem] rounded-full flex-shrink-0"
                style={{ backgroundColor: color, width: "3px" }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">{m.label}</p>
                <p className="font-mono text-xs text-[#8888aa] truncate" title={m.wallet}>
                  {truncate(m.wallet)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-semibold" style={{ color }}>
                  {pct}%
                </p>
                {amount && (
                  <p className="font-mono text-xs text-[#8888aa]">
                    {(Number(amount) / 10_000_000).toFixed(2)} XLM
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-xs text-[#555577] pt-1">
        Lead: <span className="font-mono">{truncate(agreement.lead)}</span>
      </div>
    </div>
  );
}
