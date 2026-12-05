"use client";

import React from "react";
import Link from "next/link";
import { UserCheck, ArrowRight } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function ReferralsPage() {
  const store = useDemoStore();
  const referrals = store.leads.filter((l) => l.source === "Referral");
  const converted = referrals.filter((l) => l.status === "Converted").length;

  return (
    <div>
      <PageHeader
        title="Referrals & Partner Leads"
        subtitle="Track student and alumni referral enquiries through conversion"
        breadcrumbs={["CRM", "Referrals"]}
        actions={
          <Link
            href="/leads"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <span>Open Full Leads CRM</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Referral Leads" value={referrals.length} icon={UserCheck} tone="accent" />
        <KpiCard label="Converted Referrals" value={converted} icon={UserCheck} tone="teal" />
        <KpiCard
          label="Conversion Rate"
          value={`${referrals.length ? Math.round((converted / referrals.length) * 100) : 0}%`}
          icon={UserCheck}
          tone="neutral"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
            <tr>
              <th className="px-4 py-3 font-semibold">Referred Student</th>
              <th className="px-4 py-3 font-semibold">Referrer</th>
              <th className="px-4 py-3 font-semibold">Destination</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Counsellor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAF1]">
            {referrals.map((r) => {
              const staff = store.staff.find((s) => s.id === r.assignedToId);
              return (
                <tr key={r.id} className="hover:bg-[#F5F6FA]/60">
                  <td className="px-4 py-3 font-semibold text-[#182033]">
                    {r.fullName}
                    <div className="text-[11px] font-normal text-[#778096]">{r.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-[#182033]">{r.referrerName ?? "Alumni Partner"}</td>
                  <td className="px-4 py-3 text-[#182033]">
                    {r.destinationCountry} · {r.intake}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge label={r.status} />
                  </td>
                  <td className="px-4 py-3 text-[#182033]">{staff?.fullName ?? "Unassigned"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
