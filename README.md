# DUTUNA BITCOIN LAB V1.4

Mobile-first public Bitcoin blockchain analytics dashboard for Vercel.

## What's new in V1.4
- Persistent multi-address watchlist (up to 100) using Upstash Redis.
- Address analysis with balance, received/spent totals, tx counts and change events.
- Watchlist add/remove API and UI.
- Daily Cron checks up to 20 addresses from the Redis watchlist.
- Optional Telegram notifications for detected balance changes.
- Address transaction history (latest page returned by mempool.space).
- Multi-address balance lookup (up to 100 per request) + CSV export.
- Whale scanner across 1–50 recent blocks (bounded concurrency) with explicit total-output caveat.
- Network monitor (BTC/USD, block height, mempool and recommended fees).
- Base58Check and Bech32/Bech32m checksum validation.
- Vanilla HTML/CSS/JS; no frontend framework and no wallet connection.

## Deploy
1. Extract ZIP; upload all contents to the root of the GitHub repository. Preserve `api/` and `lib/`.
2. Import repository into Vercel. Framework Preset: Other. Leave Build Command and Output Directory blank.
3. Add environment variables (optional except CRON_SECRET if Cron is to run):
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `CRON_SECRET`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
4. Redeploy Production.

## API
- `GET /api/network`
- `GET /api/address?address=BTC_ADDRESS`
- `POST /api/addresses` (up to 100 addresses) body `{ "addresses": ["..."] }`
- `GET /api/watchlist`
- `POST /api/watchlist` body `{ "address": "..." }`
- `DELETE /api/watchlist` body `{ "address": "..." }`
- `GET /api/transactions?address=BTC_ADDRESS`
- `GET /api/whales?min_btc=100&blocks=2` (blocks: 1–50)
- `GET /api/cron/watch` with `Authorization: Bearer CRON_SECRET`

## Behavior and limits
- Upstash is required for a persistent watchlist. Without it, address lookups and public network endpoints work, but watchlist operations cannot be persisted.
- Cron runs daily at the schedule in `vercel.json`; it checks at most 20 addresses from the Upstash watchlist per run. Vercel plan limits and cron availability can change; verify your plan.
- The first snapshot is a baseline. Notifications are only generated on later observed balance changes.
- The address endpoint automatically registers a looked-up address in the watchlist when storage is configured.
- Whale scanner scans up to 50 recent blocks on request. Requests are bounded to five concurrent block lookups; mempool.space may return only a subset of transactions for a block endpoint, so this is not guaranteed to cover every transaction in every block.. It is not a full historical whale index; output total includes change and multiple outputs and does not identify a person.
- Transaction endpoint currently returns the latest transaction page; pagination UI is not included.
- mempool.space public API may rate-limit requests.
- Redis REST command requests and Telegram sends are optional external services. Check their current quotas/pricing before enabling.

## Security
- Never enter seed phrases, private keys, wallet passwords or exchange credentials.
- The app never signs, broadcasts or spends Bitcoin.
- Never commit `.env` or secrets to GitHub. Configure secrets only in Vercel Environment Variables.
- No paid service is activated automatically. Provider quotas/pricing depend on account and current terms.

## Local validation
Node.js 18+:
```bash
npm run check
```
For local Vercel runtime:
```bash
npm install -g vercel
vercel dev
```

## V1.4.1 limits update
- Multi-Balance accepts up to 100 unique addresses per request. Upstream lookups use concurrency 10 to reduce rate-limit pressure.
- Whale Tracker accepts 1–50 recent blocks. It uses at most five concurrent block requests.
- mempool.space may return only a subset of a block's transactions. This is a recent-block sample, not a complete full-block or historical index.
