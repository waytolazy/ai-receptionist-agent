# Phone numbers

Each client needs their own dedicated phone number. Two options.

## Option A — Vapi-purchased number (easiest)

**Best for**: testing, first 1-3 clients, when you don't already have Twilio.

1. Vapi → **Phone Numbers** → **Buy Number**
2. Pick country (US), area code (their local one), pick a number you like
3. Cost: ~$2/mo charged to your Vapi credits
4. After purchase → click the number → **Assistant** dropdown → assign to the client's assistant
5. Save

Done. The number rings the AI immediately.

## Option B — Twilio number imported into Vapi

**Best for**: clients porting an existing number, or buying in bulk for cheaper rates.

### Buy on Twilio

1. https://twilio.com → sign up (free $15 trial)
2. Phone Numbers → **Buy a Number** → pick local
3. Cost: $1.15/mo + ~$0.013/min
4. Copy the number (E.164 format: `+16155551234`)

### Import to Vapi

1. Twilio Console → **Account → API keys & tokens** → copy:
   - Account SID (`AC...`)
   - Auth Token
2. Vapi → **Phone Numbers** → **Import** → **Twilio**
3. Paste SID + Token + the number
4. Assign to the client's assistant

## Porting an existing number

If a client wants to keep their current business number:

1. Buy a temporary Twilio number first (so the AI is up immediately)
2. Submit a port request in Twilio: **Phone Numbers → Port Existing Number**
3. Need: customer's current carrier + account number + PIN + a recent bill (PDF)
4. Takes 7-15 business days
5. Once ported, swap the assignment in Vapi from temp → ported number
6. Release the temp number to stop being billed

## Forwarding from existing number (faster than porting)

If the client doesn't want to port:

1. Buy a Vapi/Twilio number, set up the AI on it
2. Have the client log into their existing carrier (Spectrum, AT&T, etc.) and set up **conditional call forwarding** to your new number when the line is busy or unanswered
3. Now their main number rings them first; if they don't pick up, it rolls to the AI

This is the trick for shops who say "I don't want to change my number."

## After-hours-only setup

Same conditional forwarding trick — but set the trigger to **always** and only during the hours they're closed. Their phone never rings off-hours; the AI handles it all and texts them in the morning.

## Cost summary

| Option                   | Setup time | Monthly | Per minute |
|--------------------------|------------|---------|------------|
| Vapi-purchased           | 2 min      | ~$2     | included in Vapi minutes |
| Twilio + Vapi            | 10 min     | $1.15   | ~$0.013    |
| Port existing            | 2 weeks    | $1.15   | ~$0.013    |
| Conditional forwarding   | 5 min      | $1.15   | ~$0.013    |

For your first few clients, just buy through Vapi. Switch to Twilio when
you're managing 5+ numbers and want better margins.
