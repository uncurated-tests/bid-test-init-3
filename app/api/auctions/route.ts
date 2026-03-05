import { NextRequest, NextResponse } from "next/server";
import { createAuction, listAuctions } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(listAuctions());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, description, startingPrice, durationSeconds } = body;

  if (!title || typeof title !== "string" || title.trim().length === 0) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }
  if (typeof startingPrice !== "number" || startingPrice <= 0) {
    return NextResponse.json(
      { error: "startingPrice must be a positive number." },
      { status: 400 }
    );
  }
  const dur = typeof durationSeconds === "number" ? durationSeconds : 300;
  if (dur < 10 || dur > 86400) {
    return NextResponse.json(
      { error: "durationSeconds must be between 10 and 86400." },
      { status: 400 }
    );
  }

  const auction = createAuction({
    title: title.trim(),
    description: typeof description === "string" ? description.trim() : "",
    startingPrice,
    durationSeconds: dur,
  });

  return NextResponse.json(auction, { status: 201 });
}
