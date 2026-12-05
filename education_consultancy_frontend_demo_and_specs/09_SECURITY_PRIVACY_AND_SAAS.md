# Security, Privacy & SaaS Readiness
Demo is frontend-only and must use fictional data only. Never enter real student, employee, passport or financial information.

Production baseline: server-side authentication and RBAC; tenant isolation in services and DB; secure password hashing; secure sessions; rate limits; validation; private document storage and signed URLs; audit logs; encryption in transit/at rest; backup/restore; secrets manager; data retention and deletion process.

Education records: collect minimum required data, restrict passport/finance documents, avoid sensitive details in notifications, revoke staff access on offboarding, disclose attendance/session records and obtain required consent.

WhatsApp API requires provider/business approval, consent, templates and separate charges. AI must not autonomously decide admissions/visa/eligibility or financial matters; show rationale and require human review. SaaS tenant-owned records include organizationId; organization branding, timezone, currency, feature flags and tenant-aware audit.
