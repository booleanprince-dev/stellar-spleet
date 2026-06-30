"use client";

import { useState } from "react";
import { CONFIG } from "@/lib/config";
import { MEMBER_COLORS } from "@/lib/types";
import type { SplitMember } from "@/lib/types";

interface Props {
  onSubmit: (members: SplitMember[], tokenAddress: string, expectedAmount: string) => void;
  loading?: boolean;
}

interface MemberRow {
  wallet: string;
  label: string;
  pct: number; // 0–100
}

export default function SplitForm({ onSubmit, loading }: Props) {
  const [members, setMembers] = useState<MemberRow[]>([
    { wallet: "", label: "Member 1", pct: 50 },
    { wallet: "", label: "Member 2", pct: 50 },
  ]);
  const [tokenAddress, setTokenAddress] = useState(CONFIG.NATIVE_TOKEN);
  const [expectedAmount, setExpectedAmount] = useState("");

  const totalPct = members.reduce((s, m) => s + m.pct, 0);
  const isValid =
    totalPct === 100 &&
    members.every((m) => m.wallet.trim() && m.label.trim()) &&
    expectedAmount.trim() !== "";

  function update(idx: number, field: keyof MemberRow, value: string | number) {
    setMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m))
    );
  }

  function addMember() {
    if (members.length >= 10) return;
    setMembers((prev) => [...prev, { wallet: "", label: `Member ${prev.length + 1}`, pct: 0 }]);
  }

  function removeMember(idx: number) {
    if (members.length <= 2) return;
    setMembers((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSubmit() {
    if (!isValid) return;
    const memberData: SplitMember[] = members.map((m) => ({
      wallet: m.wallet.trim(),
      label: m.label.trim(),
      bps: Math.round(m.pct * 100),
    }));
    onSubmit(memberData, tokenAddress, expectedAmount);
  }

  return (
    <div className="space-y-5">
      {/* Distribution bar */}
      <div className="flex h-2 rounded-full overflow-hidden gap-px">
        {members.map((m, i) => (
          <div
            key={i}
            style={{
              width: `${m.pct}%`,
              backgroundColor: MEMBER_COLORS[i % MEMBER_COLORS.length],
            }}
            className="transition-all duration-200"
          />
        ))}
        {totalPct < 100 && (
          <div
            style={{ width: `${100 - totalPct}%` }}
            className="bg-white/10"
          />
        )}
      </div>

      {/* Sum indicator */}
      <div className="flex justify-between items-center text-xs">
        <span className="text-[#8888aa]">Total split</span>
        <span
          className={`font-mono font-semibold ${totalPct === 100 ? "text-[#00c896]" : totalPct > 100 ? "text-[#ff4a6e]" : "text-[#f59e0b]"}`}
        >
          {totalPct}% {totalPct === 100 ? "✓" : totalPct > 100 ? "(over)" : "(under)"}
        </span>
      </div>

      {/* Member rows */}
      <div className="space-y-3">
        {members.map((m, i) => (
          <div
            key={i}
            className="bg-[#1a1a2e] border border-white/5 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: MEMBER_COLORS[i % MEMBER_COLORS.length] }}
              />
              <span className="text-sm font-medium text-white flex-1">
                Member {i + 1}
              </span>
              {members.length > 2 && (
                <button
                  onClick={() => removeMember(i)}
                  className="text-xs text-[#555577] hover:text-[#ff4a6e] transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                placeholder="Label (e.g. Mason 1)"
                value={m.label}
                onChange={(e) => update(i, "label", e.target.value)}
                className="bg-[#0f0f1a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-[#555577] focus:outline-none focus:border-[#4a9eff]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={m.pct}
                  onChange={(e) => update(i, "pct", Number(e.target.value))}
                  className="w-20 bg-[#0f0f1a] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#4a9eff]"
                />
                <span className="text-[#8888aa] text-sm">%</span>
              </div>
            </div>
            <input
              placeholder="Stellar wallet address (G...)"
              value={m.wallet}
              onChange={(e) => update(i, "wallet", e.target.value)}
              className="w-full bg-[#0f0f1a] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-white placeholder-[#555577] focus:outline-none focus:border-[#4a9eff]"
            />
          </div>
        ))}
      </div>

      {members.length < 10 && (
        <button
          onClick={addMember}
          className="w-full py-2.5 rounded-xl border border-dashed border-white/10 text-[#8888aa] hover:text-white hover:border-white/20 text-sm transition-colors"
        >
          + Add Member
        </button>
      )}

      {/* Token & amount */}
      <div className="space-y-3 pt-2">
        <div>
          <label className="block text-xs text-[#8888aa] mb-1">Token Address</label>
          <input
            value={tokenAddress}
            onChange={(e) => setTokenAddress(e.target.value)}
            className="w-full bg-[#1a1a2e] border border-white/5 rounded-lg px-3 py-2 text-xs font-mono text-white/70 focus:outline-none focus:border-[#4a9eff]"
          />
        </div>
        <div>
          <label className="block text-xs text-[#8888aa] mb-1">
            Expected Total (in stroops — 1 XLM = 10,000,000)
          </label>
          <input
            type="number"
            placeholder="e.g. 1000000000 for 100 XLM"
            value={expectedAmount}
            onChange={(e) => setExpectedAmount(e.target.value)}
            className="w-full bg-[#1a1a2e] border border-white/5 rounded-lg px-3 py-2 text-sm font-mono text-white placeholder-[#555577] focus:outline-none focus:border-[#4a9eff]"
          />
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={!isValid || loading}
        className="w-full py-4 rounded-xl bg-[#00c896] hover:bg-[#00e6a8] text-black font-bold text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {loading ? "Creating Agreement…" : "Create Split Agreement"}
      </button>
    </div>
  );
}
