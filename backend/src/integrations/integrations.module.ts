import { Body, Controller, Headers, Module, Post, UnauthorizedException } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { JOB_QUEUES, JobsService } from "../jobs/jobs.module";
import { Public, parseBody } from "../common/auth.utils";

const publicLeadSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(5),
  email: z.string().email(),
  destinationCountry: z.string().min(2),
  studyLevel: z.enum(["Undergraduate", "Postgraduate", "Foundation", "Diploma"]).default("Postgraduate"),
  intake: z.string().default("Sep 2027"),
  source: z.enum(["Website", "Meta Ads", "Google Form"]).default("Website"),
  branchCode: z.string().optional(),
  website: z.string().optional(), // honeypot field
});

function verifyWebhookSecret(secret: string | undefined) {
  const expected = process.env.WEBHOOK_SECRET?.trim();
  if (!expected) {
    throw new UnauthorizedException("Webhook secret is not configured");
  }
  if (process.env.NODE_ENV === "production" && expected.includes("dev-webhook-secret")) {
    throw new UnauthorizedException("Invalid production webhook secret configuration");
  }
  if (secret !== expected) {
    throw new UnauthorizedException("Invalid webhook secret");
  }
}

@ApiTags("integrations")
@Controller("api/v1")
export class IntegrationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
  ) {}

  private async ingestInboundLead(body: unknown, defaultSource: "Website" | "Google Form") {
    const data = parseBody(publicLeadSchema, body);
    // Honeypot bot trap
    if (data.website && data.website.trim().length > 0) {
      return { ok: true, ignored: true };
    }

    const org = await this.prisma.organization.findFirst();
    if (!org) throw new Error("Organization not initialized");

    const branch = data.branchCode
      ? await this.prisma.branch.findFirst({ where: { organizationId: org.id, code: data.branchCode.toUpperCase() } })
      : null;
    const targetBranch = branch ?? (await this.prisma.branch.findFirst({ where: { organizationId: org.id } }));
    if (!targetBranch) throw new Error("Branch not initialized");

    const cleanEmail = data.email.toLowerCase().trim();
    const normPhone = data.phone.replace(/\s+/g, "");
    const existingLeads = await this.prisma.lead.findMany({
      where: { organizationId: org.id },
      select: { id: true, phone: true, email: true },
    });
    const dup = existingLeads.find(
      (l) => l.phone.replace(/\s+/g, "") === normPhone || l.email.toLowerCase() === cleanEmail,
    );
    if (dup) {
      await this.prisma.leadNote.create({
        data: {
          leadId: dup.id,
          authorId: targetBranch.adminId,
          content: `Duplicate inbound ${defaultSource} submission merged (${data.destinationCountry}, ${data.intake ?? "Sep 2027"}).`,
        },
      });
      return { ok: true, leadId: dup.id, mergedDuplicate: true };
    }

    const followUpAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const lead = await this.prisma.lead.create({
      data: {
        organizationId: org.id,
        branchId: targetBranch.id,
        fullName: data.fullName,
        phone: data.phone,
        email: cleanEmail,
        source: data.source ?? defaultSource,
        destinationCountry: data.destinationCountry,
        studyLevel: data.studyLevel ?? "Postgraduate",
        intake: data.intake ?? "Sep 2027",
        status: "New",
        priority: "High",
        assignedToId: targetBranch.adminId,
        followUpAt,
        notes: {
          create: [{ authorId: targetBranch.adminId, content: `Captured via inbound ${defaultSource} integration.` }],
        },
      },
    });

    await this.jobs.enqueue(JOB_QUEUES.LEAD_INBOUND, {
      organizationId: org.id,
      leadId: lead.id,
      fullName: lead.fullName,
      source: lead.source,
    });

    return { ok: true, leadId: lead.id };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("public/leads")
  websiteLead(
    @Headers("x-webhook-secret") secret: string | undefined,
    @Body() body: unknown,
  ) {
    verifyWebhookSecret(secret);
    return this.ingestInboundLead(body, "Website");
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post("webhooks/google-forms")
  googleFormsWebhook(
    @Headers("x-webhook-secret") secret: string | undefined,
    @Body() body: unknown,
  ) {
    verifyWebhookSecret(secret);
    return this.ingestInboundLead(body, "Google Form");
  }
}

@Module({
  controllers: [IntegrationsController],
})
export class IntegrationsModule {}
