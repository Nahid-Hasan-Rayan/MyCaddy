// NHR - Nahid Hasan Rayan
// word.ts: Vercel function for POST /api/word; settings come from environment variables, nothing is logged
import { WordService } from "../src/word";

const service = new WordService({
  apiKey: process.env.OPENROUTER_API_KEY,
  model: process.env.ALLOWED_MODEL,
  call: fetch,
  now: Date.now,
  dailyBudget: Number(process.env.DAILY_BUDGET ?? 40),
});

const MAX_BODY = 2048;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// NHR: post
export async function POST(request: Request): Promise<Response> {
  const text = await request.text();
  if (text.length > MAX_BODY) return json(413, { error: "too large" });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "bad request" });
  }
  const a = await service.handle(body);
  return json(a.status, a.body);
}
