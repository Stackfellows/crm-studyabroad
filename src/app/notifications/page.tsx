"use client";

import React from "react";
import Link from "next/link";
import { CheckCheck } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

export default function NotificationsPage() {
  const store = useDemoStore();
  const unread = store.notifications.filter((n) => !n.read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={`${unread} unread alerts across leads, visitors, deadlines, tasks, finance, and HR`}
        breadcrumbs={["Communication", "Notifications"]}
        actions={
          <button
            type="button"
            onClick={() => store.markAllNotificationsRead()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3.5 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
          >
            <CheckCheck className="h-4 w-4 text-[#168B79]" />
            <span>Mark All Read</span>
          </button>
        }
      />

      <div className="space-y-2.5">
        {store.notifications.map((n) => (
          <div
            key={n.id}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs ${
              n.read ? "border-[#E8EAF1] bg-white" : "border-[#6258D9]/35 bg-[#6258D9]/[0.03]"
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <StatusBadge label={n.category} />
                <span className="font-semibold text-[#182033]">{n.title}</span>
                {!n.read && <span className="h-2 w-2 rounded-full bg-[#6258D9]" />}
              </div>
              <p className="text-[#778096]">{n.message}</p>
            </div>
            <div className="flex items-center gap-2">
              {n.link && (
                <Link
                  href={n.link}
                  className="rounded border border-[#E8EAF1] bg-white px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                >
                  Open
                </Link>
              )}
              {!n.read && (
                <button
                  type="button"
                  onClick={() => store.markNotificationRead(n.id)}
                  className="rounded bg-[#6258D9] px-2.5 py-1 font-medium text-white hover:bg-[#5248c7]"
                >
                  Mark Read
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
