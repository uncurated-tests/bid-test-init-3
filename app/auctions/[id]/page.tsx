import { getAuction } from "@/lib/store";
import { notFound } from "next/navigation";
import AuctionLive from "./AuctionLive";

export const dynamic = "force-dynamic";

export default async function AuctionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const auction = getAuction(id);
  if (!auction) notFound();

  return <AuctionLive initialAuction={auction} />;
}
