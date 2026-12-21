"use client";

import React, { useState } from "react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader } from "@/components/ui/primitives";

export default function OrganizationSettingsPage() {
  const store = useDemoStore();
  const [name, setName] = useState(store.organization.name);
  const [timezone, setTimezone] = useState(store.organization.timezone);
  const [currency, setCurrency] = useState(store.organization.currency);

  return (
    <div>
      <PageHeader
        title="Organization Settings"
        subtitle="Tenant branding, locale, timezone, currency, and feature flags (demo)"
        breadcrumbs={["Settings", "Organization"]}
      />

      <div className="max-w-2xl rounded-xl border border-[#E8EAF1] bg-white p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.updateOrganization({ name, timezone, currency });
          }}
          className="space-y-4 text-xs"
        >
          <div>
            <label className="mb-1 block font-medium">Organization Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium">Timezone</label>
              <input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                <option value="PKR">PKR (PKR)</option>
                <option value="GBP">GBP (£)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="AUD">AUD ($)</option>
                <option value="CAD">CAD ($)</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white hover:bg-[#5248c7]"
          >
            Save Organization Settings
          </button>
        </form>
      </div>
    </div>
  );
}
