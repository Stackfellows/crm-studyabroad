"use client";

import { create } from "zustand";
import { IS_API_MODE, apiJson } from "@/lib/api-client";
import { ROLES } from "@/lib/roles";
import { createSeedState } from "@/lib/seed";
import type { DemoState, RoleId } from "@/types/domain";
import { STORAGE_KEY, uid, withPersist, type DemoStore } from "./types";
import { createCrmSlice } from "./slices/crm-slice";
import { createOpsSlice } from "./slices/ops-slice";
import { createFinanceSlice } from "./slices/finance-slice";
import { createLmsSlice } from "./slices/lms-slice";

function loadInitialState(): DemoState {
  if (typeof window === "undefined") return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed || !parsed.organization || !Array.isArray(parsed.leads)) {
      return createSeedState();
    }
    return parsed;
  } catch {
    return createSeedState();
  }
}

type BootstrapResponse = DemoState & { canAccessAllBranches?: boolean };

export const useDemoStore = create<DemoStore>((set, get) => ({
  ...createSeedState(),
  hydrated: false,
  authenticated: !IS_API_MODE,
  authChecked: !IS_API_MODE,
  canAccessAllBranches: true,
  toasts: [],

  refreshFromServer: async (branchId) => {
    try {
      const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : "";
      const data = await apiJson<BootstrapResponse>(`/api/v1/bootstrap${qs}`);
      set({
        ...data,
        canAccessAllBranches: Boolean(data.canAccessAllBranches),
        authenticated: true,
        authChecked: true,
        hydrated: true,
      });
      return true;
    } catch {
      set({ authenticated: false, authChecked: true, hydrated: true });
      return false;
    }
  },

  hydrate: () => {
    if (get().hydrated) return;
    if (IS_API_MODE) {
      void get().refreshFromServer();
      return;
    }
    set({ ...loadInitialState(), hydrated: true, authenticated: true, authChecked: true });
  },

  loginWithPassword: async (email, password) => {
    if (!IS_API_MODE) {
      set({ authenticated: true, authChecked: true, hydrated: true });
      return { ok: true, landingRoute: ROLES[get().currentRoleId].landingRoute };
    }
    try {
      const res = await apiJson<{
        role: { id: RoleId; landingRoute: string };
        canAccessAllBranches: boolean;
      }>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      await get().refreshFromServer();
      get().pushToast(`Signed in as ${res.role.id.replace(/_/g, " ")}`, "success");
      return { ok: true, landingRoute: res.role.landingRoute };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  },

  logout: async () => {
    if (IS_API_MODE) {
      try {
        await apiJson("/api/v1/auth/logout", { method: "POST" });
      } catch {
        // ignore logout errors
      }
      set({ authenticated: false, authChecked: true });
      get().pushToast("Signed out", "info");
    }
  },

  pushToast: (title, tone = "info") => {
    const id = uid("toast");
    set((s) => ({ toasts: [...s.toasts, { id, title, tone }] }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 3600);
    }
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },

  resetDemo: () => {
    if (IS_API_MODE) {
      void get().refreshFromServer(get().activeBranchId);
      get().pushToast("Data refreshed from PostgreSQL database.", "info");
      return;
    }
    const fresh = createSeedState();
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      } catch {
        // Ignore
      }
    }
    set({ ...fresh, hydrated: true });
    get().pushToast("Demo data reset to deterministic baseline.", "info");
  },

  switchRole: (roleId) => {
    if (IS_API_MODE) {
      const role = ROLES[roleId];
      const staffEmailMap: Record<RoleId, string> = {
        super_admin: "nadia.vance@edupath.demo",
        owner_admin: "nadia.vance@edupath.demo",
        branch_admin: "tariq.m@edupath.demo",
        manager: "tariq.m@edupath.demo",
        receptionist: "clara.b@edupath.demo",
        counsellor: "rohan.m@edupath.demo",
        admissions_officer: "hannah.o@edupath.demo",
        accountant: "david.c@edupath.demo",
        hr_ops: "sana.q@edupath.demo",
        staff: "lucas.m@edupath.demo",
        student: "hira.malik@student.demo",
      };
      void get()
        .loginWithPassword(staffEmailMap[roleId], "Password123!")
        .then((res) => {
          if (!res.ok) get().pushToast(res.error ?? `Failed to switch to ${role.label}`, "error");
        });
      return;
    }
    const role = ROLES[roleId];
    withPersist(set, (s) => ({
      currentRoleId: roleId,
      currentUserId: role.defaultStaffId,
      activity: [
        {
          id: uid("act"),
          organizationId: s.organization.id,
          actorId: role.defaultStaffId,
          action: "Switched demo role",
          entityType: "Session",
          entityLabel: role.label,
          detail: `Active demo persona changed to ${role.label}.`,
          createdAt: new Date().toISOString(),
        },
        ...s.activity,
      ],
    }));
    get().pushToast(`Switched active role to ${role.label}`, "info");
  },

  ...createCrmSlice(set, get),
  ...createOpsSlice(set, get),
  ...createFinanceSlice(set, get),
  ...createLmsSlice(set, get),
}));
