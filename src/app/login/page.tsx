"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, Lock, GraduationCap, KeyRound } from "lucide-react";
import { IS_API_MODE, apiJson } from "@/lib/api-client";
import { ROLE_LIST } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";
import { Dialog } from "@/components/ui/primitives";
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
  student: "hira.malik@student.demo",
};

export default function LoginPage() {
  const router = useRouter();
  const { loginWithPassword, refreshFromServer, switchRole, pushToast } = useDemoStore();
  const [portalMode, setPortalMode] = useState<"staff" | "student-login" | "student-register">("staff");
  const [email, setEmail] = useState("nadia.vance@edupath.demo");
  const [password, setPassword] = useState("Password123!");
  const [regForm, setRegForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    destinationCountry: "United Kingdom",
    studyLevel: "Postgraduate",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState<"request" | "confirm">("request");
  const [resetEmail, setResetEmail] = useState("");
  const [resetUserType, setResetUserType] = useState<"staff" | "student">("staff");
  const [resetToken, setResetToken] = useState("");
  const [resetNewPass, setResetNewPass] = useState("");

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyToken, setVerifyToken] = useState("");
  const [verifyPassword, setVerifyPassword] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    if (portalMode === "student-login") {
      try {
        await apiJson("/api/v1/auth/student/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        await refreshFromServer();
        router.push("/student-portal");
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (portalMode === "student-register") {
      try {
        const res = await apiJson<{ ok: boolean; message: string }>("/api/v1/auth/student/register", {
          method: "POST",
          body: JSON.stringify(regForm),
        });
        pushToast(res.message, "success");
        setVerifyPassword(regForm.password);
        setVerifyOpen(true);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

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
    if (roleId === "student") {
      try {
        await apiJson("/api/v1/auth/student/login", {
          method: "POST",
          body: JSON.stringify({ email: QUICK_ACCOUNTS.student, password: "Password123!" }),
        });
        await refreshFromServer();
        router.push("/student-portal");
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setSubmitting(false);
      }
      return;
    }
    const res = await loginWithPassword(QUICK_ACCOUNTS[roleId], "Password123!");
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Quick sign-in failed");
      return;
    }
    router.push(landingRoute);
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiJson<{ ok: boolean }>("/api/v1/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: resetEmail, userType: resetUserType }),
      });
      pushToast("If that email exists, a reset token has been sent.", "success");
      setResetStep("confirm");
    } catch (err) {
      pushToast((err as Error).message, "error");
    }
  }

  async function handleResetConfirm(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiJson("/api/v1/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token: resetToken, newPassword: resetNewPass }),
      });
      pushToast("Password updated! You can now sign in.", "success");
      setResetOpen(false);
      setResetStep("request");
    } catch (err) {
      pushToast((err as Error).message, "error");
    }
  }

  async function handleVerifyStudent(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiJson("/api/v1/auth/student/verify", {
        method: "POST",
        body: JSON.stringify({ token: verifyToken, password: verifyPassword }),
      });
      await refreshFromServer();
      pushToast("Student Portal activated!", "success");
      setVerifyOpen(false);
      router.push("/student-portal");
    } catch (err) {
      pushToast((err as Error).message, "error");
    }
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
            ? "Sign in to Staff CRM or Student Web Portal (PostgreSQL + JWT Auth)"
            : "Select a demo role to enter the workspace"}
        </p>
      </div>

      {IS_API_MODE && (
        <form
          onSubmit={handleSubmit}
          className="mx-auto mb-8 w-full max-w-md rounded-xl border border-[#E8EAF1] bg-white p-6 shadow-sm"
        >
          <div className="mb-4 flex gap-1 rounded-lg bg-[#F5F6FA] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setPortalMode("staff");
                setEmail("nadia.vance@edupath.demo");
                setError(null);
              }}
              className={`flex-1 rounded-md py-1.5 ${portalMode === "staff" ? "bg-[#6258D9] text-white" : "text-[#778096]"}`}
            >
              Staff Login
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalMode("student-login");
                setEmail("hira.malik@student.demo");
                setError(null);
              }}
              className={`flex-1 rounded-md py-1.5 ${portalMode === "student-login" ? "bg-[#168B79] text-white" : "text-[#778096]"}`}
            >
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalMode("student-register");
                setError(null);
              }}
              className={`flex-1 rounded-md py-1.5 ${portalMode === "student-register" ? "bg-[#168B79] text-white" : "text-[#778096]"}`}
            >
              Register
            </button>
          </div>

          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#182033]">
            {portalMode === "staff" ? <Lock className="h-4 w-4 text-[#6258D9]" /> : <GraduationCap className="h-4 w-4 text-[#168B79]" />}
            <span>
              {portalMode === "staff"
                ? "Staff Sign In"
                : portalMode === "student-login"
                ? "Student Portal Sign In"
                : "Student Self-Registration"}
            </span>
          </div>

          {error && (
            <div className="mb-3 rounded-lg border border-[#D95757]/30 bg-[#D95757]/10 px-3 py-2 text-xs text-[#D95757]">
              {error}
            </div>
          )}

          {portalMode === "student-register" ? (
            <div className="space-y-3 text-xs">
              <input
                required
                placeholder="Full Name *"
                value={regForm.fullName}
                onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="email"
                  placeholder="Email *"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
                />
                <input
                  required
                  placeholder="Phone *"
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Destination Country"
                  value={regForm.destinationCountry}
                  onChange={(e) => setRegForm({ ...regForm, destinationCountry: e.target.value })}
                  className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
                />
                <select
                  value={regForm.studyLevel}
                  onChange={(e) => setRegForm({ ...regForm, studyLevel: e.target.value })}
                  className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
                >
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                  <option value="Foundation">Foundation</option>
                </select>
              </div>
              <input
                required
                type="password"
                minLength={6}
                placeholder="Password (min 6 chars) *"
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#168B79] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <span>{submitting ? "Creating account..." : "Create Student Account"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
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
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor="login-password" className="font-medium text-[#182033]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetUserType(portalMode === "student-login" ? "student" : "staff");
                      setResetStep("request");
                      setResetOpen(true);
                    }}
                    className="text-[11px] font-medium text-[#6258D9] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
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
                className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition disabled:opacity-60 ${
                  portalMode === "student-login" ? "bg-[#168B79] hover:bg-[#127666]" : "bg-[#6258D9] hover:bg-[#5146c4]"
                }`}
              >
                <span>{submitting ? "Signing in..." : "Sign In"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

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

      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} title="Password Recovery">
        {resetStep === "request" ? (
          <form onSubmit={(e) => void handleForgotSubmit(e)} className="space-y-3 text-xs">
            <div className="flex items-center gap-2 text-[#778096]">
              <KeyRound className="h-4 w-4 text-[#6258D9]" />
              <span>Request a password reset token for your account.</span>
            </div>
            <select
              value={resetUserType}
              onChange={(e) => setResetUserType(e.target.value as "staff" | "student")}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              <option value="staff">Staff Account</option>
              <option value="student">Student Portal Account</option>
            </select>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Account email"
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
                Send Reset Token
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={(e) => void handleResetConfirm(e)} className="space-y-3 text-xs">
            <p className="text-[#778096]">Paste the reset token sent to your email address.</p>
            <input
              required
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              placeholder="Paste reset token"
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
            <input
              required
              type="password"
              minLength={6}
              value={resetNewPass}
              onChange={(e) => setResetNewPass(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetStep("request")} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
                Back
              </button>
              <button type="submit" className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
                Update Password
              </button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog open={verifyOpen} onClose={() => setVerifyOpen(false)} title="Activate Student Portal">
        <form onSubmit={(e) => void handleVerifyStudent(e)} className="space-y-3 text-xs">
          <p className="text-[#778096]">Enter the activation token sent to your email to verify ownership and set your portal password.</p>
          <input
            required
            value={verifyToken}
            onChange={(e) => setVerifyToken(e.target.value)}
            placeholder="Activation token"
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          />
          <input
            required
            type="password"
            minLength={6}
            value={verifyPassword}
            onChange={(e) => setVerifyPassword(e.target.value)}
            placeholder="Portal password (min 6 chars)"
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVerifyOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
              Verify & Sign In
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
