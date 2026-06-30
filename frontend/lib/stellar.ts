import * as StellarSdk from "@stellar/stellar-sdk";
import { CONFIG } from "./config";
import type { SplitAgreement, SplitMember, MemberPayout, PayoutRecord } from "./types";

const server = new StellarSdk.rpc.Server(CONFIG.SOROBAN_RPC_URL);

// A funded testnet account used as dummy source for read-only simulations
const DUMMY_SOURCE = "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN";

function getContract(): StellarSdk.Contract {
  if (!CONFIG.CONTRACT_ID) throw new Error("CONTRACT_ID not configured");
  return new StellarSdk.Contract(CONFIG.CONTRACT_ID);
}

// ── scVal helpers ─────────────────────────────────────────────────────────────

export function addressToScVal(address: string): StellarSdk.xdr.ScVal {
  return new StellarSdk.Address(address).toScVal();
}

export function stringToScVal(value: string): StellarSdk.xdr.ScVal {
  return StellarSdk.xdr.ScVal.scvString(value);
}

export function i128ToScVal(value: bigint): StellarSdk.xdr.ScVal {
  return new StellarSdk.XdrLargeInt("i128", value).toI128();
}

export function u32ToScVal(value: number): StellarSdk.xdr.ScVal {
  return StellarSdk.xdr.ScVal.scvU32(value);
}

function scValToNative(val: StellarSdk.xdr.ScVal): unknown {
  return StellarSdk.scValToNative(val);
}

// ── Transaction building ──────────────────────────────────────────────────────

async function buildTx(
  sourcePublicKey: string,
  method: string,
  ...args: StellarSdk.xdr.ScVal[]
): Promise<string> {
  const account = await server.getAccount(sourcePublicKey);
  const contract = getContract();
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: "1000000",
    networkPassphrase: CONFIG.NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();
  const prepared = await server.prepareTransaction(tx);
  return prepared.toXDR();
}

async function simulateTx(
  method: string,
  ...args: StellarSdk.xdr.ScVal[]
): Promise<StellarSdk.rpc.Api.SimulateTransactionResponse> {
  const account = await server.getAccount(DUMMY_SOURCE);
  const contract = getContract();
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: "100",
    networkPassphrase: CONFIG.NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();
  return server.simulateTransaction(tx);
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function buildCreateAgreementXdr(
  leadPublicKey: string,
  agreementId: string,
  members: SplitMember[],
  tokenAddress: string,
  expectedAmount: bigint
): Promise<string> {
  const membersScVal = StellarSdk.xdr.ScVal.scvVec(
    members.map((m) =>
      StellarSdk.xdr.ScVal.scvMap([
        new StellarSdk.xdr.ScMapEntry({
          key: stringToScVal("bps"),
          val: u32ToScVal(m.bps),
        }),
        new StellarSdk.xdr.ScMapEntry({
          key: stringToScVal("label"),
          val: stringToScVal(m.label),
        }),
        new StellarSdk.xdr.ScMapEntry({
          key: stringToScVal("wallet"),
          val: addressToScVal(m.wallet),
        }),
      ])
    )
  );

  return buildTx(
    leadPublicKey,
    "create_agreement",
    addressToScVal(leadPublicKey),
    stringToScVal(agreementId),
    membersScVal,
    addressToScVal(tokenAddress),
    i128ToScVal(expectedAmount)
  );
}

export async function buildPayXdr(
  payerPublicKey: string,
  agreementId: string,
  amount: bigint
): Promise<string> {
  return buildTx(
    payerPublicKey,
    "pay",
    addressToScVal(payerPublicKey),
    stringToScVal(agreementId),
    i128ToScVal(amount)
  );
}

export async function submitSignedXdr(
  signedXdr: string
): Promise<{ status: string; txHash: string }> {
  const tx = StellarSdk.TransactionBuilder.fromXDR(
    signedXdr,
    CONFIG.NETWORK_PASSPHRASE
  ) as StellarSdk.Transaction;

  const result = await server.sendTransaction(tx);
  const txHash = result.hash;

  if (result.status === "ERROR") {
    throw new Error(`Transaction submission failed: ${JSON.stringify(result.errorResult)}`);
  }

  // Poll until confirmed
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const status = await server.getTransaction(txHash);
    if (status.status === "SUCCESS") return { status: "SUCCESS", txHash };
    if (status.status === "FAILED") throw new Error(`Transaction failed: ${txHash}`);
  }

  throw new Error(`Transaction timed out: ${txHash}`);
}

// ── Chain reads ────────────────────────────────────────────────────────────────

function parseAgreementFromScVal(val: unknown): SplitAgreement {
  const obj = val as Record<string, unknown>;
  const members = (obj.members as unknown[]).map((m) => {
    const mb = m as Record<string, unknown>;
    return {
      wallet: String(mb.wallet),
      label: String(mb.label),
      bps: Number(mb.bps),
    };
  });
  return {
    agreementId: String(obj.agreement_id),
    lead: String(obj.lead),
    members,
    token: String(obj.token),
    totalBps: Number(obj.total_bps),
    expectedAmount: String(obj.expected_amount),
    status: Number(obj.status),
    createdAt: String(obj.created_at),
  };
}

function parsePayoutFromScVal(val: unknown): PayoutRecord {
  const obj = val as Record<string, unknown>;
  const payouts = (obj.payouts as unknown[]).map((p) => {
    const pb = p as Record<string, unknown>;
    return {
      wallet: String(pb.wallet),
      amount: String(pb.amount),
      label: String(pb.label),
    } as MemberPayout;
  });
  return {
    agreementId: String(obj.agreement_id),
    payer: String(obj.payer),
    totalPaid: String(obj.total_paid),
    payouts,
    paidAt: String(obj.paid_at),
  };
}

export async function readAgreement(agreementId: string): Promise<SplitAgreement> {
  const result = await simulateTx("get_agreement", stringToScVal(agreementId));
  if ("error" in result) throw new Error(`Simulation error: ${result.error}`);
  const simResult = result as StellarSdk.rpc.Api.SimulateTransactionSuccessResponse;
  if (!simResult.result) throw new Error("No result from simulation");
  const native = scValToNative(simResult.result.retval);
  return parseAgreementFromScVal(native);
}

export async function readPayout(agreementId: string): Promise<PayoutRecord> {
  const result = await simulateTx("get_payout", stringToScVal(agreementId));
  if ("error" in result) throw new Error(`Simulation error: ${result.error}`);
  const simResult = result as StellarSdk.rpc.Api.SimulateTransactionSuccessResponse;
  if (!simResult.result) throw new Error("No result from simulation");
  const native = scValToNative(simResult.result.retval);
  return parsePayoutFromScVal(native);
}
