import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { CommonModule } from "./common/common.module";
import { JwtAuthGuard, PermissionsGuard } from "./common/auth.utils";
import { JobsModule } from "./jobs/jobs.module";
import { AuthModule } from "./auth/auth.module";
import { OrgModule } from "./org/org.module";
import { CrmModule } from "./crm/crm.module";
import { AdmissionsModule } from "./admissions/admissions.module";
import { OpsModule } from "./ops/ops.module";
import { FinanceModule } from "./finance/finance.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { EmailModule } from "./notifications/email.module";
import { LmsModule } from "./lms/lms.module";
import { IeltsModule } from "./ielts/ielts.module";
import { StudentPortalModule } from "./student-portal/student-portal.module";
import { InsightsModule } from "./insights/insights.module";
import { IntegrationsModule } from "./integrations/integrations.module";
import { BootstrapModule } from "./bootstrap/bootstrap.module";
import { StorageModule } from "./storage/storage.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JwtModule.register({ global: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    CommonModule,
    StorageModule,
    JobsModule,
    AuthModule,
    OrgModule,
    CrmModule,
    AdmissionsModule,
    OpsModule,
    FinanceModule,
    NotificationsModule,
    EmailModule,
    LmsModule,
    IeltsModule,
    StudentPortalModule,
    InsightsModule,
    IntegrationsModule,
    BootstrapModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
  ],
})
export class AppModule {}
