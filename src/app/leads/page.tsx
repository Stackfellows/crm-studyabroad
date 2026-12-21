"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, UserPlus, AlertTriangle, Upload, Users } from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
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
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState("fullName,phone,email,destinationCountry,studyLevel,intake\nZainab Ali,+92 300 5550199,zainab.ali@example.com,United Kingdom,Postgraduate,Sep 2027");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [dupBanner, setDupBanner] = useState<string | null>(null);

  async function handleBulkAssign() {
    if (!bulkAssignee || selectedIds.length === 0) return;
    if (!IS_API_MODE) {
      selectedIds.forEach((id) => store.assignLead(id, bulkAssignee));
      setSelectedIds([]);
      return;
    }
    try {
      const res = await apiJson<{ updatedCount: number }>("/api/v1/leads/bulk-assign", {
        method: "POST",
        body: JSON.stringify({ leadIds: selectedIds, assignedToId: bulkAssignee }),
      });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast(`Assigned ${res.updatedCount} leads`, "success");
      setSelectedIds([]);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      store.pushToast("Provide a header row and at least one lead row", "error");
      return;
    }
    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? "";
      });
      return {
        fullName: obj.fullName || "Imported Lead",
        phone: obj.phone || "+44 7700 000000",
        email: obj.email || `lead.${Date.now()}@example.com`,
        destinationCountry: obj.destinationCountry || "United Kingdom",
        studyLevel: (obj.studyLevel as "Undergraduate" | "Postgraduate" | "Foundation" | "Diploma") || "Postgraduate",
        intake: obj.intake || "Sep 2027",
      };
    });
    try {
      const res = await apiJson<{ created: number; skippedDuplicates: number }>("/api/v1/leads/import", {
        method: "POST",
        body: JSON.stringify({
          rows,
          branchId: store.activeBranchId === "all" ? undefined : store.activeBranchId,
        }),
      });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast(`Imported ${res.created} leads (${res.skippedDuplicates} duplicates skipped)`, "success");
      setImportOpen(false);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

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
          <div className="flex items-center gap-2">
            {IS_API_MODE && (
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3.5 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
              >
                <Upload className="h-3.5 w-3.5 text-[#168B79]" />
                <span>Import CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248c7]"
            >
              <Plus className="h-4 w-4" />
              <span>New Lead</span>
            </button>
          </div>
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

      {selectedIds.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#6258D9]/30 bg-[#6258D9]/5 px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-[#6258D9]">
            <Users className="h-4 w-4" />
            {selectedIds.length} lead(s) selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="">Choose staff...</option>
              {store.staff.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!bulkAssignee}
              onClick={() => void handleBulkAssign()}
              className="rounded-lg bg-[#6258D9] px-3 py-1.5 font-medium text-white disabled:opacity-50"
            >
              Bulk Assign
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="w-8 px-3 py-3">
                  <input
                    type="checkbox"
                    checked={filteredLeads.length > 0 && selectedIds.length === filteredLeads.length}
                    onChange={(e) => setSelectedIds(e.target.checked ? filteredLeads.map((l) => l.id) : [])}
                  />
                </th>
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
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, lead.id] : prev.filter((id) => id !== lead.id)
                          )
                        }
                      />
                    </td>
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

      <Dialog open={importOpen} onClose={() => setImportOpen(false)} title="Import Leads from CSV">
        <form onSubmit={(e) => void handleCsvImport(e)} className="space-y-3 text-xs">
          <p className="text-[#778096]">
            Paste CSV with columns: <code>fullName,phone,email,destinationCountry,studyLevel,intake</code>. Duplicate phones/emails are automatically skipped.
          </p>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-[#E8EAF1] p-2.5 font-mono text-[11px]"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
              Import CSV
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
