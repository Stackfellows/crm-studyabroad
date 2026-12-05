"use client";

import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight } from "lucide-react";
import { ROLE_LIST } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";

export default function LoginPage() {
  const router = useRouter();
  const { switchRole, staff } = useDemoStore();

  return (
    <div className="mx-auto flex min-h-[calc(100vh-32px)] max-w-5xl flex-col justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#6258D9] text-base font-bold text-white">
          EP
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#182033]">
          EduPath Global Consultancy (Demo)
        </h1>
        <p className="mt-1 text-sm text-[#778096]">
          Select a demo role to enter the workspace at that role&apos;s default landing view.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ROLE_LIST.map((role) => {
          const persona = staff.find((s) => s.id === role.defaultStaffId);
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => {
                switchRole(role.id);
                router.push(role.landingRoute);
              }}
              className="group flex flex-col justify-between rounded-xl border border-[#E8EAF1] bg-white p-4 text-left transition hover:border-[#6258D9] hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#6258D9]/10 px-2 py-0.5 text-[11px] font-semibold text-[#6258D9]">
                    <ShieldCheck className="h-3 w-3" />
                    {role.label}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-[#182033]">
                  {persona?.fullName ?? "Demo Staff"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#778096]">{role.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#E8EAF1] pt-3 text-xs font-medium text-[#6258D9]">
                <span>Lands on {role.landingRoute}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
