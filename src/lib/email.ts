// Thin wrapper around Resend for sending call summary emails to business owners.
// Swap this out for SendGrid / Postmark / SES / Mailgun if you prefer — the only
// place we call sendSummaryEmail() is in /api/call-summary.

import { Resend } from "resend";

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resendClient) resendClient = new Resend(process.env.RESEND_API_KEY);
  return resendClient;
}

export interface SummaryEmail {
  to: string;
  businessName: string;
  callerName?: string | null;
  callerPhone?: string | null;
  summary: string;
  durationSeconds?: number | null;
}

export async function sendSummaryEmail(payload: SummaryEmail): Promise<void> {
  const resend = getResend();
  const from = process.env.SUMMARY_FROM_EMAIL ?? "receptionist@example.com";

  if (!resend) {
    // No-op fallback so local dev works without an email provider configured.
    // eslint-disable-next-line no-console
    console.warn(
      "[email] RESEND_API_KEY not set — skipping email send. Payload:",
      payload
    );
    return;
  }

  const subject = `New call summary for ${payload.businessName}`;
  const html = renderSummaryHtml(payload);

  await resend.emails.send({
    from,
    to: payload.to,
    subject,
    html,
  });
}

function renderSummaryHtml(p: SummaryEmail): string {
  const minutes =
    p.durationSeconds != null ? Math.round(p.durationSeconds / 60) : null;
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width:560px;">
      <h2>New call for ${escape(p.businessName)}</h2>
      <p style="color:#444;">
        ${p.callerName ? `<strong>${escape(p.callerName)}</strong>` : "Unknown caller"}
        ${p.callerPhone ? ` &middot; ${escape(p.callerPhone)}` : ""}
        ${minutes != null ? ` &middot; ${minutes} min` : ""}
      </p>
      <h3>Summary</h3>
      <p style="white-space:pre-wrap;">${escape(p.summary)}</p>
      <hr/>
      <p style="color:#888; font-size:12px;">
        Sent by your AI receptionist.
      </p>
    </div>
  `;
}

function escape(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
