import { CreditCard, Landmark } from "lucide-react";
import { paymentMethods } from "@/lib/payment-methods";

export function PaymentMethods({ dark = false }: { dark?: boolean }) {
  return (
    <div aria-label="Accepted payment methods" className={dark ? "text-paper/80" : "text-muted-foreground"}>
      <p className="text-xs font-semibold">Accepted payments</p>
      <ul className="mt-3 flex flex-wrap items-center gap-2">
        {paymentMethods.map((method) => (
          <li
            key={method}
            className="inline-flex h-8 min-w-[5.25rem] items-center justify-center gap-2 rounded-full border border-current/15 bg-current/[0.035] px-3 text-xs font-semibold leading-none text-foreground"
          >
            {method === "M-Pesa" ? (
              <span className="font-extrabold tracking-[-0.045em] text-[#087A43]">M-PESA</span>
            ) : method === "Bank" ? (
              <>
                <Landmark aria-hidden="true" className="h-4 w-4 shrink-0 text-current" />
                <span>Bank</span>
              </>
            ) : method === "Card" ? (
              <>
                <CreditCard aria-hidden="true" className="h-4 w-4 shrink-0 text-current" />
                <span>Card</span>
              </>
            ) : method === "PayPal" ? (
              <>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0" fill="none">
                  <path d="M8.1 2.5h7.1c3.5 0 5.1 1.8 4.5 4.9-.6 3.2-2.8 4.8-6.3 4.8h-2.2l-.8 4.2H5.7L8.1 2.5Z" fill="#003087" />
                  <path d="M6.1 5h7c3.5 0 5.1 1.8 4.5 4.9-.6 3.2-2.8 4.8-6.3 4.8H9.1l-.8 4.2H3.7L6.1 5Z" fill="#009CDE" />
                </svg>
                <span className="font-bold tracking-[-0.035em] text-[#0070E0]">PayPal</span>
              </>
            ) : (
              <span>{method}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
