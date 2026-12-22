export type StkMetadata = {
  amount?: number;
  phone?: string;
  receipt?: string;
  transactionDate?: string | number;
};

export type ParsedStkCallback = {
  checkoutRequestId: string;
  merchantRequestId: string | null;
  resultCode: string | null;
  resultDescription: string | null;
  metadata: StkMetadata;
  metadataErrors: string[];
};

export type StkPaymentExpectation = {
  checkoutRequestId: string;
  merchantRequestId?: string | null;
  amount: number;
  phone: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function cleanString(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const result = String(value).trim();
  return result ? result : null;
}

/** Parse only the named Daraja metadata fields; metadata is optional on callbacks. */
export function parseStkCallback(payload: unknown): ParsedStkCallback | null {
  const root = asRecord(payload);
  const body = asRecord(root?.["Body"]);
  const callback = asRecord(body?.["stkCallback"]);
  const checkoutRequestId = cleanString(callback?.["CheckoutRequestID"]);
  if (!checkoutRequestId || !checkoutRequestId.startsWith("ws_CO_")) return null;

  const rawItems = asRecord(callback?.["CallbackMetadata"])?.["Item"];
  const items = Array.isArray(rawItems) ? rawItems : [];
  const value = (name: string): unknown => {
    const item = items.map(asRecord).find(entry => entry?.["Name"] === name);
    return item?.["Value"];
  };
  const amountValue = value("Amount");
  const amountPresent = amountValue !== undefined && amountValue !== null;
  const amount = amountPresent ? Number(amountValue) : undefined;
  const metadataErrors: string[] = [];
  if (amountPresent && (typeof amountValue !== "number" && typeof amountValue !== "string" || !Number.isFinite(amount))) {
    metadataErrors.push("Safaricom callback amount metadata was malformed.");
  }
  const phoneValue = value("PhoneNumber");
  const phone = cleanString(phoneValue);
  if (phoneValue !== undefined && phoneValue !== null && !phone) metadataErrors.push("Safaricom callback phone metadata was malformed.");
  const receiptValue = value("MpesaReceiptNumber");
  const receipt = cleanString(receiptValue);
  if (receiptValue !== undefined && receiptValue !== null && !receipt) metadataErrors.push("Safaricom callback receipt metadata was malformed.");
  const transactionDate = value("TransactionDate");
  const rawResultCode = callback?.["ResultCode"];
  const resultCode = cleanString(rawResultCode);
  if (rawResultCode !== undefined && rawResultCode !== null && (resultCode === null || !/^\d+$/.test(resultCode))) metadataErrors.push("Safaricom callback result code was malformed.");

  return {
    checkoutRequestId,
    merchantRequestId: cleanString(callback?.["MerchantRequestID"]),
    resultCode,
    resultDescription: cleanString(callback?.["ResultDesc"]),
    metadataErrors,
    metadata: {
      ...(amount !== undefined && Number.isFinite(amount) ? { amount } : {}),
      ...(phone ? { phone } : {}),
      ...(receipt ? { receipt } : {}),
      ...(typeof transactionDate === "string" || typeof transactionDate === "number" ? { transactionDate } : {}),
    },
  };
}

export type StkQueryResult = {
  CheckoutRequestID: string;
  MerchantRequestID?: string;
  ResultCode: string | number;
  ResultDesc?: string;
};

/** Validate the exact request and every optional field Safaricom supplied. */
export function validateSuccessfulStkEvidence(
  expected: StkPaymentExpectation,
  callback: ParsedStkCallback,
  query: StkQueryResult,
): { valid: true; receipt: string | null } | { valid: false; reason: string } {
  if (callback.checkoutRequestId !== expected.checkoutRequestId || query.CheckoutRequestID !== expected.checkoutRequestId) {
    return { valid: false, reason: "Safaricom checkout request ID did not match the pending payment." };
  }
  if (expected.merchantRequestId && callback.merchantRequestId && callback.merchantRequestId !== expected.merchantRequestId) {
    return { valid: false, reason: "Safaricom callback merchant request ID did not match the pending payment." };
  }
  if (expected.merchantRequestId && query.MerchantRequestID && query.MerchantRequestID !== expected.merchantRequestId) {
    return { valid: false, reason: "Safaricom query merchant request ID did not match the pending payment." };
  }
  if (callback.metadataErrors.length) {
    return { valid: false, reason: callback.metadataErrors[0]! };
  }
  if (callback.resultCode !== null && callback.resultCode !== "0") {
    return { valid: false, reason: "Safaricom callback result was not successful." };
  }
  if (String(query.ResultCode) !== "0") {
    return { valid: false, reason: "Safaricom STK Query did not confirm a successful payment." };
  }
  if (callback.metadata.amount !== undefined && callback.metadata.amount !== expected.amount) {
    return { valid: false, reason: "Safaricom callback amount did not match the requested amount." };
  }
  if (callback.metadata.phone !== undefined && callback.metadata.phone !== expected.phone) {
    return { valid: false, reason: "Safaricom callback phone number did not match the STK phone number." };
  }
  return { valid: true, receipt: callback.metadata.receipt ?? null };
}

export type StkQueryNormalization =
  | { kind: "result"; result: StkQueryResult }
  | { kind: "in_progress"; description: string }
  | { kind: "retry"; reason: string; httpStatus: number; responseCode?: string };

/** Normalize Daraja's JSON result and its documented processing/rate-limit error responses. */
export function normalizeStkQueryResponse(
  checkoutRequestId: string,
  httpStatus: number,
  payload: unknown,
): StkQueryNormalization {
  const data = asRecord(payload);
  const responseCode = cleanString(data?.["errorCode"]) ?? cleanString(data?.["ResponseCode"]) ?? undefined;
  const description = cleanString(data?.["errorMessage"]) ?? cleanString(data?.["ResultDesc"]) ?? cleanString(data?.["ResponseDescription"]) ?? "";

  const processing = responseCode === "500.001.1001" ||
    /transaction is being processed|still under processing|still being processed/i.test(description);
  if (processing) {
    return { kind: "in_progress", description: description || "Safaricom is still processing this STK request." };
  }
  if (httpStatus === 429 || httpStatus >= 500 || httpStatus === 408) {
    return {
      kind: "retry",
      reason: httpStatus === 429
        ? "Daraja STK Query was rate limited; retry with backoff."
        : description || `Daraja STK Query returned HTTP ${httpStatus}; retry is required.`,
      httpStatus,
      ...(responseCode ? { responseCode } : {}),
    };
  }
  if (httpStatus < 200 || httpStatus >= 300) {
    return {
      kind: "retry",
      reason: description || `Daraja STK Query rejected the request (HTTP ${httpStatus}).`,
      httpStatus,
      ...(responseCode ? { responseCode } : {}),
    };
  }

  const returnedCheckoutId = cleanString(data?.["CheckoutRequestID"]);
  if (returnedCheckoutId !== checkoutRequestId) {
    return {
      kind: "retry",
      reason: returnedCheckoutId
        ? "Daraja STK Query returned a different CheckoutRequestID."
        : "Daraja STK Query response did not include CheckoutRequestID.",
      httpStatus,
      ...(responseCode ? { responseCode } : {}),
    };
  }
  const darajaResponseCode = cleanString(data?.["ResponseCode"]);
  if (darajaResponseCode && darajaResponseCode !== "0") {
    return { kind: "retry", reason: description || "Daraja did not accept the STK Query request.", httpStatus, responseCode: darajaResponseCode };
  }
  const resultCode = data?.["ResultCode"];
  if (typeof resultCode !== "string" && typeof resultCode !== "number") {
    return {
      kind: "retry",
      reason: description || "Daraja STK Query response did not include a final ResultCode.",
      httpStatus,
      ...(responseCode ? { responseCode } : {}),
    };
  }
  const merchantRequestId = cleanString(data?.["MerchantRequestID"]);
  return {
    kind: "result",
    result: {
      CheckoutRequestID: returnedCheckoutId,
      ...(merchantRequestId ? { MerchantRequestID: merchantRequestId } : {}),
      ResultCode: resultCode,
      ...(description ? { ResultDesc: description } : {}),
    },
  };
}
