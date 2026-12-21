"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Search, RotateCcw, Menu, X, LogOut, ChevronDown, GitBranch } from "lucide-react";
import { IS_API_MODE } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { ROLES, ROLE_LIST } from "@/lib/roles";
import { ConfirmDialog, ToastRegion } from "@/components/ui/primitives";
import { NAV_GROUPS } from "./nav-config";
import type { RoleId } from "@/types/domain";

const NAV_REQUIRED_PERMS: Record<string, string[]> = {
  "/super-admin": ["super_admin", "branches"],
  "/dashboard": ["all", "crm", "admissions", "operations", "finance", "reports"],
  "/leads": ["crm", "leads_create", "reception"],
  "/referrals": ["crm", "reports"],
  "/students": ["students", "crm", "admissions", "finance"],
  "/applications": ["admissions", "crm", "students"],
  "/universities": [],
  "/visa-cases": ["admissions", "students"],
  "/lms": [],
  "/student-portal": ["student_portal"],
  "/ielts": [],
  "/lms/admin": ["lms_admin"],
  "/tasks": ["tasks", "operations", "crm", "admissions"],
  "/reception": ["reception", "crm", "operations"],
  "/staff": ["operations", "crm", "admissions", "finance", "tasks"],
  "/attendance": ["attendance", "operations", "tasks"],
  "/equipment": ["operations"],
  "/finance/overview": ["finance", "reports"],
  "/finance/fees": ["finance", "reports"],
  "/finance/expenses": ["finance", "reports"],
  "/payroll": ["payroll", "finance", "reports"],
  "/communications/whatsapp": ["crm", "all"],
  "/notifications": ["notifications", "crm", "admissions", "operations", "finance", "tasks"],
  "/reports": ["reports", "finance", "operations", "crm"],
  "/activity": ["all", "super_admin", "reports", "operations"],
  "/settings/organization": ["super_admin"],
  "/settings/users": ["super_admin", "operations"],
  "/settings/roles": ["super_admin", "operations"],
  "/settings/integrations": ["super_admin"],
};

function canSeeRoute(roleId: RoleId, href: string, customPermissions: string[] = []): boolean {
  const perms = Array.from(new Set([...(ROLES[roleId]?.permissions ?? []), ...customPermissions]));
  if (perms.includes("all")) return true;
  if (href === "/" || href === "/login") return true;
  if (roleId === "student") {
    return href === "/student-portal" || href.startsWith("/ielts/");
  }
  const matchedKey = Object.keys(NAV_REQUIRED_PERMS)
    .sort((a, b) => b.length - a.length)
    .find((route) => href === route || href.startsWith(route + "/"));
  if (!matchedKey) return true;
  const req = NAV_REQUIRED_PERMS[matchedKey];
  if (!req || req.length === 0) return true;
  return req.some((p) => perms.includes(p));
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const store = useDemoStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");

  useEffect(() => {
    store.hydrate();
  }, [store]);

  useEffect(() => {
    if (IS_API_MODE && store.authChecked && !store.authenticated && pathname !== "/login") {
      router.replace("/login");
    }
  }, [store.authChecked, store.authenticated, pathname, router]);

  const unreadCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

  const activeRole = ROLES[store.currentRoleId] ?? ROLES.staff;
  const activeUser = store.staff.find((s) => s.id === store.currentUserId) ?? store.staff[0];
  const customPerms = activeUser?.customPermissions ?? [];
  const routeAllowed = canSeeRoute(store.currentRoleId, pathname, customPerms);

  useEffect(() => {
    if (store.authChecked && store.authenticated && pathname !== "/login" && !routeAllowed) {
      router.replace(activeRole.landingRoute);
    }
  }, [store.authChecked, store.authenticated, pathname, routeAllowed, activeRole.landingRoute, router]);

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((i) => canSeeRoute(store.currentRoleId, i.href, customPerms)),
      })).filter((g) => g.items.length > 0),
    [store.currentRoleId, customPerms]
  );

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const leadHits = store.leads
      .filter((l) => l.fullName.toLowerCase().includes(q) || l.phone.includes(q))
      .slice(0, 3)
      .map((l) => ({ label: l.fullName, sub: `Lead · ${l.status}`, href: "/leads" }));
    const studentHits = store.students
      .filter((s) => s.fullName.toLowerCase().includes(q) || s.studentCode.toLowerCase().includes(q))
      .slice(0, 3)
      .map((s) => ({ label: s.fullName, sub: `Student · ${s.studentCode}`, href: "/students" }));
    const courseHits = store.lmsCourses
      .filter((c) => c.title.toLowerCase().includes(q))
      .slice(0, 2)
      .map((c) => ({ label: c.title, sub: `LMS · ${c.category}`, href: `/lms/courses/${c.id}` }));
    return [...leadHits, ...studentHits, ...courseHits].filter((hit) =>
      canSeeRoute(store.currentRoleId, hit.href)
    );
  }, [globalQuery, store.leads, store.students, store.lmsCourses, store.currentRoleId]);

  if (pathname === "/login") {
    return (
      <>
        <div className="sticky top-0 z-40 flex items-center justify-between bg-[#171A2B] px-4 py-1.5 text-xs font-medium text-white">
          <span>
            {IS_API_MODE ? "EDUPATH CRM · LIVE POSTGRESQL API" : "DEMO ENVIRONMENT · SAMPLE DATA ONLY"}
          </span>
          <span className="text-white/70">NestJS + Prisma + pg-boss</span>
        </div>
        {children}
        <ToastRegion toasts={store.toasts} onDismiss={store.dismissToast} />
      </>
    );
  }

  if (IS_API_MODE && !store.authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6FA] text-xs text-[#778096]">
        {store.authChecked ? "Redirecting to sign in..." : "Connecting to EduPath API..."}
      </div>
    );
  }

  if (store.authChecked && store.authenticated && !routeAllowed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F5F6FA] p-6 text-center text-xs text-[#778096]">
        <div className="rounded-xl border border-[#E8EAF1] bg-white px-6 py-5 shadow-sm">
          <p className="text-sm font-semibold text-[#182033]">Access Restricted</p>
          <p className="mt-1">
            Your role ({activeRole.label}) does not have permission to view this page.
          </p>
          <Link
            href={activeRole.landingRoute}
            className="mt-4 inline-block rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
          >
            Go to {activeRole.label} Home
          </Link>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#171A2B] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link href={activeRole.landingRoute} className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6258D9] text-sm font-bold text-white">
            EP
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">EduPath CRM</div>
            <div className="text-[11px] text-white/60">
              {IS_API_MODE ? "Connected · Live DB" : "Enterprise SaaS Demo"}
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="rounded p-1 text-white/70 hover:bg-white/10 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/lms" && pathname.startsWith(item.href + "/")) ||
                  (item.href === "/lms" && pathname.startsWith("/lms/courses"));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      active ? "bg-[#6258D9] text-white" : "text-white/75 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.href === "/notifications" && unreadCount > 0 && (
                      <span className="rounded-full bg-[#D95757] px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={async () => {
            await store.logout();
            router.push("/login");
          }}
          className="flex w-full items-center gap-2 rounded-lg bg-white/8 px-3 py-2 text-xs font-medium text-white/85 hover:bg-white/12"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out / Switch User</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6FA] text-[#182033]">
      <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#171A2B] px-4 py-1.5 text-xs text-white">
        <div className="flex items-center gap-2 font-medium">
          <span className="inline-block h-2 w-2 rounded-full bg-[#168B79]" />
          <span>{IS_API_MODE ? "LIVE API · POSTGRESQL + PG-BOSS" : "DEMO ENVIRONMENT · SAMPLE DATA ONLY"}</span>
          <span className="hidden text-white/60 sm:inline">
            · Multi-Branch RBAC · LMS Included · WhatsApp Excluded
          </span>
        </div>
        <button
          type="button"
          onClick={() => (IS_API_MODE ? store.resetDemo() : setResetOpen(true))}
          className="inline-flex items-center gap-1 rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/20"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{IS_API_MODE ? "Refresh" : "Reset Demo"}</span>
        </button>
      </div>

      <div className="flex">
        <aside className="sticky top-[31px] hidden h-[calc(100vh-31px)] w-60 shrink-0 lg:block">
          {sidebarContent}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-64 shrink-0">{sidebarContent}</div>
            <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-[31px] z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAF1] bg-white px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="rounded-lg border border-[#E8EAF1] p-1.5 text-[#182033] hover:bg-[#F5F6FA] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="relative w-56 sm:w-72">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[#778096]" />
                <input
                  type="search"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search leads, students, courses..."
                  aria-label="Global search"
                  className="w-full rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 pr-3 pl-8 text-xs text-[#182033] placeholder-[#778096] focus:border-[#6258D9] focus:bg-white focus:outline-none"
                />
                {searchResults.length > 0 && (
                  <div className="absolute top-full left-0 z-50 mt-1 w-full rounded-xl border border-[#E8EAF1] bg-white p-1.5 shadow-lg">
                    {searchResults.map((hit, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setGlobalQuery("");
                          router.push(hit.href);
                        }}
                        className="flex w-full flex-col rounded-lg px-2.5 py-1.5 text-left hover:bg-[#F5F6FA]"
                      >
                        <span className="text-xs font-medium text-[#182033]">{hit.label}</span>
                        <span className="text-[11px] text-[#778096]">{hit.sub}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative hidden items-center gap-1.5 sm:flex">
                <GitBranch className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#6258D9]" />
                <select
                  aria-label="Active Branch"
                  disabled={!store.canAccessAllBranches}
                  value={store.activeBranchId}
                  onChange={(e) => store.setActiveBranch(e.target.value)}
                  className="appearance-none rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 pr-7 pl-7 text-xs font-medium text-[#182033] focus:border-[#6258D9] focus:outline-none disabled:opacity-70"
                >
                  {store.canAccessAllBranches && <option value="all">All Branches (Central)</option>}
                  {store.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} · {b.city}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#778096]" />
              </div>

              {!IS_API_MODE && (
                <div className="relative flex items-center gap-1.5">
                  <select
                    aria-label="Active Demo Role"
                    value={store.currentRoleId}
                    onChange={(e) => {
                      const nextRole = e.target.value as RoleId;
                      store.switchRole(nextRole);
                      router.push(ROLES[nextRole].landingRoute);
                    }}
                    className="appearance-none rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] py-1.5 pr-7 pl-2.5 text-xs font-medium text-[#182033] focus:border-[#6258D9] focus:outline-none"
                  >
                    {ROLE_LIST.map((r) => (
                      <option key={r.id} value={r.id}>
                        Role: {r.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#778096]" />
                </div>
              )}

              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative rounded-lg border border-[#E8EAF1] p-2 text-[#182033] hover:bg-[#F5F6FA]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D95757] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <div className="hidden items-center gap-2 border-l border-[#E8EAF1] pl-3 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6258D9]/15 text-xs font-semibold text-[#6258D9]">
                  {activeUser?.avatarInitials ?? "EP"}
                </div>
                <div className="leading-tight">
                  <div className="text-xs font-semibold text-[#182033]">{activeUser?.fullName}</div>
                  <div className="text-[11px] text-[#778096]">{activeRole.label}</div>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => store.resetDemo()}
        title="Reset Demo Data"
        message="This will clear all local changes and restore the deterministic sample dataset. Are you sure?"
        confirmLabel="Reset Demo Data"
        destructive
      />

      <ToastRegion toasts={store.toasts} onDismiss={store.dismissToast} />
    </div>
  );
}
