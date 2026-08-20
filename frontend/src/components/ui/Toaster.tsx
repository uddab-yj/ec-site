import { CheckCircle2, Info, XCircle } from "lucide-react";
import { useToast } from "../../hooks/useToast";
import clsx from "clsx";

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

export function Toaster() {
  const { toasts } = useToast();

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm">
      {toasts.map((t) => {
        const Icon = ICONS[t.variant];
        return (
          <div
            key={t.id}
            className={clsx(
              "animate-fade-in flex items-start gap-2 rounded-md border px-4 py-3 shadow-md text-sm bg-cream",
              t.variant === "success" && "border-forest text-forest-dark",
              t.variant === "error" && "border-rust text-rust",
              t.variant === "info" && "border-line text-ink"
            )}
          >
            <Icon size={18} className="mt-0.5 shrink-0" />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
