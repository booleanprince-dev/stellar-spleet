"use client";

import * as StellarSdk from "@stellar/stellar-sdk";
import { CONFIG } from "./config";

export function generateKeypair(): { publicKey: string; secretKey: string } {
  const pair = StellarSdk.Keypair.random();
  return { publicKey: pair.publicKey(), secretKey: pair.secret() };
}

export function signXdr(unsignedXdr: string, secretKey: string): string {
  const tx = StellarSdk.TransactionBuilder.fromXDR(
    unsignedXdr,
    CONFIG.NETWORK_PASSPHRASE
  );
  tx.sign(StellarSdk.Keypair.fromSecret(secretKey));
  return tx.toXDR();
}

export async function fundWithFriendbot(publicKey: string): Promise<void> {
  const res = await fetch(`${CONFIG.FRIENDBOT_URL}?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error("Friendbot failed");
}

export async function getBalance(publicKey: string): Promise<string> {
  try {
    const res = await fetch(
      `${CONFIG.HORIZON_URL}/accounts/${publicKey}`
    );
    if (!res.ok) return "0";
    const data = await res.json();
    const xlm = data.balances?.find(
      (b: { asset_type: string; balance: string }) => b.asset_type === "native"
    );
    return xlm ? xlm.balance : "0";
  } catch {
    return "0";
  }
}
