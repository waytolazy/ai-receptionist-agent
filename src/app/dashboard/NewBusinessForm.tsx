"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewBusinessForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [industry, setIndustry] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), industry: industry.trim() || null }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to create business");
      }
      const created = await res.json();
      // Drop straight into the editor for the new business.
      router.push(`/business/${created.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-3">
      <div className="sm:col-span-1">
        <label className="label" htmlFor="biz-name">Business name</label>
        <input
          id="biz-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Shine Auto Detailing"
          required
        />
      </div>
      <div className="sm:col-span-1">
        <label className="label" htmlFor="biz-industry">Industry</label>
        <input
          id="biz-industry"
          className="input"
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          placeholder="Auto Detailing"
        />
      </div>
      <div className="flex items-end">
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={busy}>
          {busy ? "Creating…" : "Create"}
        </button>
      </div>
      {error && <p className="sm:col-span-3 text-sm text-red-600">{error}</p>}
    </form>
  );
}
