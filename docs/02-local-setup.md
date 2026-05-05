# Local setup

Get the app running on your laptop in ~10 min. Already done once — these
are the steps to do it again on a new machine or after a `git clone`.

## Prerequisites

- macOS or Linux (Windows works but commands shown are bash/zsh)
- Node 18+ installed (`node -v` to check)
- A Supabase project (free tier is fine)

## 1. Install dependencies

```bash
cd "/Users/bradychrisman/Desktop/githubprojects/AI receptionist"
npm install
```

If you hit `EACCES: permission denied` errors on `~/.npm`, fix with:

```bash
sudo chown -R $(whoami) ~/.npm
```

## 2. Set up Supabase

1. Go to https://supabase.com/dashboard → your project (or create new)
2. Left sidebar → **SQL Editor** → **+ New query**
3. Open `supabase/schema.sql`, paste all of it, click **Run**
4. Repeat with `supabase/seed.sql` (creates the example "Shine Auto Detailing")
5. Verify: left sidebar → **Table Editor** → `businesses` → should see one row

## 3. Get your Supabase keys

1. Project Settings → **API** (or **API Keys**)
2. Grab three values:
   - **Project URL**: `https://xxxxx.supabase.co` (no trailing slash, no `/rest/v1`)
   - **Publishable key** (`sb_publishable_...`) — replaces the old "anon" key
   - **Secret key** (`sb_secret_...`) — replaces the old "service_role" key

## 4. Create `.env.local`

```bash
cp .env.local.example .env.local
open -e .env.local
```

Fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
```

The Resend + WEBHOOK_SECRET fields can stay blank for local dev.

## 5. Run

```bash
npm run dev
```

Open http://localhost:3000 — should redirect to `/dashboard` and show
"Shine Auto Detailing".

## Common gotchas

| Symptom                                          | Fix                                                                 |
|--------------------------------------------------|---------------------------------------------------------------------|
| Dashboard shows "No businesses yet"              | Either seed.sql wasn't run, OR env vars wrong, OR you started `npm run dev` BEFORE saving `.env.local` (restart the dev server) |
| `Failed to fetch businesses {code: 'PGRST125'}`  | Trailing slash or extra path on `NEXT_PUBLIC_SUPABASE_URL`. Should be exactly `https://xxxxx.supabase.co` |
| Edits don't show after save                      | Browser cache. Hit Cmd+Shift+R for a hard refresh                   |
| Vapi can't reach `localhost:3000`                | It can't — that's why deploy to Vercel, see [03-deploy.md](03-deploy.md) |
