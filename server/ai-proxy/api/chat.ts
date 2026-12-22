// NHR - Nahid Hasan Rayan
// chat.ts: Vercel function for POST /api/chat; settings come from environment variables, nothing is logged
import { ChatService } from "../src/chat";

const service = new ChatService({
  apiKey: process.env.OPENROUTER_API_KEY,
  model: process.env.CHAT_MODEL ?? process.env.ALLOWED_MODEL,
  call: fetch,
  now: Date.now,
  dailyBudget: Number(process.env.CHAT_BUDGET ?? 40),
});

const MAX_BODY = 4096;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

// NHR: post; the address comes from the header the host sets itself
export async function POST(request: Request): Promise<Response> {
  const text = await request.text();
  if (text.length > MAX_BODY) return json(413, { error: "too large" });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "bad request" });
  }
  const a = await service.handle(body, request.headers.get("x-real-ip") ?? "unknown");
  return json(a.status, a.body);
}
