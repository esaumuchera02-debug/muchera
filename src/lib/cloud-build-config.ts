/** Only publishable Cloud configuration may be embedded in browser bundles. */
export function cloudBrowserDefines(env: Record<string, string | undefined>, required: boolean) {
  const keys = ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"] as const;
  const missing = keys.filter(key => !env[key]?.trim());
  if (required && missing.length) {
    throw new Error(`Cloud browser configuration is missing: ${missing.join(", ")}. Refresh the managed Cloud connection before publishing.`);
  }
  return Object.fromEntries(keys.flatMap(key => {
    const value = env[key]?.trim();
    return value ? [[`import.meta.env.${key}`, JSON.stringify(value)]] : [];
  }));
}