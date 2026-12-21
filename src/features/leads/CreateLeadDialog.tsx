"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog } from "@/components/ui/primitives";
import type { Lead, LeadSource, Priority } from "@/types/domain";

const LEAD_SOURCES: LeadSource[] = ["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"];

export function CreateLeadDialog({
  open,
  onClose,
  onDuplicate,
}: {
  open: boolean;
  onClose: () => void;
  onDuplicate: (warning: string | null) => void;
}) {
  const store = useDemoStore();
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
    followUpAt: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
  });

  const liveDuplicate = useMemo(() => {
    if (!form.phone.trim() && !form.email.trim()) return null;
    return store.leads.find(
      (l) =>
        (form.phone.trim() && l.phone.replace(/\s+/g, "") === form.phone.replace(/\s+/g, "")) ||
        (form.email.trim() && l.email.toLowerCase() === form.email.trim().toLowerCase())
    );
  }, [form.phone, form.email, store.leads]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim()) return;
    const res = store.createLead({ ...form, followUpAt: `${form.followUpAt}T10:00:00Z` });
    onDuplicate(res.duplicateWarning ?? null);
    store.pushToast("Lead created in CRM", "success");
    onClose();
    setForm({ ...form, fullName: "", phone: "", email: "", referrerName: "" });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Create New Lead"
      subtitle="Includes live duplicate detection by phone or email"
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        {liveDuplicate && (
          <div className="flex items-center gap-2 rounded-lg border border-[#D99A28]/40 bg-[#D99A28]/10 px-3 py-2 text-[#8A5A00]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Duplicate warning: matches existing lead <strong>{liveDuplicate.fullName}</strong> ({liveDuplicate.phone})
            </span>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-medium text-[#182033]">Full Name *</label>
            <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block font-medium text-[#182033]">Phone *</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block font-medium text-[#182033]">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
          <div>
            <label className="mb-1 block font-medium text-[#182033]">Source</label>
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
              {LEAD_SOURCES.map((s) => (<option key={s} value={s}>{s}</option>))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium text-[#182033]">Destination Country</label>
            <select value={form.destinationCountry} onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
              <option>United Kingdom</option>
              <option>Canada</option>
              <option>Australia</option>
              <option>Germany</option>
              <option>Ireland</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block font-medium text-[#182033]">Assigned Counsellor</label>
            <select value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
              {store.staff.map((st) => (<option key={st.id} value={st.id}>{st.fullName}</option>))}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2 font-medium text-[#182033]">Cancel</button>
          <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white hover:bg-[#5248c7]">Save Lead</button>
        </div>
      </form>
    </Dialog>
  );
}
