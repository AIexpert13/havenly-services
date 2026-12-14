import { NextResponse } from "next/server";
import { requireUser } from "@/lib/payments/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const db = createAdminClient();
    const service = new URL(request.url).searchParams.get("service");

    let query = db.from("professional_service_offers")
      .select("id, professional_id, service, title, description, price_pence, currency, active, created_at");
    if (service) query = query.eq("service", service).eq("active", true);
    else query = query.eq("professional_id", user.id);

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw error;

    const professionalIds = [...new Set((data || []).map((offer) => offer.professional_id))];
    const { data: profiles } = professionalIds.length
      ? await db.from("profiles").select("id, full_name").in("id", professionalIds)
      : { data: [] as { id: string; full_name: string | null }[] };
    const names = new Map((profiles || []).map((profile) => [profile.id, profile.full_name || "Havenly professional"]));

    return NextResponse.json({
      offers: (data || []).map((offer) => ({
        ...offer,
        professional_name: names.get(offer.professional_id) || "Havenly professional",
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load service offers.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json() as {
      service?: string; title?: string; description?: string; pricePence?: number; active?: boolean;
    };
    if (!body.service?.trim() || !body.title?.trim() ||
        typeof body.pricePence !== "number" || !Number.isSafeInteger(body.pricePence) ||
        body.pricePence < 100 || body.pricePence > 5000000) {
      return NextResponse.json({ error: "Provide a service, title and a price between £1 and £50,000." }, { status: 400 });
    }

    const db = createAdminClient();
    const [{ data: application }, { data: subscription }, { data: account }] = await Promise.all([
      db.from("professional_applications").select("status").eq("user_id", user.id).maybeSingle(),
      db.from("professional_subscriptions").select("status").eq("professional_id", user.id).maybeSingle(),
      db.from("professional_payment_accounts").select("charges_enabled, payouts_enabled").eq("user_id", user.id).maybeSingle(),
    ]);

    if (application?.status !== "approved" || !["active", "trialing"].includes(subscription?.status || "") ||
        !account?.charges_enabled || !account?.payouts_enabled) {
      return NextResponse.json({ error: "Complete Havenly approval, subscription and Stripe verification before publishing services." }, { status: 403 });
    }

    const { data: offer, error } = await db.from("professional_service_offers").insert({
      professional_id: user.id,
      service: body.service.trim(),
      title: body.title.trim().slice(0, 120),
      description: (body.description || "").trim().slice(0, 2000),
      price_pence: body.pricePence,
      currency: "gbp",
      active: body.active !== false,
    }).select("id, service, title, description, price_pence, currency, active").single();
    if (error) throw error;
    return NextResponse.json({ offer }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create service offer.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const offerId = searchParams.get("id");
    if (!offerId) return NextResponse.json({ error: "An offer ID is required." }, { status: 400 });
    const db = createAdminClient();
    const { error } = await db.from("professional_service_offers")
      .delete().eq("id", offerId).eq("professional_id", user.id);
    if (error) throw error;
    return NextResponse.json({ deleted: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete service offer.";
    return NextResponse.json({ error: message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
