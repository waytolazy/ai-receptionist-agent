# Docs

Everything you need to run the AI receptionist business. Read in order if
you're new; jump to the file you need otherwise.

## Reading order

1. **[01-architecture.md](01-architecture.md)** — how the pieces fit together (Next.js + Supabase + Vapi + Twilio).
2. **[02-local-setup.md](02-local-setup.md)** — get the app running on your laptop.
3. **[03-deploy.md](03-deploy.md)** — push to Vercel so Vapi can reach your webhooks.
4. **[04-vapi-setup.md](04-vapi-setup.md)** — configure the AI assistant, tools, and server URL.
5. **[05-twilio-numbers.md](05-twilio-numbers.md)** — provision phone numbers for clients.
6. **[06-add-new-client.md](06-add-new-client.md)** — the operational playbook for onboarding each new paying business.
7. **[07-database.md](07-database.md)** — table schema, common queries, how to add columns.
8. **[08-webhooks.md](08-webhooks.md)** — how `/api/call-summary` and `/api/book-appointment` work.
9. **[09-troubleshooting.md](09-troubleshooting.md)** — every error you've already hit and how it was fixed.
10. **[10-pricing-and-sales.md](10-pricing-and-sales.md)** — what to charge and how to close.
11. **[11-email-outreach.md](11-email-outreach.md)** — the cold email playbook with templates.
12. **[12-security-before-launch.md](12-security-before-launch.md)** — what to lock down before a paying customer goes live.
13. **[13-growth-roadmap.md](13-growth-roadmap.md)** — what to build at 1, 5, 10, 25 clients.

## At a glance

- **Code lives in:** `/Users/bradychrisman/Desktop/githubprojects/AI receptionist`
- **Live URL:** https://ai-receptionist-red.vercel.app
- **Admin dashboard:** https://ai-receptionist-red.vercel.app/dashboard
- **Database:** Supabase (`waytolazy's Project`)
- **Voice agent:** Vapi (assistant: "Shine Auto Detailing" / "Appointment Receptionist")
- **Phone numbers:** Vapi-purchased (or Twilio imported)
- **Deployments:** `npx vercel --prod`

## Single-business UUID for testing

The seeded auto detailing business: `11111111-1111-1111-1111-111111111111`

Use this in any URL or webhook query param while testing.
