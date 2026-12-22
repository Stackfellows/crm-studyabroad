import { Global, Injectable, Logger, Module, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import PgBoss from "pg-boss";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { evaluateObjectiveAttempt } from "../ielts/ielts.scoring";

export const JOB_QUEUES = {
  EMAIL_SEND: "email.send",
  REMINDER_FOLLOWUP: "reminder.followup",
  FINANCE_OVERDUE_SWEEP: "finance.overdue-sweep",
  LEAD_INBOUND: "lead.inbound",
  REPORT_EXPORT: "report.export",
  IELTS_AUTO_SUBMIT: "ielts.auto-submit",
} as const;

@Injectable()
export class JobsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobsService.name);
  private boss: PgBoss | null = null;
  private ready = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async onModuleInit() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) return;

    try {
      this.boss = new PgBoss({ connectionString, max: 3 });
      this.boss.on("error", (err) => this.logger.error(`pg-boss error: ${err.message}`));
      await this.boss.start();
      this.ready = true;

      for (const queue of Object.values(JOB_QUEUES)) {
        await this.boss.createQueue(queue);
      }

      if (process.env.RUN_WORKERS_IN_API !== "false") {
        await this.registerWorkers();
      }
      this.logger.log("pg-boss Postgres worker queue started (no Redis)");
    } catch (err) {
      this.logger.warn(`pg-boss unavailable, running without background queue: ${(err as Error).message}`);
    }
  }

  async onModuleDestroy() {
    if (this.boss && this.ready) {
      await this.boss.stop();
    }
  }

  async registerWorkers() {
    if (!this.boss || !this.ready) return;

    await this.boss.work(JOB_QUEUES.EMAIL_SEND, async (jobs) => {
      for (const job of jobs) {
        const data = job.data as { to: string; subject: string };
        this.logger.log(`[email.send] (simulated SMTP) to=${data.to} subject="${data.subject}"`);
      }
    });

    await this.boss.work(JOB_QUEUES.REMINDER_FOLLOWUP, async (jobs) => {
      for (const job of jobs) {
        const data = job.data as { organizationId: string; title: string; message: string; link?: string };
        await this.audit.notify({
          organizationId: data.organizationId,
          category: "Deadline",
          title: data.title,
          message: data.message,
          link: data.link,
        });
      }
    });

    await this.boss.work(JOB_QUEUES.FINANCE_OVERDUE_SWEEP, async () => {
      const result = await this.runOverdueSweep();
      this.logger.log(`[finance.overdue-sweep] marked ${result.updated} installment(s) Overdue`);
    });

    await this.boss.work(JOB_QUEUES.LEAD_INBOUND, async (jobs) => {
      for (const job of jobs) {
        const data = job.data as { organizationId: string; leadId: string; fullName: string; source: string };
        await this.audit.notify({
          organizationId: data.organizationId,
          category: "Lead",
          title: `Inbound Lead: ${data.fullName}`,
          message: `Captured via ${data.source} and processed by background worker.`,
          link: "/leads",
        });
      }
    });

    await this.boss.work(JOB_QUEUES.REPORT_EXPORT, async (jobs) => {
      for (const job of jobs) {
        const data = job.data as { organizationId: string; actorId: string; report: string };
        await this.audit.log({
          organizationId: data.organizationId,
          actorId: data.actorId,
          action: "Generated async report",
          entityType: "Report",
          entityLabel: data.report,
          detail: `Processed by pg-boss worker.`,
        });
      }
    });

    await this.boss.work(JOB_QUEUES.IELTS_AUTO_SUBMIT, async (jobs) => {
      for (const job of jobs) {
        const data = job.data as { attemptId: string };
        const attempt = await this.prisma.ieltsAttempt.findUnique({
          where: { id: data.attemptId },
          include: {
            test: { include: { sections: { include: { questions: true } } } },
          },
        });
        if (!attempt || attempt.status !== "In Progress") continue;
        const answers = (attempt.answers && typeof attempt.answers === "object"
          ? attempt.answers
          : {}) as Record<string, string>;
        const evalRes = evaluateObjectiveAttempt(attempt.test.sections, attempt.test.moduleType, answers);
        await this.prisma.ieltsAttempt.update({
          where: { id: attempt.id },
          data: {
            rawScores: evalRes.rawScores,
            listeningBand: evalRes.listeningBand,
            readingBand: evalRes.readingBand,
            overallBand: evalRes.overallBand,
            status: evalRes.status,
            submittedAt: new Date(),
            ...(evalRes.status === "Graded" ? { gradedAt: new Date() } : {}),
          },
        });
        await this.audit.log({
          organizationId: attempt.organizationId,
          actorId: attempt.takenByStaffId,
          action: "Auto-submitted expired IELTS mock test",
          entityType: "IELTS",
          entityLabel: attempt.test.title,
          detail: `Status: ${evalRes.status}`,
        });
      }
    });

    // Nightly at 01:00 UTC
    await this.boss.schedule(JOB_QUEUES.FINANCE_OVERDUE_SWEEP, "0 1 * * *", {});
  }

  async enqueue<T extends object>(queue: string, data: T, options?: { startAfter?: number | Date; retryLimit?: number }) {
    if (!this.boss || !this.ready) {
      this.logger.warn(`Queue not ready; skipping job on ${queue}`);
      return null;
    }
    return this.boss.send(queue, data, {
      retryLimit: options?.retryLimit ?? 3,
      retryDelay: 30,
      ...(options?.startAfter ? { startAfter: options.startAfter } : {}),
    });
  }

  async runOverdueSweep(): Promise<{ updated: number; today: string }> {
    const today = new Date().toISOString().slice(0, 10);
    const updated = await this.prisma.installment.updateMany({
      where: {
        dueDate: { lt: today },
        status: { in: ["Upcoming", "Due", "Partially Paid"] },
      },
      data: { status: "Overdue" },
    });
    return { updated: updated.count, today };
  }

  isHealthy(): boolean {
    return this.ready;
  }
}

@Global()
@Module({
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
