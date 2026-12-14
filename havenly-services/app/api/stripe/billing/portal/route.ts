import { NextResponse } from "next/server";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireUser();
    const db = createAdminClient();
    const { data } = await db.from("professional_subscriptions")
      .select("stripe_customer_id").eq("professional_id", user.id).maybeSingle();

    if (!data?.stripe_customer_id) {
      return NextResponse.json({ error: "No Havenly billing account was found." }, { status: 404 });
    }
    const origin = process.env.NEXT_PUBLIC_APP_URL;
    if (!origin) throw new Error("NEXT_PUBLIC_APP_URL is not configured.");

    const portal = await getStripe().billingPortal.sessions.create({
      customer: data.stripe_customer_id,
      return_url: `${origin}/professional-dashboard`,
    });
    return NextResponse.json({ url: portal.url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to open billing portal.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
