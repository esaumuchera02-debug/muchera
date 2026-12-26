import type { SVGProps } from "react";

type PaymentProviderMarkProps = { provider: "mpesa" | "paypal"; className?: string };

export function PaymentProviderMark({ provider, className = "" }: PaymentProviderMarkProps) {
  if (provider === "mpesa") {
    return (
      <span aria-label="M-PESA" className={`inline-flex h-7 min-w-[4.2rem] items-center justify-center rounded-md bg-[#087A43] px-2 text-[11px] font-extrabold tracking-[-.04em] text-white shadow-sm ${className}`}>
        M-PESA
      </span>
    );
  }

  return (
    <span aria-label="PayPal" className={`inline-flex h-7 items-center gap-1 rounded-md bg-white px-2 shadow-sm ring-1 ring-[#DCE3EF] ${className}`}>
      <svg viewBox="0 0 34 26" role="img" aria-hidden="true" className="h-[19px] w-[25px]" fill="none">
        <path d="M10.2 2.2h10.1c5.1 0 7.5 2.6 6.6 7.1-.9 4.6-4.1 7-9.2 7h-3.1l-1.2 6.1H6.7L10.2 2.2Z" fill="#003087"/>
        <path d="M7.2 5.4h9.9c5.1 0 7.5 2.6 6.6 7.1-.9 4.6-4.1 7-9.2 7h-3.1l-1.2 4.1H3.7L7.2 5.4Z" fill="#009CDE"/>
      </svg>
      <span className="text-[12px] font-bold tracking-[-.04em] text-[#003087]">PayPal</span>
    </span>
  );
}
