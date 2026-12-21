"use client";

import React, { useState } from "react";
import { UserPlus, KeyRound } from "lucide-react";
import { IS_API_MODE, apiJson } from "@/lib/api-client";
import { ROLE_LIST } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { RoleId } from "@/types/domain";

export default function UsersSettingsPage() {
  const store = useDemoStore();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [permUser, setPermUser] = useState<{ id: string; fullName: string; customPermissions: string[] } | null>(null);
  const AVAILABLE_PERMS = ["super_admin", "branches", "crm", "admissions", "operations", "finance", "payroll", "reports", "lms_admin", "lms_learn", "tasks", "attendance"];
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "Password123!",
    roleId: "counsellor" as RoleId,
    branchId: store.branches[0]?.id ?? "br-london",
    department: "Counselling",
    designation: "Education Counsellor",
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!IS_API_MODE) {
      store.pushToast("User creation requires API mode", "info");
      return;
    }
    setSaving(true);
    try {
      await apiJson("/api/v1/users", { method: "POST", body: JSON.stringify(form) });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast(`Created staff account for ${form.fullName}`, "success");
      setOpen(false);
      setForm({ ...form, fullName: "", email: "", phone: "" });
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(userId: string, roleId: RoleId) {
    if (!IS_API_MODE) return;
    try {
      await apiJson(`/api/v1/users/${userId}`, { method: "PATCH", body: JSON.stringify({ roleId }) });
      await store.refreshFromServer(store.activeBranchId);
      store.pushToast("Updated staff role", "success");
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  }

  return (
    <div>
      <PageHeader
        title="Users & Access Directory"
        subtitle="Manage consultancy user accounts and RBAC role assignments"
        breadcrumbs={["Settings", "Users"]}
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3 py-2 text-xs font-medium text-white hover:bg-[#5146c4]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Staff User</span>
          </button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Branch</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAF1]">
            {store.staff.map((st) => {
              const branch = store.branches.find((b) => b.id === st.branchId);
              return (
                <tr key={st.id} className="hover:bg-[#F5F6FA]/60">
                  <td className="px-4 py-3 font-semibold text-[#182033]">{st.fullName}</td>
                  <td className="px-4 py-3 text-[#778096]">{st.email}</td>
                  <td className="px-4 py-3">
                    {IS_API_MODE ? (
                      <select
                        value={st.roleId}
                        aria-label={`Role for ${st.fullName}`}
                        onChange={(e) => void handleRoleChange(st.id, e.target.value as RoleId)}
                        className="rounded border border-[#E8EAF1] bg-white px-2 py-1 text-xs"
                      >
                        {ROLE_LIST.map((r) => (
                          <option key={r.id} value={r.id}>{r.label}</option>
                        ))}
                      </select>
                    ) : (
                      st.roleLabel
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#778096]">{branch?.code ?? st.branchId}</td>
                  <td className="px-4 py-3">{st.department}</td>
                  <td className="px-4 py-3">
                    <StatusBadge label={st.availability} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {IS_API_MODE && (
                      <button
                        type="button"
                        onClick={() =>
                          setPermUser({
                            id: st.id,
                            fullName: st.fullName,
                            customPermissions: st.customPermissions ?? [],
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-[#E8EAF1] px-2 py-1 text-[11px] font-medium text-[#182033] hover:bg-[#F5F6FA]"
                      >
                        <KeyRound className="h-3 w-3 text-[#6258D9]" />
                        Permissions
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Add Staff User">
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-medium">Full Name</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">Email</label>
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">Phone</label>
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">Temporary Password</label>
              <input required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">Role</label>
              <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value as RoleId })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
                {ROLE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Branch</label>
              <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2">
                {store.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} · {b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Department</label>
              <input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
            <div>
              <label className="mb-1 block font-medium">Designation</label>
              <input required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white disabled:opacity-60">
              {saving ? "Creating..." : "Create User"}
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(permUser)}
        onClose={() => setPermUser(null)}
        title={permUser ? `Custom Permissions · ${permUser.fullName}` : "Custom Permissions"}
      >
        {permUser && (
          <div className="space-y-3 text-xs">
            <p className="text-[#778096]">Grant extra per-user permissions on top of the user&apos;s base role:</p>
            <div className="grid grid-cols-2 gap-2">
              {AVAILABLE_PERMS.map((p) => {
                const checked = permUser.customPermissions.includes(p);
                return (
                  <label key={p} className="flex items-center gap-2 rounded-lg border border-[#E8EAF1] px-2.5 py-1.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setPermUser({
                          ...permUser,
                          customPermissions: checked
                            ? permUser.customPermissions.filter((x) => x !== p)
                            : [...permUser.customPermissions, p],
                        })
                      }
                    />
                    <span className="font-mono text-[11px]">{p}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPermUser(null)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiJson(`/api/v1/users/${permUser.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ customPermissions: permUser.customPermissions }),
                    });
                    await store.refreshFromServer(store.activeBranchId);
                    store.pushToast("Custom permissions updated", "success");
                    setPermUser(null);
                  } catch (err) {
                    store.pushToast((err as Error).message, "error");
                  }
                }}
                className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
              >
                Save Permissions
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
