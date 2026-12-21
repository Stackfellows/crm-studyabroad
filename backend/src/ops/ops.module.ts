import {
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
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

@ApiTags("operations")
@Controller("api/v1")
export class OpsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // Tasks
  @Get("tasks")
  listTasks(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.task.findMany({
      where: branchWhere(user, branchId),
      include: { comments: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  @Post("tasks")
  async createTask(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createTaskSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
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
  async updateTask(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(moveTaskSchema, body);
    const existing = await this.prisma.task.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Task not found");

    const patch: {
      status?: string;
      loggedMinutes?: number;
      timerRunningSince?: string | null;
    } = {};

    if (data.status) patch.status = data.status;
    if (data.loggedMinutesAdd) {
      patch.loggedMinutes = existing.loggedMinutes + data.loggedMinutesAdd;
    }
    if (data.toggleTimer) {
      if (existing.timerRunningSince) {
        const elapsed = Math.max(
          1,
          Math.round((Date.now() - new Date(existing.timerRunningSince).getTime()) / 60000),
        );
        patch.timerRunningSince = null;
        patch.loggedMinutes = (patch.loggedMinutes ?? existing.loggedMinutes) + elapsed;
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
  listAttendance(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.attendanceSession.findMany({
      where: branchWhere(user, branchId),
      orderBy: [{ date: "desc" }, { staffId: "asc" }],
    });
  }

  @Post("attendance/check-in")
  async checkIn(@CurrentUser() user: AuthUser, @Body() body: { staffId?: string }) {
    const targetStaffId = body?.staffId || user.staffId;
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const target = await this.prisma.staffMember.findFirst({
      where: { id: targetStaffId, organizationId: user.organizationId },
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
            organizationId: user.organizationId,
            branchId: target.branchId,
            staffId: targetStaffId,
            date: today,
            status: "Checked In",
            checkInAt: nowTime,
          },
        });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Checked in",
      entityType: "Attendance",
      entityLabel: target.fullName,
      detail: `${today} at ${session.checkInAt}`,
    });
    return session;
  }

  @Post("attendance/check-out")
  async checkOut(@CurrentUser() user: AuthUser, @Body() body: { staffId?: string }) {
    const targetStaffId = body?.staffId || user.staffId;
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const existing = await this.prisma.attendanceSession.findUnique({
      where: { staffId_date: { staffId: targetStaffId, date: today } },
    });
    if (!existing) throw new NotFoundException("No check-in session found for today");

    const session = await this.prisma.attendanceSession.update({
      where: { id: existing.id },
      data: { status: "Checked Out", checkOutAt: nowTime },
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
  async requestCorrection(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(correctionSchema, body);
    const existing = await this.prisma.attendanceSession.findFirst({
      where: { id, ...branchWhere(user) },
    });
    if (!existing) throw new NotFoundException("Attendance session not found");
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
}

@Module({
  controllers: [OpsController],
})
export class OpsModule {}
