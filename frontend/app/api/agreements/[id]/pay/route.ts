import { NextRequest } from "next/server";
import { buildPayXdr } from "@/lib/stellar";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { payerPublicKey, amount } = body as {
      payerPublicKey: string;
      amount: string;
    };

    const unsignedXdr = await buildPayXdr(payerPublicKey, id, BigInt(amount));
    return Response.json({ unsignedXdr });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
