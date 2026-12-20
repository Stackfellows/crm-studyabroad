"use client";

import React, { useEffect } from "react";
import { X, AlertTriangle, CheckCircle2, Info, AlertCircle } from "lucide-react";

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
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#182033]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182033]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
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
          <AlertTriangle
            className={`mt-0.5 h-5 w-5 shrink-0 ${destructive ? "text-[#D95757]" : "text-[#D99A28]"}`}
          />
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
