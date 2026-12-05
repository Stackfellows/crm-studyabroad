# Data Model & Seed Data
Entities: Organization, User, Role, Permission, Department, Lead, Referral, Student, StudentDocument, University, Program, Application, VisaCase, Task, TaskComment, Visitor, Appointment, AttendanceSession, EquipmentAsset, AssetAssignment, FeeAgreement, Installment, Payment, Expense, PayrollRun, Payslip, MessageTemplate, AutomationRule, AutomationLog, Notification, ActivityLog.

Core Lead fields: id, organizationId, fullName, phone, email, source, destinationCountry, studyLevel, intake, status, priority, assignedToId, followUpAt, createdAt.
Student: id, organizationId, leadId, studentCode, fullName, phone, email, destinationCountry, studyLevel, counsellorId, officerId, status.
Application: id, organizationId, studentId, universityId, programName, intake, status, deadline, officerId, nextAction.
Task: id, organizationId, title, type, status, priority, assigneeId, createdById, dueAt, relatedEntityType, relatedEntityId.
Visitor: id, organizationId, fullName, phone, purpose, personToMeetId, status, arrivedAt, departedAt, convertedLeadId.
Payment: id, organizationId, studentId, installmentId, amount, method, reference, paidAt, receivedById.
Notification and ActivityLog include organizationId, recipient/actor, event data and timestamps.

Relationships: lead may convert to student; student has many applications/documents/tasks/payments; application belongs to student/university; task can link to lead/student/application/visitor; visitor can convert to lead; fee agreement has installments; installment has partial payments; assets retain assignment history.

Seed deterministic fictional records: 1 demo organization, 8 staff, 24 leads, 12 students, 8 universities, 14 applications, 6 visa cases, 18 tasks, 8 visitors, 12 attendance sessions, 14 assets, 12 fee agreements, 18 payments, 10 expenses, 8 payroll rows, 5 WhatsApp templates, 10 automation logs, 15 notifications and 40 activity events. Never use real client/student personal details.
