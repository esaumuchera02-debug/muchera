import { useSyncExternalStore } from "react";

export type AccountPresence = Record<string, { user_id: string; studio: boolean }>;

// The root layout owns the single "muchera-account-presence" realtime channel.
// Other components read its state from here and must not open the same topic:
// supabase.channel() hands back the already-subscribed channel, and adding a
// presence callback to it throws.
const empty: AccountPresence = {};
let current = empty;
const listeners = new Set<() => void>();

export function setAccountPresence(next: AccountPresence) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function clearAccountPresence() {
  setAccountPresence(empty);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAccountPresence() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => empty,
  );
}
