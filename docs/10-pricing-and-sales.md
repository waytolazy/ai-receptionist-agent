# Pricing and sales

How to price, how to close, how to handle objections.

## Pricing model (v1)

**Flat $300/mo**, first month free, no contract, cancel anytime.

### Why flat

- Local shop owners want a predictable bill they can ignore
- Per-booking creates anxiety ("what if it books too many?")
- You don't have data yet on average bookings per shop — pricing
  per-booking is gambling

### Why $300

- Smith.ai (human virtual receptionist): $300-$600/mo — your reference ceiling
- Goodcall / Rosie AI (cheaper competitors): $79-$199/mo — your floor
- $300 = 2-6% of monthly revenue for an auto detailer doing $5-15K/mo
- Pays for itself with **one** saved $300 detail per month

### Why "first month free"

- Removes the "but does it actually work for MY shop" objection
- After 30 days they have data: X calls answered, Y bookings, Z dollars in revenue. Cancellation conversation gets harder.
- Burn cost is ~$20 in Vapi/Twilio for the trial. Worth it.

## When to change the price

Send the first batch at $300/mo. Watch:

| Result                   | Read                                           | Move                              |
|--------------------------|------------------------------------------------|-----------------------------------|
| 0/15 reply               | Too high, OR pitch is bad, OR wrong target     | Drop next batch to $200, A/B-test |
| 1-2 reply, no close      | Pitch / demo is weak, not price                | Keep $300, fix the demo           |
| 1-2 close                | Found your floor                               | Test $400 on next batch           |
| 3+ close                 | Definitely underpriced                         | Jump to $500                      |

Don't agonize. Just send and observe.

## Add-ons (when you have 2+ paying clients)

- **Premium setup ($50/mo or $99 one-time)**: webhook security, custom email domain, SMS confirmation to caller, Google Calendar integration
- **Multi-language ($50/mo)**: Spanish + English voice support
- **White-glove onboarding ($199 one-time)**: you do the call forwarding setup for them

Bundling these signals you have a real product, not a side hustle.

## Payment processor

**Stripe**, via Payment Links.

1. https://dashboard.stripe.com → sign up
2. **Products** → **Add product** → name "AI Receptionist - Monthly"
3. Recurring price → $300/mo → 30-day free trial
4. **Payment Links** → create a link for this product
5. Send the link to the customer when they say yes
6. They enter card, get charged on day 31, every month after

Fees: 2.9% + $0.30/txn. So ~$9 per $300 charge. You net $291.

**Don't write any Stripe integration code** — the Payment Link is enough
for years.

## Sales script (for the call/email reply)

After they reply "yes interested":

> Awesome. Quick few questions so I can spin yours up tomorrow:
>
> 1. What hours do you want it answering — all the time, or just nights/weekends/lunch when you can't?
> 2. What services do you want it quoting? Send me your menu with prices.
> 3. What's the cell I should send call summaries to?
> 4. Want me to handle the call forwarding setup for you, or you'd rather do it yourself?
>
> Once I have those four things I'll have it live in 30 min. First month
> is free — no card needed yet. After 30 days, $300/mo via Stripe link.

That's the close. No pitch deck. No 30-min Zoom. They give you the
config, you set it up, you send them the number, they test it. Done.

## Common objections + replies

**"I already have someone answering the phone"**
> Cool — this isn't to replace them, it's for the calls they miss. After
> hours, lunch, when they're slammed. Most shops we work with use it as
> backup, not replacement. Worth seeing the demo?

**"How does it know what to say?"**
> You give me your services and prices, your hours, your top 5 FAQs. I
> bake all of it into the AI. It only knows what you tell it. Zero risk
> of it making stuff up about your business.

**"What if it screws up a booking?"**
> Every call gets a summary email so you see exactly what happened. If
> something looks wrong you call the customer and fix it — same as if a
> human receptionist had taken it. In testing, the AI's been more
> accurate than most front-desk staff.

**"$300 is a lot"**
> That's one full detail. If it books two extra a month you're up $300.
> First month is free though — try it, look at the bookings, then
> decide.

**"I want to think about it"**
> Of course. The first-month-free offer is open through [date]. Want me
> to spin yours up so you can play with it for free, no card on file,
> no commitment?

(That last one is the killer. "No card on file" removes the last
friction. Most "let me think" prospects say yes when there's literally
nothing to lose.)

## Cancellation policy

Easy. They text you, you remove their assistant from Vapi, refund their
last charge if it just went through. Don't fight it. Bad fits churning
fast saves you support time.

## Referral incentive (when you have 5 clients)

> Refer another local shop. If they sign, you get a free month, they
> get their first month free.

Local owners know other local owners. One happy detailer = three more
warm leads.
