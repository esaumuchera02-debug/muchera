import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-push-dispatch-secret" };
const MAX_ATTEMPTS = 3;
const transientStatus = (status: number) => status === 408 || status === 425 || status === 429 || status >= 500;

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

  let input: { dispatch_id?: string };
  try { input = await request.json(); } catch { return new Response("Invalid JSON", { status: 400, headers: corsHeaders }); }
  if (!input.dispatch_id || !/^[0-9a-f-]{36}$/i.test(input.dispatch_id)) return new Response("Invalid dispatch ID", { status: 400, headers: corsHeaders });

  const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: dispatch, error: dispatchError } = await admin
    .from("project_push_dispatch_queue")
    .select("id,notification_id,recipient_user_id,href,status")
    .eq("id", input.dispatch_id)
    .maybeSingle();
  if (dispatchError || !dispatch) return new Response("Dispatch job not found", { status: 404, headers: corsHeaders });
  if (dispatch.status !== "processing") return new Response("Dispatch job is not claimed", { status: 409, headers: corsHeaders });

  const { data: subscriptions, error } = await admin.from("project_push_subscriptions").select("id,endpoint,p256dh,auth").eq("user_id", dispatch.recipient_user_id);
  if (error) return new Response("Subscription lookup failed", { status: 500, headers: corsHeaders });
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const payload = JSON.stringify({
    title: "Muchera Connect",
    body: "You have a new project update.",
    url: typeof dispatch.href === "string" && dispatch.href.startsWith("/") ? dispatch.href : "/projects",
    tag: dispatch.notification_id,
  });

  let attempted = 0;
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  let expired = 0;

  for (const subscription of subscriptions ?? []) {
    const { data: attemptNumber, error: claimError } = await admin.rpc("claim_project_push_delivery", {
      p_notification_id: dispatch.notification_id,
      p_subscription_id: subscription.id,
    });
    if (claimError) return new Response("Could not claim push delivery", { status: 500, headers: corsHeaders });
    if (typeof attemptNumber !== "number") { skipped++; continue; }

    let delivered = false;
    let expiredEndpoint = false;
    let finalStatus = 0;
    let finalErrorCode = "";
    let currentAttempt = attemptNumber;

    while (currentAttempt <= MAX_ATTEMPTS && !delivered && !expiredEndpoint) {
      attempted++;
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          payload
        );
        delivered = true;
      } catch (cause) {
        finalStatus = (cause as { statusCode?: number })?.statusCode ?? 0;
        finalErrorCode = "webpush_" + (finalStatus || "unknown");
        if (finalStatus === 404 || finalStatus === 410) {
          expiredEndpoint = true;
          await admin.from("project_push_subscriptions").delete().eq("id", subscription.id);
        } else if (!transientStatus(finalStatus) || currentAttempt >= MAX_ATTEMPTS) {
          break;
        } else {
          await new Promise(resolve => setTimeout(resolve, 350 * (2 ** (currentAttempt - 1))));
          currentAttempt++;
          await admin.from("project_push_delivery_attempts")
            .update({ attempt_count: currentAttempt, updated_at: new Date().toISOString(), last_status_code: finalStatus, last_error_code: finalErrorCode })
            .eq("notification_id", dispatch.notification_id)
            .eq("subscription_id", subscription.id);
        }
      }
    }

    const status = delivered ? "sent" : expiredEndpoint ? "expired" : "failed";
    const { error: auditError } = await admin.from("project_push_delivery_attempts").update({
      status,
      attempt_count: Math.min(currentAttempt, MAX_ATTEMPTS),
      last_status_code: finalStatus || null,
      last_error_code: finalErrorCode || null,
      sent_at: delivered ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    }).eq("notification_id", dispatch.notification_id).eq("subscription_id", subscription.id);
    if (auditError) return new Response("Push delivery audit could not be saved", { status: 500, headers: corsHeaders });

    if (delivered) sent++;
    else if (expiredEndpoint) expired++;
    else failed++;
  }

  const { error: completionError } = await admin.rpc("complete_project_push_dispatch", {
    p_dispatch_id: dispatch.id,
    p_sent: sent,
    p_failed: failed,
    p_expired: expired,
    p_skipped: skipped,
    p_error: failed > 0 ? `${failed} device delivery attempt(s) failed` : null,
  });
  if (completionError) return new Response("Dispatch completion could not be saved", { status: 500, headers: corsHeaders });

  return new Response(JSON.stringify({ attempted, sent, skipped, failed, expired }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
