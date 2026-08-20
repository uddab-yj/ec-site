import { Star } from "lucide-react";
import clsx from "clsx";

export function PriceText({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <span className={clsx("font-mono", className)}>
      ¥{value.toLocaleString("ja-JP")}
    </span>
  );
}

export function StarRating({
  value,
  size = 14,
  showValue = false,
}: {
  value: number;
  size?: number;
  showValue?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex items-center">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={size}
            className={n <= Math.round(value) ? "fill-gold text-gold" : "text-line"}
          />
        ))}
      </span>
      {showValue && <span className="text-xs text-ink-soft">{value.toFixed(1)}</span>}
    </span>
  );
}

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-line/60 text-ink",
  paid: "bg-gold-soft text-gold",
  preparing: "bg-gold-soft text-gold",
  shipped: "bg-forest/15 text-forest-dark",
  cancelled: "bg-rust/10 text-rust",
};

export function StatusBadge({ status, label }: { status: string; label: string }) {
  return (
    <span
      className={clsx(
        "inline-block rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap",
        STATUS_STYLE[status] ?? "bg-line/60 text-ink"
      )}
    >
      {label}
    </span>
  );
}

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav className="mt-10 flex items-center justify-center gap-1 font-mono text-sm">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page === 1}
        className="px-2 py-1 text-ink-soft disabled:opacity-30"
        aria-label="前のページ"
      >
        ←
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={clsx(
            "h-8 w-8 rounded-full transition-colors",
            p === page ? "bg-ink text-cream" : "text-ink-soft hover:bg-paper-dim"
          )}
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="px-2 py-1 text-ink-soft disabled:opacity-30"
        aria-label="次のページ"
      >
        →
      </button>
    </nav>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <p className="font-display text-xl text-ink">{title}</p>
      {description && <p className="max-w-sm text-sm text-ink-soft">{description}</p>}
      {action}
    </div>
  );
}

export function Spinner({ label = "読み込み中" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-ink-soft">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-forest" />
      <span className="text-xs">{label}</span>
    </div>
  );
}
