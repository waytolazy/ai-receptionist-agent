# Deploy to Vercel

You need a public URL because Vapi's webhooks can't reach `localhost`.
Vercel is free for this scale.

## First-time deploy

```bash
cd "/Users/bradychrisman/Desktop/githubprojects/AI receptionist"
npx vercel
```

Answer the prompts:

| Prompt                          | Answer                            |
|---------------------------------|-----------------------------------|
| Set up and deploy?              | yes                               |
| Which scope?                    | your personal scope               |
| Link to existing project?       | no                                |
| Project name?                   | `ai-receptionist`                 |
| In which directory?             | `./` (just hit Enter)             |
| Want to modify settings?        | no                                |

You'll get a URL like `https://ai-receptionist-red.vercel.app`.

## Add environment variables

The deployed app can't talk to Supabase yet — env vars only exist locally.

1. https://vercel.com/<your-scope>/ai-receptionist/settings/environment-variables
2. Add the same three from `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Apply to **Production**, **Preview**, **Development**

## Redeploy so env vars take effect

```bash
npx vercel --prod
```

If `vercel` says "command not found", always use `npx vercel`. You don't
need to install it globally.

## Verify

Open `https://<your-vercel-url>/dashboard` — should look identical to
localhost. If it's empty, env vars didn't apply or you forgot to redeploy.

## Future deploys

Whenever you change code:

```bash
npx vercel --prod
```

Takes ~30-45 sec. There's no Git integration set up by default; you push
straight from the CLI.

## Custom domain (later)

1. Vercel → Project → Settings → Domains → Add
2. Type your domain, follow DNS instructions (usually one CNAME to Vercel)
3. SSL auto-provisions
4. **Update Vapi webhook URLs** to use the new domain — they don't follow redirects

Wait until you have a paying customer before bothering with a custom
domain. The Vercel-generated URL works fine for testing and even for
production.
