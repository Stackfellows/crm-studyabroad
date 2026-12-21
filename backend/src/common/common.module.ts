import { Global, Injectable, Module } from "@nestjs/common";
import { Subject } from "rxjs";
import { PrismaService } from "../prisma/prisma.module";

@Injectable()
export class AuditService {
  readonly notificationEvents$ = new Subject<{
    organizationId: string;
    audience: string;
    targetStudentId?: string | null;
    notification: unknown;
  }>();

  constructor(private readonly prisma: PrismaService) {}

  async log(input: {
    organizationId: string;
    actorId: string;
    action: string;
    entityType: string;
    entityLabel: string;
    detail: string;
  }) {
    return this.prisma.activityEvent.create({ data: input });
  }

  async notify(input: {
    organizationId: string;
    audience?: "staff" | "student";
    targetStudentId?: string;
    category: string;
    title: string;
    message: string;
    link?: string;
  }) {
    const audience = input.audience ?? "staff";
    const noti = await this.prisma.appNotification.create({
      data: {
        organizationId: input.organizationId,
        audience,
        targetStudentId: input.targetStudentId ?? null,
        category: input.category,
        title: input.title,
        message: input.message,
        link: input.link,
      },
    });
    this.notificationEvents$.next({
      organizationId: input.organizationId,
      audience,
      targetStudentId: input.targetStudentId ?? null,
      notification: noti,
    });
    return noti;
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class CommonModule {}
