import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-push-dispatch-secret" };

Deno.serve(async request => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  const dispatchSecret = Deno.env.get("PUSH_DISPATCH_SECRET");
  if (!dispatchSecret || request.headers.get("x-push-dispatch-secret") !== dispatchSecret) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY");
  const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:hello@muchera.co.ke";
  if (!supabaseUrl || !serviceRoleKey || !publicKey || !privateKey) return new Response("Push service is not configured", { status: 503, headers: corsHeaders });
  let input: { recipient_user_id?: string; href?: string; notification_id?: string };
  try { input = await request.json(); } catch { return new Response("Invalid JSON", { status: 400, headers: corsHeaders }); }
  if (!input.recipient_user_id || !/^[0-9a-f-]{36}$/i.test(input.recipient_user_id)) return new Response("Invalid recipient", { status: 400, headers: corsHeaders });
  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: subscriptions, error } = await admin.from("project_push_subscriptions").select("id,endpoint,p256dh,auth").eq("user_id", input.recipient_user_id);
  if (error) return new Response("Subscription lookup failed", { status: 500, headers: corsHeaders });
  webpush.setVapidDetails(subject, publicKey, privateKey);
  const payload = JSON.stringify({
    title: "Muchera Connect",
    body: "You have a new project update.",
    url: typeof input.href === "string" && input.href.startsWith("/") ? input.href : "/projects",
    tag: input.notification_id || "muchera-connect-update",
  });
  const results = await Promise.all((subscriptions ?? []).map(async subscription => {
    try {
      await webpush.sendNotification({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } }, payload);
      return { id: subscription.id, sent: true };
    } catch (cause) {
      const statusCode = (cause as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) await admin.from("project_push_subscriptions").delete().eq("id", subscription.id);
      return { id: subscription.id, sent: false, statusCode: statusCode ?? 0 };
    }
  }));
  return new Response(JSON.stringify({ attempted: results.length, sent: results.filter(result => result.sent).length }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
