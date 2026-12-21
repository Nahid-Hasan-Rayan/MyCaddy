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
