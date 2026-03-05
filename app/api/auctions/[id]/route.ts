import { NextRequest, NextResponse } from "next/server";
import { getAuction } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auction = getAuction(id);
  if (!auction) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json(auction);
}
