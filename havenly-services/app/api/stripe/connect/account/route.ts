import { NextResponse } from "next/server";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireUser();
    const db = createAdminClient();
    const { data: application } = await db
      .from("professional_applications")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (application?.status !== "approved") {
      return NextResponse.json({ error: "Your Havenly professional application must be approved first." }, { status: 403 });
    }

    const { data: existing } = await db
      .from("professional_payment_accounts")
      .select("stripe_account_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.stripe_account_id) {
      return NextResponse.json({ accountId: existing.stripe_account_id });
    }

    const stripe = getStripe();
    const account = await stripe.accounts.create({
      type: "express",
      country: "GB",
      email: user.email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
      business_type: "individual",
      metadata: { havenly_user_id: user.id },
    });

    const { error } = await db.from("professional_payment_accounts").insert({
      user_id: user.id,
      stripe_account_id: account.id,
      country: "GB",
      onboarding_complete: false,
      charges_enabled: false,
      payouts_enabled: false,
    });

    if (error) {
      await stripe.accounts.del(account.id);
      throw error;
    }

    return NextResponse.json({ accountId: account.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create Stripe account.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
