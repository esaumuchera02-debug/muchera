import { supabase } from "@/integrations/supabase/client";

function decodeVapidKey(value: string): Uint8Array {
  const padding = "=".repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, character => character.charCodeAt(0));
}

export async function enableConnectPush(userId: string) {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    throw new Error("This browser does not support push notifications.");
  }
  const publicKey = import.meta.env["VITE_VAPID_PUBLIC_KEY"] as string | undefined;
  if (!publicKey) throw new Error("Browser alerts are not configured yet. The studio must add the VAPID public key first.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Allow notifications in your browser settings to enable alerts.");
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription() ?? await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeVapidKey(publicKey) as BufferSource,
  });
  const json = subscription.toJSON();
  const endpoint = json.endpoint;
  const p256dh = json.keys?.["p256dh"];
  const auth = json.keys?.["auth"];
  if (!endpoint || !p256dh || !auth) throw new Error("The browser returned an incomplete push subscription.");
  const { error } = await (supabase as any).from("project_push_subscriptions").upsert({
    user_id: userId, endpoint, p256dh, auth, user_agent: navigator.userAgent.slice(0, 300),
  }, { onConflict: "endpoint" });
  if (error) throw new Error("The browser subscription could not be saved securely.");
  return subscription;
}

export async function disableConnectPush(userId: string) {
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  await subscription.unsubscribe();
  const { error } = await (supabase as any).from("project_push_subscriptions").delete().eq("user_id", userId).eq("endpoint", endpoint);
  if (error) throw new Error("The browser stopped alerts, but the saved subscription could not be removed.");
}
