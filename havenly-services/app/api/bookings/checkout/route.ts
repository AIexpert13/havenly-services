import { NextResponse } from "next/server";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json() as { bookingId?: string; offerId?: string; quoteId?: string };
    if (!body.bookingId || (!body.offerId && !body.quoteId) || (body.offerId && body.quoteId)) {
      return NextResponse.json({ error: "Provide a booking and either a fixed-price offer or a quote." }, { status: 400 });
    }

    const db = createAdminClient();\n    const { data: pricing } = await db.from("havenly_pricing_settings").select("commission_rate_bps").eq("id", true).maybeSingle();\n    const commissionRateBps = pricing?.commission_rate_bps ?? 1200;
    const { data: booking } = await db.from("bookings")
      .select("id, customer_id, service, professional_id, payment_status")
      .eq("id", body.bookingId).maybeSingle();

    if (!booking || booking.customer_id !== user.id) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }
    if (booking.payment_status === "paid") {
      return NextResponse.json({ error: "This booking has already been paid." }, { status: 409 });
    }

    let professionalId = booking.professional_id;
    let amountPence = 0;
    let description = booking.service;
    let quoteId: string | null = null;

    if (body.offerId) {
      const { data: offer } = await db.from("professional_service_offers")
        .select("id, professional_id, service, title, price_pence, currency")
        .eq("id", body.offerId).eq("active", true).maybeSingle();
      if (!offer || offer.service !== booking.service) {
        return NextResponse.json({ error: "The selected service offer is unavailable." }, { status: 404 });
      }
      professionalId = offer.professional_id;
      amountPence = offer.price_pence;
      description = offer.title;
    } else {
      const { data: quote } = await db.from("booking_quotes")
        .select("id, professional_id, amount_pence, description, status")
        .eq("id", body.quoteId!).eq("booking_id", booking.id).maybeSingle();
      if (!quote || quote.status !== "pending") {
        return NextResponse.json({ error: "The quote is no longer available." }, { status: 409 });
      }
      professionalId = quote.professional_id;
      amountPence = quote.amount_pence;
      description = quote.description || booking.service;
      quoteId = quote.id;
    }

    if (!professionalId) {
      return NextResponse.json({ error: "A professional must be assigned before payment." }, { status: 409 });
    }

    const [{ data: application }, { data: account }, { data: subscription }] = await Promise.all([
      db.from("professional_applications").select("status").eq("user_id", professionalId).maybeSingle(),
      db.from("professional_payment_accounts").select("stripe_account_id, charges_enabled, payouts_enabled").eq("user_id", professionalId).maybeSingle(),
      db.from("professional_subscriptions").select("status").eq("professional_id", professionalId).maybeSingle(),
    ]);

    if (application?.status !== "approved" || !account?.stripe_account_id || !account.charges_enabled || !account.payouts_enabled) {
      return NextResponse.json({ error: "This professional is not yet ready to accept online payments." }, { status: 409 });
    }
    if (!subscription || !["active", "trialing"].includes(subscription.status)) {
      return NextResponse.json({ error: "This professional's Havenly subscription is not active." }, { status: 409 });
    }

    const commissionPence = Math.round(amountPence * commissionRateBps / 10000);
    const origin = process.env.NEXT_PUBLIC_APP_URL;
    if (!origin) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: amountPence,
          product_data: { name: description || booking.service },
        },
      }],
      payment_intent_data: {
        application_fee_amount: commissionPence,
        metadata: { booking_id: booking.id, professional_id: professionalId, quote_id: quoteId || "" },
      },
      success_url: `${origin}/dashboard?payment=success`,
      cancel_url: `${origin}/dashboard?payment=cancelled`,
      metadata: { booking_id: booking.id, customer_id: user.id, professional_id: professionalId, quote_id: quoteId || "" },
    }, {
      stripeAccount: account.stripe_account_id,
      idempotencyKey: `havenly-booking-${booking.id}-${quoteId || body.offerId}`,
    });

    const { error: paymentError } = await db.from("booking_payments").upsert({
      booking_id: booking.id,
      customer_id: user.id,
      professional_id: professionalId,
      quote_id: quoteId,
      stripe_account_id: account.stripe_account_id,
      stripe_checkout_session_id: session.id,
      amount_pence: amountPence,
      commission_pence: commissionPence,
      currency: "gbp",
      status: "checkout_pending",
    }, { onConflict: "booking_id" });

    if (paymentError) throw paymentError;
    await db.from("bookings").update({
      professional_id: professionalId,
      price_amount: amountPence,
      currency: "gbp",
      commission_rate_bps: commissionRateBps,
      payment_method: "online",
      payment_status: "checkout_pending",
    }).eq("id", booking.id);

    if (quoteId) await db.from("booking_quotes").update({ status: "checkout_pending" }).eq("id", quoteId);
    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start booking checkout.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
