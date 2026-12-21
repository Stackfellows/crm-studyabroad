import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { hasAnyPermission } from "../common/roles";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import {
  AuthUser,
  CurrentUser,
  RequirePermissions,
  branchWhere,
  parseBody,
  resolveWriteBranch,
} from "../common/auth.utils";

const createLeaveSchema = z.object({
  leaveType: z.enum(["Annual", "Sick", "Casual", "Emergency"]),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  reason: z.string().min(2),
});

const reviewLeaveSchema = z.object({
  status: z.enum(["Approved", "Rejected"]),
  reviewNote: z.string().default(""),
});

const createEmpDocSchema = z.object({
  title: z.string().min(2),
  docType: z.enum(["Contract", "ID / Passport", "Qualification", "Offer Letter", "Other"]),
  fileName: z.string().min(1),
});

const exitChecklistSchema = z.object({
  cleared: z.boolean(),
  notes: z.string().default(""),
});

const trustDeviceSchema = z.object({
  isTrusted: z.boolean(),
});

const createTaskSchema = z.object({
  title: z.string().min(2),
  description: z.string().default(""),
  type: z.enum(["Follow-up", "Document", "Application", "Visa", "Finance", "Operations"]),
  priority: z.enum(["Low", "Medium", "High", "Urgent"]),
  assigneeId: z.string().min(1),
  dueAt: z.string().min(4),
  relatedEntityType: z.enum(["Lead", "Student", "Application", "Visitor", "VisaCase"]).optional(),
  relatedEntityId: z.string().optional(),
  branchId: z.string().optional(),
});

const moveTaskSchema = z.object({
  status: z.enum(["To Do", "In Progress", "Blocked", "Done"]).optional(),
  loggedMinutesAdd: z.number().int().min(1).optional(),
  toggleTimer: z.boolean().optional(),
});

const taskCommentSchema = z.object({ body: z.string().trim().min(1) });

const createVisitorSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(4),
  purpose: z.string().min(2),
  personToMeetId: z.string().min(1),
  appointmentTime: z.string().optional(),
  branchId: z.string().optional(),
});

const updateVisitorSchema = z.object({
  status: z.enum(["Waiting", "Meeting", "Completed", "Cancelled"]),
});

const correctionSchema = z.object({ note: z.string().trim().min(1) });
const issueEqSchema = z.object({ staffId: z.string().min(1), note: z.string().optional() });
const returnEqSchema = z.object({
  condition: z.enum(["Good", "Fair", "Needs Repair"]),
  note: z.string().optional(),
});

const STAFF_ATTENDANCE_PERMS = [
  "attendance",
  "operations",
  "tasks",
  "crm",
  "admissions",
  "finance",
  "reception",
] as const;
const TASK_PERMS = ["tasks", "operations", "crm", "admissions"] as const;

@ApiTags("operations")
@Controller("api/v1")
export class OpsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // Tasks
  @Get("tasks")
  @RequirePermissions(...TASK_PERMS)
  listTasks(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.task.findMany({
      where: branchWhere(user, branchId),
      include: { comments: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("tasks")
  @RequirePermissions(...TASK_PERMS)
  async createTask(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createTaskSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const assignee = await this.prisma.staffMember.findFirst({
      where: { id: data.assigneeId, organizationId: user.organizationId, isActive: true },
      select: { id: true, branchId: true },
    });
    if (!assignee || assignee.branchId !== branchId) {
      throw new BadRequestException("Task assignee must be an active staff member in the target branch");
    }
    const task = await this.prisma.task.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        title: data.title,
        description: data.description ?? "",
        type: data.type,
        status: "To Do",
        priority: data.priority,
        assigneeId: data.assigneeId,
        createdById: user.staffId,
        dueAt: data.dueAt,
        relatedEntityType: data.relatedEntityType,
        relatedEntityId: data.relatedEntityId,
      },
      include: { comments: true },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created task",
      entityType: "Task",
      entityLabel: task.title,
      detail: `${task.type} · ${task.priority}`,
    });
    return task;
  }

  @Patch("tasks/:id")
  @RequirePermissions(...TASK_PERMS)
  async updateTask(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(moveTaskSchema, body);
    const existing = await this.prisma.task.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Task not found");

    const isTaskManager = hasAnyPermission(
      user.roleId,
      ["operations", "super_admin", "hr_ops"],
      user.customPermissions ?? [],
    );
    if (!isTaskManager && existing.assigneeId !== user.staffId && existing.createdById !== user.staffId) {
      throw new ForbiddenException("Only the assignee, creator, or operations manager can modify this task");
    }

    const patch: {
      status?: string;
      loggedMinutes?: number;
      timerRunningSince?: string | null;
    } = {};

    if (data.status) patch.status = data.status;
    if (data.loggedMinutesAdd) {
      patch.loggedMinutes = existing.loggedMinutes + data.loggedMinutesAdd;
      await this.prisma.taskTimeEntry.create({
        data: {
          organizationId: user.organizationId,
          branchId: existing.branchId,
          taskId: existing.id,
          staffId: user.staffId,
          minutes: data.loggedMinutesAdd,
          note: "Manual time entry",
          status: isTaskManager ? "Approved" : "Pending",
          ...(isTaskManager ? { approvedById: user.staffId } : {}),
        },
      });
    }
    if (data.toggleTimer) {
      if (existing.timerRunningSince) {
        const elapsed = Math.max(
          1,
          Math.round((Date.now() - new Date(existing.timerRunningSince).getTime()) / 60000),
        );
        patch.timerRunningSince = null;
        patch.loggedMinutes = (patch.loggedMinutes ?? existing.loggedMinutes) + elapsed;
        await this.prisma.taskTimeEntry.create({
          data: {
            organizationId: user.organizationId,
            branchId: existing.branchId,
            taskId: existing.id,
            staffId: user.staffId,
            minutes: elapsed,
            note: "Task timer session",
            status: isTaskManager ? "Approved" : "Pending",
            ...(isTaskManager ? { approvedById: user.staffId } : {}),
          },
        });
      } else {
        patch.timerRunningSince = new Date().toISOString();
      }
    }

    const updated = await this.prisma.task.update({
      where: { id },
      data: patch,
      include: { comments: { orderBy: { createdAt: "asc" } } },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: data.status ? "Moved task status" : "Updated task timer/time",
      entityType: "Task",
      entityLabel: updated.title,
      detail: data.status ? `Status → ${data.status}` : `Logged ${updated.loggedMinutes} min`,
    });
    return updated;
  }

  @Post("tasks/:id/comments")
  @RequirePermissions(...TASK_PERMS)
  async addTaskComment(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(taskCommentSchema, body);
    const existing = await this.prisma.task.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Task not found");
    return this.prisma.taskComment.create({
      data: { taskId: id, authorId: user.staffId, body: data.body },
    });
  }

  // Reception / Visitors
  @Get("reception/visitors")
  @RequirePermissions("reception", "crm", "operations")
  listVisitors(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.visitor.findMany({
      where: branchWhere(user, branchId),
      orderBy: { arrivedAt: "desc" },
    });
  }

  @Post("reception/visitors")
  @RequirePermissions("reception", "operations")
  async registerVisitor(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createVisitorSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const visitor = await this.prisma.visitor.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        fullName: data.fullName,
        phone: data.phone,
        purpose: data.purpose,
        personToMeetId: data.personToMeetId,
        appointmentTime: data.appointmentTime,
        status: "Waiting",
      },
    });
    const host = await this.prisma.staffMember.findUnique({ where: { id: data.personToMeetId } });
    await this.audit.notify({
      organizationId: user.organizationId,
      category: "Visitor",
      title: `Visitor arrived: ${visitor.fullName}`,
      message: `Waiting at reception to meet ${host?.fullName ?? "Staff"} (${visitor.purpose}).`,
      link: "/reception",
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Registered walk-in visitor",
      entityType: "Visitor",
      entityLabel: visitor.fullName,
      detail: visitor.purpose,
    });
    return visitor;
  }

  @Patch("reception/visitors/:id")
  @RequirePermissions("reception", "operations")
  async updateVisitor(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(updateVisitorSchema, body);
    const existing = await this.prisma.visitor.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Visitor not found");
    return this.prisma.visitor.update({
      where: { id },
      data: {
        status: data.status,
        ...(data.status === "Completed" || data.status === "Cancelled"
          ? { departedAt: new Date() }
          : {}),
      },
    });
  }

  @Post("reception/visitors/:id/convert")
  @RequirePermissions("reception", "crm", "operations")
  async convertVisitor(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const vis = await this.prisma.visitor.findFirst({ where: { id, ...branchWhere(user) } });
    if (!vis) throw new NotFoundException("Visitor not found");
    if (vis.convertedLeadId) {
      const lead = await this.prisma.lead.findUnique({
        where: { id: vis.convertedLeadId },
        include: { notes: true },
      });
      return { ok: true, leadId: vis.convertedLeadId, lead };
    }

    const followUp = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const emailSlug = vis.fullName.toLowerCase().replace(/[^a-z]+/g, ".") || "visitor";

    const result = await this.prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          organizationId: user.organizationId,
          branchId: vis.branchId,
          fullName: vis.fullName,
          phone: vis.phone,
          email: `${emailSlug}@walkin.edupath.local`,
          source: "Walk-in",
          destinationCountry: "United Kingdom",
          studyLevel: "Postgraduate",
          intake: "Sep 2027",
          status: "New",
          priority: "High",
          assignedToId: vis.personToMeetId,
          followUpAt: followUp,
          notes: {
            create: [{ authorId: user.staffId, content: `Converted from Reception visitor: ${vis.purpose}` }],
          },
        },
        include: { notes: true },
      });
      await tx.visitor.update({ where: { id: vis.id }, data: { convertedLeadId: lead.id } });
      return lead;
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Converted visitor to lead",
      entityType: "Lead",
      entityLabel: result.fullName,
      detail: `Walk-in visitor ${vis.id} → ${result.id}`,
    });
    return { ok: true, leadId: result.id, lead: result };
  }

  // Attendance
  @Get("attendance")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  listAttendance(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.attendanceSession.findMany({
      where: branchWhere(user, branchId),
      orderBy: [{ date: "desc" }, { staffId: "asc" }],
    });
  }

  private async performCheckIn(actor: AuthUser, targetStaffId: string) {
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const target = await this.prisma.staffMember.findFirst({
      where: { id: targetStaffId, organizationId: actor.organizationId, isActive: true },
    });
    if (!target) throw new NotFoundException("Staff member not found");

    const existing = await this.prisma.attendanceSession.findUnique({
      where: { staffId_date: { staffId: targetStaffId, date: today } },
    });
    const session = existing
      ? await this.prisma.attendanceSession.update({
          where: { id: existing.id },
          data: { status: "Checked In", checkInAt: existing.checkInAt ?? nowTime },
        })
      : await this.prisma.attendanceSession.create({
          data: {
            organizationId: actor.organizationId,
            branchId: target.branchId,
            staffId: targetStaffId,
            date: today,
            status: "Checked In",
            checkInAt: nowTime,
          },
        });
    await this.audit.log({
      organizationId: actor.organizationId,
      actorId: actor.staffId,
      action: "Checked in",
      entityType: "Attendance",
      entityLabel: target.fullName,
      detail: `${today} at ${session.checkInAt}`,
    });
    return session;
  }

  @Post("attendance/check-in")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  checkIn(@CurrentUser() user: AuthUser) {
    return this.performCheckIn(user, user.staffId);
  }

  @Post("attendance/manual")
  @RequirePermissions("operations", "hr_ops", "super_admin")
  manualCheckIn(@CurrentUser() user: AuthUser, @Body() body: { staffId?: string }) {
    if (!body?.staffId) throw new BadRequestException("staffId is required");
    return this.performCheckIn(user, body.staffId);
  }

  @Post("attendance/check-out")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  async checkOut(@CurrentUser() user: AuthUser) {
    const targetStaffId = user.staffId;
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const existing = await this.prisma.attendanceSession.findUnique({
      where: { staffId_date: { staffId: targetStaffId, date: today } },
    });
    if (!existing) throw new NotFoundException("No check-in session found for today");

    const session = await this.prisma.attendanceSession.update({
      where: { id: existing.id },
      data: {
        status: "Checked Out",
        checkOutAt: nowTime,
        ...(existing.checkInAt
          ? (() => {
              const [inH, inM] = existing.checkInAt.split(":").map(Number);
              const [outH, outM] = nowTime.split(":").map(Number);
              const totalMins = Math.max(0, outH * 60 + outM - (inH * 60 + inM) - 60);
              const earlyMins = Math.max(0, 18 * 60 - (outH * 60 + outM));
              return { workedHours: Number((totalMins / 60).toFixed(2)), earlyLeaveMinutes: earlyMins };
            })()
          : {}),
      },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Checked out",
      entityType: "Attendance",
      entityLabel: targetStaffId,
      detail: `${today} at ${nowTime}`,
    });
    return session;
  }

  @Post("attendance/:id/correction")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  async requestCorrection(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(correctionSchema, body);
    const existing = await this.prisma.attendanceSession.findFirst({
      where: { id, ...branchWhere(user) },
    });
    if (!existing) throw new NotFoundException("Attendance session not found");
    if (existing.staffId !== user.staffId && !hasAnyPermission(user.roleId, ["operations", "hr_ops", "super_admin"], user.customPermissions ?? [])) {
      throw new ForbiddenException("You can only request corrections for your own attendance");
    }
    const updated = await this.prisma.attendanceSession.update({
      where: { id },
      data: { correctionRequest: data.note },
    });
    await this.audit.notify({
      organizationId: user.organizationId,
      category: "HR",
      title: "Attendance correction requested",
      message: `Session ${existing.date} (${existing.staffId}): ${data.note}`,
      link: "/attendance",
    });
    return updated;
  }

  // Equipment
  @Get("equipment")
  @RequirePermissions("operations", "hr_ops")
  listEquipment(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.equipmentAsset.findMany({
      where: branchWhere(user, branchId),
      include: { history: { orderBy: { timestamp: "desc" } } },
      orderBy: { name: "asc" },
    });
  }

  @Post("equipment/:id/issue")
  @RequirePermissions("operations")
  async issueEquipment(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(issueEqSchema, body);
    const asset = await this.prisma.equipmentAsset.findFirst({ where: { id, ...branchWhere(user) } });
    if (!asset) throw new NotFoundException("Equipment asset not found");

    const updated = await this.prisma.equipmentAsset.update({
      where: { id },
      data: {
        assignedToId: data.staffId,
        history: {
          create: [{ staffId: data.staffId, action: "Issued", note: data.note || "Issued to staff." }],
        },
      },
      include: { history: { orderBy: { timestamp: "desc" } } },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Issued equipment",
      entityType: "Equipment",
      entityLabel: updated.name,
      detail: `Assigned to ${data.staffId}`,
    });
    return updated;
  }

  @Post("equipment/:id/return")
  @RequirePermissions("operations")
  async returnEquipment(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(returnEqSchema, body);
    const asset = await this.prisma.equipmentAsset.findFirst({ where: { id, ...branchWhere(user) } });
    if (!asset) throw new NotFoundException("Equipment asset not found");
    const prevStaff = asset.assignedToId ?? user.staffId;

    const updated = await this.prisma.equipmentAsset.update({
      where: { id },
      data: {
        assignedToId: null,
        condition: data.condition,
        ...(data.condition === "Needs Repair" ? { repairNotes: data.note || "Marked for repair" } : {}),
        history: {
          create: [
            {
              staffId: prevStaff,
              action: "Returned",
              note: data.note || `Returned (${data.condition}).`,
            },
          ],
        },
      },
      include: { history: { orderBy: { timestamp: "desc" } } },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Returned equipment",
      entityType: "Equipment",
      entityLabel: updated.name,
      detail: `Condition: ${data.condition}`,
    });
    return updated;
  }

  // Leave Requests & Approvals
  @Get("leave-requests")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  listLeaveRequests(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.leaveRequest.findMany({
      where: branchWhere(user, branchId),
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("leave-requests")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  async createLeaveRequest(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createLeaveSchema, body);
    if (data.endDate < data.startDate) {
      throw new BadRequestException("End date cannot be before start date");
    }
    const overlapping = await this.prisma.leaveRequest.findFirst({
      where: {
        organizationId: user.organizationId,
        staffId: user.staffId,
        status: { in: ["Pending", "Approved"] },
        startDate: { lte: data.endDate },
        endDate: { gte: data.startDate },
      },
    });
    if (overlapping) {
      throw new ConflictException("You already have an overlapping leave request for these dates");
    }

    const created = await this.prisma.leaveRequest.create({
      data: {
        organizationId: user.organizationId,
        branchId: user.branchId,
        staffId: user.staffId,
        leaveType: data.leaveType,
        startDate: data.startDate,
        endDate: data.endDate,
        reason: data.reason,
      },
    });
    await this.audit.notify({
      organizationId: user.organizationId,
      category: "HR",
      title: `Leave request: ${user.fullName}`,
      message: `${data.leaveType} leave (${data.startDate} to ${data.endDate})`,
      link: "/attendance",
    });
    return created;
  }

  @Patch("leave-requests/:id")
  @RequirePermissions("operations", "hr_ops", "super_admin")
  async reviewLeaveRequest(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: unknown,
  ) {
    const data = parseBody(reviewLeaveSchema, body);
    const existing = await this.prisma.leaveRequest.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Leave request not found");
    if (existing.staffId === user.staffId) {
      throw new ForbiddenException("You cannot approve or reject your own leave request");
    }

    const updated = await this.prisma.leaveRequest.update({
      where: { id },
      data: { status: data.status, reviewedById: user.staffId, reviewNote: data.reviewNote ?? "" },
    });
    const today = new Date().toISOString().slice(0, 10);
    if (data.status === "Approved" && existing.startDate <= today && existing.endDate >= today) {
      await this.prisma.staffMember.update({
        where: { id: existing.staffId },
        data: { availability: "On Leave" },
      });
    }
    return updated;
  }

  @Delete("leave-requests/:id")
  @RequirePermissions(...STAFF_ATTENDANCE_PERMS)
  async cancelLeaveRequest(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const existing = await this.prisma.leaveRequest.findFirst({
      where: { id, organizationId: user.organizationId, staffId: user.staffId },
    });
    if (!existing) throw new NotFoundException("Leave request not found");
    if (existing.status !== "Pending") {
      throw new BadRequestException("Only pending leave requests can be cancelled");
    }
    await this.prisma.leaveRequest.delete({ where: { id } });
    return { ok: true };
  }

  // Task Time Entry Approvals
  @Get("task-time-entries")
  @RequirePermissions(...TASK_PERMS)
  listTaskTimeEntries(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.taskTimeEntry.findMany({
      where: branchWhere(user, branchId),
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  @Patch("task-time-entries/:id")
  @RequirePermissions("operations", "hr_ops", "super_admin")
  async reviewTaskTimeEntry(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: { status?: "Approved" | "Rejected" },
  ) {
    const status = body?.status;
    if (status !== "Approved" && status !== "Rejected") {
      throw new BadRequestException("Status must be Approved or Rejected");
    }
    const existing = await this.prisma.taskTimeEntry.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Time entry not found");
    return this.prisma.taskTimeEntry.update({
      where: { id },
      data: { status, approvedById: user.staffId },
    });
  }

  // Employee Documents & Exit Checklist
  @Get("staff/:id/documents")
  @RequirePermissions("operations", "hr_ops", "super_admin")
  listEmployeeDocs(@CurrentUser() user: AuthUser, @Param("id") staffId: string) {
    return this.prisma.employeeDocument.findMany({
      where: { organizationId: user.organizationId, staffId },
      orderBy: { uploadedAt: "desc" },
    });
  }

  @Post("staff/:id/documents")
  @RequirePermissions("operations", "hr_ops", "super_admin")
  addEmployeeDoc(@CurrentUser() user: AuthUser, @Param("id") staffId: string, @Body() body: unknown) {
    const data = parseBody(createEmpDocSchema, body);
    return this.prisma.employeeDocument.create({
      data: {
        organizationId: user.organizationId,
        staffId,
        title: data.title,
        docType: data.docType,
        fileName: data.fileName,
      },
    });
  }

  @Post("staff/:id/exit-checklist")
  @RequirePermissions("operations", "hr_ops", "super_admin")
  async updateExitChecklist(@CurrentUser() user: AuthUser, @Param("id") staffId: string, @Body() body: unknown) {
    const data = parseBody(exitChecklistSchema, body);
    const staff = await this.prisma.staffMember.findFirst({
      where: { id: staffId, organizationId: user.organizationId },
    });
    if (!staff) throw new NotFoundException("Staff member not found");

    const updated = await this.prisma.staffMember.update({
      where: { id: staffId },
      data: { exitChecklistCleared: data.cleared, exitChecklistNotes: data.notes ?? "" },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Updated exit equipment checklist",
      entityType: "HR",
      entityLabel: staff.fullName,
      detail: data.cleared ? "Cleared" : "Pending return",
    });
    return { ok: true, exitChecklistCleared: updated.exitChecklistCleared, exitChecklistNotes: updated.exitChecklistNotes };
  }

  // Device Login History
  @Get("devices")
  @RequirePermissions("operations", "super_admin")
  listDevices(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.deviceLoginLog.findMany({
      where: branchWhere(user, branchId),
      orderBy: { loggedInAt: "desc" },
      take: 100,
    });
  }

  @Patch("devices/:id/trust")
  @RequirePermissions("operations", "super_admin")
  async toggleDeviceTrust(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(trustDeviceSchema, body);
    const existing = await this.prisma.deviceLoginLog.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Device log not found");
    return this.prisma.deviceLoginLog.update({ where: { id }, data: { isTrusted: data.isTrusted } });
  }
}

@Module({
  controllers: [OpsController],
})
export class OpsModule {}
