export interface SplitMember {
  wallet: string;
  label: string;
  bps: number;
}

export interface SplitAgreement {
  agreementId: string;
  lead: string;
  members: SplitMember[];
  token: string;
  totalBps: number;
  expectedAmount: string;
  status: number; // 0=open, 1=paid, 2=cancelled
  createdAt: string;
}

export interface MemberPayout {
  wallet: string;
  amount: string;
  label: string;
}

export interface PayoutRecord {
  agreementId: string;
  payer: string;
  totalPaid: string;
  payouts: MemberPayout[];
  paidAt: string;
}

export const MEMBER_COLORS = [
  "#4a9eff",
  "#00c896",
  "#f59e0b",
  "#a855f7",
  "#ef4444",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#ec4899",
  "#14b8a6",
] as const;
