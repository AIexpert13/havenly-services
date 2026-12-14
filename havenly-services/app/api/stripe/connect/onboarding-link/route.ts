import { NextResponse } from "next/server";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireUser();
    const db = createAdminClient();
    const { data: account } = await db
      .from("professional_payment_accounts")
      .select("stripe_account_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!account?.stripe_account_id) {
      return NextResponse.json({ error: "Create your Stripe connected account first." }, { status: 409 });
    }

    const origin = process.env.NEXT_PUBLIC_APP_URL;
    if (!origin) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");

    const link = await getStripe().accountLinks.create({
      account: account.stripe_account_id,
      type: "account_onboarding",
      refresh_url: `${origin}/professional-dashboard?stripe=refresh`,
      return_url: `${origin}/professional-dashboard?stripe=return`,
    });

    return NextResponse.json({ url: link.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create onboarding link.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
