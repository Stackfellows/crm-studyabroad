"use client";

import React, { useMemo, useState } from "react";
import { MessageSquare, Eye } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader } from "@/components/ui/primitives";

export default function WhatsAppPreviewPage() {
  const store = useDemoStore();
  const [templateId, setTemplateId] = useState(store.templates[0]?.id ?? "tpl-1");
  const [leadId, setLeadId] = useState(store.leads[0]?.id ?? "lead-1");

  const tpl = store.templates.find((t) => t.id === templateId) ?? store.templates[0];
  const lead = store.leads.find((l) => l.id === leadId) ?? store.leads[0];

  const rendered = useMemo(() => {
    if (!tpl || !lead) return "";
    const counsellor = store.staff.find((s) => s.id === lead.assignedToId)?.fullName ?? "Counsellor";
    return tpl.body
      .replace("{{name}}", lead.fullName)
      .replace("{{country}}", lead.destinationCountry)
      .replace("{{intake}}", lead.intake)
      .replace("{{counsellor}}", counsellor)
      .replace("{{date}}", lead.followUpAt.slice(0, 10))
      .replace("{{docs}}", "Passport, IELTS & SOP")
      .replace("{{program}}", "MSc Data Science")
      .replace("{{university}}", "Northbridge Metropolitan University")
      .replace("{{status}}", "Under Review")
      .replace("{{amount}}", "PKR 60,000");
  }, [tpl, lead, store.staff]);

  return (
    <div>
      <PageHeader
        title="WhatsApp Automation Simulator"
        subtitle="Template variable merge and trigger preview — Preview only — Not Sent (no live Meta/WhatsApp API calls)"
        breadcrumbs={["Communication", "WhatsApp Preview"]}
      />

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">Template & Recipient Simulator</h2>
          <div className="space-y-3 text-xs">
            <div>
              <label className="mb-1 block font-medium">Select Template</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                {store.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.trigger})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Select Sample Lead</label>
              <select
                value={leadId}
                onChange={(e) => setLeadId(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                {store.leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.fullName} ({l.phone})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-[#168B79]/30 bg-[#168B79]/5 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#168B79]">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Rendered Preview
                </span>
                <span className="rounded-full bg-[#D99A28]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#8A5A00]">
                  Preview only — Not Sent
                </span>
              </div>
              <p className="leading-relaxed text-[#182033]">{rendered}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!tpl || !lead) return;
                store.logWhatsAppPreview({
                  templateId: tpl.id,
                  recipientName: lead.fullName,
                  recipientPhone: lead.phone,
                  renderedMessage: rendered,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white hover:bg-[#5248c7]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Log Preview (Not Sent)</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">Simulated Automation Logs</h2>
          <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
            {store.automationLogs.map((log) => (
              <div key={log.id} className="rounded-lg border border-[#E8EAF1] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#182033]">
                    {log.recipientName} · {log.templateName}
                  </span>
                  <span className="rounded-full bg-[#D99A28]/15 px-2 py-0.5 text-[10px] font-semibold text-[#8A5A00]">
                    {log.status}
                  </span>
                </div>
                <p className="mt-1 text-[#778096]">{log.renderedMessage}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
