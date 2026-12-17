import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_MESSAGE_LENGTH = 1200;

const FAQS: Array<{ keywords: string[]; answer: string }> = [
  {
    keywords: ["service", "services", "offer", "category", "categories", "clean", "plumb", "electric", "paint", "handyman", "garden"],
    answer: "Havenly helps you find independent professionals for cleaning, plumbing, electrical work, painting, handyman jobs, gardening, dog walking and window cleaning. Availability depends on your area and participating professionals. Explore services and request a booking at /book-service."
  },
  {
    keywords: ["book", "booking", "appointment", "request", "hire"],
    answer: "To request a service, create a customer account at /signup, sign in at /login and visit /book-service. Choose the service you need and provide the booking details requested on the website. Your request is subject to professional availability and confirmation."
  },
  {
    keywords: ["customer", "sign up", "signup", "register", "account", "join as customer"],
    answer: "Getting started is simple. Register for a customer account at /signup. Once registered, sign in and visit /book-service to request a home service."
  },
  {
    keywords: ["professional", "provider", "join", "work with", "earn", "register as"],
    answer: "Are you a home-service professional interested in joining Havenly? You can submit an application at /professional-signup. The team will review your application. Registration does not guarantee approval or a particular volume of work."
  },
  {
    keywords: ["price", "pricing", "cost", "fee", "charge", "commission", "subscription"],
    answer: "Customers can use Havenly for free. You agree the service price directly with the professional. In Karnataka, professional membership currently includes one month free, then a ₹4,999 one-off setup fee and ₹999 per month, plus a 7.9% commission on completed bookings. Please check the registration page for the latest terms."
  },
  {
    keywords: ["pay", "payment", "card", "stripe", "online payment", "refund"],
    answer: "Online payments are still being prepared and may not be available for every booking yet. Please follow the payment options displayed on the website. Never send card details or passwords in this chat."
  },
  {
    keywords: ["status", "track", "my booking", "existing booking", "cancel", "change"],
    answer: "For an existing booking, sign in at /login and check your dashboard for the latest information. This assistant cannot access, change or cancel bookings. Please use the website's available booking controls or contact the Havenly team."
  },
  {
    keywords: ["login", "log in", "sign in", "password", "email"],
    answer: "You can sign in at /login. If you are having trouble accessing your account, use the account recovery options on the login page. Please do not share your password or verification codes here."
  },
  {
    keywords: ["contact", "support", "help", "email", "phone"],
    answer: "Thanks for getting in touch. Please use the contact details or support links published on the Havenly website. I don't want to guess an email address or phone number that may be incorrect."
  },
  {
    keywords: ["where", "location", "area", "uk", "dubai", "bahrain", "international"],
    answer: "Havenly is starting with a UK-focused service rollout. Availability depends on the service and the professionals operating in your area. Please check the booking page for the options currently offered."
  }
];

function createAnswer(message: string): string {
  const normalised = message.toLowerCase().replace(/[^a-z0-9£\s]/g, " ");
  const words = normalised.split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return "Please enter a question about Havenly, our services, bookings or joining as a professional.";
  }

  if (/\b(hello|hi|hey|good morning|good afternoon|good evening)\b/.test(normalised)) {
    return "Hello and welcome to Havenly. I can answer common questions about our home services, booking process, customer accounts and professional registration. What would you like to know?";
  }

  const match = FAQS.find((faq) =>
    faq.keywords.some((keyword) => {
      if (keyword.includes(" ")) return normalised.includes(keyword);
      return words.includes(keyword);
    })
  );

  if (match) return match.answer;

  return "I can help with common questions about Havenly's services, booking a job, customer registration, professional applications and payments. I don't have access to live availability or individual account details. You can also explore /book-service, /signup or /professional-signup.";
}

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ error: "Request not allowed." }, { status: 403 });
    }

    const body = await request.json() as { messages?: unknown };
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({ error: "Please enter a message." }, { status: 400 });
    }

    const lastMessage: unknown = body.messages[body.messages.length - 1];
    if (!lastMessage || typeof lastMessage !== "object") {
      return NextResponse.json({ error: "Please enter a valid message." }, { status: 400 });
    }

    const candidate = lastMessage as { role?: unknown; content?: unknown };
    if (
      candidate.role !== "user" ||
      typeof candidate.content !== "string" ||
      candidate.content.trim().length === 0 ||
      candidate.content.length > MAX_MESSAGE_LENGTH
    ) {
      return NextResponse.json({ error: "Please enter a valid message." }, { status: 400 });
    }

    return NextResponse.json({ answer: createAnswer(candidate.content) });
  } catch {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
