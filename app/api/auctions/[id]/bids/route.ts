import { NextRequest, NextResponse } from "next/server";
import { placeBid } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { bidder, amount } = body;

  if (!bidder || typeof bidder !== "string" || bidder.trim().length === 0) {
    return NextResponse.json(
      { error: "bidder name is required." },
      { status: 400 }
    );
  }
  if (typeof amount !== "number" || amount <= 0) {
    return NextResponse.json(
      { error: "amount must be a positive number." },
      { status: 400 }
    );
  }

  const result = placeBid(id, bidder.trim(), amount);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json(result.auction, { status: 201 });
}
