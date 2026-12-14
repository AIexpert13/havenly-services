import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: "Stripe webhook configuration is missing." }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const payload = await request.text();
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid webhook signature.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const db = createAdminClient();
  const { error: seenError } = await db.from("stripe_webhook_events").insert({
    stripe_event_id: event.id,
    event_type: event.type,
    connected_account_id: event.account || null,
    status: "processing",
  });

  if (seenError?.code === "23505") return NextResponse.json({ received: true, duplicate: true });
  if (seenError) return NextResponse.json({ error: "Unable to record webhook event." }, { status: 500 });

  try {
    const object = event.data.object as any;

    if (event.type === "account.updated" && event.account) {
      await db.from("professional_payment_accounts").update({
        onboarding_complete: Boolean(object.details_submitted),
        charges_enabled: Boolean(object.charges_enabled),
        payouts_enabled: Boolean(object.payouts_enabled),
        requirements_due: object.requirements?.currently_due || [],
      }).eq("stripe_account_id", event.account);
    }

    if (event.type === "checkout.session.completed") {
      const userId = object.metadata?.havenly_user_id;
      if (object.mode === "subscription" && userId && object.subscription) {
        await db.from("professional_subscriptions").upsert({
          professional_id: userId,
          stripe_customer_id: object.customer,
          stripe_subscription_id: object.subscription,
          status: "active",
          plan_code: "professional_monthly",
          monthly_amount: 1999,
          currency: "gbp",
          current_period_start: null,
          current_period_end: null,
        }, { onConflict: "professional_id" });
      }

      if (object.mode === "payment" && object.metadata?.booking_id) {
        const bookingId = object.metadata.booking_id;
        await db.from("booking_payments").update({
          status: "paid",
          stripe_payment_intent_id: object.payment_intent,
          paid_at: new Date().toISOString(),
        }).eq("stripe_checkout_session_id", object.id);
        await db.from("bookings").update({
          payment_status: "paid",
          paid_at: new Date().toISOString(),
        }).eq("id", bookingId);
        if (object.metadata.quote_id) {
          await db.from("booking_quotes").update({ status: "accepted" }).eq("id", object.metadata.quote_id);
        }
      }
    }

    if (event.type === "invoice.payment_failed") {
      const subscriptionId = object.subscription as string | null;
      if (subscriptionId) {
        await db.from("professional_subscriptions").update({ status: "past_due" })
          .eq("stripe_subscription_id", subscriptionId);
      }
    }

    if (event.type === "invoice.paid" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const subscriptionId = event.type === "invoice.paid" ? object.subscription : object.id;
      if (subscriptionId) {
        const status = event.type === "invoice.paid" ? "active" : object.status;
        await db.from("professional_subscriptions").update({
          status,
          current_period_start: object.current_period_start ? new Date(object.current_period_start * 1000).toISOString() : null,
          current_period_end: object.current_period_end ? new Date(object.current_period_end * 1000).toISOString() : null,
        }).eq("stripe_subscription_id", subscriptionId);
      }
    }

    if (event.type === "charge.refunded") {
      const paymentIntent = object.payment_intent as string | null;
      if (paymentIntent) {
        await db.from("booking_payments").update({ status: object.amount_refunded >= object.amount ? "refunded" : "partially_refunded" })
          .eq("stripe_payment_intent_id", paymentIntent);
        const { data: payment } = await db.from("booking_payments").select("booking_id, status")
          .eq("stripe_payment_intent_id", paymentIntent).maybeSingle();
        if (payment?.booking_id) {
          await db.from("bookings").update({ payment_status: payment.status }).eq("id", payment.booking_id);
        }
      }
    }

    await db.from("stripe_webhook_events").update({ status: "processed", processed_at: new Date().toISOString() })
      .eq("stripe_event_id", event.id);
    return NextResponse.json({ received: true });
  } catch (error) {
    await db.from("stripe_webhook_events").update({
      status: "failed",
      error_message: error instanceof Error ? error.message : "Webhook processing failed.",
    }).eq("stripe_event_id", event.id);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
