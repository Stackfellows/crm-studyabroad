"use client";

import React, { useMemo, useState } from "react";
import { Plus, Search, UserPlus, AlertTriangle, ArrowRightLeft } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, Drawer, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { Lead, LeadSource, LeadStatus, Priority } from "@/types/domain";

const LEAD_STATUSES: LeadStatus[] = [
  "New",
  "Contacted",
  "Qualified",
  "Consultation Booked",
  "Documents Pending",
  "Converted",
  "Lost",
];

const LEAD_SOURCES: LeadSource[] = ["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"];

export default function LeadsPage() {
  const store = useDemoStore();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<string>("All");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [dupBanner, setDupBanner] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    source: "Website" as LeadSource,
    referrerName: "",
    destinationCountry: "United Kingdom",
    studyLevel: "Postgraduate" as Lead["studyLevel"],
    intake: "Sep 2027",
    priority: "High" as Priority,
    assignedToId: "stf-4",
    followUpAt: "2026-12-08",
  });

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

  const liveDuplicate = useMemo(() => {
    if (!form.phone.trim() && !form.email.trim()) return null;
    return store.leads.find(
      (l) =>
        (form.phone.trim() && l.phone.replace(/\s+/g, "") === form.phone.replace(/\s+/g, "")) ||
        (form.email.trim() && l.email.toLowerCase() === form.email.trim().toLowerCase())
    );
  }, [form.phone, form.email, store.leads]);

  function handleCreateLead(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) return;
    const res = store.createLead({
      ...form,
      followUpAt: `${form.followUpAt}T10:00:00Z`,
    });
    if (res.duplicateWarning) {
      setDupBanner(res.duplicateWarning);
    } else {
      setDupBanner(null);
    }
    store.pushToast("Lead created in CRM", "success");
    setCreateOpen(false);
    setForm({
      ...form,
      fullName: "",
      phone: "",
      email: "",
      referrerName: "",
    });
  }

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
          <button type="button" onClick={() => setDupBanner(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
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
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs text-[#182033]"
        >
          <option value="All">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          aria-label="Filter by source"
          className="rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs text-[#182033]"
        >
          <option value="All">All Sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <span className="text-xs font-medium text-[#778096] tabular-nums">
          {filteredLeads.length} leads
        </span>
      </div>

      {/* Table */}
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
                      <button
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="text-left font-semibold text-[#182033] hover:text-[#6258D9]"
                      >
                        {lead.fullName}
                      </button>
                      <div className="text-[11px] text-[#778096]">{lead.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-[#182033]">{lead.source}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#182033]">{lead.destinationCountry}</div>
                      <div className="text-[11px] text-[#778096]">
                        {lead.studyLevel} · {lead.intake}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={lead.status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={lead.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.assignedToId}
                        aria-label={`Assign ${lead.fullName}`}
                        onChange={(e) => store.assignLead(lead.id, e.target.value)}
                        className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs text-[#182033]"
                      >
                        {store.staff.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.fullName}
                          </option>
                        ))}
                      </select>
                      <div className="mt-0.5 text-[10px] text-[#778096]">{assignee?.roleLabel}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedLeadId(lead.id)}
                          className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                        >
                          Open
                        </button>
                        {lead.status !== "Converted" && (
                          <button
                            type="button"
                            onClick={() => store.convertLeadToStudent(lead.id)}
                            className="inline-flex items-center gap-1 rounded bg-[#168B79]/10 px-2.5 py-1 font-medium text-[#168B79] hover:bg-[#168B79]/20"
                          >
                            <UserPlus className="h-3 w-3" />
                            Convert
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

      {/* Lead Detail Drawer */}
      <Drawer
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLeadId(null)}
        title={selectedLead?.fullName ?? "Lead"}
        subtitle={selectedLead ? `${selectedLead.source} · ${selectedLead.email}` : undefined}
      >
        {selectedLead && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3">
              <div>
                <span className="text-[#778096]">Phone</span>
                <p className="font-semibold text-[#182033]">{selectedLead.phone}</p>
              </div>
              <div>
                <span className="text-[#778096]">Destination</span>
                <p className="font-semibold text-[#182033]">
                  {selectedLead.destinationCountry} ({selectedLead.intake})
                </p>
              </div>
              <div>
                <label className="text-[#778096]" htmlFor="drawer-lead-status">
                  Stage
                </label>
                <select
                  id="drawer-lead-status"
                  value={selectedLead.status}
                  onChange={(e) => store.updateLeadStatus(selectedLead.id, e.target.value as LeadStatus)}
                  className="mt-1 w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 font-medium"
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[#778096]" htmlFor="drawer-lead-assignee">
                  Counsellor
                </label>
                <select
                  id="drawer-lead-assignee"
                  value={selectedLead.assignedToId}
                  onChange={(e) => store.assignLead(selectedLead.id, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5 font-medium"
                >
                  {store.staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.fullName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedLead.status !== "Converted" ? (
              <button
                type="button"
                onClick={() => store.convertLeadToStudent(selectedLead.id)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#168B79] px-4 py-2.5 font-medium text-white hover:bg-[#127666]"
              >
                <ArrowRightLeft className="h-4 w-4" />
                <span>Convert to Linked Student Profile</span>
              </button>
            ) : (
              <div className="rounded-lg border border-[#168B79]/30 bg-[#168B79]/10 px-3 py-2 font-medium text-[#168B79]">
                Converted to Student ID: {selectedLead.convertedStudentId}
              </div>
            )}

            <div>
              <h3 className="mb-2 font-semibold text-[#182033]">Counsellor Notes & Timeline</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add follow-up note..."
                  className="flex-1 rounded-lg border border-[#E8EAF1] px-3 py-2 text-xs focus:border-[#6258D9] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    store.addLeadNote(selectedLead.id, noteInput);
                    setNoteInput("");
                  }}
                  className="rounded-lg bg-[#6258D9] px-3 py-2 font-medium text-white hover:bg-[#5248c7]"
                >
                  Save Note
                </button>
              </div>
              <div className="mt-3 space-y-2.5">
                {selectedLead.notes.map((n) => {
                  const author = store.staff.find((s) => s.id === n.authorId);
                  return (
                    <div key={n.id} className="rounded-lg border border-[#E8EAF1] p-3">
                      <div className="flex items-center justify-between text-[11px] text-[#778096]">
                        <span className="font-semibold text-[#182033]">{author?.fullName ?? "Staff"}</span>
                        <span>{n.createdAt.slice(0, 10)}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#182033]">{n.content}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create Lead Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Lead"
        subtitle="Includes live duplicate detection by phone or email"
      >
        <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
          {liveDuplicate && (
            <div className="flex items-center gap-2 rounded-lg border border-[#D99A28]/40 bg-[#D99A28]/10 px-3 py-2 text-[#8A5A00]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Duplicate warning: matches existing lead <strong>{liveDuplicate.fullName}</strong> (
                {liveDuplicate.phone})
              </span>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium text-[#182033]">Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#182033]">Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#182033]">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#182033]">Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#182033]">Destination Country</label>
              <select
                value={form.destinationCountry}
                onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                <option>United Kingdom</option>
                <option>Canada</option>
                <option>Australia</option>
                <option>Germany</option>
                <option>Ireland</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-[#182033]">Assigned Counsellor</label>
              <select
                value={form.assignedToId}
                onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                {store.staff.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#E8EAF1] px-3.5 py-2 font-medium text-[#182033]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white hover:bg-[#5248c7]"
            >
              Save Lead
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
