import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Please sign in to Havenly first." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || profile?.role !== "admin") {
      return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.HAVENLY_FROM_EMAIL;

    if (!apiKey || !from) {
      return NextResponse.json({ error: "RESEND_API_KEY or HAVENLY_FROM_EMAIL is missing in the deployed environment." }, { status: 503 });
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: ["aamir1328@proton.me"],
        subject: "Havenly Resend connection test",
        html: "<p>This is a test email from Havenly. Your Resend connection is working.</p>",
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Havenly Resend test failed:", result);
      return NextResponse.json({ success: false, resend: result }, { status: 502 });
    }

    return NextResponse.json({ success: true, message: "Resend accepted the test email.", resend: result });
  } catch (error) {
    console.error("Havenly Resend test route error:", error);
    return NextResponse.json({ error: "Unexpected error while testing Resend." }, { status: 500 });
  }
}
