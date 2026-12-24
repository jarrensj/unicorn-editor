# unicorn editor

## setup

```bash
npm install
npm run dev
```

## environment variables

| name | description |
| --- | --- |
| `NEXT_PUBLIC_DISCORD_URL` | Discord link in the footer. The link is hidden if this is empty or unset. |

Locally, copy `.env.example` to `.env.local`. On Vercel, add it under Project Settings → Environment Variables and redeploy, since the value is read at build time.
