"use client";

import React, { useState } from "react";
import { Building2, MapPin } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function UniversitiesPage() {
  const store = useDemoStore();
  const [country, setCountry] = useState("All");
  const countries = ["All", ...Array.from(new Set(store.universities.map((u) => u.country)))];

  const list = store.universities.filter((u) => country === "All" || u.country === country);

  return (
    <div>
      <PageHeader
        title="University Directory (Demo)"
        subtitle="Fictional partner directory for demo workflows — not live verified admission data"
        breadcrumbs={["Admissions", "Universities"]}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {countries.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCountry(c)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              country === c ? "bg-[#6258D9] text-white" : "border border-[#E8EAF1] bg-white text-[#778096]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((uni) => (
          <div key={uni.id} className="rounded-xl border border-[#E8EAF1] bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6258D9]/10 text-[#6258D9]">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#182033]">{uni.name}</h3>
                  <p className="flex items-center gap-1 text-xs text-[#778096]">
                    <MapPin className="h-3 w-3" />
                    {uni.city}, {uni.country}
                  </p>
                </div>
              </div>
              <StatusBadge label={uni.partnerTier} />
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {uni.programs.map((p) => (
                <span key={p} className="rounded-md bg-[#F5F6FA] px-2 py-1 text-[11px] font-medium text-[#182033]">
                  {p}
                </span>
              ))}
            </div>

            <div className="mt-3 border-t border-[#E8EAF1] pt-3 text-xs text-[#778096]">
              <p>
                <strong className="text-[#182033]">Tuition (Demo):</strong> {uni.tuitionRange}
              </p>
              <p className="mt-1">{uni.intakeNotes}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
