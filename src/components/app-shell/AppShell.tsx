"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  GraduationCap,
  FileText,
  Building2,
  Stamp,
  CheckSquare,
  DoorOpen,
  Briefcase,
  Clock,
  Laptop,
  Wallet,
  Receipt,
  CreditCard,
  Banknote,
  MessageSquare,
  Bell,
  BarChart3,
  Activity,
  Settings,
  Search,
  RotateCcw,
  Menu,
  X,
  LogIn,
  ChevronDown,
} from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { ROLES, ROLE_LIST } from "@/lib/roles";
import { ConfirmDialog, ToastRegion } from "@/components/ui/primitives";
import type { RoleId } from "@/types/domain";

interface NavGroup {
  label: string;
  items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "CRM",
    items: [
      { href: "/leads", label: "Leads", icon: Users },
      { href: "/referrals", label: "Referrals", icon: UserCheck },
      { href: "/students", label: "Students", icon: GraduationCap },
    ],
  },
  {
    label: "Admissions",
    items: [
      { href: "/applications", label: "Applications", icon: FileText },
      { href: "/universities", label: "Universities", icon: Building2 },
      { href: "/visa-cases", label: "Visa Cases", icon: Stamp },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/tasks", label: "Staff Tasks", icon: CheckSquare },
      { href: "/reception", label: "Reception", icon: DoorOpen },
      { href: "/staff", label: "Staff & Teams", icon: Briefcase },
      { href: "/attendance", label: "Attendance", icon: Clock },
      { href: "/equipment", label: "Equipment", icon: Laptop },
    ],
  },
  {
    label: "Finance",
    items: [
      { href: "/finance/overview", label: "Finance Overview", icon: Wallet },
      { href: "/finance/fees", label: "Fee Ledger", icon: CreditCard },
      { href: "/finance/expenses", label: "Expenses", icon: Receipt },
      { href: "/payroll", label: "Payroll Preview", icon: Banknote },
    ],
  },
  {
    label: "Communication",
    items: [
      { href: "/communications/whatsapp", label: "WhatsApp Preview", icon: MessageSquare },
      { href: "/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/reports", label: "Reports", icon: BarChart3 },
      { href: "/activity", label: "Activity Log", icon: Activity },
    ],
  },
  {
    label: "Settings",
    items: [
      { href: "/settings/organization", label: "Organization", icon: Settings },
      { href: "/settings/users", label: "Users & Staff", icon: Users },
      { href: "/settings/roles", label: "Roles & Access", icon: UserCheck },
      { href: "/settings/integrations", label: "Integrations", icon: Building2 },
    ],
  },
];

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

  const unreadCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

  const activeRole = ROLES[store.currentRoleId];
  const activeUser = store.staff.find((s) => s.id === store.currentUserId) ?? store.staff[0];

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
    const uniHits = store.universities
      .filter((u) => u.name.toLowerCase().includes(q) || u.country.toLowerCase().includes(q))
      .slice(0, 2)
      .map((u) => ({ label: u.name, sub: `University · ${u.country}`, href: "/universities" }));
    return [...leadHits, ...studentHits, ...uniHits];
  }, [globalQuery, store.leads, store.students, store.universities]);

  if (pathname === "/login") {
    return (
      <>
        <div className="sticky top-0 z-40 flex items-center justify-between bg-[#171A2B] px-4 py-1.5 text-xs font-medium text-white">
          <span>DEMO ENVIRONMENT · SAMPLE DATA ONLY · NO LIVE INTEGRATIONS</span>
          <span className="text-white/70">Fictional records only</span>
        </div>
        {children}
        <ToastRegion toasts={store.toasts} onDismiss={store.dismissToast} />
      </>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#171A2B] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link href="/dashboard" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6258D9] text-sm font-bold text-white">
            EP
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">EduPath CRM</div>
            <div className="text-[11px] text-white/60">Consultancy SaaS Demo</div>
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
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#6258D9] text-white"
                        : "text-white/75 hover:bg-white/8 hover:text-white"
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
        <Link
          href="/login"
          className="flex items-center gap-2 rounded-lg bg-white/8 px-3 py-2 text-xs font-medium text-white/85 hover:bg-white/12"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>Role Login Switcher</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F6FA] text-[#182033]">
      {/* Persistent Demo Banner */}
      <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#171A2B] px-4 py-1.5 text-xs text-white">
        <div className="flex items-center gap-2 font-medium">
          <span className="inline-block h-2 w-2 rounded-full bg-[#168B79]" />
          <span>DEMO ENVIRONMENT · SAMPLE DATA ONLY</span>
          <span className="hidden text-white/60 sm:inline">
            · WhatsApp Preview Only · AI Suggestions Require Human Review
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex items-center gap-1 rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/20"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>

      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="sticky top-[31px] hidden h-[calc(100vh-31px)] w-60 shrink-0 lg:block">
          {sidebarContent}
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-64 shrink-0">{sidebarContent}</div>
            <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar */}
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
                  placeholder="Search leads, students, universities..."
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

            <div className="flex items-center gap-3">
              <div className="relative flex items-center gap-1.5">
                <label htmlFor="role-switcher" className="sr-only">
                  Active Demo Role
                </label>
                <select
                  id="role-switcher"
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
                  {activeUser?.avatarInitials ?? "NV"}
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
