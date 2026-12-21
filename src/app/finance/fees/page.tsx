"use client";

import React, { useState } from "react";
import { Receipt, AlertCircle } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { formatMoney } from "@/lib/format";
import { Dialog, Drawer, PageHeader, StatusBadge } from "@/components/ui/primitives";
import type { Payment } from "@/types/domain";

export default function FeeLedgerPage() {
  const store = useDemoStore();
  const [selectedAgrId, setSelectedAgrId] = useState<string | null>(null);
  const [payInstId, setPayInstId] = useState<string | null>(null);
  const [amount, setAmount] = useState("250");
  const [method, setMethod] = useState<Payment["method"]>("Bank Transfer");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);

  const selectedAgr = store.feeAgreements.find((f) => f.id === selectedAgrId) ?? null;

  function handlePay(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAgr || !payInstId) return;
    const res = store.recordPayment({
      agreementId: selectedAgr.id,
      installmentId: payInstId,
      amount: Number(amount),
      method,
    });
    if (!res.ok) {
      setError(res.error ?? "Payment failed");
      return;
    }
    setError(null);
    setPayInstId(null);
    if (res.payment) setReceipt(res.payment);
    store.pushToast("Partial/full demo payment recorded", "success");
  }

  return (
    <div>
      <PageHeader
        title="Fee Agreements & Installments"
        subtitle="Record partial or full installment payments, prevent overpayments, and preview demo receipts"
        breadcrumbs={["Finance", "Fee Ledger"]}
      />

      <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[#778096]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Package</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Paid</th>
                <th className="px-4 py-3 font-semibold">Balance</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {store.feeAgreements.map((agr) => {
                const stu = store.students.find((s) => s.id === agr.studentId);
                const balance = agr.totalAmount - agr.paidAmount;
                return (
                  <tr key={agr.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3 font-semibold text-[#182033]">
                      {stu?.fullName ?? agr.studentId}
                      <div className="text-[11px] font-normal text-[#778096]">{stu?.studentCode}</div>
                    </td>
                    <td className="px-4 py-3">{agr.packageName}</td>
                    <td className="px-4 py-3 tabular-nums">{formatMoney(agr.totalAmount, agr.currency)}</td>
                    <td className="px-4 py-3 tabular-nums text-[#168B79]">
                      {formatMoney(agr.paidAmount, agr.currency)}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatMoney(balance, agr.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedAgrId(agr.id)}
                        className="rounded border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                      >
                        Installments
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Drawer
        open={Boolean(selectedAgr)}
        onClose={() => setSelectedAgrId(null)}
        title="Fee Installment Schedule"
        subtitle={selectedAgr?.packageName}
      >
        {selectedAgr && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3">
              <div>
                <span className="text-[#778096]">Total</span>
                <p className="font-semibold tabular-nums">{formatMoney(selectedAgr.totalAmount, selectedAgr.currency)}</p>
              </div>
              <div>
                <span className="text-[#778096]">Paid</span>
                <p className="font-semibold tabular-nums text-[#168B79]">{formatMoney(selectedAgr.paidAmount, selectedAgr.currency)}</p>
              </div>
              <div>
                <span className="text-[#778096]">Remaining</span>
                <p className="font-semibold tabular-nums text-[#D95757]">
                  {formatMoney(selectedAgr.totalAmount - selectedAgr.paidAmount, selectedAgr.currency)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {selectedAgr.installments.map((inst) => {
                const rem = inst.amount - inst.paidAmount;
                return (
                  <div key={inst.id} className="rounded-xl border border-[#E8EAF1] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#182033]">{inst.title}</span>
                      <StatusBadge label={inst.status} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[#778096]">
                      <span>Due {inst.dueDate}</span>
                      <span className="tabular-nums">
                        Paid {formatMoney(inst.paidAmount, selectedAgr.currency)} / {formatMoney(inst.amount, selectedAgr.currency)}
                      </span>
                    </div>
                    {rem > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayInstId(inst.id);
                          setAmount(String(Math.min(250, rem)));
                          setError(null);
                        }}
                        className="mt-2.5 rounded-lg bg-[#6258D9] px-3 py-1.5 font-medium text-white hover:bg-[#5248c7]"
                      >
                        Record Payment (Max {formatMoney(rem, selectedAgr.currency)})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Drawer>

      <Dialog open={Boolean(payInstId)} onClose={() => setPayInstId(null)} title="Record Demo Payment">
        <form onSubmit={handlePay} className="space-y-3 text-xs">
          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-[#D95757]/40 bg-[#D95757]/10 px-3 py-2 text-[#A32929]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label className="mb-1 block font-medium">Amount ({selectedAgr?.currency ?? store.organization.currency})</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Payment Method</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as Payment["method"])}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Card</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPayInstId(null)}
              className="rounded-lg border border-[#E8EAF1] px-3.5 py-2"
            >
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
              Save & Preview Receipt
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Demo Receipt Preview">
        {receipt && (
          <div className="relative overflow-hidden rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-5 text-xs">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-10">
              <span className="-rotate-12 text-2xl font-black tracking-widest text-[#D95757]">
                DEMO RECEIPT · SAMPLE DATA ONLY
              </span>
            </div>
            <div className="relative space-y-2">
              <div className="flex items-center justify-between border-b border-[#E8EAF1] pb-2">
                <span className="flex items-center gap-1.5 font-semibold text-[#182033]">
                  <Receipt className="h-4 w-4 text-[#6258D9]" />
                  {store.organization.name}
                </span>
                <span className="rounded bg-[#D99A28]/20 px-2 py-0.5 text-[10px] font-bold text-[#8A5A00]">
                  DEMO RECEIPT
                </span>
              </div>
              <p>
                <strong>Receipt Ref:</strong> {receipt.reference}
              </p>
              <p>
                <strong>Amount Recorded:</strong> {formatMoney(receipt.amount, store.organization.currency)} ({receipt.method})
              </p>
              <p>
                <strong>Date:</strong> {receipt.paidAt.slice(0, 10)}
              </p>
              <p className="pt-2 text-[11px] text-[#778096]">
                Official payment ledger record. Download a formatted PDF copy below.
              </p>
              <div className="pt-2">
                <a
                  href={`/api/v1/finance/payments/${receipt.id}/receipt.pdf`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 font-medium text-white hover:bg-[#5248C7]"
                >
                  Download PDF Receipt
                </a>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
