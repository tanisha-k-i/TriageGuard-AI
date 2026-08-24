import clsx from "clsx";
import type { Priority } from "@/types/patient";

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "red" | "amber" | "green" | "blue" | "teal" | "slate" }) {
  const tones = {
    red: "border-red-200 bg-red-50 text-red-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    green: "border-green-200 bg-green-50 text-green-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    teal: "border-teal-200 bg-teal-50 text-teal-700",
    slate: "border-slate-200 bg-slate-50 text-slate-700"
  };
  return <span className={clsx("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function priorityMeta(priority: Priority) {
  if (priority === "RED") return { label: "RED", tone: "red" as const, dot: "bg-red-600", text: "text-red-700", ring: "ring-red-100" };
  if (priority === "YELLOW") return { label: "YELLOW", tone: "amber" as const, dot: "bg-amber-500", text: "text-amber-700", ring: "ring-amber-100" };
  if (priority === "UNCERTAIN") return { label: "UNCERTAIN", tone: "blue" as const, dot: "bg-blue-500", text: "text-blue-700", ring: "ring-blue-100" };
  return { label: "GREEN", tone: "green" as const, dot: "bg-green-600", text: "text-green-700", ring: "ring-green-100" };
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = priorityMeta(priority);
  return (
    <Badge tone={meta.tone}>
      <span className={clsx("h-2 w-2 rounded-full", meta.dot)} />
      {meta.label}
    </Badge>
  );
}

export function StatCard({ label, value, tone = "slate" }: { label: string; value: string | number; tone?: "red" | "amber" | "green" | "blue" | "slate" }) {
  const color = {
    red: "text-red-700",
    amber: "text-amber-700",
    green: "text-green-700",
    blue: "text-blue-700",
    slate: "text-slate-900"
  }[tone];
  const accent = {
    red: "border-t-red-500",
    amber: "border-t-amber-400",
    green: "border-t-green-500",
    blue: "border-t-blue-500",
    slate: "border-t-slate-400"
  }[tone];
  return (
    <div className={clsx("rounded-lg border border-t-4 border-slate-200 bg-white p-4 shadow-sm", accent)}>
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={clsx("mt-2 text-3xl font-bold", color)}>{value}</div>
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const variants = {
    primary: "bg-clinical-teal text-white hover:bg-teal-700",
    secondary: "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "text-slate-700 hover:bg-slate-100"
  };
  return (
    <button
      className={clsx("inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50", variants[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={clsx("rounded-lg border border-slate-200 bg-white shadow-command", className)}>{children}</section>;
}
