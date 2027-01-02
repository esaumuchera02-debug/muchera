// Recently opened chats, held in this tab's memory only: nothing is written to the device.
import { supabase } from "@/integrations/supabase/client";

const LIMIT = 8;
const PAGE = 200;
const chats = new Map<string, unknown[]>();
let watchingSignOut = false;

export function recallChat<T>(userId: string, projectId: string) {
  return chats.get(`${userId}:${projectId}`) as T[] | undefined;
}

export function rememberChat<T>(userId: string, projectId: string, messages: T[]) {
  if (!watchingSignOut) {
    watchingSignOut = true;
    supabase.auth.onAuthStateChange(event => { if (event === "SIGNED_OUT") chats.clear(); });
  }
  const key = `${userId}:${projectId}`;
  chats.delete(key);
  chats.set(key, messages.slice(-PAGE));
  if (chats.size > LIMIT) chats.delete(chats.keys().next().value!);
}
