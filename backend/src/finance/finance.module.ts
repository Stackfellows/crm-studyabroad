import * as crypto from "node:crypto";
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
} from "@nestjs/common";
import { EmailService } from "../notifications/email.module";
import { ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import PDFDocument from "pdfkit";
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
  category: z.enum(["Rent & Utilities", "Marketing", "Software", "Travel", "Office Supplies", "Payroll"]),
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
    private readonly email: EmailService,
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

    const dayStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const reference = `RCPT-${dayStamp}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const payment = await this.prisma.$transaction(async (tx) => {
      // Lock installment row to prevent parallel overpayment or lost updates
      const locked = await tx.$queryRaw<Array<{ id: string; amount: number; paidAmount: number }>>`
        SELECT id, amount, "paidAmount" FROM "Installment" WHERE id = ${inst.id} FOR UPDATE
      `;
      const row = locked[0];
      if (!row) throw new NotFoundException("Installment not found");
      const rem = row.amount - row.paidAmount;
      if (data.amount > rem) {
        throw new BadRequestException(`Overpayment blocked: remaining balance is ${agr.currency} ${rem}.`);
      }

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
      const nextPaid = row.paidAmount + data.amount;
      await tx.installment.update({
        where: { id: inst.id },
        data: {
          paidAmount: nextPaid,
          status: nextPaid >= row.amount ? "Paid" : "Partially Paid",
        },
      });
      const totalAgg = await tx.payment.aggregate({
        where: { agreementId: agr.id },
        _sum: { amount: true },
      });
      await tx.feeAgreement.update({
        where: { id: agr.id },
        data: { paidAmount: totalAgg._sum.amount ?? 0 },
      });
      return created;
    });

    const student = await this.prisma.student.findUnique({ where: { id: agr.studentId } });
    if (student) {
      await this.audit.notify({
        organizationId: user.organizationId,
        audience: "student",
        targetStudentId: student.id,
        category: "Finance",
        title: `Payment receipt: ${payment.reference}`,
        message: `${agr.currency} ${data.amount} received via ${data.method}.`,
        link: "/student-portal",
      });
    }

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
    const payslipNumber = existing.payslipNumber || `PAY-${existing.month}-${existing.staffId.toUpperCase()}`;

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.payrollRow.update({
        where: { id },
        data: { status: "Approved Preview", payslipNumber },
      });
      if (existing.status !== "Approved Preview") {
        await tx.expense.create({
          data: {
            organizationId: user.organizationId,
            branchId: existing.branchId,
            title: `Salary Disbursement · ${existing.staffId} (${existing.month})`,
            category: "Payroll",
            amount: existing.netPreview,
            date: new Date().toISOString().slice(0, 10),
            status: "Recorded",
            recordedById: user.staffId,
          },
        });
      }
      return row;
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Approved payroll & synced expense",
      entityType: "Payroll",
      entityLabel: `${updated.staffId} (${updated.month})`,
      detail: `Net: ${updated.netPreview} · ${payslipNumber}`,
    });
    const staff = await this.prisma.staffMember.findUnique({ where: { id: existing.staffId } });
    if (staff) {
      await this.email.sendEventEmail({
        organizationId: user.organizationId,
        eventType: "autoPayroll",
        toEmail: staff.email,
        subject: `Payslip Approved · ${updated.month}`,
        html: `<p>Hi ${staff.fullName}, your payroll (${payslipNumber}) for ${updated.month} has been approved: <strong>${updated.netPreview}</strong>.</p>`,
        category: "Payroll",
      });
    }
    return updated;
  }

  @Post("finance/payments/:id/void")
  @RequirePermissions("finance", "super_admin")
  async voidPayment(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: { reason?: string }) {
    const reason = (body?.reason ?? "").trim() || "Voided by finance admin";
    const payment = await this.prisma.payment.findFirst({ where: { id, ...branchWhere(user) } });
    if (!payment) throw new NotFoundException("Payment not found");

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.delete({ where: { id: payment.id } });
      const instAgg = await tx.payment.aggregate({
        where: { installmentId: payment.installmentId },
        _sum: { amount: true },
      });
      const inst = await tx.installment.findUniqueOrThrow({ where: { id: payment.installmentId } });
      const instPaid = instAgg._sum.amount ?? 0;
      await tx.installment.update({
        where: { id: inst.id },
        data: {
          paidAmount: instPaid,
          status: instPaid >= inst.amount ? "Paid" : instPaid > 0 ? "Partially Paid" : "Due",
        },
      });
      const agrAgg = await tx.payment.aggregate({
        where: { agreementId: payment.agreementId },
        _sum: { amount: true },
      });
      await tx.feeAgreement.update({
        where: { id: payment.agreementId },
        data: { paidAmount: agrAgg._sum.amount ?? 0 },
      });
    });

    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Voided payment",
      entityType: "Payment",
      entityLabel: payment.reference,
      detail: reason,
    });
    return { ok: true, voidedReference: payment.reference };
  }

  @Post("payroll/calculate")
  @RequirePermissions("payroll", "super_admin", "hr_ops")
  async calculatePayroll(@CurrentUser() user: AuthUser, @Query("month") month?: string) {
    const targetMonth = month || new Date().toISOString().slice(0, 7);
    const monthStart = new Date(`${targetMonth}-01T00:00:00.000Z`);
    const monthEnd = new Date(monthStart);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

    const rows = await this.prisma.payrollRow.findMany({ where: branchWhere(user) });
    let updatedCount = 0;

    for (const row of rows) {
      if (row.status === "Approved Preview") continue;
      const [approvedEntries, sessions] = await Promise.all([
        this.prisma.taskTimeEntry.findMany({
          where: {
            organizationId: user.organizationId,
            staffId: row.staffId,
            status: "Approved",
            createdAt: { gte: monthStart, lt: monthEnd },
          },
          select: { minutes: true },
        }),
        this.prisma.attendanceSession.findMany({
          where: {
            organizationId: user.organizationId,
            staffId: row.staffId,
            date: { startsWith: targetMonth },
            status: { in: ["Checked In", "Checked Out"] },
          },
        }),
      ]);
      const verifiedTaskMinutes = approvedEntries.reduce((acc, t) => acc + t.minutes, 0);
      const shiftHours = Number(sessions.reduce((acc, s) => acc + (s.workedHours || 8), 0).toFixed(1));
      const lateDeduction = sessions.reduce((acc, s) => acc + Math.floor((s.lateMinutes || 0) / 15) * 5, 0);
      const taskBonus = Math.min(250, Math.floor(verifiedTaskMinutes / 60) * 5);
      const netPreview = Math.max(
        0,
        row.baseSalary + row.allowances + row.bonus + row.commission + taskBonus - row.deductions - row.advance - lateDeduction,
      );
      await this.prisma.payrollRow.update({
        where: { id: row.id },
        data: { verifiedTaskMinutes, shiftHours, netPreview },
      });
      updatedCount += 1;
    }

    return { ok: true, month: targetMonth, updatedCount };
  }

  @Post("payroll/:id/correct")
  @RequirePermissions("payroll", "super_admin")
  async correctPayroll(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: { bonus?: number; deductions?: number; reason?: string },
  ) {
    const row = await this.prisma.payrollRow.findFirst({ where: { id, ...branchWhere(user) } });
    if (!row) throw new NotFoundException("Payroll row not found");
    if (row.status === "Approved Preview") {
      throw new ConflictException("Approved payroll row is locked");
    }
    const reason = (body?.reason ?? "").trim();
    if (!reason) throw new BadRequestException("Manual correction requires a reason");
    const bonus = typeof body.bonus === "number" ? body.bonus : row.bonus;
    const deductions = typeof body.deductions === "number" ? body.deductions : row.deductions;
    const netPreview = Math.max(0, row.baseSalary + row.allowances + bonus + row.commission - deductions - row.advance);
    const updated = await this.prisma.payrollRow.update({
      where: { id },
      data: { bonus, deductions, netPreview },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Manual payroll correction",
      entityType: "Payroll",
      entityLabel: `${row.staffId} (${row.month})`,
      detail: reason,
    });
    return updated;
  }

  @Get("finance/cash-summary")
  @RequirePermissions("finance", "reports")
  async cashSummary(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const where = branchWhere(user, branchId);
    const [payments, expenses] = await Promise.all([
      this.prisma.payment.findMany({ where }),
      this.prisma.expense.findMany({ where }),
    ]);
    const cashIn = payments.filter((p) => p.method === "Cash").reduce((a, p) => a + p.amount, 0);
    const bankIn = payments.filter((p) => p.method !== "Cash").reduce((a, p) => a + p.amount, 0);
    const totalExpenses = expenses.reduce((a, e) => a + e.amount, 0);
    return {
      cashBalance: cashIn,
      bankBalance: Math.max(0, bankIn - totalExpenses),
      totalCollected: cashIn + bankIn,
      totalExpenses,
    };
  }

  @Get("finance/payments/:id/receipt.pdf")
  @RequirePermissions("finance", "reports", "student_portal")
  async downloadReceiptPdf(@CurrentUser() user: AuthUser, @Param("id") id: string, @Res() res: Response) {
    const payment = await this.prisma.payment.findFirst({
      where: {
        id,
        ...branchWhere(user),
        ...(user.roleId === "student" ? { studentId: user.studentId ?? user.staffId } : {}),
      },
      include: { student: true, agreement: true, branch: true },
    });
    if (!payment) throw new NotFoundException("Payment not found");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="receipt-${payment.reference}.pdf"`);

    const doc = new PDFDocument({ margin: 48 });
    doc.pipe(res);
    doc.fontSize(18).fillColor("#6258D9").text("EduPath CRM · Official Fee Receipt");
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor("#555555").text(`Receipt Reference: ${payment.reference}`);
    doc.text(`Branch: ${payment.branch.name} (${payment.branch.city})`);
    doc.text(`Date: ${new Date(payment.paidAt).toISOString().slice(0, 10)}`);
    doc.moveDown();
    doc.fontSize(12).fillColor("#182033").text(`Student: ${payment.student.fullName} (${payment.student.studentCode})`);
    doc.text(`Package: ${payment.agreement.packageName}`);
    doc.text(`Payment Method: ${payment.method}`);
    doc.moveDown(0.5);
    doc.fontSize(14).fillColor("#168B79").text(`Amount Paid: ${payment.agreement.currency} ${payment.amount.toLocaleString()}`);
    doc.moveDown();
    doc.fontSize(9).fillColor("#778096").text("Generated automatically by EduPath CRM Finance Ledger.");
    doc.end();
  }

  @Get("payroll/:id/payslip.pdf")
  @RequirePermissions("payroll", "finance", "super_admin")
  async downloadPayslipPdf(@CurrentUser() user: AuthUser, @Param("id") id: string, @Res() res: Response) {
    const row = await this.prisma.payrollRow.findFirst({
      where: { id, ...branchWhere(user) },
      include: { branch: true },
    });
    if (!row) throw new NotFoundException("Payroll row not found");
    const staff = await this.prisma.staffMember.findUnique({ where: { id: row.staffId } });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="payslip-${row.month}-${row.staffId}.pdf"`);

    const doc = new PDFDocument({ margin: 48 });
    doc.pipe(res);
    doc.fontSize(18).fillColor("#6258D9").text("EduPath CRM · Employee Payslip");
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor("#555555").text(`Payslip #: ${row.payslipNumber || `PAY-${row.month}-${row.staffId}`}`);
    doc.text(`Month: ${row.month} · Branch: ${row.branch.name}`);
    doc.moveDown();
    doc.fontSize(12).fillColor("#182033").text(`Employee: ${staff?.fullName ?? row.staffId} (${staff?.designation ?? "Staff"})`);
    doc.text(`Verified Task Minutes: ${row.verifiedTaskMinutes} mins · Shift Hours: ${row.shiftHours} hrs`);
    doc.moveDown(0.5);
    doc.fontSize(11).text(`Base Salary: ${row.branch.currency} ${row.baseSalary}`);
    doc.text(`Allowances: +${row.allowances} | Bonus: +${row.bonus} | Commission: +${row.commission}`);
    doc.text(`Deductions: -${row.deductions} | Advance: -${row.advance}`);
    doc.moveDown(0.5);
    doc.fontSize(14).fillColor("#168B79").text(`Net Pay: ${row.branch.currency} ${row.netPreview.toLocaleString()} (${row.status})`);
    doc.end();
  }
}

@Module({
  controllers: [FinanceController],
})
export class FinanceModule {}
