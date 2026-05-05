# Cold email outreach

The playbook for going from zero clients to first paying customer.

## The system

1. **Prospect list** in `prospects.csv` (one row per business)
2. **Personalized first email** referencing something specific about them
3. **Followup 4 days later** if no reply
4. **Mark status** in CSV as you go: `new` → `emailed` → `replied` → `closed` / `dead`

## Where to find leads

| Source                | Cost  | Quality | How                                                     |
|-----------------------|-------|---------|---------------------------------------------------------|
| Google Maps Ask Maps  | Free  | High    | Use the prompt below — gives real phone, website, owner |
| Apollo.io free tier   | Free  | Medium  | 50 verified emails/mo                                   |
| Yelp listings         | Free  | Low     | Lots of dead listings, but good for older shops         |
| Local FB groups       | Free  | Medium  | "Franklin small business owners" type groups            |
| Manual Google search  | Free  | High    | Slow but real                                           |

### Ask Maps prompt (paste into Google Maps' Ask Maps)

```
List the top 15 [INDUSTRY] businesses in [CITY, STATE].

For each, give me:
- Business name
- Phone number
- Website URL
- Star rating and number of reviews
- Whether they're mobile or have a physical location
- Any specialties mentioned
- Years in business if shown
- Owner or manager name if it appears in reviews

Format as a clean table I can copy.
```

## Email sender setup

Read [09-troubleshooting.md](09-troubleshooting.md) section on Stripe
prepaid card before fighting Google Workspace. For the first 50 emails,
plain Gmail with a brand-flavored handle is fine:

- `ringcatch.ai@gmail.com`
- `pickupreceptionist@gmail.com`
- `theaireceptionist@gmail.com`

Avoid:
- Personal-looking emails (`brady.r.chrisman@gmail.com`)
- Numbers/handles that look like gaming tags (`toolazy108@gmail.com`)

## Sending cadence

| Day  | Action                                                 |
|------|--------------------------------------------------------|
| 1    | Send 3-5 first emails. Pick the most distinctive prospects. |
| 2    | Send 3-5 more.                                         |
| 3    | Send 3-5 more.                                         |
| 4    | Send 3-5 more (last of the batch).                     |
| 5    | Followup the day-1 sends.                              |
| 6    | Followup the day-2 sends.                              |
| ...  | Continue staggered followups.                          |

Fresh Gmail accounts get spam-flagged if you blast 15 emails in 5
minutes. Spread them out across a week.

## Subject line rules

- **Use their name or business name** ("Brandon — DC Mobile", "Corsair")
- **Curious or specific**, not pitchy ("question for Halo" not "AI Receptionist for Halo - Free Trial!!!")
- **Lowercase opener** ("question for...") reads more like a forwarded message than a marketing email
- **Never use exclamation points**
- **Never use "Free trial" or "Save money" in the subject**

## Body structure (50-100 words)

```
[1 sentence specific to their business]
[1-2 sentence pain you're solving]
[1 sentence what you built]
[Demo link]
[$300/mo, first month free, no contract]
[Low-friction question — "Worth a look?"]

Brady
```

That's it. No long pitch. The video does the selling.

## Followup template

Send 4 days later with `Re: ` prefix on the original subject.

> Quick bump in case the first one got buried. The 76-sec demo is the
> part worth your time — shows the AI booking a real detail start to
> finish, you'll know in a minute if it's something you'd want on your
> line.
>
> [LOOM_LINK]
>
> $300/mo, first month free, no contract. Happy to set yours up tomorrow
> if you want to try it.
>
> Brady

If no reply to followup, mark `dead` in the CSV. Don't email a third time.

## Reply handling

| Their reply                   | Your response                                                    |
|-------------------------------|------------------------------------------------------------------|
| "Tell me more"                | Send the 4 questions from sales script ([10-pricing-and-sales.md](10-pricing-and-sales.md)) |
| "How does it work"            | Same — questions first, explanation after                        |
| "Not interested"              | "All good, thanks for the reply" + mark dead                     |
| "Already have one"            | "Cool, no worries — we focus on missed/after-hours calls if it ever comes up" + mark dead |
| "Send pricing"                | Just $300/mo flat. Don't elaborate. Then ask the 4 questions.    |
| "Can you do X feature?"       | If yes, "yes" + ask 4 questions. If no, "not yet, would that be a dealbreaker?" |
| Crickets                      | Followup, then dead                                              |

## Tracking in prospects.csv

Already has `status` column. Update as you go:

- `new` — not contacted yet
- `emailed` — first email sent
- `followed_up` — followup sent
- `replied` — they wrote back
- `closed` — paying customer (also fill in their stripe_customer_id)
- `dead` — declined or no response after followup

Once a week, run:

```
status=new ? send
status=emailed AND email_sent_date > 4 days ? followup
status=followed_up AND followup_date > 7 days ? mark dead
```

## Volume math

Realistic conversion for cold email to local SMBs:

- 10% open the demo video → 1.5 of 15
- 20% of openers reply → 0.3 of 15
- 50% of replies close → 0.15 of 15

So **15 emails ≈ 0.15 customers**. To get one customer, send 100. To
get five, send 500.

That sounds like a lot, but at $300/mo recurring, one customer = $3,600
year-one. ROI on cold email is wildly positive even at low conversion.

## When to stop emailing and switch tactics

- After 100 emails with 0 closes: pitch is broken, not the channel. Fix the demo, fix the price, fix the targeting — try one of those, not all three.
- After 5 closes from cold: keep going AND start asking for referrals.
- After 20 closes: hire a VA on Upwork ($5-10/hr) to do the prospect research and email-sending using the templates here.
