"use client";

import { create } from "zustand";
import { ROLES } from "@/lib/roles";
import { createSeedState } from "@/lib/seed";
import type { DemoState } from "@/types/domain";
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

export const useDemoStore = create<DemoStore>((set, get) => ({
  ...createSeedState(),
  hydrated: false,
  toasts: [],

  hydrate: () => {
    if (get().hydrated) return;
    set({ ...loadInitialState(), hydrated: true });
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
