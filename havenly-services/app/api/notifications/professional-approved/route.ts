import { NextResponse } from "next/server";
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function toE164(rawPhone: string, countryCode: string | null) {
  const digits = rawPhone.replace(/[^0-9]/g, "");
  if (rawPhone.trim().startsWith("+")) return "+" + digits;
  if (countryCode === "IN") {
    if (digits.length === 10) return "+91" + digits;
    if (digits.startsWith("91") && digits.length === 12) return "+" + digits;
  } else {
    if (digits.startsWith("0")) return "+44" + digits.slice(1);
    if (digits.startsWith("44")) return "+" + digits;
  }
  return "";
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const { data: adminProfile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (adminProfile?.role !== "admin") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

    const body = await request.json();
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!userId) return NextResponse.json({ error: "Professional account ID is required." }, { status: 400 });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: "Server notification configuration is incomplete: SUPABASE_SERVICE_ROLE_KEY is missing." }, { status: 500 });
    }

    const adminClient = createSupabaseClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const [{ data: authResult, error: authLookupError }, { data: profile, error: profileError }, { data: application, error: applicationError }] = await Promise.all([
      adminClient.auth.admin.getUserById(userId),
      adminClient.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle(),
      adminClient.from("professional_applications").select("status, sms_notifications_opt_in").eq("user_id", userId).maybeSingle(),
    ]);

    if (authLookupError || !authResult?.user?.email || profileError || !profile || applicationError || application?.status !== "approved") {
      return NextResponse.json({ error: "Could not verify the approved professional's contact details." }, { status: 400 });
    }

    const email = authResult.user.email;
    const name = profile.full_name || "there";
    const loginUrl = new URL("/login", request.url).toString();
    const emailKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.HAVENLY_FROM_EMAIL;
    if (!emailKey || !fromEmail) {
      return NextResponse.json({ error: "Email notifications are not configured. Add RESEND_API_KEY and HAVENLY_FROM_EMAIL in Vercel." }, { status: 503 });
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${emailKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromEmail,
        // TEMPORARY: Resend testing only permits delivery to the account owner until Havenly verifies a sending domain.
        to: ["aamir1328@proton.me"],
        subject: "Your Havenly professional application has been approved",
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#25302b;line-height:1.6"><h2>Good news, ${name.replace(/[&<>"]/g, "")}!</h2><p>Your application to join Havenly has been approved.</p><p>You can now sign in to your professional account and access your dashboard to manage your services and bookings.</p><p style="margin:28px 0"><a href="${loginUrl}" style="background:#244b3d;color:#fff;padding:13px 22px;text-decoration:none;border-radius:6px">Log in to Havenly</a></p><p>Or copy this link into your browser: <a href="${loginUrl}">${loginUrl}</a></p><p>Welcome to Havenly.</p><p>The Havenly Team</p></div>`,
      }),
    });
    if (!emailResponse.ok) {
      const detail = await emailResponse.text();
      console.error("Havenly approval email failed:", detail);
      return NextResponse.json({ error: "The approval email could not be sent. Check your Resend configuration." }, { status: 502 });
    }

    let smsSent = false;
    let smsSkippedReason = "SMS consent was not provided.";
    if (application.sms_notifications_opt_in === true) {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const fromNumber = process.env.TWILIO_PHONE_NUMBER;
      const toNumber = toE164(profile.phone || "", authResult.user.user_metadata?.country_code || (new URL(request.url).hostname.includes("india") ? "IN" : null));
      if (sid && token && fromNumber && toNumber) {
        const smsBody = `Havenly: Your professional application is approved. You can now log in: ${loginUrl}`;
        const form = new URLSearchParams({ To: toNumber, From: fromNumber, Body: smsBody });
        const smsResponse = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
          method: "POST",
          headers: {
            Authorization: "Basic " + Buffer.from(sid + ":" + token).toString("base64"),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        });
        smsSent = smsResponse.ok;
        if (!smsSent) {
          console.error("Havenly approval SMS failed:", await smsResponse.text());
          smsSkippedReason = "Twilio could not send the SMS. Check the phone number and Twilio configuration.";
        }
      } else {
        smsSkippedReason = !toNumber ? "The professional's phone number must include a country code or a valid local number." : "Twilio SMS credentials are not fully configured.";
      }
    }

    return NextResponse.json({ success: true, emailSent: true, smsSent, smsSkippedReason });
  } catch (error) {
    console.error("Havenly approval notification error:", error);
    return NextResponse.json({ error: "Unexpected error while sending the approval notification." }, { status: 500 });
  }
}
