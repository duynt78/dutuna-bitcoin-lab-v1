# DUTUNA BITCOIN LAB V1.3

Bitcoin public-chain intelligence dashboard for Vercel. Mobile-first, vanilla HTML/JS, Node.js serverless API routes.

## Included
- Network monitor: BTC/USD, block height, mempool size, recommended fee.
- Address analysis: balance, received/spent totals, transaction count, first-check baseline, balance-change event history.
- Multi-address balance: up to 20 addresses per request, CSV export in browser.
- Whale tracker: scans the two newest blocks for transactions above a user threshold.
- Dormant wallet workflow: address-watch foundation. It does **not** discover every dormant wallet or identify owners.
- Research Lab: BTC-to-satoshi calculator and security notes.
- Bitcoin address checksum validation for Base58Check and Bech32/Bech32m.
- Optional Upstash Redis persistence and optional Telegram notifications.

## Deploy to Vercel
1. Extract this ZIP and upload the **contents** to the root of your GitHub repository (keep `api/` and `lib/` folders).
2. Import/connect the repository in Vercel.
3. Framework Preset: `Other`. Build Command: leave blank. Output Directory: leave blank. Root Directory: folder containing `index.html`, `api/`, and `lib/`.
4. Deploy.
5. Optional environment variables in Vercel Project Settings → Environment Variables:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `CRON_SECRET`
   - `DEFAULT_WATCH_ADDRESS`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
6. Redeploy after changing environment variables.

## Important behavior
- Without Upstash, live lookups work but cross-request watch history is not persistent.
- Configure both Upstash variables for persistent address snapshots/events.
- Telegram alerts are disabled unless both Telegram variables are configured.
- The scheduled Cron checks only `DEFAULT_WATCH_ADDRESS`, once daily at the configured Vercel schedule. It does not scan every address typed into the website.
- `api/whales` scans only the two newest blocks; this is a recent-block sample, not a complete whale-monitoring index.
- First address check creates a baseline and does not send a notification for historical activity.
- Public mempool.space endpoints are rate-limited and may be temporarily unavailable.
- This is analytics software, not an investment recommendation.

## Security
- Never enter private keys, seed phrases, wallet passwords, or exchange credentials.
- The application does not create, sign, broadcast, or spend Bitcoin transactions.
- No paid service is activated automatically. Upstash and Vercel quotas/pricing depend on the provider and account; check current limits before enabling.
- Keep all secrets in Vercel Environment Variables. Never commit `.env` files or tokens to GitHub.

## Local checks
- Node.js 18+
- `npm install -g vercel`
- `vercel dev`
- `npm run check`

## API routes
- `GET /api/network`
- `GET /api/address?address=...`
- `POST /api/addresses` with `{ "addresses": ["..."] }`
- `GET /api/whales?min_btc=100`
- `GET /api/cron/watch` (Vercel Cron + `CRON_SECRET`)
