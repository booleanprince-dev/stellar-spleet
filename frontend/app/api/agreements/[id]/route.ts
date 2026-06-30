import { NextRequest } from "next/server";
import { readAgreement } from "@/lib/stellar";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const agreement = await readAgreement(id);
    return Response.json(agreement);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: message }, { status: 404 });
  }
}
