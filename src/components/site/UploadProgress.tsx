export function UploadProgress({ percent, label }: { percent: number; label: string }) {
  return (
    <div className="mt-4 flex w-full max-w-xs items-center gap-3">
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div
          className="h-full rounded-full bg-service-accent transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="w-10 text-right text-xs font-semibold tabular-nums text-service-accent">
        {percent}%
      </span>
    </div>
  );
}
