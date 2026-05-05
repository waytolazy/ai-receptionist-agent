# Troubleshooting

Every error you've already hit, and how it was fixed. When something
breaks, check here first.

## Local dev

### `npm error code EEXIST` / `EACCES: permission denied, mkdir '~/.npm/...'`

Old `sudo npm install` left files owned by root.

```bash
sudo chown -R $(whoami) ~/.npm
```

### Dashboard shows "No businesses yet" but Supabase has rows

Three usual suspects, in order:

1. You started `npm run dev` BEFORE saving `.env.local`. Restart it (Ctrl+C, `npm run dev`).
2. Wrong key in `.env.local` — make sure `SUPABASE_SERVICE_ROLE_KEY` is the secret one (`sb_secret_...`), not the publishable.
3. `NEXT_PUBLIC_SUPABASE_URL` has a trailing slash or path. Should be exactly `https://xxxxx.supabase.co` — no `/`, no `/rest/v1`.

### `Failed to fetch businesses {code: 'PGRST125', message: 'Invalid path specified in request URL'}`

Same as #3 above — fix the URL.

### Edits save in Supabase but UI doesn't update

Browser cache. Hit **Cmd+Shift+R** for a hard refresh.

## Deployed app

### Deployed dashboard is empty, localhost works

Env vars not set in Vercel. Project Settings → Environment Variables →
add the three Supabase vars → redeploy with `npx vercel --prod`.

### `vercel: command not found`

Use `npx vercel` instead. No global install needed.

## Vapi

### AI quotes wrong prices ($250 instead of $299)

The model can't fetch URLs from the system prompt. You probably linked
the `/config` endpoint instead of inlining the data.

Fix: paste the actual services list (with prices) directly into the
system prompt. See [04-vapi-setup.md](04-vapi-setup.md).

### Booking tool fires but nothing in `appointment_requests`

Vapi wraps tool args in `message.toolCallList[*].function.arguments`,
not at the top level. The route handler accepts both shapes — but if
you've modified it, check that you're parsing the Vapi shape correctly.

Also: Vapi requires the response to be `{ results: [{ toolCallId, result }] }`.
If you return just `{ ok: true }`, Vapi will retry and the assistant
hangs.

### 80 call_logs from one call

Server Messages has too many event types checked. Vapi sends a webhook
on each one (transcripts, status updates, conversation updates...).
Uncheck everything except `end-of-call-report`.

### AI doesn't book at all, just says "let me try that again"

Tool isn't attached to the assistant, or the tool's response shape is
wrong. Check Vapi → Logs → click your call → "Tools" tab. If it shows
"Failed" or "Timeout", the webhook has a bug.

### Call shows "Completed successfully" but nothing in Supabase

"Completed" in Vapi means the HTTP call succeeded, not that we saved a
row. Check Vercel logs (Vercel dashboard → Project → Deployments →
latest → Functions tab) for errors from the route handler.

### AI sounds robotic / monotone

In Vapi → Voice tab, switch provider to 11labs. Pick a more natural
voice ID. Bump stability to 0.5 and similarity to 0.75.

### AI takes 3+ seconds to respond

- Switch model to Claude Haiku 4.5 (fastest)
- Reduce system prompt length
- Switch transcriber to Deepgram Nova 2 (Vapi → Transcriber tab)

## Webhooks

### `business_id is required` from /api/call-summary

The Server URL on the assistant is missing the `?business_id=...` query
param. Add it back (publishing other changes sometimes resets it).

### Email summaries never arrive

`RESEND_API_KEY` not set in Vercel env vars — handler logs to console
and returns success. Add the key (free tier at resend.com), redeploy.

Also check the business has a `summary_email` set in admin.

## Stripe

### "Unable to complete transaction: prepaid cards not supported"

Stripe (and Google Workspace) blocks prepaid cards for subscriptions.
Use a real debit/credit card or skip those services. See alternatives in
[10-pricing-and-sales.md](10-pricing-and-sales.md).

## Cold email

### Gmail keeps marking sends as spam

Sending too many too fast from a cold address. Send 3-5/day for the
first week to warm the inbox. Don't include unsubscribe footers or
tracking pixels — they trigger filters.

### Replies but no closes

Demo isn't compelling, OR price is wrong, OR you're emailing the wrong
people. Check: do replies say "I have a receptionist" (wrong target),
"too expensive" (price issue), or "looks cool but..." (demo issue)?
