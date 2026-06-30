import { NextRequest } from "next/server";
import { buildCreateAgreementXdr } from "@/lib/stellar";
import type { SplitMember } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { leadPublicKey, members, tokenAddress, expectedAmount } = body as {
      leadPublicKey: string;
      members: SplitMember[];
      tokenAddress: string;
      expectedAmount: string;
    };

    const agreementId = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
    const unsignedXdr = await buildCreateAgreementXdr(
      leadPublicKey,
      agreementId,
      members,
      tokenAddress,
      BigInt(expectedAmount)
    );

    return Response.json({ unsignedXdr, agreementId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
