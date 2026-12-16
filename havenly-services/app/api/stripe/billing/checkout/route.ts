import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireUser();
    const db = createAdminClient();
    const [{ data: profile }, { data: application }, { data: existing }, { data: setupPayment }, { data: pricing }] = await Promise.all([
      db.from("profiles").select("role, full_name").eq("id", user.id).maybeSingle(),
      db.from("professional_applications").select("status").eq("user_id", user.id).maybeSingle(),
      db.from("professional_subscriptions").select("stripe_customer_id, status").eq("professional_id", user.id).maybeSingle(),
      db.from("professional_setup_payments").select("status").eq("professional_id", user.id).maybeSingle(),
      db.from("havenly_pricing_settings").select("setup_fee_pence, monthly_subscription_pence, subscription_free_months").eq("id", true).maybeSingle(),
    ]);

    if (profile?.role !== "professional" || application?.status !== "approved") {
      return NextResponse.json({ error: "Only approved professionals can purchase a Havenly plan." }, { status: 403 });
    }
    if (existing?.status === "active" || existing?.status === "trialing") {
      return NextResponse.json({ error: "Your Havenly subscription is already active." }, { status: 409 });
    }

    const includeSetupFee = setupPayment?.status !== "paid";
    const monthlyPricePence = pricing?.monthly_subscription_pence ?? 1999;
    const setupFeePence = pricing?.setup_fee_pence ?? 2499;
    const freeMonths = pricing?.subscription_free_months ?? 1;
    const trialPeriodDays = freeMonths * 30;
    const stripe = getStripe();
    let customerId = existing?.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: profile?.full_name || undefined,
        metadata: { havenly_user_id: user.id },
      });
      customerId = customer.id;
    }

    const origin = process.env.NEXT_PUBLIC_APP_URL;
    if (!origin) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [{
      price_data: {
        currency: "gbp",
        unit_amount: monthlyPricePence,
        recurring: { interval: "month" as const },
        product_data: { name: "Havenly Professional Membership" },
      },
      quantity: 1,
    }];
    if (includeSetupFee) {
      lineItems.push({
        price_data: {
          currency: "gbp",
          unit_amount: setupFeePence,
          product_data: { name: "Havenly Professional Setup Fee" },
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: lineItems,
      success_url: `${origin}/professional-dashboard?subscription=success`,
      cancel_url: `${origin}/professional-dashboard?subscription=cancelled`,
      metadata: {
        havenly_user_id: user.id,
        plan: "professional_monthly",
        setup_fee_included: String(includeSetupFee),
        setup_fee_pence: String(includeSetupFee ? setupFeePence : 0),
        monthly_amount_pence: String(monthlyPricePence),
        free_months: String(freeMonths),
      },
      subscription_data: {
        ...(trialPeriodDays > 0 ? { trial_period_days: trialPeriodDays } : {}),
        metadata: {
          havenly_user_id: user.id,
          plan: "professional_monthly",
          setup_fee_included: String(includeSetupFee),
          monthly_amount_pence: String(monthlyPricePence),
          free_months: String(freeMonths),
        },
      },
    });

    await db.from("professional_subscriptions").upsert({
      professional_id: user.id,
      stripe_customer_id: customerId,
      status: "checkout_pending",
      plan_code: "professional_monthly",
      monthly_amount: monthlyPricePence,
      currency: "gbp",
    }, { onConflict: "professional_id" });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to start subscription checkout.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
