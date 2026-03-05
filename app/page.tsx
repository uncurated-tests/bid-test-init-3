import Link from "next/link";
import { listAuctions, Auction } from "@/lib/store";

export const dynamic = "force-dynamic";

function AuctionCard({ auction }: { auction: Auction }) {
  const now = Date.now();
  const remaining = Math.max(0, auction.endsAt - now);
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);

  const isEnded = auction.status === "ended";

  return (
    <Link
      href={`/auctions/${auction.id}`}
      className="block bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-amber-400/50 transition-colors group"
    >
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-lg text-white group-hover:text-amber-400 truncate transition-colors">
            {auction.title}
          </h2>
          <p className="text-gray-400 text-sm mt-1 line-clamp-2">
            {auction.description || "No description."}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-2xl font-bold text-amber-400">
            ${auction.currentPrice.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {auction.bids.length} bid{auction.bids.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        {isEnded ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-800 text-gray-400 text-xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
            Ended
            {auction.winner && (
              <span className="text-gray-300 ml-1">· Won by {auction.winner}</span>
            )}
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
              remaining < 20000
                ? "bg-red-900/60 text-red-400"
                : remaining < 60000
                ? "bg-amber-900/60 text-amber-400"
                : "bg-green-900/60 text-green-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                remaining < 20000
                  ? "bg-red-400"
                  : remaining < 60000
                  ? "bg-amber-400"
                  : "bg-green-400"
              }`}
            />
            {remaining === 0 ? "Ending…" : `${mins}m ${secs}s left`}
          </span>
        )}
        <span className="text-gray-600 text-xs">
          Starting ${auction.startingPrice.toLocaleString()}
        </span>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const auctions = listAuctions();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Live Auctions</h1>
        <span className="text-sm text-gray-500">{auctions.length} auction{auctions.length !== 1 ? "s" : ""}</span>
      </div>

      {auctions.length === 0 ? (
        <div className="text-center py-20 text-gray-500">
          <p className="text-4xl mb-3">🔨</p>
          <p className="text-lg font-medium">No auctions yet.</p>
          <p className="text-sm mt-1">
            <Link href="/auctions/new" className="text-amber-400 hover:underline">
              Create the first one!
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {auctions.map((a) => (
            <AuctionCard key={a.id} auction={a} />
          ))}
        </div>
      )}
    </div>
  );
}
