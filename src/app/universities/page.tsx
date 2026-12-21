"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { IS_API_MODE, apiJson } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function UniversitiesPage() {
  const store = useDemoStore();
  const [country, setCountry] = useState("All");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    country: "United Kingdom",
    city: "",
    programsText: "MSc Data Science, MBA",
    intakeNotes: "Sep & Jan intakes.",
    currency: "GBP",
    tuitionRange: "16,000 – 22,000 / yr",
    partnerTier: "Direct Partner" as "Direct Partner" | "Standard" | "Featured Demo",
  });

  const countries = ["All", ...Array.from(new Set(store.universities.map((u) => u.country)))];
  const filtered = store.universities.filter((u) => country === "All" || u.country === country);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!IS_API_MODE) {
      store.pushToast("Adding universities requires API mode", "info");
      return;
    }
    setSaving(true);
    try {
      const rawRange = form.tuitionRange.trim();
      const hasCurrency = /^(PKR|GBP|USD|EUR|AED|AUD|CAD|£|\$|€)/i.test(rawRange);
      const formattedRange = hasCurrency ? rawRange : `${form.currency} ${rawRange}`;
      await apiJson("/api/v1/universities", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          country: form.country,
          city: form.city,
          programs: form.programsText.split(",").map((p) => p.trim()).filter(Boolean),
          intakeNotes: form.intakeNotes,
          tuitionRange: formattedRange,
          partnerTier: form.partnerTier,
        }),
      });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast(`Added ${form.name}`, "success");
      setOpen(false);
      setForm({ ...form, name: "", city: "" });
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Partner Universities Directory"
        subtitle="Manage partner institutions, programs, intake notes, and tuition ranges"
        breadcrumbs={["Admissions", "Universities"]}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3 py-2 text-xs font-medium text-white hover:bg-[#5146c4]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add University</span>
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {countries.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCountry(c)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              country === c
                ? "border-[#6258D9] bg-[#6258D9] text-white"
                : "border-[#E8EAF1] bg-white text-[#182033] hover:bg-[#F5F6FA]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((uni) => (
          <div key={uni.id} className="flex flex-col justify-between rounded-xl border border-[#E8EAF1] bg-white p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#182033]">{uni.name}</h3>
                <StatusBadge label={uni.partnerTier} />
              </div>
              <p className="mt-1 text-xs text-[#778096]">
                {uni.city}, {uni.country}
              </p>
              <div className="mt-3">
                <p className="mb-1 text-[11px] font-semibold text-[#778096]">Programs</p>
                <div className="flex flex-wrap gap-1">
                  {uni.programs.map((p) => (
                    <span key={p} className="rounded bg-[#F5F6FA] px-2 py-0.5 text-[11px] text-[#182033]">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-1 border-t border-[#E8EAF1] pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#778096]">Tuition Range</span>
                <span className="font-medium text-[#182033]">{uni.tuitionRange}</span>
              </div>
              <p className="text-[11px] text-[#778096]">{uni.intakeNotes}</p>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Add Partner University">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-medium">University Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">Country</label>
              <input required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">City</label>
              <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium">Programs (comma-separated)</label>
            <input required value={form.programsText} onChange={(e) => setForm({ ...form, programsText: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium">Currency</label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                <option value="GBP">GBP (£)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="AUD">AUD (A$)</option>
                <option value="CAD">CAD (C$)</option>
                <option value="AED">AED</option>
                <option value="PKR">PKR</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Tuition Range</label>
              <input required value={form.tuitionRange} onChange={(e) => setForm({ ...form, tuitionRange: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">Partner Tier</label>
              <select value={form.partnerTier} onChange={(e) => setForm({ ...form, partnerTier: e.target.value as typeof form.partnerTier })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
                <option value="Direct Partner">Direct Partner</option>
                <option value="Standard">Standard</option>
                <option value="Featured Demo">Featured Demo</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium">Intake Notes</label>
            <input required value={form.intakeNotes} onChange={(e) => setForm({ ...form, intakeNotes: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white disabled:opacity-60">
              {saving ? "Adding..." : "Add University"}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
