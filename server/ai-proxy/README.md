# Wording proxy (optional, S09)

One Vercel function, `POST /api/word`. It rewords caddy facts into one sentence. It is off in the app by default.

What it will not do:

- answer a Competition request (the request schema has no Competition mode)
- return a number that is not in the facts (the engine number guard checks every reply)
- send anything but the allowlisted facts to the model (no names, positions or scores)

When there is no key, the budget is used up, the model is slow or a number is invented, it answers with fixed wording.

## Deploy

1. Vercel, New Project, import the repo, root directory `server/ai-proxy`. Keep "Include files outside the root directory" on, because the function uses `contracts/` and `engine/`.
2. Environment variables: `OPENROUTER_API_KEY`, `ALLOWED_MODEL` (a free model id), optional `DAILY_BUDGET` (default 40, OpenRouter free allows 50 a day).
3. Deploy, then put the address in `contracts/endpoints.json` as `proxy`.

The budget and cache are kept per running instance, so treat the budget as a ceiling per instance, not an exact daily count.

## Conversation, `POST /api/chat`

Open talk between shots, only when the golfer has switched on online answers.

- It has no Competition mode, so a Competition request is refused.
- A reply with a distance, a club, slope or storm reassurance is refused here and again on the phone.
- Contact details, long numbers and positions are removed on the phone and again here. Nothing is logged.
- Eight questions a minute for each address, and `CHAT_BUDGET` a day (default 40).
- Extra environment variables: `CHAT_MODEL` (falls back to `ALLOWED_MODEL`) and `CHAT_BUDGET`. The wording and conversation budgets add up, and OpenRouter free allows 50 requests a day in all, so set `DAILY_BUDGET` to 10 and `CHAT_BUDGET` to 40.
- The limits are per running instance. For a public launch, add a shared limit in the host's firewall.

The app finds it from the same `proxy` address in `contracts/endpoints.json`, with `/word` replaced by `/chat`. Until that address is real, conversation falls back to the phone's own answers and encyclopedia look-ups.
