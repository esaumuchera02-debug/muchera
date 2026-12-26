/**
 * PayPal REST client. This module is server-only; never import it from client code.
 * Buyer card details stay on PayPal-hosted checkout.
 */
type PayPalEnvironment = "sandbox" | "live";

type PayPalLink = { href: string; rel: string; method?: string };
type PayPalOrder = {
  id: string;
  status: string;
  links?: PayPalLink[];
  purchase_units?: Array<{
    reference_id?: string;
    payments?: { captures?: Array<{ id: string; status: string; amount?: { value: string; currency_code: string } }> };
  }>;
  payer?: { payer_id?: string; email_address?: string };
};

function paypalConfig() {
  const clientId = process.env["PAYPAL_CLIENT_ID"];
  const clientSecret = process.env["PAYPAL_CLIENT_SECRET"];
  const environment = (process.env["PAYPAL_ENV"] || "sandbox") as PayPalEnvironment;
  if (!clientId || !clientSecret) {
    throw new Error("PayPal is not configured. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to server secrets.");
  }
  if (environment !== "sandbox" && environment !== "live") {
    throw new Error("PAYPAL_ENV must be sandbox or live.");
  }
  return {
    clientId,
    clientSecret,
    environment,
    apiBase: environment === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com",
  };
}

async function readJson<T>(response: Response): Promise<T> {
  const raw = await response.text();
  let payload: unknown;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    throw new Error(`PayPal returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const detail = payload && typeof payload === "object" && "message" in payload
      ? String((payload as { message?: unknown }).message || "Request rejected")
      : "Request rejected";
    throw new Error(`PayPal API error (HTTP ${response.status}): ${detail.slice(0, 240)}`);
  }
  return payload as T;
}

async function getAccessToken() {
  const config = paypalConfig();
  const credentials = btoa(`${config.clientId}:${config.clientSecret}`);
  const response = await fetch(`${config.apiBase}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(15_000),
  });
  const data = await readJson<{ access_token: string }>(response);
  if (!data.access_token) throw new Error("PayPal did not return an access token.");
  return { ...config, token: data.access_token };
}

async function paypalRequest<T>(path: string, init: RequestInit = {}, requestId?: string) {
  const { apiBase, token } = await getAccessToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");
  if (requestId) headers.set("PayPal-Request-Id", requestId);
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers,
    signal: init.signal || AbortSignal.timeout(20_000),
  });
  return readJson<T>(response);
}

export type KesUsdRate = {
  usdPerKes: number;
  source: "open.er-api.com";
  observedAt: string;
};

export async function getKesUsdRate(): Promise<KesUsdRate> {
  const response = await fetch("https://open.er-api.com/v6/latest/KES", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const data = await readJson<{ result?: string; time_last_update_utc?: string; rates?: Record<string, number> }>(response);
  const usdPerKes = Number(data.rates?.["USD"]);
  if (data.result !== "success" || !Number.isFinite(usdPerKes) || usdPerKes <= 0) {
    throw new Error("The KES/USD exchange-rate service did not return a valid rate.");
  }
  return {
    usdPerKes,
    source: "open.er-api.com",
    observedAt: data.time_last_update_utc || new Date().toISOString(),
  };
}

export function convertKesToUsd(amountKes: number, usdPerKes: number): string {
  if (!Number.isFinite(amountKes) || amountKes <= 0 || !Number.isFinite(usdPerKes) || usdPerKes <= 0) {
    throw new Error("A valid KES amount and exchange rate are required.");
  }
  const amount = (Math.round(amountKes * usdPerKes * 100) / 100).toFixed(2);
  if (Number(amount) <= 0) throw new Error("The converted PayPal amount is below the minimum charge.");
  return amount;
}

export async function createPayPalOrder(input: {
  sessionId: string;
  amountUsd: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<PayPalOrder> {
  if (!/^\d+\.\d{2}$/.test(input.amountUsd) || Number(input.amountUsd) <= 0) {
    throw new Error("PayPal amount must be a positive USD value with two decimal places.");
  }
  const safeDescription = input.description.replace(/[<>\r\n]/g, " ").slice(0, 127);
  return paypalRequest<PayPalOrder>("/v2/checkout/orders", {
    method: "POST",
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: input.sessionId,
        custom_id: input.sessionId,
        description: safeDescription,
        amount: { currency_code: "USD", value: input.amountUsd },
      }],
      payment_source: {
        paypal: {
          experience_context: {
            payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED",
            user_action: "PAY_NOW",
            return_url: input.returnUrl,
            cancel_url: input.cancelUrl,
          },
        },
      },
    }),
  }, `muchera-${input.sessionId}`);
}

export async function getPayPalOrder(orderId: string): Promise<PayPalOrder> {
  if (!/^[A-Z0-9-]{8,64}$/i.test(orderId)) throw new Error("Invalid PayPal order reference.");
  return paypalRequest<PayPalOrder>(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
}

export async function capturePayPalOrder(orderId: string): Promise<PayPalOrder> {
  if (!/^[A-Z0-9-]{8,64}$/i.test(orderId)) throw new Error("Invalid PayPal order reference.");
  return paypalRequest<PayPalOrder>(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    body: "{}",
  }, `muchera-capture-${orderId}`);
}

export async function verifyPayPalWebhook(input: {
  headers: Headers;
  event: Record<string, unknown>;
}): Promise<boolean> {
  const webhookId = process.env["PAYPAL_WEBHOOK_ID"];
  if (!webhookId) throw new Error("PAYPAL_WEBHOOK_ID is not configured.");
  const header = (name: string) => input.headers.get(name) || "";
  const verification = await paypalRequest<{ verification_status?: string }>("/v1/notifications/verify-webhook-signature", {
    method: "POST",
    body: JSON.stringify({
      auth_algo: header("paypal-auth-algo"),
      cert_url: header("paypal-cert-url"),
      transmission_id: header("paypal-transmission-id"),
      transmission_sig: header("paypal-transmission-sig"),
      transmission_time: header("paypal-transmission-time"),
      webhook_id: webhookId,
      webhook_event: input.event,
    }),
  });
  return verification.verification_status === "SUCCESS";
}
