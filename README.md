# Standout
Standout helps a Taller referral stand out: it compares their CV against a real Taller opening, gives an honest score and suggests how to tailor the CV without inventing anything. It is built with Chiron for the Chiron Challenge

## Local setup

Requires Node.js 22.12 or later.

```sh
npm install
cp .env.example .env.local   # then set ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Environment variables

| Name | Required | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Server only. Without it, AI routes answer 500 "server not configured". |
| `ANTHROPIC_MODEL` | No | Defaults to `claude-sonnet-5-5`. |

## Deploy to Vercel

1. In Vercel, choose **Add New → Project** and import the GitHub repository (the Next.js preset needs no changes).
2. Add `ANTHROPIC_API_KEY` under **Environment Variables**, then deploy.
3. In the [Anthropic console](https://console.anthropic.com), set a spending cap. The per-IP rate limit is in memory and per server instance, so the cap is the real limit on cost.
