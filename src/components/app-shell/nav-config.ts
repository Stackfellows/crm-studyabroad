import React from "react";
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
  Shield,
  BookOpen,
  PlayCircle,
  Award,
} from "lucide-react";

export interface NavGroup {
  label: string;
  items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Platform & Branches",
    items: [
      { href: "/super-admin", label: "Super Admin", icon: Shield },
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    ],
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
    label: "Learning (LMS)",
    items: [
      { href: "/student-portal", label: "Student Portal", icon: GraduationCap },
      { href: "/lms", label: "Learning Portal", icon: PlayCircle },
      { href: "/ielts", label: "IELTS Mock Tests", icon: Award },
      { href: "/lms/admin", label: "LMS Admin Studio", icon: BookOpen },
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
