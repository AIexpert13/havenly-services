import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
function escapeHtml(value: string) { return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = typeof body.userId === "string" ? body.userId : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return NextResponse.json({ error: "A valid professional account ID is required." }, { status: 400 });
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.HAVENLY_FROM_EMAIL;
    if (!supabaseUrl || !serviceRoleKey || !resendKey || !fromEmail) return NextResponse.json({ error: "Admin email notification is not configured." }, { status: 503 });
    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await admin.auth.admin.getUserById(userId);
    const applicant = authData?.user;
    if (authError || !applicant || applicant.user_metadata?.role !== "professional") return NextResponse.json({ error: "Professional registration could not be verified." }, { status: 404 });
    if (applicant.app_metadata?.havenly_admin_application_notice_sent === true) return NextResponse.json({ success: true, alreadyNotified: true });
    const results = await Promise.all([
      admin.from("professional_applications").select("trade, postcode, city, address, status").eq("user_id", userId).maybeSingle(),
      admin.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle(),
      admin.from("profiles").select("id").eq("role", "admin")
    ]);
    const application = results[0].data;
    const applicantProfile = results[1].data;
    const admins = results[2].data;
    if (results[0].error || !application || application.status !== "pending" || results[1].error || results[2].error) return NextResponse.json({ error: "Pending application or administrator details could not be verified." }, { status: 400 });
    const recipients: string[] = [];
    for (const profile of admins || []) {
      const { data } = await admin.auth.admin.getUserById(profile.id);
      if (data.user?.email) recipients.push(data.user.email);
    }
    const uniqueRecipients = Array.from(new Set(recipients));
    if (!uniqueRecipients.length) return NextResponse.json({ error: "No administrator email address was found." }, { status: 503 });
    const name = escapeHtml(applicantProfile?.full_name || applicant.user_metadata?.full_name || "Not provided");
    const email = escapeHtml(applicant.email || "Not provided");
    const phone = escapeHtml(applicantProfile?.phone || applicant.user_metadata?.phone || "Not provided");
    const trade = escapeHtml(application.trade || "Not specified");
    const postcode = escapeHtml([application.address, application.city, application.postcode].filter(Boolean).join(", ") || "Not specified");
    const dashboardUrl = new URL("/admin", request.url).toString();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromEmail, to: uniqueRecipients, subject: "New Havenly professional application awaiting approval",
        html: "<div style=\"font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#25302b;line-height:1.6\"><h2>New professional application</h2><p>A new professional has registered and is awaiting your review.</p><p><strong>Name:</strong> " + name + "<br><strong>Email:</strong> " + email + "<br><strong>Phone:</strong> " + phone + "<br><strong>Service:</strong> " + trade + "<br><strong>Address / city / PIN:</strong> " + postcode + "</p><p><a href=\"" + dashboardUrl + "\" style=\"background:#244b3d;color:#fff;padding:12px 20px;text-decoration:none;border-radius:6px\">Review application in Havenly Admin</a></p><p>The Havenly Team</p></div>"
      })
    });
    if (!response.ok) { console.error("Havenly admin email failed:", await response.text()); return NextResponse.json({ error: "Resend could not send the admin notification." }, { status: 502 }); }
    const { error: metadataError } = await admin.auth.admin.updateUserById(userId, { app_metadata: { ...(applicant.app_metadata || {}), havenly_admin_application_notice_sent: true } });
    if (metadataError) console.error("Could not mark application notification as sent:", metadataError.message);
    return NextResponse.json({ success: true, emailSent: true });
  } catch (error) {
    console.error("Havenly new-application notification error:", error);
    return NextResponse.json({ error: "Unexpected error while notifying Havenly administrators." }, { status: 500 });
  }
}