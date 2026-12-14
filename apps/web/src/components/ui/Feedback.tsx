import type { ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";

const noticeStyles = {
  info: { Icon: Info, color: "border-white/10 text-asrt-text" },
  success: { Icon: CircleCheck, color: "border-emerald-400/30 text-emerald-200" },
  warning: { Icon: TriangleAlert, color: "border-amber-300/30 text-amber-100" },
  error: { Icon: CircleAlert, color: "border-red-400/35 text-red-200" },
};

export function Notice({
  children,
  tone = "info",
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof noticeStyles;
  className?: string;
}) {
  const { Icon, color } = noticeStyles[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-lg border bg-asrt-surface px-4 py-3 text-sm ${color} ${className}`}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.5} />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function StatePanel({
  title,
  children,
  action,
  heading: Heading = "h2",
  tone = "neutral",
  className = "",
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  heading?: "h1" | "h2" | "h3";
  tone?: "neutral" | "warning" | "error";
  className?: string;
}) {
  return (
    <section className={`asrt-panel px-5 py-6 sm:px-8 sm:py-8 ${className}`}>
      <div role={tone === "error" ? "alert" : undefined}>
        <div className={`mb-4 h-0.5 w-8 ${tone === "warning" ? "bg-amber-300" : "bg-asrt-accent"}`} aria-hidden="true" />
        <Heading className="font-display text-3xl font-semibold leading-tight text-asrt-text">{title}</Heading>
        {children && <div className="mt-2 max-w-prose text-sm leading-relaxed text-asrt-muted">{children}</div>}
      </div>
      {action && <div className="mt-5 flex flex-wrap gap-3">{action}</div>}
    </section>
  );
}

export function Skeleton({
  label = "Loading…",
  rows = 3,
  className = "",
}: {
  label?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 ${className}`} role="status">
      <p className="sr-only">{label}</p>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="asrt-panel flex items-center gap-4 p-4 sm:p-5" aria-hidden="true">
          <div className="size-10 shrink-0 rounded-lg bg-asrt-elevated" />
          <div className="w-full space-y-2">
            <div className="h-3 w-2/5 rounded bg-asrt-elevated" />
            <div className="h-2 w-3/5 rounded bg-asrt-elevated" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  return children ? <p id={id} className="mt-1 text-sm text-red-200">{children}</p> : null;
}