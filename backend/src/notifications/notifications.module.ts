import { Controller, Get, MessageEvent, Module, Param, Patch, Post, Sse } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Observable, filter, map } from "rxjs";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { AuthUser, CurrentUser, RequirePermissions } from "../common/auth.utils";

const STAFF_NOTIF_PERMS = ["notifications", "crm", "admissions", "operations", "finance", "tasks", "reception"] as const;

@ApiTags("notifications")
@Controller("api/v1/notifications")
export class NotificationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  @RequirePermissions(...STAFF_NOTIF_PERMS)
  list(@CurrentUser() user: AuthUser) {
    return this.prisma.appNotification.findMany({
      where: { organizationId: user.organizationId, audience: "staff" },
      orderBy: { createdAt: "desc" },
    });
  }

  @Patch(":id/read")
  @RequirePermissions(...STAFF_NOTIF_PERMS)
  markRead(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.prisma.appNotification.updateMany({
      where: { id, organizationId: user.organizationId, audience: "staff" },
      data: { read: true },
    });
  }

  @Post("read-all")
  @RequirePermissions(...STAFF_NOTIF_PERMS)
  markAllRead(@CurrentUser() user: AuthUser) {
    return this.prisma.appNotification.updateMany({
      where: { organizationId: user.organizationId, audience: "staff", read: false },
      data: { read: true },
    });
  }

  @Sse("stream")
  @RequirePermissions(...STAFF_NOTIF_PERMS, "student_portal")
  stream(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    const isStudent = user.userType === "student" || user.roleId === "student";
    return this.audit.notificationEvents$.pipe(
      filter((e) => {
        if (e.organizationId !== user.organizationId) return false;
        if (isStudent) {
          return e.audience === "student" && e.targetStudentId === (user.studentId ?? user.staffId);
        }
        return e.audience === "staff";
      }),
      map((e) => ({ data: e.notification as object })),
    );
  }
}

@Module({
  controllers: [NotificationsController],
})
export class NotificationsModule {}
