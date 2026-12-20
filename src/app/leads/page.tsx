"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, UserPlus, AlertTriangle } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";
import { LeadDrawer } from "@/features/leads/LeadDrawer";
import { CreateLeadDialog } from "@/features/leads/CreateLeadDialog";
import type { LeadSource, LeadStatus } from "@/types/domain";

const LEAD_STATUSES: LeadStatus[] = [
  "New", "Contacted", "Qualified", "Consultation Booked", "Documents Pending", "Converted", "Lost",
];
const LEAD_SOURCES: LeadSource[] = ["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"];

export default function LeadsPage() {
  const store = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<string>("All");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [dupBanner, setDupBanner] = useState<string | null>(null);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return store.leads.filter((l) => {
      if (statusFilter !== "All" && l.status !== statusFilter) return false;
      if (sourceFilter !== "All" && l.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        l.fullName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.destinationCountry.toLowerCase().includes(q)
      );
    });
  }, [store.leads, query, statusFilter, sourceFilter]);

  const selectedLead = store.leads.find((l) => l.id === selectedLeadId) ?? null;

  return (
    <div>
      <PageHeader
        title="CRM Leads"
        subtitle="Capture, qualify, assign, and convert prospective student enquiries"
        breadcrumbs={["CRM", "Leads"]}
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
          >
            <Plus className="h-4 w-4" />
            <span>New Lead</span>
          </button>
        }
      />

      {dupBanner && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-[#D99A28]/40 bg-[#D99A28]/10 px-4 py-2.5 text-xs text-[#8A5A00]">
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4" />
            {dupBanner}
          </span>
          <button type="button" onClick={() => setDupBanner(null)} className="underline">Dismiss</button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#E8EAF1] bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#778096]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, phone, email, country..."
            className="w-full rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 pr-3 pl-8 text-xs focus:border-[#6258D9] focus:bg-white focus:outline-none"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className="rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs text-[#182033]">
          <option value="All">All Statuses</option>
          {LEAD_STATUSES.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} aria-label="Filter by source" className="rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs text-[#182033]">
          <option value="All">All Sources</option>
          {LEAD_SOURCES.map((s) => (<option key={s} value={s}>{s}</option>))}
        </select>
        <span className="text-xs font-medium text-[#778096] tabular-nums">{filteredLeads.length} leads</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Lead</th>
                <th className="px-4 py-3 font-semibold">Source</th>
                <th className="px-4 py-3 font-semibold">Destination & Intake</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Priority</th>
                <th className="px-4 py-3 font-semibold">Assigned To</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {filteredLeads.map((lead) => {
                const assignee = store.staff.find((s) => s.id === lead.assignedToId);
                return (
                  <tr key={lead.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setSelectedLeadId(lead.id)} className="text-left font-semibold text-[#182033] hover:text-[#6258D9]">
                        {lead.fullName}
                      </button>
                      <div className="text-[11px] text-[#778096]">{lead.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-[#182033]">{lead.source}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#182033]">{lead.destinationCountry}</div>
                      <div className="text-[11px] text-[#778096]">{lead.studyLevel} · {lead.intake}</div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge label={lead.status} /></td>
                    <td className="px-4 py-3"><StatusBadge label={lead.priority} /></td>
                    <td className="px-4 py-3">
                      <select value={lead.assignedToId} aria-label={`Assign ${lead.fullName}`} onChange={(e) => store.assignLead(lead.id, e.target.value)} className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs text-[#182033]">
                        {store.staff.map((st) => (<option key={st.id} value={st.id}>{st.fullName}</option>))}
                      </select>
                      <div className="mt-0.5 text-[10px] text-[#778096]">{assignee?.roleLabel}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setSelectedLeadId(lead.id)} className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]">Open</button>
                        {lead.status !== "Converted" && (
                          <button type="button" onClick={() => store.convertLeadToStudent(lead.id)} className="inline-flex items-center gap-1 rounded bg-[#168B79]/10 px-2.5 py-1 font-medium text-[#168B79] hover:bg-[#168B79]/20">
                            <UserPlus className="h-3 w-3" /> Convert
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <LeadDrawer lead={selectedLead} onClose={() => setSelectedLeadId(null)} />
      <CreateLeadDialog open={createOpen} onClose={() => setCreateOpen(false)} onDuplicate={setDupBanner} />
    </div>
  );
}
