"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type {
  Business,
  Service,
  Faq,
  BusinessHours,
  DayHours,
  AppointmentRequest,
} from "@/lib/types";

const DAYS: { key: keyof BusinessHours; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

interface Props {
  business: Business;
  services: Service[];
  faqs: Faq[];
  appointments: AppointmentRequest[];
}

export default function BusinessEditor({ business, services, faqs, appointments }: Props) {
  const router = useRouter();

  // ----- Top-level business fields -----
  const [form, setForm] = useState<Business>(business);
  const [savingBiz, setSavingBiz] = useState(false);
  const [bizMsg, setBizMsg] = useState<string | null>(null);

  function update<K extends keyof Business>(key: K, value: Business[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function updateHours(day: keyof BusinessHours, hours: DayHours | null) {
    setForm((f) => {
      const next = { ...f.business_hours };
      if (hours === null) delete next[day];
      else next[day] = hours;
      return { ...f, business_hours: next };
    });
  }

  async function saveBusiness() {
    setSavingBiz(true);
    setBizMsg(null);
    try {
      const res = await fetch(`/api/business/${business.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          industry: form.industry,
          receptionist_phone: form.receptionist_phone,
          human_transfer_phone: form.human_transfer_phone,
          summary_email: form.summary_email,
          business_hours: form.business_hours,
          booking_rules: form.booking_rules,
          calendar_link: form.calendar_link,
          ai_greeting: form.ai_greeting,
          ai_fallback_message: form.ai_fallback_message,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to save");
      }
      setBizMsg("Saved");
      router.refresh();
    } catch (err) {
      setBizMsg(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSavingBiz(false);
      setTimeout(() => setBizMsg(null), 2500);
    }
  }

  async function deleteBusiness() {
    if (!confirm(`Delete ${business.name}? This cannot be undone.`)) return;
    const res = await fetch(`/api/business/${business.id}`, { method: "DELETE" });
    if (res.ok) router.push("/dashboard");
  }

  return (
    <div className="space-y-6">
      {/* ---------------------------------------------------------------- */}
      {/* Basics                                                            */}
      {/* ---------------------------------------------------------------- */}
      <section className="card space-y-4">
        <h2 className="text-lg font-medium">Basics</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Business name</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Industry</label>
            <input
              className="input"
              value={form.industry ?? ""}
              onChange={(e) => update("industry", e.target.value)}
            />
          </div>
          <div>
            <label className="label">
              Receptionist phone <span className="text-gray-400">(Twilio E.164)</span>
            </label>
            {/* TODO(Twilio): when you provision the number in Twilio, paste it here.
                Format must be E.164: e.g. +14155552671 */}
            <input
              className="input"
              placeholder="+14155552671"
              value={form.receptionist_phone ?? ""}
              onChange={(e) => update("receptionist_phone", e.target.value)}
            />
          </div>
          <div>
            <label className="label">
              Human transfer phone <span className="text-gray-400">(forward to owner)</span>
            </label>
            {/* TODO(Twilio): the AI uses Twilio's "transfer" verb to dial this number
                when it can't handle a call. */}
            <input
              className="input"
              placeholder="+14155551111"
              value={form.human_transfer_phone ?? ""}
              onChange={(e) => update("human_transfer_phone", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Summary email</label>
            <input
              className="input"
              type="email"
              placeholder="owner@business.com"
              value={form.summary_email ?? ""}
              onChange={(e) => update("summary_email", e.target.value)}
            />
          </div>
          <div>
            <label className="label">
              Calendar link <span className="text-gray-400">(Calendly / Google)</span>
            </label>
            {/* TODO(Calendly / Google Calendar): paste the public booking URL here.
                The AI can read this to text/email the link to callers, or you can
                replace this with a Google Calendar API integration later. */}
            <input
              className="input"
              placeholder="https://calendly.com/your-business/booking"
              value={form.calendar_link ?? ""}
              onChange={(e) => update("calendar_link", e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Hours                                                            */}
      {/* ---------------------------------------------------------------- */}
      <section className="card space-y-4">
        <h2 className="text-lg font-medium">Business hours</h2>
        <div className="grid gap-3">
          {DAYS.map(({ key, label }) => {
            const hours = form.business_hours[key];
            const closed = !hours || (hours as { closed?: boolean }).closed;
            const open = !closed ? (hours as { open: string; close: string }).open : "";
            const close = !closed ? (hours as { open: string; close: string }).close : "";
            return (
              <div key={key} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                <div className="text-sm font-medium">{label}</div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={!closed}
                    onChange={(e) =>
                      updateHours(
                        key,
                        e.target.checked
                          ? { open: open || "09:00", close: close || "17:00" }
                          : { closed: true }
                      )
                    }
                  />
                  Open
                </label>
                <input
                  type="time"
                  className="input"
                  disabled={!!closed}
                  value={open}
                  onChange={(e) =>
                    updateHours(key, { open: e.target.value, close: close || "17:00" })
                  }
                />
                <input
                  type="time"
                  className="input"
                  disabled={!!closed}
                  value={close}
                  onChange={(e) =>
                    updateHours(key, { open: open || "09:00", close: e.target.value })
                  }
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* AI behaviour                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section className="card space-y-4">
        <h2 className="text-lg font-medium">AI behaviour</h2>
        <div>
          <label className="label">AI greeting</label>
          {/* TODO(Vapi/Retell): this string is fed into the agent's first-turn
              system prompt. In Vapi this is `firstMessage`. In Retell it's `begin_message`. */}
          <textarea
            className="input min-h-[80px]"
            value={form.ai_greeting ?? ""}
            onChange={(e) => update("ai_greeting", e.target.value)}
            placeholder="Hi, thanks for calling…"
          />
        </div>
        <div>
          <label className="label">AI fallback message</label>
          {/* TODO(Vapi/Retell): used when the model can't understand or resolve
              the caller's request. Often paired with a transfer to human. */}
          <textarea
            className="input min-h-[80px]"
            value={form.ai_fallback_message ?? ""}
            onChange={(e) => update("ai_fallback_message", e.target.value)}
            placeholder="Sorry, I didn't catch that. Let me transfer you…"
          />
        </div>
        <div>
          <label className="label">Booking rules</label>
          <textarea
            className="input min-h-[120px]"
            value={form.booking_rules ?? ""}
            onChange={(e) => update("booking_rules", e.target.value)}
            placeholder="One bullet per line. e.g. Don't book within 30 minutes of close."
          />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary" onClick={saveBusiness} disabled={savingBiz}>
          {savingBiz ? "Saving…" : "Save changes"}
        </button>
        <button className="btn-danger ml-auto" onClick={deleteBusiness}>
          Delete business
        </button>
        {bizMsg && <span className="text-sm text-gray-600">{bizMsg}</span>}
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Appointment requests                                              */}
      {/* ---------------------------------------------------------------- */}
      <AppointmentsEditor businessId={business.id} initial={appointments} />

      {/* ---------------------------------------------------------------- */}
      {/* Services                                                          */}
      {/* ---------------------------------------------------------------- */}
      <ServicesEditor businessId={business.id} initial={services} />

      {/* ---------------------------------------------------------------- */}
      {/* FAQs                                                              */}
      {/* ---------------------------------------------------------------- */}
      <FaqsEditor businessId={business.id} initial={faqs} />
    </div>
  );
}

// ----------------------------------------------------------------------------
// Appointment requests
//
// Everything the AI books during a call lands here as "pending" — nothing is
// ever auto-confirmed. The AI's booking tool now flags requests that fall
// outside business hours or overlap another booking (see
// /api/book-appointment), which shows up below as a highlighted note. A
// human reviews and confirms/cancels each one; this is the only place in the
// app that actually shows appointment requests.
// ----------------------------------------------------------------------------
function AppointmentsEditor({
  businessId,
  initial,
}: {
  businessId: string;
  initial: AppointmentRequest[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<AppointmentRequest[]>(initial);
  const [busyId, setBusyId] = useState<string | null>(null);

  // When router.refresh() re-renders the server component with fresh data,
  // adopt it — otherwise this list keeps showing whatever it was first
  // rendered with and edits look like they "didn't save" after a refresh.
  useEffect(() => setItems(initial), [initial]);

  async function setStatus(id: string, status: AppointmentRequest["status"]) {
    setBusyId(id);
    const res = await fetch(`/api/business/${businessId}/appointments/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setItems((arr) => arr.map((a) => (a.id === id ? { ...a, status } : a)));
      router.refresh();
    } else {
      const body = await res.json().catch(() => ({}));
      alert(`Couldn't update the appointment: ${body.error ?? res.statusText}`);
    }
    setBusyId(null);
  }

  const pendingCount = items.filter((a) => a.status === "pending").length;

  return (
    <section className="card space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-medium">Appointment requests</h2>
        {pendingCount > 0 && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            {pendingCount} pending
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">
          No appointment requests yet. These show up here as soon as the AI books one on a call.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((a) => {
            const flagged =
              !!a.notes &&
              (a.notes.startsWith("[OUTSIDE BUSINESS HOURS]") ||
                a.notes.startsWith("[POSSIBLE DOUBLE-BOOK]") ||
                a.notes.startsWith("[DATE IN PAST]"));
            return (
              <div
                key={a.id}
                className={`rounded-md border p-3 ${
                  flagged ? "border-amber-300 bg-amber-50" : "border-gray-200"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-medium">
                      {a.customer_name}{" "}
                      <span className="font-normal text-gray-500">· {a.customer_phone}</span>
                    </div>
                    <div className="text-sm text-gray-600">
                      {a.service ?? "No service specified"}
                      {" — "}
                      {a.appointment_date ?? "no date"}{" "}
                      {a.appointment_time ? a.appointment_time.slice(0, 5) : ""}
                    </div>
                    {a.notes && (
                      <div
                        className={`mt-1 text-sm ${
                          flagged ? "font-medium text-amber-800" : "text-gray-500"
                        }`}
                      >
                        {a.notes}
                      </div>
                    )}
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    className="btn-secondary"
                    disabled={busyId === a.id || a.status === "confirmed"}
                    onClick={() => setStatus(a.id, "confirmed")}
                  >
                    Confirm
                  </button>
                  <button
                    className="btn-secondary"
                    disabled={busyId === a.id || a.status === "cancelled"}
                    onClick={() => setStatus(a.id, "cancelled")}
                  >
                    Cancel
                  </button>
                  {a.status !== "pending" && (
                    <button
                      className="btn-secondary"
                      disabled={busyId === a.id}
                      onClick={() => setStatus(a.id, "pending")}
                    >
                      Reset to pending
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function StatusBadge({ status }: { status: AppointmentRequest["status"] }) {
  const styles: Record<AppointmentRequest["status"], string> = {
    pending: "bg-amber-100 text-amber-800",
    confirmed: "bg-green-100 text-green-800",
    cancelled: "bg-gray-100 text-gray-600",
  };
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${styles[status]}`}>
      {status}
    </span>
  );
}

// ----------------------------------------------------------------------------
// Services
// ----------------------------------------------------------------------------
function ServicesEditor({
  businessId,
  initial,
}: {
  businessId: string;
  initial: Service[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<Service[]>(initial);
  const [busy, setBusy] = useState(false);

  // Adopt fresh server data after router.refresh() (see AppointmentsEditor).
  useEffect(() => setItems(initial), [initial]);

  function patch(id: string, partial: Partial<Service>) {
    setItems((arr) => arr.map((s) => (s.id === id ? { ...s, ...partial } : s)));
  }

  async function addService() {
    setBusy(true);
    const res = await fetch(`/api/business/${businessId}/services`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "New service",
        description: "",
        price_cents: 0,
        duration_minutes: 30,
      }),
    });
    setBusy(false);
    if (res.ok) {
      const created: Service = await res.json();
      setItems((arr) => [...arr, created]);
      router.refresh();
    }
  }

  async function saveService(s: Service) {
    setBusy(true);
    await fetch(`/api/business/${businessId}/services/${s.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: s.name,
        description: s.description,
        price_cents: s.price_cents,
        duration_minutes: s.duration_minutes,
      }),
    });
    setBusy(false);
    router.refresh();
  }

  async function deleteService(id: string) {
    if (!confirm("Delete this service?")) return;
    setBusy(true);
    await fetch(`/api/business/${businessId}/services/${id}`, { method: "DELETE" });
    setItems((arr) => arr.filter((s) => s.id !== id));
    setBusy(false);
    router.refresh();
  }

  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Services</h2>
        <button className="btn-secondary" onClick={addService} disabled={busy}>
          + Add service
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No services yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((s) => (
            <div
              key={s.id}
              className="grid grid-cols-1 gap-2 rounded-md border border-gray-200 p-3 sm:grid-cols-12"
            >
              <input
                className="input sm:col-span-3"
                value={s.name}
                onChange={(e) => patch(s.id, { name: e.target.value })}
                placeholder="Name"
              />
              <input
                className="input sm:col-span-5"
                value={s.description ?? ""}
                onChange={(e) => patch(s.id, { description: e.target.value })}
                placeholder="Description"
              />
              <input
                className="input sm:col-span-2"
                type="number"
                min={0}
                value={s.price_cents != null ? s.price_cents / 100 : ""}
                onChange={(e) =>
                  patch(s.id, {
                    price_cents:
                      e.target.value === "" ? null : Math.round(Number(e.target.value) * 100),
                  })
                }
                placeholder="Price ($)"
              />
              <input
                className="input sm:col-span-1"
                type="number"
                min={0}
                value={s.duration_minutes ?? ""}
                onChange={(e) =>
                  patch(s.id, {
                    duration_minutes: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                placeholder="Min"
              />
              <div className="flex gap-2 sm:col-span-1">
                <button
                  className="btn-primary w-full"
                  onClick={() => saveService(s)}
                  disabled={busy}
                  title="Save"
                >
                  Save
                </button>
              </div>
              <button
                className="btn-danger sm:col-span-12"
                onClick={() => deleteService(s.id)}
                disabled={busy}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ----------------------------------------------------------------------------
// FAQs
// ----------------------------------------------------------------------------
function FaqsEditor({
  businessId,
  initial,
}: {
  businessId: string;
  initial: Faq[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<Faq[]>(initial);
  const [busy, setBusy] = useState(false);

  // Adopt fresh server data after router.refresh() (see AppointmentsEditor).
  useEffect(() => setItems(initial), [initial]);

  function patch(id: string, partial: Partial<Faq>) {
    setItems((arr) => arr.map((f) => (f.id === id ? { ...f, ...partial } : f)));
  }

  async function addFaq() {
    setBusy(true);
    const res = await fetch(`/api/business/${businessId}/faqs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: "New question", answer: "" }),
    });
    setBusy(false);
    if (res.ok) {
      const created: Faq = await res.json();
      setItems((arr) => [...arr, created]);
      router.refresh();
    }
  }

  async function saveFaq(f: Faq) {
    setBusy(true);
    await fetch(`/api/business/${businessId}/faqs/${f.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: f.question, answer: f.answer }),
    });
    setBusy(false);
    router.refresh();
  }

  async function deleteFaq(id: string) {
    if (!confirm("Delete this FAQ?")) return;
    setBusy(true);
    await fetch(`/api/business/${businessId}/faqs/${id}`, { method: "DELETE" });
    setItems((arr) => arr.filter((f) => f.id !== id));
    setBusy(false);
    router.refresh();
  }

  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">FAQs</h2>
        <button className="btn-secondary" onClick={addFaq} disabled={busy}>
          + Add FAQ
        </button>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No FAQs yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((f) => (
            <div
              key={f.id}
              className="space-y-2 rounded-md border border-gray-200 p-3"
            >
              <input
                className="input"
                value={f.question}
                onChange={(e) => patch(f.id, { question: e.target.value })}
                placeholder="Question"
              />
              <textarea
                className="input min-h-[80px]"
                value={f.answer}
                onChange={(e) => patch(f.id, { answer: e.target.value })}
                placeholder="Answer"
              />
              <div className="flex gap-2">
                <button className="btn-primary" onClick={() => saveFaq(f)} disabled={busy}>
                  Save
                </button>
                <button className="btn-danger" onClick={() => deleteFaq(f.id)} disabled={busy}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
