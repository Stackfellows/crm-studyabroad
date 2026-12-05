# Architecture
## Principles
Modular monolith initially; feature-first frontend; API-first boundaries; domain logic outside React components; provider adapters for AI, WhatsApp, email and lead sources; mock repositories replaceable by production APIs.

## Recommended stack
Next.js App Router, React, TypeScript strict, Tailwind CSS, shadcn/ui or accessible equivalent, Lucide, React Hook Form + Zod, TanStack Table, Recharts, Zustand/Context, PostgreSQL + Prisma, Node.js API layer.

## Suggested structure
```text
src/app/(auth)/login
src/app/(workspace)/{dashboard,leads,students,applications,universities,tasks,reception,staff,attendance,equipment,finance,payroll,communications,reports,settings}
src/components/{app-shell,data-table,forms,charts,feedback}
src/features/{leads,students,applications,tasks,reception,staff,attendance,equipment,finance,payroll,communications,notifications,reports}
src/lib/{auth,permissions,validation,formatters,mock,repositories,providers}
src/types
```

## Layers
Presentation -> application use cases -> domain entities/state transitions -> repository interfaces -> mock/localStorage in demo or API/PostgreSQL in production -> audit/notification events.

## Future API examples
`/api/v1/leads`, `/leads/:id/assign`, `/leads/:id/convert`, `/students`, `/applications`, `/tasks`, `/reception/visitors`, `/attendance/check-in`, `/finance/payments`, `/communications/preview`, `/ai/lead-insights`.

## SaaS readiness
Add organizationId to every tenant-owned production record from first migration. Enforce tenant scoping server-side. Organization branding, locale, timezone, currency, role permissions, feature flags and tenant-aware audit logs. Never trust tenant ID from client payload.

## Production infrastructure
PostgreSQL, Prisma, private object storage with signed URLs, background queue for reminders, authentication with secure sessions, server-side RBAC, monitoring, logs, backups and restore testing. Keep secrets out of browser bundles.
