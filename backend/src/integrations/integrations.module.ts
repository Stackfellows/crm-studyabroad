import { Body, Controller, Headers, Module, Post, UnauthorizedException } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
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
});

@ApiTags("integrations")
@Controller("api/v1")
export class IntegrationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobs: JobsService,
  ) {}

  private async ingestInboundLead(body: unknown, defaultSource: "Website" | "Google Form") {
    const data = parseBody(publicLeadSchema, body);
    const org = await this.prisma.organization.findFirst();
    if (!org) throw new Error("Organization not initialized");

    const branch = data.branchCode
      ? await this.prisma.branch.findFirst({ where: { organizationId: org.id, code: data.branchCode.toUpperCase() } })
      : null;
    const targetBranch = branch ?? (await this.prisma.branch.findFirst({ where: { organizationId: org.id } }));
    if (!targetBranch) throw new Error("Branch not initialized");

    const followUpAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const lead = await this.prisma.lead.create({
      data: {
        organizationId: org.id,
        branchId: targetBranch.id,
        fullName: data.fullName,
        phone: data.phone,
        email: data.email.toLowerCase(),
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
  @Post("public/leads")
  websiteLead(@Body() body: unknown) {
    return this.ingestInboundLead(body, "Website");
  }

  @Public()
  @Post("webhooks/google-forms")
  googleFormsWebhook(
    @Headers("x-webhook-secret") secret: string | undefined,
    @Body() body: unknown,
  ) {
    const expected = process.env.WEBHOOK_SECRET || "dev-webhook-secret-change-in-production";
    if (secret !== expected) {
      throw new UnauthorizedException("Invalid webhook secret");
    }
    return this.ingestInboundLead(body, "Google Form");
  }
}

@Module({
  controllers: [IntegrationsController],
})
export class IntegrationsModule {}
