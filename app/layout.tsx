import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveBid — Real-time Auctions",
  description: "Place bids and watch auctions live.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 min-h-screen">
        <header className="border-b border-gray-800 bg-gray-900">
          <nav className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
            <Link href="/" className="text-xl font-bold text-amber-400 tracking-tight">
              LiveBid
            </Link>
            <Link
              href="/auctions/new"
              className="bg-amber-400 text-gray-900 px-4 py-1.5 rounded-lg text-sm font-semibold hover:bg-amber-300 transition-colors"
            >
              + New Auction
            </Link>
          </nav>
        </header>
        <main className="max-w-5xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
