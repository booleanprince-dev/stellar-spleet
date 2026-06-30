import { MEMBER_COLORS } from "@/lib/types";
import type { MemberPayout } from "@/lib/types";

interface Props {
  payout: MemberPayout;
  index: number;
  bps: number;
}

function truncate(addr: string) {
  return `${addr.slice(0, 8)}…${addr.slice(-6)}`;
}

export default function ReceiptCard({ payout, index, bps }: Props) {
  const color = MEMBER_COLORS[index % MEMBER_COLORS.length];
  const xlm = (Number(payout.amount) / 10_000_000).toFixed(7);
  const pct = bps / 100;

  return (
    <div className="bg-[#1a1a2e] border border-white/5 rounded-xl overflow-hidden">
      <div className="h-1" style={{ backgroundColor: color }} />
      <div className="px-5 py-4 flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <svg
              className="w-4 h-4 flex-shrink-0"
              style={{ color: "#00c896" }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <p className="font-semibold text-white text-sm">{payout.label}</p>
          </div>
          <p
            className="font-mono text-xs text-[#8888aa] truncate"
            title={payout.wallet}
          >
            {truncate(payout.wallet)}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="font-mono font-bold text-base" style={{ color }}>
            {xlm} XLM
          </p>
          <p className="text-xs text-[#8888aa]">{pct}%</p>
        </div>
      </div>
    </div>
  );
}
