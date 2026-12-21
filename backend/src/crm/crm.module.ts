import * as crypto from "node:crypto";
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { EmailService } from "../notifications/email.module";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { canAccessAllBranches } from "../common/roles";
import {
  AuthUser,
  CurrentUser,
  RequirePermissions,
  branchWhere,
  parseBody,
  resolveWriteBranch,
} from "../common/auth.utils";

const createLeadSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(5),
  email: z.string().email(),
  source: z.enum(["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"]),
  referrerName: z.string().optional(),
  referralCode: z.string().optional(),
  destinationCountry: z.string().min(2),
  studyLevel: z.enum(["Undergraduate", "Postgraduate", "Foundation", "Diploma"]),
  intake: z.string().min(2),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]),
  assignedToId: z.string().min(1),
  followUpAt: z.string().min(4),
  branchId: z.string().optional(),
});

const updateLeadSchema = z.object({
  status: z.enum(["New", "Contacted", "Qualified", "Consultation Booked", "Documents Pending", "Converted", "Lost"]).optional(),
  assignedToId: z.string().min(1).optional(),
  followUpAt: z.string().optional(),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]).optional(),
});

const addNoteSchema = z.object({ content: z.string().min(1) });
const bulkAssignSchema = z.object({
  leadIds: z.array(z.string().min(1)).min(1),
  assignedToId: z.string().min(1),
});
const importLeadsSchema = z.object({
  rows: z.array(
    z.object({
      fullName: z.string().min(2),
      phone: z.string().min(5),
      email: z.string().email(),
      source: z.enum(["Website", "Meta Ads", "Google Form", "Walk-in", "Referral"]).default("Website"),
      destinationCountry: z.string().min(2).default("United Kingdom"),
      studyLevel: z.enum(["Undergraduate", "Postgraduate", "Foundation", "Diploma"]).default("Postgraduate"),
      intake: z.string().min(2).default("Sep 2027"),
      priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
    }),
  ).min(1).max(200),
  assignedToId: z.string().optional(),
  branchId: z.string().optional(),
});
const docStatusSchema = z.object({
  status: z.enum(["Missing", "Pending Review", "Verified"]),
  rejectionReason: z.string().optional(),
});
const createReferralCodeSchema = z.object({
  code: z.string().min(3).max(24),
  ownerName: z.string().min(2),
  ownerStaffId: z.string().optional(),
});

const createUniSchema = z.object({
  name: z.string().min(2),
  country: z.string().min(2),
  city: z.string().min(2),
  programs: z.array(z.string().min(1)).min(1),
  intakeNotes: z.string().min(2),
  tuitionRange: z.string().min(2),
  partnerTier: z.enum(["Direct Partner", "Standard", "Featured Demo"]).default("Standard"),
});

@ApiTags("crm")
@Controller("api/v1")
export class CrmController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
  ) {}

  @Get("leads")
  @RequirePermissions("crm", "leads_create", "reception")
  listLeads(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.lead.findMany({
      where: branchWhere(user, branchId),
      include: { notes: { orderBy: { createdAt: "desc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  private async assertValidAssignee(user: AuthUser, staffId: string, branchId: string) {
    const assignee = await this.prisma.staffMember.findFirst({
      where: { id: staffId, organizationId: user.organizationId, isActive: true },
      select: { id: true, branchId: true, fullName: true },
    });
    if (!assignee) {
      throw new BadRequestException("Assigned staff member does not exist or is inactive");
    }
    if (!canAccessAllBranches(user.roleId) && assignee.branchId !== branchId) {
      throw new BadRequestException("Cannot assign lead to staff in another branch");
    }
    return assignee;
  }

  @Post("leads")
  @RequirePermissions("crm", "leads_create", "reception")
  async createLead(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createLeadSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const assignee = await this.assertValidAssignee(user, data.assignedToId, branchId);
    const normalizedPhone = data.phone.replace(/\s+/g, "");

    const existingLeads = await this.prisma.lead.findMany({
      where: { organizationId: user.organizationId },
      select: { id: true, fullName: true, phone: true, email: true },
    });
    const dup = existingLeads.find(
      (l) =>
        l.phone.replace(/\s+/g, "") === normalizedPhone ||
        l.email.toLowerCase() === data.email.toLowerCase(),
    );

    let resolvedReferrer = data.referrerName;
    if (data.referralCode?.trim()) {
      const refCode = await this.prisma.referralCode.findFirst({
        where: { organizationId: user.organizationId, code: data.referralCode.trim().toUpperCase(), isActive: true },
      });
      if (refCode) {
        resolvedReferrer = resolvedReferrer || refCode.ownerName;
        await this.prisma.referralCode.update({
          where: { id: refCode.id },
          data: { usesCount: { increment: 1 } },
        });
      }
    }

    const lead = await this.prisma.lead.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        fullName: data.fullName,
        phone: data.phone,
        email: data.email.toLowerCase(),
        source: data.source,
        referrerName: resolvedReferrer,
        referralCode: data.referralCode?.trim().toUpperCase() || null,
        destinationCountry: data.destinationCountry,
        studyLevel: data.studyLevel,
        intake: data.intake,
        status: "New",
        priority: data.priority,
        assignedToId: data.assignedToId,
        followUpAt: data.followUpAt,
        notes: {
          create: [{ authorId: user.staffId, content: `Lead created from ${data.source}.` }],
        },
      },
      include: { notes: { orderBy: { createdAt: "desc" } } },
    });

    await this.audit.notify({
      organizationId: user.organizationId,
      category: "Lead",
      title: `New Lead: ${lead.fullName}`,
      message: `Assigned to ${assignee.fullName} (${lead.source}).`,
      link: "/leads",
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created lead",
      entityType: "Lead",
      entityLabel: lead.fullName,
      detail: `Source: ${lead.source} · ${lead.destinationCountry}`,
    });

    return {
      ok: true,
      lead,
      leadId: lead.id,
      duplicateWarning: dup
        ? `Possible duplicate matches existing lead: ${dup.fullName} (${dup.phone})`
        : undefined,
    };
  }

  @Patch("leads/:id")
  @RequirePermissions("crm")
  async updateLead(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(updateLeadSchema, body);
    const existing = await this.prisma.lead.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Lead not found");
    if (data.assignedToId) {
      await this.assertValidAssignee(user, data.assignedToId, existing.branchId);
    }

    const updated = await this.prisma.lead.update({
      where: { id },
      data,
      include: { notes: { orderBy: { createdAt: "desc" } } },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: data.status ? "Updated lead status" : "Updated lead",
      entityType: "Lead",
      entityLabel: updated.fullName,
      detail: data.status ? `Status changed to ${data.status}` : JSON.stringify(data),
    });
    return updated;
  }

  @Post("leads/:id/notes")
  @RequirePermissions("crm")
  async addNote(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(addNoteSchema, body);
    const existing = await this.prisma.lead.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Lead not found");
    return this.prisma.leadNote.create({
      data: { leadId: id, authorId: user.staffId, content: data.content.trim() },
    });
  }

  @Post("leads/bulk-assign")
  @RequirePermissions("crm")
  async bulkAssignLeads(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(bulkAssignSchema, body);
    await this.assertValidAssignee(user, data.assignedToId, user.branchId);
    const res = await this.prisma.lead.updateMany({
      where: { id: { in: data.leadIds }, ...branchWhere(user) },
      data: { assignedToId: data.assignedToId },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Bulk assigned leads",
      entityType: "Lead",
      entityLabel: `${res.count} leads`,
      detail: `Assigned to ${data.assignedToId}`,
    });
    return { ok: true, updatedCount: res.count };
  }

  @Post("leads/import")
  @RequirePermissions("crm")
  async importLeads(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(importLeadsSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const existing = await this.prisma.lead.findMany({
      where: { organizationId: user.organizationId },
      select: { phone: true, email: true },
    });
    const seenPhones = new Set(existing.map((e) => e.phone.replace(/\s+/g, "")));
    const seenEmails = new Set(existing.map((e) => e.email.toLowerCase()));

    let created = 0;
    let skippedDuplicates = 0;
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    for (const row of data.rows) {
      const normPhone = row.phone.replace(/\s+/g, "");
      const normEmail = row.email.toLowerCase();
      if (seenPhones.has(normPhone) || seenEmails.has(normEmail)) {
        skippedDuplicates += 1;
        continue;
      }
      seenPhones.add(normPhone);
      seenEmails.add(normEmail);
      await this.prisma.lead.create({
        data: {
          organizationId: user.organizationId,
          branchId,
          fullName: row.fullName,
          phone: row.phone,
          email: normEmail,
          source: row.source ?? "Website",
          destinationCountry: row.destinationCountry ?? "United Kingdom",
          studyLevel: row.studyLevel ?? "Postgraduate",
          intake: row.intake ?? "Sep 2027",
          status: "New",
          priority: row.priority ?? "Medium",
          assignedToId: data.assignedToId || user.staffId,
          followUpAt: tomorrow,
          notes: { create: [{ authorId: user.staffId, content: "Imported via CSV." }] },
        },
      });
      created += 1;
    }

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Imported leads CSV",
      entityType: "Lead",
      entityLabel: `${created} created`,
      detail: `${skippedDuplicates} duplicate(s) skipped`,
    });
    return { ok: true, created, skippedDuplicates };
  }

  @Post("leads/:id/convert")
  @RequirePermissions("crm")
  async convertLead(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const lead = await this.prisma.lead.findFirst({ where: { id, ...branchWhere(user) } });
    if (!lead) throw new NotFoundException("Lead not found");
    if (lead.convertedStudentId) {
      const stu = await this.prisma.student.findUnique({
        where: { id: lead.convertedStudentId },
        include: { documents: true },
      });
      return { ok: true, studentId: lead.convertedStudentId, student: stu };
    }

    const year = new Date().getUTCFullYear();
    const today = new Date().toISOString().slice(0, 10);
    const branchOfficer =
      (await this.prisma.staffMember.findFirst({
        where: { organizationId: user.organizationId, branchId: lead.branchId, roleId: "admissions_officer", isActive: true },
        orderBy: { activeWorkload: "asc" },
      })) ??
      (await this.prisma.staffMember.findFirst({
        where: { organizationId: user.organizationId, branchId: lead.branchId, isActive: true },
      }));
    const branch = await this.prisma.branch.findUnique({ where: { id: lead.branchId } });
    const assignedOfficerId = branchOfficer?.id ?? branch?.adminId ?? user.staffId;
    const studentCode = `EDU-${year}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const result = await this.prisma.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          organizationId: user.organizationId,
          branchId: lead.branchId,
          leadId: lead.id,
          studentCode,
          fullName: lead.fullName,
          phone: lead.phone,
          email: lead.email,
          destinationCountry: lead.destinationCountry,
          studyLevel: lead.studyLevel,
          academicBackground: "Converted from CRM Lead · Pending academic review",
          counsellorId: lead.assignedToId,
          officerId: assignedOfficerId,
          status: "Active",
          documents: {
            create: [
              { name: "Passport Copy", required: true, status: "Missing", updatedAt: today },
              { name: "Academic Transcripts", required: true, status: "Missing", updatedAt: today },
              { name: "English Language Test (IELTS/PTE)", required: true, status: "Missing", updatedAt: today },
              { name: "Statement of Purpose (SOP)", required: true, status: "Missing", updatedAt: today },
            ],
          },
        },
        include: { documents: true },
      });

      await tx.lead.update({
        where: { id: lead.id },
        data: { status: "Converted", convertedStudentId: student.id },
      });

      return student;
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Converted lead to student",
      entityType: "Student",
      entityLabel: result.fullName,
      detail: `Created ${result.studentCode} from ${lead.id}`,
    });

    return { ok: true, studentId: result.id, student: result };
  }

  @Get("students")
  @RequirePermissions("students", "crm", "admissions", "finance")
  listStudents(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.student.findMany({
      where: branchWhere(user, branchId),
      include: { documents: true },
      orderBy: { createdAt: "desc" },
    });
  }

  @Patch("students/:id/documents/:docId")
  @RequirePermissions("students", "crm", "admissions")
  async updateDocument(
    @CurrentUser() user: AuthUser,
    @Param("id") studentId: string,
    @Param("docId") docId: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(docStatusSchema, body);
    const student = await this.prisma.student.findFirst({
      where: { id: studentId, ...branchWhere(user) },
      include: { documents: true },
    });
    if (!student) throw new NotFoundException("Student not found");
    const doc = student.documents.find((d) => d.id === docId);
    if (!doc) throw new NotFoundException("Document not found");

    const today = new Date().toISOString().slice(0, 10);
    await this.prisma.studentDocument.update({
      where: { id: docId },
      data: {
        status: data.status,
        reviewedById: user.staffId,
        rejectionReason: data.rejectionReason ?? null,
        updatedAt: today,
      },
    });
    await this.audit.notify({
      organizationId: user.organizationId,
      audience: "student",
      targetStudentId: studentId,
      category: "Document",
      title: `Document ${data.status}: ${doc.name}`,
      message: data.rejectionReason ? `Note: ${data.rejectionReason}` : `Your ${doc.name} is now ${data.status}.`,
      link: "/student-portal",
    });
    await this.email.sendEventEmail({
      organizationId: user.organizationId,
      eventType: "autoApplication",
      toEmail: student.email,
      subject: `Document ${data.status}: ${doc.name}`,
      html: `<p>Hi ${student.fullName}, your document <strong>${doc.name}</strong> is now <strong>${data.status}</strong>.${data.rejectionReason ? `<br/>Note: ${data.rejectionReason}` : ""}</p>`,
      category: "Document Review",
    });

    const refreshed = await this.prisma.student.findUnique({
      where: { id: studentId },
      include: { documents: true },
    });
    const missingNames = refreshed
      ? refreshed.documents.filter((d) => d.required && d.status !== "Verified").map((d) => d.name)
      : [];

    await this.prisma.application.updateMany({
      where: { studentId, organizationId: user.organizationId },
      data: { missingDocuments: missingNames },
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Verified student document",
      entityType: "Student",
      entityLabel: student.fullName,
      detail: `${doc.name} → ${data.status}`,
    });

    return { student: refreshed, missingDocuments: missingNames };
  }

  @Get("universities")
  @RequirePermissions("crm", "admissions", "students")
  listUniversities(@CurrentUser() user: AuthUser) {
    return this.prisma.university.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    });
  }

  @Post("universities")
  @RequirePermissions("admissions", "super_admin")
  async createUniversity(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createUniSchema, body);
    const uni = await this.prisma.university.create({
      data: { ...data, organizationId: user.organizationId },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Added university partner",
      entityType: "University",
      entityLabel: uni.name,
      detail: `${uni.city}, ${uni.country}`,
    });
    return uni;
  }

  @Get("referrals")
  @RequirePermissions("crm", "reports")
  listReferrals(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.lead.findMany({
      where: { ...branchWhere(user, branchId), source: "Referral" },
      orderBy: { createdAt: "desc" },
    });
  }

  @Get("referral-codes")
  @RequirePermissions("crm", "reports")
  listReferralCodes(@CurrentUser() user: AuthUser) {
    return this.prisma.referralCode.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("referral-codes")
  @RequirePermissions("crm")
  async createReferralCode(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createReferralCodeSchema, body);
    const code = data.code.trim().toUpperCase();
    const existing = await this.prisma.referralCode.findFirst({
      where: { organizationId: user.organizationId, code },
    });
    if (existing) throw new ConflictException("Referral code already exists");
    return this.prisma.referralCode.create({
      data: {
        organizationId: user.organizationId,
        code,
        ownerName: data.ownerName,
        ownerStaffId: data.ownerStaffId ?? null,
      },
    });
  }
}

@Module({
  controllers: [CrmController],
})
export class CrmModule {}
