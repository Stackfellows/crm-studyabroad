import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { JobsService } from "../jobs/jobs.module";
import {
  AuthUser,
  CurrentUser,
  RequirePermissions,
  branchWhere,
  parseBody,
  resolveWriteBranch,
} from "../common/auth.utils";

const recordPaymentSchema = z.object({
  agreementId: z.string().min(1),
  installmentId: z.string().min(1),
  amount: z.number().int().positive("Amount must be greater than 0"),
  method: z.enum(["Bank Transfer", "Card", "Cash", "Cheque"]),
});

const createExpenseSchema = z.object({
  title: z.string().min(2),
  category: z.enum(["Rent & Utilities", "Marketing", "Software", "Travel", "Office Supplies"]),
  amount: z.number().int().positive(),
  date: z.string().min(4),
  branchId: z.string().optional(),
});

@ApiTags("finance")
@Controller("api/v1")
export class FinanceController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly jobs: JobsService,
  ) {}

  @Get("finance/agreements")
  @RequirePermissions("finance", "reports")
  listAgreements(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.feeAgreement.findMany({
      where: branchWhere(user, branchId),
      include: { installments: { orderBy: { dueDate: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
  }

  @Get("finance/payments")
  @RequirePermissions("finance", "reports")
  listPayments(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.payment.findMany({
      where: branchWhere(user, branchId),
      orderBy: { paidAt: "desc" },
    });
  }

  @Post("finance/payments")
  @RequirePermissions("finance")
  async recordPayment(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(recordPaymentSchema, body);
    const agr = await this.prisma.feeAgreement.findFirst({
      where: { id: data.agreementId, ...branchWhere(user) },
      include: { installments: true },
    });
    if (!agr) throw new NotFoundException("Fee agreement not found");
    const inst = agr.installments.find((i) => i.id === data.installmentId);
    if (!inst) throw new NotFoundException("Installment not found");

    const remaining = inst.amount - inst.paidAmount;
    if (data.amount > remaining) {
      throw new BadRequestException(
        `Overpayment blocked: remaining balance is ${agr.currency} ${remaining}.`,
      );
    }

    const count = await this.prisma.payment.count({ where: { organizationId: user.organizationId } });
    const dayStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const reference = `RCPT-${dayStamp}-${String(10001 + count)}`;

    const payment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          organizationId: user.organizationId,
          branchId: agr.branchId,
          studentId: agr.studentId,
          agreementId: agr.id,
          installmentId: inst.id,
          amount: data.amount,
          method: data.method,
          reference,
          receivedById: user.staffId,
        },
      });
      const nextPaid = inst.paidAmount + data.amount;
      await tx.installment.update({
        where: { id: inst.id },
        data: {
          paidAmount: nextPaid,
          status: nextPaid >= inst.amount ? "Paid" : "Partially Paid",
        },
      });
      await tx.feeAgreement.update({
        where: { id: agr.id },
        data: { paidAmount: agr.paidAmount + data.amount },
      });
      return created;
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Recorded fee payment",
      entityType: "Payment",
      entityLabel: payment.reference,
      detail: `${agr.currency} ${data.amount} via ${data.method}`,
    });
    await this.audit.notify({
      organizationId: user.organizationId,
      category: "Finance",
      title: `Payment received: ${payment.reference}`,
      message: `${agr.currency} ${data.amount} recorded (${data.method}).`,
      link: "/finance/fees",
    });

    return { ok: true, payment };
  }

  @Get("finance/expenses")
  @RequirePermissions("finance", "reports")
  listExpenses(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.expense.findMany({
      where: branchWhere(user, branchId),
      orderBy: { date: "desc" },
    });
  }

  @Post("finance/expenses")
  @RequirePermissions("finance")
  async createExpense(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createExpenseSchema, body);
    const branchId = resolveWriteBranch(user, data.branchId);
    const exp = await this.prisma.expense.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        title: data.title,
        category: data.category,
        amount: data.amount,
        date: data.date,
        status: "Recorded",
        recordedById: user.staffId,
      },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Recorded expense",
      entityType: "Expense",
      entityLabel: exp.title,
      detail: `${exp.category} · ${exp.amount}`,
    });
    return exp;
  }

  @Post("finance/overdue-sweep")
  @RequirePermissions("finance", "super_admin")
  runSweep() {
    return this.jobs.runOverdueSweep();
  }

  @Get("payroll")
  @RequirePermissions("payroll", "finance", "reports")
  listPayroll(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    return this.prisma.payrollRow.findMany({
      where: branchWhere(user, branchId),
      orderBy: { staffId: "asc" },
    });
  }

  @Post("payroll/:id/approve")
  @RequirePermissions("payroll", "super_admin")
  async approvePayroll(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    const existing = await this.prisma.payrollRow.findFirst({ where: { id, ...branchWhere(user) } });
    if (!existing) throw new NotFoundException("Payroll row not found");
    const updated = await this.prisma.payrollRow.update({
      where: { id },
      data: { status: "Approved Preview" },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Approved payroll preview",
      entityType: "Payroll",
      entityLabel: `${updated.staffId} (${updated.month})`,
      detail: `Net preview: ${updated.netPreview}`,
    });
    return updated;
  }
}

@Module({
  controllers: [FinanceController],
})
export class FinanceModule {}
