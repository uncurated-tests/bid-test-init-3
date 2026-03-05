"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function NewAuctionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    startingPrice: "",
    durationSeconds: "300",
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auctions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          startingPrice: Number(form.startingPrice),
          durationSeconds: Number(form.durationSeconds),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      router.push(`/auctions/${data.id}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function field(
    label: string,
    key: keyof typeof form,
    props: React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement> = {}
  ) {
    const isTextarea = key === "description";
    const sharedClass =
      "w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-amber-400 transition-colors";
    return (
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1">
          {label}
        </label>
        {isTextarea ? (
          <textarea
            className={sharedClass + " resize-none h-24"}
            value={form[key]}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
          />
        ) : (
          <input
            className={sharedClass}
            value={form[key]}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-6">Create Auction</h1>
      <form
        onSubmit={handleSubmit}
        className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-5"
      >
        {field("Title", "title", {
          required: true,
          placeholder: "e.g. Vintage Leica M3",
        })}
        {field("Description", "description", {
          placeholder: "Optional — describe the item",
        })}

        <div className="grid grid-cols-2 gap-4">
          {field("Starting Price ($)", "startingPrice", {
            type: "number",
            required: true,
            min: "1",
            step: "1",
            placeholder: "100",
          })}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">
              Duration
            </label>
            <select
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-amber-400 transition-colors"
              value={form.durationSeconds}
              onChange={(e) =>
                setForm((f) => ({ ...f, durationSeconds: e.target.value }))
              }
            >
              <option value="60">1 minute</option>
              <option value="300">5 minutes</option>
              <option value="600">10 minutes</option>
              <option value="1800">30 minutes</option>
              <option value="3600">1 hour</option>
            </select>
          </div>
        </div>

        {error && (
          <p className="text-red-400 text-sm bg-red-900/30 px-3 py-2 rounded-lg">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-amber-400 text-gray-900 py-2.5 rounded-lg font-semibold hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? "Creating…" : "Create Auction"}
        </button>
      </form>
    </div>
  );
}
