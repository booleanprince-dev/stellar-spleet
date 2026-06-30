"use client";

import { useState, useEffect } from "react";
import { Keypair } from "@stellar/stellar-sdk";
import { generateKeypair, fundWithFriendbot, getBalance } from "@/lib/wallet";

interface Props {
  onConnect: (publicKey: string, secretKey: string) => void;
  publicKey?: string;
}

export default function WalletConnect({ onConnect, publicKey }: Props) {
  const [balance, setBalance] = useState<string | null>(null);
  const [importKey, setImportKey] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [funding, setFunding] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!publicKey) return;
    getBalance(publicKey).then(setBalance);
  }, [publicKey]);

  function handleGenerate() {
    const kp = generateKeypair();
    onConnect(kp.publicKey, kp.secretKey);
    setError("");
  }

  function handleImport() {
    try {
      const kp = Keypair.fromSecret(importKey.trim());
      onConnect(kp.publicKey(), importKey.trim());
      setShowImport(false);
      setImportKey("");
      setError("");
    } catch {
      setError("Invalid secret key");
    }
  }

  async function handleFund() {
    if (!publicKey) return;
    setFunding(true);
    setError("");
    try {
      await fundWithFriendbot(publicKey);
      await new Promise((r) => setTimeout(r, 2500));
      const bal = await getBalance(publicKey);
      setBalance(bal);
    } catch {
      setError("Friendbot funding failed — try again");
    } finally {
      setFunding(false);
    }
  }

  return (
    <div className="bg-[#1a1a2e] border border-white/5 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <div
          className={`w-2 h-2 rounded-full transition-colors ${publicKey ? "bg-[#00c896]" : "bg-[#555577]"}`}
        />
        <span className="text-sm font-medium text-white">
          {publicKey ? "Wallet Connected" : "Connect Wallet"}
        </span>
      </div>

      {publicKey ? (
        <div className="space-y-3">
          <div>
            <p className="text-xs text-[#8888aa] mb-1">Public Key</p>
            <p className="font-mono text-xs text-white/70 break-all">{publicKey}</p>
          </div>
          {balance !== null && (
            <div>
              <p className="text-xs text-[#8888aa] mb-1">Balance</p>
              <p className="font-mono text-sm text-[#00c896]">{balance} XLM</p>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleFund}
              disabled={funding}
              className="text-xs px-3 py-1.5 rounded-lg bg-[#252540] hover:bg-[#303050] text-[#4a9eff] border border-white/5 transition-colors disabled:opacity-50"
            >
              {funding ? "Funding…" : "Fund via Friendbot"}
            </button>
            <button
              onClick={handleGenerate}
              className="text-xs px-3 py-1.5 rounded-lg bg-[#252540] hover:bg-[#303050] text-[#8888aa] border border-white/5 transition-colors"
            >
              New Wallet
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <button
            onClick={handleGenerate}
            className="w-full py-3 rounded-xl bg-[#00c896] hover:bg-[#00e6a8] text-black font-semibold text-sm transition-colors"
          >
            Generate New Wallet
          </button>
          <button
            onClick={() => setShowImport(!showImport)}
            className="w-full py-2.5 rounded-xl border border-white/10 text-[#8888aa] hover:text-white text-sm transition-colors"
          >
            Import Existing
          </button>
          {showImport && (
            <div className="space-y-2">
              <input
                type="password"
                placeholder="Secret key (S...)"
                value={importKey}
                onChange={(e) => setImportKey(e.target.value)}
                className="w-full bg-[#0f0f1a] border border-white/10 rounded-lg px-3 py-2 text-sm font-mono text-white placeholder-[#555577] focus:outline-none focus:border-[#4a9eff]"
              />
              <button
                onClick={handleImport}
                className="w-full py-2 rounded-lg bg-[#4a9eff] hover:bg-[#6ab0ff] text-black font-semibold text-sm transition-colors"
              >
                Import
              </button>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-xs text-[#ff4a6e] mt-2">{error}</p>}
    </div>
  );
}
