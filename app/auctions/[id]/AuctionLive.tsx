"use client";

import { useEffect, useState, useRef, FormEvent } from "react";
import Link from "next/link";
import type { Auction } from "@/lib/store";

function useCountdown(endsAt: number) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, endsAt - Date.now())
  );

  useEffect(() => {
    if (remaining === 0) return;
    const id = setInterval(() => {
      setRemaining(Math.max(0, endsAt - Date.now()));
    }, 250);
    return () => clearInterval(id);
  }, [endsAt, remaining]);

  return remaining;
}

function Countdown({ endsAt, ended }: { endsAt: number; ended: boolean }) {
  const remaining = useCountdown(endsAt);

  if (ended) {
    return (
      <span className="text-gray-400 font-mono text-4xl font-bold">
        Auction ended
      </span>
    );
  }

  const totalSecs = Math.ceil(remaining / 1000);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  const parts = hrs > 0
    ? [hrs, mins, secs]
    : [mins, secs];

  const str = parts.map((p) => String(p).padStart(2, "0")).join(":");

  const urgent = remaining < 20000 && remaining > 0;
  const warning = remaining < 60000 && remaining >= 20000;

  return (
    <span
      className={`font-mono text-4xl font-bold tabular-nums ${
        urgent
          ? "text-red-400 animate-pulse"
          : warning
          ? "text-amber-400"
          : "text-white"
      }`}
    >
      {str}
    </span>
  );
}

function BidRow({
  bid,
  index,
  total,
}: {
  bid: Auction["bids"][0];
  index: number;
  total: number;
}) {
  const isTop = index === total - 1;
  return (
    <div
      className={`flex justify-between items-center py-2.5 px-3 rounded-lg text-sm ${
        isTop ? "bg-amber-900/30 border border-amber-700/50" : "bg-gray-800/50"
      }`}
    >
      <div className="flex items-center gap-2">
        {isTop && (
          <span className="text-xs font-bold text-amber-400 uppercase tracking-wide">
            Leading
          </span>
        )}
        <span className={isTop ? "text-white font-medium" : "text-gray-300"}>
          {bid.bidder}
        </span>
      </div>
      <div className="text-right">
        <span
          className={`font-bold ${isTop ? "text-amber-400" : "text-gray-200"}`}
        >
          ${bid.amount.toLocaleString()}
        </span>
        <span className="text-gray-500 text-xs ml-2">
          {new Date(bid.timestamp).toLocaleTimeString()}
        </span>
      </div>
    </div>
  );
}

export default function AuctionLive({
  initialAuction,
}: {
  initialAuction: Auction;
}) {
  const [auction, setAuction] = useState<Auction>(initialAuction);
  const [bidder, setBidder] = useState("");
  const [amount, setAmount] = useState("");
  const [bidError, setBidError] = useState("");
  const [bidSuccess, setBidSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [connected, setConnected] = useState(false);
  const bidListRef = useRef<HTMLDivElement>(null);

  // SSE connection
  useEffect(() => {
    if (auction.status === "ended") return;

    const es = new EventSource(`/api/auctions/${auction.id}/stream`);

    es.onopen = () => setConnected(true);

    es.onmessage = (event) => {
      const data = JSON.parse(event.data) as
        | { type: "init"; auction: Auction }
        | { type: "bid"; auction: Auction }
        | { type: "ended"; auction: Auction };

      setAuction(data.auction);
    };

    es.onerror = () => {
      setConnected(false);
      // EventSource auto-reconnects
    };

    return () => {
      es.close();
      setConnected(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auction.id, auction.status]);

  // Scroll bid list to bottom on new bids
  useEffect(() => {
    if (bidListRef.current) {
      bidListRef.current.scrollTop = bidListRef.current.scrollHeight;
    }
  }, [auction.bids.length]);

  async function handleBid(e: FormEvent) {
    e.preventDefault();
    setBidError("");
    setBidSuccess("");
    setSubmitting(true);

    try {
      const res = await fetch(`/api/auctions/${auction.id}/bids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bidder, amount: Number(amount) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBidError(data.error ?? "Something went wrong.");
      } else {
        setBidSuccess(`Bid of $${Number(amount).toLocaleString()} placed!`);
        setAmount("");
        // Auction update comes via SSE
      }
    } catch {
      setBidError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const isEnded = auction.status === "ended";
  const suggestedBid = auction.currentPrice + 1;

  return (
    <div>
      {/* Back link */}
      <Link
        href="/"
        className="text-gray-500 hover:text-gray-300 text-sm flex items-center gap-1 mb-6 transition-colors"
      >
        ← All auctions
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left — main info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Header */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h1 className="text-2xl font-bold text-white">{auction.title}</h1>
              <span
                className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                  isEnded
                    ? "bg-gray-800 text-gray-400"
                    : "bg-green-900/60 text-green-400"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isEnded ? "bg-gray-500" : "bg-green-400 animate-pulse"
                  }`}
                />
                {isEnded ? "Ended" : "Live"}
              </span>
            </div>

            {auction.description && (
              <p className="text-gray-400 text-sm leading-relaxed">
                {auction.description}
              </p>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                Current Bid
              </p>
              <p className="text-2xl font-bold text-amber-400">
                ${auction.currentPrice.toLocaleString()}
              </p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                Total Bids
              </p>
              <p className="text-2xl font-bold text-white">
                {auction.bids.length}
              </p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">
                Time Left
              </p>
              <Countdown endsAt={auction.endsAt} ended={isEnded} />
            </div>
          </div>

          {/* Winner banner */}
          {isEnded && (
            <div
              className={`rounded-xl p-5 text-center border ${
                auction.winner
                  ? "bg-amber-900/20 border-amber-700/50"
                  : "bg-gray-900 border-gray-800"
              }`}
            >
              {auction.winner ? (
                <>
                  <p className="text-3xl mb-1">🏆</p>
                  <p className="text-xl font-bold text-amber-400">
                    {auction.winner} won!
                  </p>
                  <p className="text-gray-400 text-sm mt-1">
                    Final price: ${auction.currentPrice.toLocaleString()}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-3xl mb-1">🔨</p>
                  <p className="text-xl font-bold text-gray-300">
                    No bids — auction ended.
                  </p>
                </>
              )}
            </div>
          )}

          {/* Bid list */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h2 className="font-semibold text-gray-200 mb-3">
              Bid History
              {auction.bids.length > 0 && (
                <span className="ml-2 text-gray-500 text-sm font-normal">
                  ({auction.bids.length})
                </span>
              )}
            </h2>

            {auction.bids.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-6">
                No bids yet. Be the first!
              </p>
            ) : (
              <div
                ref={bidListRef}
                className="space-y-1.5 max-h-72 overflow-y-auto pr-1"
              >
                {[...auction.bids].reverse().map((bid, i) => (
                  <BidRow
                    key={bid.id}
                    bid={bid}
                    index={auction.bids.length - 1 - i}
                    total={auction.bids.length}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right — bid form */}
        <div className="space-y-4">
          {/* Connection indicator */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span
              className={`w-2 h-2 rounded-full ${
                isEnded
                  ? "bg-gray-600"
                  : connected
                  ? "bg-green-500 animate-pulse"
                  : "bg-yellow-500"
              }`}
            />
            {isEnded
              ? "Auction closed"
              : connected
              ? "Connected — live updates on"
              : "Connecting…"}
          </div>

          {!isEnded ? (
            <form
              onSubmit={handleBid}
              className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4"
            >
              <h2 className="font-semibold text-gray-200">Place a Bid</h2>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Your name
                </label>
                <input
                  type="text"
                  required
                  value={bidder}
                  onChange={(e) => setBidder(e.target.value)}
                  placeholder="Alice"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 transition-colors text-sm"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-400 mb-1">
                  Bid amount ($)
                </label>
                <input
                  type="number"
                  required
                  min={suggestedBid}
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={String(suggestedBid)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 transition-colors text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum: ${suggestedBid.toLocaleString()}
                </p>
              </div>

              {bidError && (
                <p className="text-red-400 text-xs bg-red-900/30 px-3 py-2 rounded-lg">
                  {bidError}
                </p>
              )}
              {bidSuccess && (
                <p className="text-green-400 text-xs bg-green-900/30 px-3 py-2 rounded-lg">
                  {bidSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-amber-400 text-gray-900 py-2.5 rounded-lg font-semibold hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                {submitting ? "Placing bid…" : "Place Bid"}
              </button>

              <p className="text-xs text-gray-600 text-center">
                Bidding in the last 20s extends the auction by 20s.
              </p>
            </form>
          ) : (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
              <p className="text-gray-400 text-sm">Bidding is closed.</p>
              <Link
                href="/auctions/new"
                className="mt-3 inline-block bg-amber-400 text-gray-900 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-300 transition-colors"
              >
                Create new auction
              </Link>
            </div>
          )}

          {/* Auction meta */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-xs text-gray-500 space-y-1.5">
            <div className="flex justify-between">
              <span>Starting price</span>
              <span className="text-gray-400">
                ${auction.startingPrice.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Created</span>
              <span className="text-gray-400">
                {new Date(auction.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Ends at</span>
              <span className="text-gray-400">
                {new Date(auction.endsAt).toLocaleTimeString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
