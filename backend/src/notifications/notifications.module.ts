import { Controller, Get, MessageEvent, Module, Param, Patch, Post, Sse } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Observable, filter, map } from "rxjs";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { AuthUser, CurrentUser } from "../common/auth.utils";

@ApiTags("notifications")
@Controller("api/v1/notifications")
export class NotificationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.prisma.appNotification.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
    });
  }

  @Patch(":id/read")
  markRead(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.prisma.appNotification.updateMany({
      where: { id, organizationId: user.organizationId },
      data: { read: true },
    });
  }

  @Post("read-all")
  markAllRead(@CurrentUser() user: AuthUser) {
    return this.prisma.appNotification.updateMany({
      where: { organizationId: user.organizationId, read: false },
      data: { read: true },
    });
  }

  @Sse("stream")
  stream(@CurrentUser() user: AuthUser): Observable<MessageEvent> {
    return this.audit.notificationEvents$.pipe(
      filter((e) => e.organizationId === user.organizationId),
      map((e) => ({ data: e.notification as object })),
    );
  }
}

@Module({
  controllers: [NotificationsController],
})
export class NotificationsModule {}
