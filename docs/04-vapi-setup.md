# Vapi setup

Configure the AI assistant that actually answers the phone. One assistant
per business.

## 1. Create the assistant

1. https://vapi.ai → log in → **Assistants** → **+ Create Assistant**
2. Pick **Inbound** → **English only** → name it after the business
3. Vapi auto-fills with a generic template. We'll replace everything.

## 2. Model tab

| Field                | Value                                                                 |
|----------------------|-----------------------------------------------------------------------|
| **Provider**         | Anthropic                                                             |
| **Model**            | Claude Haiku 4.5 (fastest + cheapest, voice-quality is fine)          |
| **First Message Mode** | Assistant speaks first                                              |
| **First Message**    | The business's `ai_greeting` from the admin                           |
| **System Prompt**    | See template below                                                    |

### System prompt template

The model can't fetch URLs from the prompt. Inline the business's data
directly. Replace the bracketed parts:

```
You are the receptionist for [BUSINESS NAME], a [INDUSTRY].

SERVICES (use these exact prices and durations):
- [Service 1]: $[price], [duration] — [description]
- [Service 2]: $[price], [duration] — [description]
...

HOURS:
- Mon-Fri: [open]-[close]
- Sat: [open]-[close]
- Sun: closed

FAQS:
- [Question]: [Answer]
- [Question]: [Answer]
...

BOOKING RULES:
- [Rule 1]
- [Rule 2]
...

WHEN BOOKING:
1. Get full name, phone number, service, preferred date and time
2. Call the book_appointment tool with business_id "[UUID]"
3. Confirm out loud after the tool returns success

Style: warm, brief, one question at a time. Don't read prices unless asked.
```

You can copy the data from `/dashboard` → click the business → it's all there.

## 3. Tools tab

Add the `book_appointment` tool. (Built once, reusable across all clients.)

If it doesn't exist yet:

1. Left sidebar → **Tools** → **Create Tool** → **Function**
2. Tool Name: `book_appointment`
3. Description: `Save an appointment request for the caller. Call this when the caller wants to book a service.`
4. **Parameters** → click **JSON** → paste:
   ```json
   {
     "type": "object",
     "properties": {
       "business_id": { "type": "string", "description": "UUID of the business" },
       "name": { "type": "string", "description": "Caller's full name" },
       "phone": { "type": "string", "description": "Caller's phone in E.164 format" },
       "service": { "type": "string", "description": "Service name from the menu" },
       "date": { "type": "string", "description": "YYYY-MM-DD" },
       "time": { "type": "string", "description": "HH:MM 24h" },
       "notes": { "type": "string" }
     },
     "required": ["business_id", "name", "phone"]
   }
   ```
5. **Server URL**: `https://ai-receptionist-red.vercel.app/api/book-appointment`
6. Save

Then in the assistant: **Tools** tab → toggle `book_appointment` on → Publish.

## 4. Advanced tab — Server URL

This is the webhook for end-of-call summaries.

| Field            | Value                                                                                        |
|------------------|----------------------------------------------------------------------------------------------|
| **Server URL**   | `https://ai-receptionist-red.vercel.app/api/call-summary?business_id=[UUID-of-business]`     |
| **Server Messages** | Only `end-of-call-report` should be checked. Uncheck everything else or you'll get spam logs. |

The `?business_id=...` query param is how the webhook knows which client
the call is for. Each new client gets their own assistant with their own
business UUID baked into this URL.

## 5. Publish

Top right → **Publish**. Without this, none of your changes go live.

## 6. Assign a phone number

See [05-twilio-numbers.md](05-twilio-numbers.md).

## Voice settings

Default voices are fine for testing. Tweaks worth making for production:

- **Voice provider**: 11labs (more natural than the default)
- **Voice ID**: pick one that matches the brand. Female voices test better
  for service businesses (perceived as warmer).
- **Stability**: 0.5
- **Similarity boost**: 0.75

You can experiment in the **Voice** tab without breaking anything.

## Cost ballpark

- Claude Haiku 4.5 + 11labs voice + Vapi infra ≈ $0.10–0.15 per minute
- A typical booking call is 1–2 min, so ~$0.20 per call
- 100 calls/month per client = $20 in usage costs
- Charging $300/mo per client → ~93% gross margin
