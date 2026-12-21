"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, Lock } from "lucide-react";
import { IS_API_MODE } from "@/lib/api-client";
import { ROLE_LIST } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";
import type { RoleId } from "@/types/domain";

const QUICK_ACCOUNTS: Record<RoleId, string> = {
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
};

export default function LoginPage() {
  const router = useRouter();
  const { loginWithPassword, switchRole } = useDemoStore();
  const [email, setEmail] = useState("nadia.vance@edupath.demo");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await loginWithPassword(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Login failed");
      return;
    }
    router.push(res.landingRoute ?? "/dashboard");
  }

  async function handleQuickLogin(roleId: RoleId, landingRoute: string) {
    setError(null);
    if (!IS_API_MODE) {
      switchRole(roleId);
      router.push(landingRoute);
      return;
    }
    setSubmitting(true);
    const res = await loginWithPassword(QUICK_ACCOUNTS[roleId], "Password123!");
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Quick sign-in failed");
      return;
    }
    router.push(landingRoute);
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-32px)] max-w-5xl flex-col justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#6258D9] text-base font-bold text-white">
          EP
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182033]">
          EduPath Global Consultancy
        </h1>
        <p className="mt-1 text-sm text-[#778096]">
          {IS_API_MODE
            ? "Sign in with your staff account (PostgreSQL + JWT Auth)"
            : "Select a demo role to enter the workspace"}
        </p>
      </div>

      {IS_API_MODE && (
        <form
          onSubmit={handleSubmit}
          className="mx-auto mb-8 w-full max-w-md rounded-xl border border-[#E8EAF1] bg-white p-6 shadow-sm"
        >
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#182033]">
            <Lock className="h-4 w-4 text-[#6258D9]" />
            <span>Staff Sign In</span>
          </div>
          {error && (
            <div className="mb-3 rounded-lg border border-[#D95757]/30 bg-[#D95757]/10 px-3 py-2 text-xs text-[#D95757]">
              {error}
            </div>
          )}
          <div className="space-y-3 text-xs">
            <div>
              <label htmlFor="login-email" className="mb-1 block font-medium text-[#182033]">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2 focus:border-[#6258D9] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="mb-1 block font-medium text-[#182033]">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2 focus:border-[#6258D9] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#6258D9] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#5146c4] disabled:opacity-60"
            >
              <span>{submitting ? "Signing in..." : "Sign In"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-3 text-center text-[11px] text-[#778096]">
            Seeded accounts password: <code className="rounded bg-[#F5F6FA] px-1">Password123!</code>
          </p>
        </form>
      )}

      <div className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-[#778096]">
        Quick Sign-In by Role
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROLE_LIST.map((role) => (
          <button
            key={role.id}
            type="button"
            disabled={submitting}
            onClick={() => void handleQuickLogin(role.id, role.landingRoute)}
            className="group flex flex-col justify-between rounded-xl border border-[#E8EAF1] bg-white p-3.5 text-left transition hover:border-[#6258D9] hover:shadow-sm disabled:opacity-60"
          >
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#6258D9]/10 px-2 py-0.5 text-[10px] font-semibold text-[#6258D9]">
                <ShieldCheck className="h-3 w-3" />
                {role.label}
              </span>
              <p className="mt-2 text-[11px] text-[#778096]">{QUICK_ACCOUNTS[role.id]}</p>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#E8EAF1] pt-2 text-[11px] font-medium text-[#6258D9]">
              <span>{role.landingRoute}</span>
              <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
