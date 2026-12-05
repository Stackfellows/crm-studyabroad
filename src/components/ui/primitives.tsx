"use client";

import React, { useEffect } from "react";
import { X, AlertTriangle, Sparkles, CheckCircle2, Info, AlertCircle } from "lucide-react";
import type { AIInsight } from "@/lib/ai-mock";

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actions,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: string[];
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#778096]">
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={b}>
                {i > 0 && <span>/</span>}
                <span>{b}</span>
              </React.Fragment>
            ))}
          </div>
        )}
        <h1 className="text-xl font-semibold tracking-tight text-[#182033]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-[#778096]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "accent",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "accent" | "teal" | "amber" | "danger" | "neutral";
}) {
  const toneClasses: Record<string, string> = {
    accent: "bg-[#6258D9]/10 text-[#6258D9]",
    teal: "bg-[#168B79]/10 text-[#168B79]",
    amber: "bg-[#D99A28]/10 text-[#D99A28]",
    danger: "bg-[#D95757]/10 text-[#D95757]",
    neutral: "bg-[#182033]/5 text-[#182033]",
  };

  return (
    <div className="rounded-xl border border-[#E8EAF1] bg-white p-4 shadow-[0_1px_2px_rgba(24,32,51,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#778096]">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#182033] tabular-nums">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-[#778096]">{hint}</p>}
        </div>
        {Icon && (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
    </div>
  );
}

const BADGE_MAP: Record<string, string> = {
  New: "bg-[#6258D9]/10 text-[#6258D9] border-[#6258D9]/20",
  Contacted: "bg-sky-50 text-sky-700 border-sky-200",
  Qualified: "bg-[#168B79]/10 text-[#168B79] border-[#168B79]/20",
  "Consultation Booked": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Documents Pending": "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  Converted: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  Lost: "bg-slate-100 text-slate-600 border-slate-200",
  Draft: "bg-slate-100 text-slate-700 border-slate-200",
  "Ready to Submit": "bg-[#6258D9]/10 text-[#6258D9] border-[#6258D9]/20",
  Submitted: "bg-sky-50 text-sky-700 border-sky-200",
  "Under Review": "bg-indigo-50 text-indigo-700 border-indigo-200",
  "Conditional Offer": "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  "Unconditional Offer": "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  Rejected: "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  Withdrawn: "bg-slate-100 text-slate-600 border-slate-200",
  "To Do": "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-[#6258D9]/10 text-[#6258D9] border-[#6258D9]/20",
  Blocked: "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  Done: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  Waiting: "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  Meeting: "bg-[#6258D9]/10 text-[#6258D9] border-[#6258D9]/20",
  Completed: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  Paid: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  "Partially Paid": "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  Due: "bg-amber-50 text-amber-800 border-amber-200",
  Upcoming: "bg-slate-100 text-slate-600 border-slate-200",
  Overdue: "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  Verified: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  "Pending Review": "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  Missing: "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  Urgent: "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  High: "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  Medium: "bg-sky-50 text-sky-700 border-sky-200",
  Low: "bg-slate-100 text-slate-600 border-slate-200",
  "Checked In": "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  "Checked Out": "bg-slate-100 text-slate-700 border-slate-200",
  "Not Checked In": "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
  Approved: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  "Approved Preview": "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  Refused: "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  "Needs Repair": "bg-[#D95757]/10 text-[#D95757] border-[#D95757]/25",
  Good: "bg-[#168B79]/15 text-[#168B79] border-[#168B79]/30",
  Fair: "bg-[#D99A28]/10 text-[#B7791F] border-[#D99A28]/25",
};

export function StatusBadge({ label }: { label: string }) {
  const cls = BADGE_MAP[label] ?? "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#182033]/35 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-full w-full max-w-xl flex-col border-l border-[#E8EAF1] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#E8EAF1] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#182033]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#778096]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-[#778096] hover:bg-[#F5F6FA] hover:text-[#182033]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#182033]/40 p-4 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-lg rounded-xl border border-[#E8EAF1] bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#E8EAF1] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#182033]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#778096]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[#778096] hover:bg-[#F5F6FA] hover:text-[#182033]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  destructive = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${destructive ? "text-[#D95757]" : "text-[#D99A28]"}`} />
          <p className="text-sm text-[#182033]">{message}</p>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8EAF1] bg-white px-3.5 py-2 text-sm font-medium text-[#182033] hover:bg-[#F5F6FA]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium text-white ${
              destructive ? "bg-[#D95757] hover:bg-[#c54848]" : "bg-[#6258D9] hover:bg-[#5248c7]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function AIInsightCard({
  insight,
  onCreateTask,
}: {
  insight: AIInsight;
  onCreateTask: (insight: AIInsight) => void;
}) {
  return (
    <div className="rounded-xl border border-[#6258D9]/20 bg-[#6258D9]/[0.03] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6258D9]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{insight.category}</span>
        </div>
        <span className="rounded-full bg-[#D99A28]/15 px-2 py-0.5 text-[10px] font-semibold text-[#9C6812]">
          Demo suggestion — Review before use
        </span>
      </div>
      <h4 className="mt-2 text-sm font-semibold text-[#182033]">{insight.title}</h4>
      <p className="mt-1 text-xs leading-relaxed text-[#778096]">{insight.rationale}</p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onCreateTask(insight)}
          className="rounded-lg border border-[#6258D9]/30 bg-white px-2.5 py-1.5 text-xs font-medium text-[#6258D9] hover:bg-[#6258D9]/5"
        >
          + Create Review Task
        </button>
      </div>
    </div>
  );
}

export function ToastRegion({
  toasts,
  onDismiss,
}: {
  toasts: { id: string; title: string; tone: "success" | "error" | "info" }[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => {
        const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "error" ? AlertCircle : Info;
        const iconColor =
          t.tone === "success" ? "text-[#168B79]" : t.tone === "error" ? "text-[#D95757]" : "text-[#6258D9]";
        return (
          <div
            key={t.id}
            className="flex items-center gap-2.5 rounded-xl border border-[#E8EAF1] bg-white px-4 py-3 shadow-lg"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span className="text-sm font-medium text-[#182033]">{t.title}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="ml-2 text-[#778096] hover:text-[#182033]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
