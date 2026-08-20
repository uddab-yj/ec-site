export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5 sm:px-8">
      <div>
        <p className="font-display text-2xl text-ink">{title}</p>
        {description && <p className="mt-1 text-xs text-ink-soft">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function AdminSection({ children }: { children: React.ReactNode }) {
  return <div className="px-6 pb-10 sm:px-8">{children}</div>;
}
