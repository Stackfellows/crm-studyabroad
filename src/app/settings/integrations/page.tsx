"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Mail, Send } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

interface EmailConfig {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  hasPassword: boolean;
  fromEmail: string;
  enabled: boolean;
  autoFollowUp: boolean;
  autoApplication: boolean;
  autoPayroll: boolean;
  autoLeave?: boolean;
  autoLms?: boolean;
}

interface EmailLogRow {
  id: string;
  toEmail: string;
  subject: string;
  category: string;
  status: string;
  sentAt: string;
}

const INTEGRATIONS = [
  {
    name: "Google Forms & Website Lead Webhook",
    mode: "Active · Live Webhook",
    notes: "POST /api/v1/webhooks/google-forms accepts leads with x-webhook-secret header.",
  },
  {
    name: "Cloudflare R2 Object Storage",
    mode: "S3-Compatible · Local Fallback",
    notes: "Stores LMS videos, PDFs, and Student Portal documents using signed URLs.",
  },
  {
    name: "WhatsApp Business Cloud API",
    mode: "Excluded (Demo Preview Only)",
    notes: "Intentionally excluded from backend automation scope.",
  },
];

export default function IntegrationsSettingsPage() {
  const store = useDemoStore();
  const [cfg, setCfg] = useState<EmailConfig>({
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    hasPassword: false,
    fromEmail: "",
    enabled: false,
    autoFollowUp: true,
    autoApplication: true,
    autoPayroll: true,
  });
  const [smtpPass, setSmtpPass] = useState("");
  const [testTo, setTestTo] = useState("nadia.vance@edupath.demo");
  const [logs, setLogs] = useState<EmailLogRow[]>([]);

  const loadEmail = useCallback(async () => {
    if (!IS_API_MODE) return;
    try {
      const [c, l] = await Promise.all([
        apiJson<EmailConfig>("/api/v1/email/config"),
        apiJson<EmailLogRow[]>("/api/v1/email/logs"),
      ]);
      setCfg(c);
      setLogs(l);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadEmail();
  }, [loadEmail]);

  async function saveEmailConfig(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiJson("/api/v1/email/config", {
        method: "PUT",
        body: JSON.stringify({
          smtpHost: cfg.smtpHost,
          smtpPort: Number(cfg.smtpPort) || 587,
          smtpUser: cfg.smtpUser,
          ...(smtpPass.trim() ? { smtpPass: smtpPass.trim() } : {}),
          fromEmail: cfg.fromEmail,
          enabled: cfg.enabled,
          autoFollowUp: cfg.autoFollowUp,
          autoApplication: cfg.autoApplication,
          autoPayroll: cfg.autoPayroll,
        }),
      });
      setSmtpPass("");
      store.pushToast("SMTP email settings saved", "success");
      await loadEmail();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  async function sendTest() {
    try {
      const res = await apiJson<EmailLogRow>("/api/v1/email/test", {
        method: "POST",
        body: JSON.stringify({ toEmail: testTo }),
      });
      store.pushToast(`Email status: ${res.status}`, "info");
      await loadEmail();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations & Company Email (SMTP)"
        subtitle="Configure live SMTP email notifications, webhooks, and storage adapters"
        breadcrumbs={["Settings", "Integrations"]}
      />

      <div className="grid gap-4 md:grid-cols-3">
        {INTEGRATIONS.map((item) => (
          <div key={item.name} className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#182033]">{item.name}</h3>
            </div>
            <div className="mt-1.5">
              <StatusBadge label={item.mode} />
            </div>
            <p className="mt-2 leading-relaxed text-[#778096]">{item.notes}</p>
          </div>
        ))}
      </div>

      {IS_API_MODE && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={(e) => void saveEmailConfig(e)} className="space-y-3 rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#182033]">
              <Mail className="h-4 w-4 text-[#6258D9]" />
              <span>Company SMTP Email Configuration</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                placeholder="smtp.gmail.com"
                value={cfg.smtpHost}
                onChange={(e) => setCfg({ ...cfg, smtpHost: e.target.value })}
                className="col-span-2 rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
              <input
                type="number"
                placeholder="587"
                value={cfg.smtpPort}
                onChange={(e) => setCfg({ ...cfg, smtpPort: Number(e.target.value) })}
                className="rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="SMTP Username / Email"
                value={cfg.smtpUser}
                onChange={(e) => setCfg({ ...cfg, smtpUser: e.target.value })}
                className="rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
              <input
                type="password"
                placeholder={cfg.hasPassword ? "•••••••• (saved)" : "SMTP App Password"}
                value={smtpPass}
                onChange={(e) => setSmtpPass(e.target.value)}
                className="rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <input
              placeholder="From Email (e.g. noreply@consultancy.com)"
              value={cfg.fromEmail}
              onChange={(e) => setCfg({ ...cfg, fromEmail: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
                <span className="font-medium">Enable Live SMTP</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={cfg.autoFollowUp} onChange={(e) => setCfg({ ...cfg, autoFollowUp: e.target.checked })} />
                <span>Follow-up Reminders</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={cfg.autoApplication} onChange={(e) => setCfg({ ...cfg, autoApplication: e.target.checked })} />
                <span>Application Alerts</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={cfg.autoPayroll} onChange={(e) => setCfg({ ...cfg, autoPayroll: e.target.checked })} />
                <span>Payroll Alerts</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={cfg.autoLeave ?? true} onChange={(e) => setCfg({ ...cfg, autoLeave: e.target.checked })} />
                <span>Leave Alerts</span>
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={cfg.autoLms ?? true} onChange={(e) => setCfg({ ...cfg, autoLms: e.target.checked })} />
                <span>LMS & IELTS Alerts</span>
              </label>
            </div>
            <div className="flex items-center justify-between border-t border-[#E8EAF1] pt-3">
              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  className="rounded-lg border border-[#E8EAF1] px-2.5 py-1.5"
                />
                <button
                  type="button"
                  onClick={() => void sendTest()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] px-3 py-1.5 font-medium text-[#182033]"
                >
                  <Send className="h-3 w-3" />
                  Send Test
                </button>
              </div>
              <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
                Save SMTP
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
            <h3 className="mb-3 text-sm font-semibold text-[#182033]">Recent Email Dispatch Log</h3>
            <div className="space-y-2">
              {logs.map((l) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg border border-[#E8EAF1] px-3 py-2">
                  <div>
                    <div className="font-semibold text-[#182033]">{l.subject}</div>
                    <div className="text-[11px] text-[#778096]">{l.toEmail} · {l.category}</div>
                  </div>
                  <StatusBadge label={l.status} />
                </div>
              ))}
              {logs.length === 0 && <p className="text-[#778096]">No emails dispatched yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
