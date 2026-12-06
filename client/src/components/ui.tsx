export function PageHeader({
  title,
  description,
  action
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface sm:text-3xl font-headline tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-on-surface-variant font-medium leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Field({
  label,
  children
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
        {label}
      </span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-outline-variant bg-white px-3.5 py-2.5 text-sm text-on-surface outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/15";

export function ErrorMessage({ message }: { message?: string | null }) {
  if (!message) {
    return null;
  }

  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-error-container px-4 py-3 text-sm font-medium text-error">
      <span className="material-symbols-outlined text-lg shrink-0 mt-0.5">error</span>
      <span>{message}</span>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low/60 p-10 text-center text-on-surface-variant">
      <span className="material-symbols-outlined text-4xl text-outline mb-2 block">inbox</span>
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "PAID" || status === "COMPLETED" || status === "GRADED"
      ? "bg-secondary-fixed text-secondary border border-secondary/20"
      : status === "CANCELLED" || status === "REFUNDED"
        ? "bg-error-container text-error border border-error/20"
        : "bg-accent-soft text-amber-800 border border-amber-200";

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>
      {status}
    </span>
  );
}
