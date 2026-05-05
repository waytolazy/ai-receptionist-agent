# Webhooks

Two endpoints. Both POST. Both receive data from Vapi (or Retell).

## `POST /api/call-summary`

Fired by the assistant's **Server URL** at end of every call.

### URL pattern

```
https://ai-receptionist-red.vercel.app/api/call-summary?business_id=<UUID>
```

The `?business_id=...` query param tells us which client the call was
for. Each Vapi assistant has this URL with their own business UUID baked
in.

### What it does

1. Reads the request body
2. Checks `message.type` — only acts on `end-of-call-report` (Vapi) or
   `call_ended` (Retell). Everything else returns `{ok: true, ignored: ...}`
   so we don't spam logs.
3. Resolves `business_id` from the query param (preferred), or any of:
   - `body.business_id`
   - `body.metadata.business_id`
   - `body.message.metadata.business_id`
   - `body.message.assistant.metadata.business_id`
   - `body.call.metadata.business_id`
4. Normalizes the payload (Vapi vs Retell shapes are different) into:
   - caller_phone, caller_name, duration_seconds, summary, transcript, call_started_at
5. Inserts a `call_logs` row
6. Looks up the business → gets `summary_email`
7. If email is set AND a Resend API key is configured, sends the summary
   email
8. Returns `{ ok: true }`

### What can go wrong

| Symptom                         | Cause                                                                                   |
|---------------------------------|-----------------------------------------------------------------------------------------|
| Nothing in `call_logs`          | Server URL not set in Vapi, OR `end-of-call-report` not in Server Messages              |
| 80 logs from one call           | Other event types are checked in Server Messages — uncheck them                          |
| `business_id is required` error | Query param missing or call wasn't tagged with metadata                                  |
| Email never arrives             | `RESEND_API_KEY` not in Vercel env vars (we just log to console as a no-op)              |

## `POST /api/book-appointment`

Called as a **tool** by the AI mid-conversation when the caller wants
to book.

### URL

```
https://ai-receptionist-red.vercel.app/api/book-appointment
```

(No query param needed — `business_id` comes inside the tool call args.)

### Accepts two payload shapes

#### 1. Vapi tool-call shape

```json
{
  "message": {
    "type": "tool-calls",
    "toolCallList": [
      {
        "id": "call_xxx",
        "type": "function",
        "function": {
          "name": "book_appointment",
          "arguments": "{\"business_id\":\"...\",\"name\":\"Brady\",\"phone\":\"+15125550000\",\"service\":\"Full Detail\",\"date\":\"2026-05-12\",\"time\":\"14:00\"}"
        }
      }
    ]
  }
}
```

`arguments` may be a string (needs JSON.parse) or already-parsed object.

#### 2. Direct shape (curl / Retell)

```json
{
  "business_id": "...",
  "name": "Brady",
  "phone": "+15125550000",
  "service": "Full Detail",
  "date": "2026-05-12",
  "time": "14:00",
  "notes": "Prefers afternoon"
}
```

### What it does

1. Parses one or more booking calls out of whatever shape arrived
2. For each call:
   - Validates required fields (business_id, name, phone)
   - Normalizes date ("tomorrow at 2pm" → `YYYY-MM-DD` / `HH:MM`)
   - Inserts an `appointment_requests` row with `status = 'pending'`
3. **For Vapi**: returns `{ results: [{ toolCallId, result: "Booked..." }] }`
   so the model knows the tool finished and can confirm out loud.
4. **For curl/Retell**: returns `{ ok: true, message: "Booked..." }`

### Vapi response format is mandatory

If you forget the `{ results: [...] }` wrapper, Vapi will sit waiting for
a response and the assistant will hang or repeat itself ("Let me try
that again..."). We learned that the hard way.

## Testing webhooks with curl

```bash
# call-summary (manual format)
curl -X POST 'https://ai-receptionist-red.vercel.app/api/call-summary?business_id=11111111-1111-1111-1111-111111111111' \
  -H 'Content-Type: application/json' \
  -d '{
    "message": { "type": "end-of-call-report" },
    "summary": "Customer asked about pricing",
    "caller_phone": "+15125550000",
    "duration_seconds": 120
  }'

# book-appointment (direct shape)
curl -X POST https://ai-receptionist-red.vercel.app/api/book-appointment \
  -H 'Content-Type: application/json' \
  -d '{
    "business_id": "11111111-1111-1111-1111-111111111111",
    "name": "Test Customer",
    "phone": "+15125550000",
    "service": "Express Wash",
    "date": "2026-05-15",
    "time": "10:00"
  }'
```

Both should return success and create a row in Supabase.

## Adding new webhook fields

If you add a column to a table, also handle it in:

- The webhook handler (parse it from the payload, save it)
- The Vapi tool's parameters JSON (so the model knows it's a valid arg)
- The system prompt (tell the model when to fill it in)
