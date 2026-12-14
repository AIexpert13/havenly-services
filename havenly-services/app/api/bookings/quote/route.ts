import { NextResponse } from "next/server";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json() as { bookingId?: string; amountPence?: number; description?: string };
    if (!body.bookingId || typeof body.amountPence !== "number" || !Number.isSafeInteger(body.amountPence) || body.amountPence < 100) {
      return NextResponse.json({ error: "Provide a booking and a quote of at least £1.00." }, { status: 400 });
    }

    const db = createAdminClient();
    const [{ data: application }, { data: booking }] = await Promise.all([
      db.from("professional_applications").select("status").eq("user_id", user.id).maybeSingle(),
      db.from("bookings").select("id, professional_id, status").eq("id", body.bookingId).maybeSingle(),
    ]);

    if (application?.status !== "approved" || booking?.professional_id !== user.id) {
      return NextResponse.json({ error: "You are not authorised to quote on this booking." }, { status: 403 });
    }

    const { data: quote, error } = await db.from("booking_quotes").insert({
      booking_id: body.bookingId,
      professional_id: user.id,
      amount_pence: body.amountPence,
      currency: "gbp",
      description: (body.description || "").trim().slice(0, 2000),
      status: "pending",
    }).select("id, amount_pence, currency, status").single();

    if (error) throw error;
    return NextResponse.json({ quote });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit quote.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
