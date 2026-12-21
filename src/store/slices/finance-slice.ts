import { IS_API_MODE, apiJson } from "@/lib/api-client";
import type { Branch, Expense, Payment } from "@/types/domain";
import { uid, withPersist, type DemoStore, type GetSlice, type SetSlice } from "../types";

export function createFinanceSlice(
  set: SetSlice,
  get: GetSlice
): Pick<
  DemoStore,
  | "recordPayment"
  | "createExpense"
  | "approvePayrollRow"
  | "logWhatsAppPreview"
  | "markNotificationRead"
  | "markAllNotificationsRead"
  | "updateOrganization"
  | "setActiveBranch"
  | "createBranch"
  | "updateBranchAdmin"
  | "updateBranchStatus"
> {
  const sync = (path: string, method: string, body?: unknown) => {
    if (!IS_API_MODE) return;
    void apiJson(path, {
      method,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
      .then(() => get().refreshFromServer(get().activeBranchId))
      .catch((err) => {
        get().pushToast((err as Error).message, "error");
        void get().refreshFromServer(get().activeBranchId);
      });
  };

  return {
    recordPayment: (input) => {
      const state = get();
      const agr = state.feeAgreements.find((a) => a.id === input.agreementId);
      if (!agr) return { ok: false, error: "Fee agreement not found." };
      const inst = agr.installments.find((i) => i.id === input.installmentId);
      if (!inst) return { ok: false, error: "Installment not found." };
      const remaining = inst.amount - inst.paidAmount;
      if (input.amount <= 0) return { ok: false, error: "Amount must be greater than 0." };
      if (input.amount > remaining) {
        return { ok: false, error: `Overpayment blocked: remaining balance is ${agr.currency} ${remaining}.` };
      }

      const dayStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const payment: Payment = {
        id: uid("pay"),
        organizationId: state.organization.id,
        studentId: agr.studentId,
        agreementId: agr.id,
        installmentId: inst.id,
        amount: input.amount,
        method: input.method,
        reference: IS_API_MODE
          ? `RCPT-${dayStamp}-${Math.floor(10000 + Math.random() * 89999)}`
          : `DEMO-RCPT-${Math.floor(10000 + Math.random() * 89999)}`,
        paidAt: new Date().toISOString(),
        receivedById: state.currentUserId,
      };

      withPersist(set, (s) => ({
        payments: [payment, ...s.payments],
        feeAgreements: s.feeAgreements.map((f) => {
          if (f.id !== agr.id) return f;
          return {
            ...f,
            paidAmount: f.paidAmount + input.amount,
            installments: f.installments.map((item) => {
              if (item.id !== inst.id) return item;
              const nextPaid = item.paidAmount + input.amount;
              return { ...item, paidAmount: nextPaid, status: nextPaid >= item.amount ? "Paid" : "Partially Paid" };
            }),
          };
        }),
      }));
      sync("/api/v1/finance/payments", "POST", input);
      return { ok: true, payment };
    },

    createExpense: (input) => {
      const state = get();
      const exp: Expense = {
        id: uid("exp"),
        organizationId: state.organization.id,
        title: input.title,
        category: input.category,
        amount: input.amount,
        date: input.date,
        status: "Recorded",
        recordedById: state.currentUserId,
      };
      withPersist(set, (s) => ({ expenses: [exp, ...s.expenses] }));
      get().pushToast("Expense recorded", "success");
      sync("/api/v1/finance/expenses", "POST", { ...input, branchId: state.activeBranchId });
    },

    approvePayrollRow: (rowId) => {
      withPersist(set, (s) => ({
        payroll: s.payroll.map((p) => (p.id === rowId ? { ...p, status: "Approved Preview" } : p)),
      }));
      get().pushToast("Payroll row marked Approved Preview", "success");
      sync(`/api/v1/payroll/${rowId}/approve`, "POST");
    },

    // WhatsApp intentionally remains frontend demo-only (excluded from backend)
    logWhatsAppPreview: (input) => {
      withPersist(set, (s) => ({
        automationLogs: [
          {
            id: uid("alog"),
            organizationId: s.organization.id,
            templateId: input.templateId,
            templateName: s.templates.find((t) => t.id === input.templateId)?.name ?? "Template",
            recipientName: input.recipientName,
            recipientPhone: input.recipientPhone,
            renderedMessage: input.renderedMessage,
            status: "Preview only — Not Sent",
            createdAt: new Date().toISOString(),
          },
          ...s.automationLogs,
        ],
      }));
      get().pushToast("WhatsApp preview logged (Not Sent — frontend demo only)", "info");
    },

    markNotificationRead: (id) => {
      withPersist(set, (s) => ({
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
      sync(`/api/v1/notifications/${id}/read`, "PATCH");
    },

    markAllNotificationsRead: () => {
      withPersist(set, (s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
      sync("/api/v1/notifications/read-all", "POST");
    },

    updateOrganization: (patch) => {
      withPersist(set, (s) => ({ organization: { ...s.organization, ...patch } }));
      get().pushToast("Organization settings updated", "success");
      sync("/api/v1/org", "PATCH", patch);
    },

    setActiveBranch: (branchId) => {
      withPersist(set, () => ({ activeBranchId: branchId }));
      const label =
        branchId === "all"
          ? "All Branches (Central View)"
          : get().branches.find((b) => b.id === branchId)?.name ?? branchId;
      get().pushToast(`Switched branch context to ${label}`, "info");
      if (IS_API_MODE) {
        void get().refreshFromServer(branchId);
      }
    },

    createBranch: (input) => {
      const state = get();
      const newBranch: Branch = {
        id: uid("br"),
        organizationId: state.organization.id,
        name: input.name,
        code: input.code.toUpperCase(),
        city: input.city,
        country: input.country,
        adminId: input.adminId,
        status: "Active",
        timezone: input.timezone,
        currency: input.currency,
        monthlyTarget: input.monthlyTarget,
        monthlyRevenue: 0,
      };
      withPersist(set, (s) => ({ branches: [...s.branches, newBranch] }));
      get().pushToast(`Branch "${newBranch.name}" created`, "success");
      sync("/api/v1/branches", "POST", input);
    },

    updateBranchAdmin: (branchId, adminId) => {
      withPersist(set, (s) => ({
        branches: s.branches.map((b) => (b.id === branchId ? { ...b, adminId } : b)),
      }));
      get().pushToast("Branch admin updated", "success");
      sync(`/api/v1/branches/${branchId}`, "PATCH", { adminId });
    },

    updateBranchStatus: (branchId, status) => {
      withPersist(set, (s) => ({
        branches: s.branches.map((b) => (b.id === branchId ? { ...b, status } : b)),
      }));
      get().pushToast(`Branch status updated to ${status}`, "info");
      sync(`/api/v1/branches/${branchId}`, "PATCH", { status });
    },
  };
}
