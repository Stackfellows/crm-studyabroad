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

      const payment: Payment = {
        id: uid("pay"),
        organizationId: state.organization.id,
        studentId: agr.studentId,
        agreementId: agr.id,
        installmentId: inst.id,
        amount: input.amount,
        method: input.method,
        reference: `DEMO-RCPT-${Math.floor(10000 + Math.random() * 89999)}`,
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
    },

    approvePayrollRow: (rowId) => {
      withPersist(set, (s) => ({
        payroll: s.payroll.map((p) => (p.id === rowId ? { ...p, status: "Approved Preview" } : p)),
      }));
      get().pushToast("Payroll row marked Approved Preview", "success");
    },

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
      get().pushToast("WhatsApp preview logged (Not Sent)", "info");
    },

    markNotificationRead: (id) => {
      withPersist(set, (s) => ({
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },

    markAllNotificationsRead: () => {
      withPersist(set, (s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
    },

    updateOrganization: (patch) => {
      withPersist(set, (s) => ({ organization: { ...s.organization, ...patch } }));
      get().pushToast("Organization settings updated", "success");
    },

    setActiveBranch: (branchId) => {
      withPersist(set, () => ({ activeBranchId: branchId }));
      const name =
        branchId === "all"
          ? "All Branches (Central Oversight)"
          : get().branches.find((b) => b.id === branchId)?.name ?? branchId;
      get().pushToast(`Switched tenant scope to ${name}`, "info");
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
      withPersist(set, (s) => ({ branches: [newBranch, ...s.branches] }));
      get().pushToast(`Branch "${newBranch.name}" created`, "success");
    },

    updateBranchAdmin: (branchId, adminId) => {
      withPersist(set, (s) => ({
        branches: s.branches.map((b) => (b.id === branchId ? { ...b, adminId } : b)),
      }));
      get().pushToast("Branch administrator updated", "success");
    },

    updateBranchStatus: (branchId, status) => {
      withPersist(set, (s) => ({
        branches: s.branches.map((b) => (b.id === branchId ? { ...b, status } : b)),
      }));
      get().pushToast(`Branch status updated to ${status}`, "info");
    },
  };
}
