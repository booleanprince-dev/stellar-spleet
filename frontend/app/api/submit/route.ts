import { NextRequest } from "next/server";
import { submitSignedXdr } from "@/lib/stellar";

export async function POST(request: NextRequest) {
  try {
    const { signedXdr } = await request.json();
    const result = await submitSignedXdr(signedXdr);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
