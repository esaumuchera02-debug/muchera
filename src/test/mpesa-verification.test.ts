import { describe, expect, it } from "vitest";
import { normalizeStkQueryResponse, parseStkCallback, validateSuccessfulStkEvidence } from "@/lib/mpesa-verification";

const checkoutRequestId = "ws_CO_23122026010749569769705399";
const merchantRequestId = "5f77-463c-9d59-b6a6d196bc60678477";
const expected = { checkoutRequestId, merchantRequestId, amount: 1010, phone: "254769705399" };
const successPayload = {
  Body: { stkCallback: {
    MerchantRequestID: merchantRequestId,
    CheckoutRequestID: checkoutRequestId,
    ResultCode: 0,
    ResultDesc: "The service request is processed successfully.",
    CallbackMetadata: { Item: [
      { Name: "Amount", Value: 1010 },
      { Name: "MpesaReceiptNumber", Value: "ULNBI73EHT" },
      { Name: "TransactionDate", Value: 20261223010800 },
      { Name: "PhoneNumber", Value: 254769705399 },
    ] },
  } },
};
const querySuccess = {
  CheckoutRequestID: checkoutRequestId,
  MerchantRequestID: merchantRequestId,
  ResultCode: "0",
  ResultDesc: "The service request is processed successfully.",
};

describe("Daraja STK callback parsing and verification", () => {
  it("parses a successful callback and named metadata without relying on array order", () => {
    const callback = parseStkCallback(successPayload);
    expect(callback?.checkoutRequestId).toBe(checkoutRequestId);
    expect(callback?.metadata.receipt).toBe("ULNBI73EHT");
    expect(callback?.metadata.amount).toBe(1010);
    expect(callback?.metadata.phone).toBe("254769705399");
  });

  it("rejects a missing or malformed callback envelope", () => {
    expect(parseStkCallback(null)).toBeNull();
    expect(parseStkCallback({ Body: {} })).toBeNull();
    expect(parseStkCallback({ Body: { stkCallback: { CheckoutRequestID: 42 } } })).toBeNull();
  });

  it("accepts a valid callback when optional metadata is absent and query independently confirms success", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId,
      ResultCode: 0,
    } } });
    expect(callback).not.toBeNull();
    expect(validateSuccessfulStkEvidence(expected, callback!, querySuccess)).toEqual({ valid: true, receipt: null });
  });

  it("does not require MerchantRequestID when Safaricom omits it", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId,
      ResultCode: 0,
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, { CheckoutRequestID: checkoutRequestId, ResultCode: "0", ResultDesc: "The service request is processed successfully." })).toEqual({ valid: true, receipt: null });
  });

  it("rejects an incorrect amount supplied in callback metadata", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId, ResultCode: 0,
      CallbackMetadata: { Item: [{ Name: "Amount", Value: 1009 }] },
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });

  it("rejects an incorrect phone number supplied in callback metadata", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId, ResultCode: 0,
      CallbackMetadata: { Item: [{ Name: "PhoneNumber", Value: 254700000000 }] },
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });

  it("rejects an incorrect callback checkout request ID", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: "ws_CO_wrong", ResultCode: 0,
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });

  it("rejects an incorrect query checkout request ID", () => {
    const callback = parseStkCallback(successPayload)!;
    expect(validateSuccessfulStkEvidence(expected, callback, { ...querySuccess, CheckoutRequestID: "ws_CO_wrong" })).toMatchObject({ valid: false });
  });

  it("rejects an incorrect merchant request ID when Safaricom supplies it", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      MerchantRequestID: "different-merchant-id",
      CheckoutRequestID: checkoutRequestId,
      ResultCode: 0,
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });


  it("rejects malformed amount metadata instead of treating it as missing", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId, ResultCode: 0,
      CallbackMetadata: { Item: [{ Name: "Amount", Value: "KES one thousand" }] },
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });

  it("rejects malformed callback result codes", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId, ResultCode: "paid",
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });

  it("rejects a non-success callback even if a later query response is inconsistent", () => {
    const callback = parseStkCallback({ Body: { stkCallback: {
      CheckoutRequestID: checkoutRequestId, ResultCode: 1032,
    } } })!;
    expect(validateSuccessfulStkEvidence(expected, callback, querySuccess)).toMatchObject({ valid: false });
  });
});

describe("Daraja STK Query response normalization", () => {
  it("accepts a successful query only for the exact checkout request", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 200, querySuccess)).toMatchObject({
      kind: "result", result: { CheckoutRequestID: checkoutRequestId, ResultCode: "0" },
    });
  });

  it("keeps the transaction pending when Daraja reports that it is still processing", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 500, {
      errorCode: "500.001.1001", errorMessage: "The transaction is being processed",
    })).toMatchObject({ kind: "in_progress" });
  });

  it("keeps ResultCode 4999 as an in-progress result, not a terminal failure", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 200, {
      ...querySuccess, ResultCode: "4999", ResultDesc: "The transaction is still under processing",
    })).toMatchObject({ kind: "result", result: { ResultCode: "4999" } });
  });

  it("backs off on Daraja rate limiting", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 429, { errorMessage: "Too many requests" })).toMatchObject({
      kind: "retry", httpStatus: 429,
    });
  });

  it("keeps temporary server errors pending with a retryable diagnostic", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 503, { errorMessage: "Service unavailable" })).toMatchObject({
      kind: "retry", httpStatus: 503,
    });
  });


  it("retains an authentication/configuration rejection as a retryable diagnostic", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 401, { errorCode: "InvalidToken" })).toMatchObject({
      kind: "retry", httpStatus: 401,
    });
  });

  it("does not accept an accepted query request without a final result code", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 200, {
      CheckoutRequestID: checkoutRequestId, ResponseCode: "0", ResponseDescription: "Request accepted",
    })).toMatchObject({ kind: "retry" });
  });

  it("rejects a query response with a mismatched or missing checkout request ID", () => {
    expect(normalizeStkQueryResponse(checkoutRequestId, 200, { ...querySuccess, CheckoutRequestID: "ws_CO_wrong" })).toMatchObject({ kind: "retry" });
    expect(normalizeStkQueryResponse(checkoutRequestId, 200, { ResultCode: "0" })).toMatchObject({ kind: "retry" });
  });
});
