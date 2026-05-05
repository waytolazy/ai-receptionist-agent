// Shared types for the AI Receptionist app.
// Keep these in sync with supabase/schema.sql.

export type DayHours =
  | { closed: true }
  | { open: string; close: string };  // "HH:MM" 24h format

export type BusinessHours = Partial<Record<
  "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun",
  DayHours
>>;

export interface Business {
  id: string;
  name: string;
  industry: string | null;
  receptionist_phone: string | null;
  human_transfer_phone: string | null;
  summary_email: string | null;
  business_hours: BusinessHours;
  booking_rules: string | null;
  calendar_link: string | null;
  ai_greeting: string | null;
  ai_fallback_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price_cents: number | null;
  duration_minutes: number | null;
  created_at: string;
}

export interface Faq {
  id: string;
  business_id: string;
  question: string;
  answer: string;
  created_at: string;
}

export interface CallLog {
  id: string;
  business_id: string;
  caller_phone: string | null;
  caller_name: string | null;
  duration_seconds: number | null;
  summary: string | null;
  transcript: string | null;
  raw_payload: unknown;
  call_started_at: string | null;
  created_at: string;
}

export interface AppointmentRequest {
  id: string;
  business_id: string;
  customer_name: string;
  customer_phone: string;
  service: string | null;
  appointment_date: string | null;
  appointment_time: string | null;
  notes: string | null;
  status: "pending" | "confirmed" | "cancelled";
  created_at: string;
}

// The full bundle returned from /api/business/[id]/config — this is what you'd
// hand to Vapi/Retell to drive the AI agent's behavior.
export interface BusinessConfig {
  business: Business;
  services: Service[];
  faqs: Faq[];
}
