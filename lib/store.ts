export interface Bid {
  id: string;
  bidder: string;
  amount: number;
  timestamp: number;
}

export interface Auction {
  id: string;
  title: string;
  description: string;
  startingPrice: number;
  currentPrice: number;
  endsAt: number; // epoch ms
  createdAt: number;
  bids: Bid[];
  winner: string | null;
  status: "active" | "ended";
}

export type AuctionEvent =
  | { type: "bid"; auction: Auction }
  | { type: "ended"; auction: Auction };

// ── Singleton store ──────────────────────────────────────────────────────────
// Node.js is single-threaded so Map mutations are atomic with respect to
// other synchronous JS code.  We keep the critical bid-placement path fully
// synchronous so there is no TOCTOU window.

const auctions = new Map<string, Auction>();

// SSE listener sets, keyed by auction id
const listeners = new Map<string, Set<(e: AuctionEvent) => void>>();

// ── Seed a couple of demo auctions ───────────────────────────────────────────
function seedAuctions() {
  const now = Date.now();
  const demos: Auction[] = [
    {
      id: "demo-1",
      title: "Vintage Leica M3 Camera",
      description:
        "A pristine 1957 Leica M3 double-stroke in excellent working condition. Comes with original leather case.",
      startingPrice: 800,
      currentPrice: 800,
      endsAt: now + 5 * 60 * 1000, // 5 min from boot
      createdAt: now,
      bids: [],
      winner: null,
      status: "active",
    },
    {
      id: "demo-2",
      title: "1969 Gibson Les Paul Custom",
      description:
        "All-original black beauty with PAF humbuckers. Minor buckle rash, otherwise clean.",
      startingPrice: 12000,
      currentPrice: 12000,
      endsAt: now + 10 * 60 * 1000, // 10 min from boot
      createdAt: now,
      bids: [],
      winner: null,
      status: "active",
    },
  ];
  for (const a of demos) auctions.set(a.id, a);
}

// Guard against re-seeding on hot reload in dev
if (!auctions.has("demo-1")) seedAuctions();

// ── Expiry sweep ─────────────────────────────────────────────────────────────
// Runs every second; finalises auctions whose endsAt has passed.
setInterval(() => {
  const now = Date.now();
  for (const auction of auctions.values()) {
    if (auction.status === "active" && now >= auction.endsAt) {
      auction.status = "ended";
      auction.winner =
        auction.bids.length > 0
          ? auction.bids[auction.bids.length - 1].bidder
          : null;
      broadcast(auction.id, { type: "ended", auction: snapshot(auction) });
    }
  }
}, 1000);

// ── Helpers ──────────────────────────────────────────────────────────────────
function snapshot(a: Auction): Auction {
  return { ...a, bids: [...a.bids] };
}

function broadcast(id: string, event: AuctionEvent) {
  const set = listeners.get(id);
  if (!set) return;
  for (const fn of set) fn(event);
}

// ── Public API ───────────────────────────────────────────────────────────────
export function listAuctions(): Auction[] {
  return Array.from(auctions.values())
    .map(snapshot)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function getAuction(id: string): Auction | null {
  const a = auctions.get(id);
  return a ? snapshot(a) : null;
}

export interface CreateAuctionInput {
  title: string;
  description: string;
  startingPrice: number;
  durationSeconds: number;
}

export function createAuction(input: CreateAuctionInput): Auction {
  const id = `auction-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const now = Date.now();
  const auction: Auction = {
    id,
    title: input.title,
    description: input.description,
    startingPrice: input.startingPrice,
    currentPrice: input.startingPrice,
    endsAt: now + input.durationSeconds * 1000,
    createdAt: now,
    bids: [],
    winner: null,
    status: "active",
  };
  auctions.set(id, auction);
  return snapshot(auction);
}

export type BidResult =
  | { ok: true; auction: Auction }
  | { ok: false; error: string };

const EXTENSION_SECS = 20;

export function placeBid(
  auctionId: string,
  bidder: string,
  amount: number
): BidResult {
  // Everything here is synchronous — no async gaps, so no race conditions.
  const auction = auctions.get(auctionId);
  if (!auction) return { ok: false, error: "Auction not found." };

  const now = Date.now();

  if (auction.status === "ended" || now >= auction.endsAt) {
    // Finalise in case expiry sweep hasn't fired yet
    if (auction.status !== "ended") {
      auction.status = "ended";
      auction.winner =
        auction.bids.length > 0
          ? auction.bids[auction.bids.length - 1].bidder
          : null;
      broadcast(auctionId, { type: "ended", auction: snapshot(auction) });
    }
    return { ok: false, error: "Auction has ended." };
  }

  if (amount <= auction.currentPrice) {
    return {
      ok: false,
      error: `Bid must be higher than the current price of $${auction.currentPrice}.`,
    };
  }

  // 20-second extension rule
  const remaining = auction.endsAt - now;
  if (remaining < EXTENSION_SECS * 1000) {
    auction.endsAt = now + EXTENSION_SECS * 1000;
  }

  const bid: Bid = {
    id: `bid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    bidder,
    amount,
    timestamp: now,
  };

  auction.bids.push(bid);
  auction.currentPrice = amount;

  const snap = snapshot(auction);
  broadcast(auctionId, { type: "bid", auction: snap });

  return { ok: true, auction: snap };
}

// ── SSE subscription ─────────────────────────────────────────────────────────
export function subscribe(
  id: string,
  fn: (e: AuctionEvent) => void
): () => void {
  if (!listeners.has(id)) listeners.set(id, new Set());
  listeners.get(id)!.add(fn);
  return () => {
    listeners.get(id)?.delete(fn);
  };
}
