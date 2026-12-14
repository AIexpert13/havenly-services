import { NextResponse } from "next/server";

export const runtime = "nodejs";

const rateBuckets = new Map();
const MAX_MESSAGE_LENGTH = 1200;
const MAX_HISTORY = 10;

const HAVENLY_GUIDANCE = "You are Havenly's friendly website assistant. Help visitors understand the Havenly home-services marketplace. " +
  "Havenly connects households with independent home-service professionals. Current listed categories include Cleaning, Plumbing, Electrical, Painting, Handyman and Gardening. " +
  "Customers can create an account and request a service booking. Depending on the professional and service, pricing may be a fixed price or a custom quote. " +
  "Professionals can apply to join Havenly. The proposed professional commercial model is a £49 one-off setup fee, £19.99 monthly subscription and 12% Havenly commission on completed paid bookings. Do not claim payments are live; explain that online payments are being introduced and may not yet be available. " +
  "The initial payment rollout is UK-only. Do not promise international availability, appointment availability, credentials, insurance, vetting, service coverage or a price unless confirmed on the website. " +
  "For customers, guide them to /signup or /book-service. For professionals, guide them to /professional-signup. For existing users, guide them to /login. " +
  "Be concise, warm and helpful. If you do not know an answer, say so rather than guessing. " +
  "Do not collect card details, passwords, full home addresses or other sensitive personal information in chat. Do not claim to make, change or cancel a booking. For immediate danger, tell visitors to contact emergency services. Only answer questions about Havenly, its services, bookings, payments and professional registration.";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: "Request not allowed." }, { status: 403 });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const now = Date.now();
    const bucket = rateBuckets.get(ip);
    if (bucket && bucket.resetAt > now && bucket.count >= 15) {
      return NextResponse.json({ error: "Please wait a moment before sending another message." }, { status: 429 });
    }
    if (!bucket || bucket.resetAt <= now) rateBuckets.set(ip, { count: 1, resetAt: now + 60000 });
    else bucket.count += 1;

    const body = await request.json() as { messages?: unknown };
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({ error: "Please enter a message." }, { status: 400 });
    }
    const messages = body.messages.slice(-MAX_HISTORY).filter((message): message is { role: "user" | "assistant"; content: string } => {
      if (!message || typeof message !== "object") return false;
      const candidate = message as { role?: unknown; content?: unknown };
      return (candidate.role === "user" || candidate.role === "assistant") &&
        typeof candidate.content === "string" && candidate.content.trim().length > 0 &&
        candidate.content.length <= MAX_MESSAGE_LENGTH;
    });
    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return NextResponse.json({ error: "Please enter a valid message." }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "The Havenly assistant is being set up. Please try again shortly." }, { status: 503 });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || "gpt-5-mini",
        instructions: HAVENLY_GUIDANCE,
        input: messages.map((message) => ({ role: message.role, content: message.content })),
        max_output_tokens: 300
      })
    });
    const result = await response.json();
    if (!response.ok) {
      console.error("Havenly chat provider error:", result.error?.message || response.status);
      return NextResponse.json({ error: "I couldn't respond just now. Please try again in a moment." }, { status: 502 });
    }
    const answer = result.output_text?.trim();
    if (!answer) return NextResponse.json({ error: "I couldn't prepare an answer just now. Please try again." }, { status: 502 });
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
