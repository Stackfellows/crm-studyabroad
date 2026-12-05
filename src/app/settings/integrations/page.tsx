"use client";

import React from "react";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

const INTEGRATIONS = [
  {
    name: "WhatsApp Business Cloud API",
    mode: "Preview only — Not Sent",
    notes: "Requires Meta business verification, approved templates, and user consent in production.",
  },
  {
    name: "Meta Ads & Google Forms Lead Sync",
    mode: "Mock Adapter",
    notes: "Demo uses deterministic seed leads. Production connects via webhook adapter + secret manager.",
  },
  {
    name: "AI Case Assistant",
    mode: "Local Deterministic Rules",
    notes: "No external LLM calls. All suggestions require human review.",
  },
  {
    name: "Payment Gateway & Accounting",
    mode: "Demo Ledger Only",
    notes: "Receipts carry DEMO RECEIPT watermark. No live card or bank settlement.",
  },
];

export default function IntegrationsSettingsPage() {
  return (
    <div>
      <PageHeader
        title="Integrations & Adapters"
        subtitle="Provider adapter status — all external integrations are simulated in this frontend demo"
        breadcrumbs={["Settings", "Integrations"]}
      />

      <div className="grid gap-4 md:grid-cols-2">
        {INTEGRATIONS.map((item) => (
          <div key={item.name} className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#182033]">{item.name}</h3>
              <StatusBadge label={item.mode} />
            </div>
            <p className="mt-2 leading-relaxed text-[#778096]">{item.notes}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
