import { Body, ConflictException, Controller, Get, Module, NotFoundException, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { PrismaService } from "../prisma/prisma.module";
import { AuditService } from "../common/common.module";
import { AuthUser, CurrentUser, RequirePermissions, invalidateAuthStatusCache, parseBody } from "../common/auth.utils";
import { ROLES, ROLE_LIST, RoleId, canAccessAllBranches } from "../common/roles";
import { hashPassword } from "../common/crypto";
import { sanitizeStaff } from "../auth/auth.module";

const updateOrgSchema = z.object({
  name: z.string().min(2).optional(),
  timezone: z.string().min(2).optional(),
  currency: z.string().min(2).optional(),
  locale: z.string().min(2).optional(),
  tagline: z.string().optional(),
});

const createBranchSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  city: z.string().min(2),
  country: z.string().min(2),
  adminId: z.string().min(1),
  timezone: z.string().min(2),
  currency: z.string().min(2),
  monthlyTarget: z.number().int().min(0),
});

const updateBranchSchema = z.object({
  adminId: z.string().min(1).optional(),
  status: z.enum(["Active", "Setup", "Inactive"]).optional(),
});

const createUserSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(4),
  password: z.string().min(8),
  roleId: z.enum([
    "super_admin", "branch_admin", "owner_admin", "manager",
    "receptionist", "counsellor", "admissions_officer", "accountant", "hr_ops", "staff",
  ]),
  branchId: z.string().min(1),
  department: z.string().min(2),
  designation: z.string().min(2),
});

const updateUserSchema = z.object({
  roleId: z.enum([
    "super_admin", "branch_admin", "owner_admin", "manager",
    "receptionist", "counsellor", "admissions_officer", "accountant", "hr_ops", "staff",
  ]).optional(),
  branchId: z.string().min(1).optional(),
  availability: z.enum(["Available", "In Meeting", "Busy", "On Leave"]).optional(),
  isActive: z.boolean().optional(),
  customPermissions: z.array(z.string()).optional(),
});

@ApiTags("org")
@Controller("api/v1")
export class OrgController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get("org")
  @RequirePermissions("staff_directory")
  async getOrg(@CurrentUser() user: AuthUser) {
    const org = await this.prisma.organization.findUnique({ where: { id: user.organizationId } });
    if (!org) throw new NotFoundException("Organization not found");
    return {
      id: org.id,
      name: org.name,
      code: org.code,
      timezone: org.timezone,
      currency: org.currency,
      locale: org.locale,
      tagline: org.tagline,
      featureFlags: {
        whatsappPreview: org.whatsappPreview,
        aiMockInsights: org.aiMockInsights,
        receptionQueue: org.receptionQueue,
        payrollPreview: org.payrollPreview,
      },
    };
  }

  @Patch("org")
  @RequirePermissions("super_admin")
  async updateOrg(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(updateOrgSchema, body);
    const org = await this.prisma.organization.update({
      where: { id: user.organizationId },
      data,
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Updated organization settings",
      entityType: "Organization",
      entityLabel: org.name,
      detail: Object.keys(data).join(", "),
    });
    return {
      id: org.id,
      name: org.name,
      code: org.code,
      timezone: org.timezone,
      currency: org.currency,
      locale: org.locale,
      tagline: org.tagline,
      featureFlags: {
        whatsappPreview: org.whatsappPreview,
        aiMockInsights: org.aiMockInsights,
        receptionQueue: org.receptionQueue,
        payrollPreview: org.payrollPreview,
      },
    };
  }

  @Get("branches")
  @RequirePermissions("staff_directory")
  listBranches(@CurrentUser() user: AuthUser) {
    return this.prisma.branch.findMany({
      where: canAccessAllBranches(user.roleId)
        ? { organizationId: user.organizationId }
        : { organizationId: user.organizationId, id: user.branchId },
      orderBy: { createdAt: "asc" },
    });
  }

  @Post("branches")
  @RequirePermissions("super_admin", "branches")
  async createBranch(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createBranchSchema, body);
    const existing = await this.prisma.branch.findFirst({
      where: { organizationId: user.organizationId, code: data.code.toUpperCase() },
    });
    if (existing) throw new ConflictException(`Branch code ${data.code} already exists`);

    const branch = await this.prisma.branch.create({
      data: {
        ...data,
        code: data.code.toUpperCase(),
        organizationId: user.organizationId,
        status: "Active",
        monthlyRevenue: 0,
      },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created branch",
      entityType: "Branch",
      entityLabel: branch.name,
      detail: `${branch.code} · ${branch.city}, ${branch.country}`,
    });
    return branch;
  }

  @Patch("branches/:id")
  @RequirePermissions("super_admin", "branches")
  async updateBranch(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(updateBranchSchema, body);
    const existing = await this.prisma.branch.findFirst({ where: { id, organizationId: user.organizationId } });
    if (!existing) throw new NotFoundException("Branch not found");
    const branch = await this.prisma.branch.update({ where: { id }, data });
    invalidateAuthStatusCache(id);
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Updated branch",
      entityType: "Branch",
      entityLabel: branch.name,
      detail: JSON.stringify(data),
    });
    return branch;
  }

  @Get("users")
  @RequirePermissions("staff_directory")
  async listUsers(@CurrentUser() user: AuthUser, @Query("branchId") branchId?: string) {
    const where = canAccessAllBranches(user.roleId)
      ? branchId && branchId !== "all"
        ? { organizationId: user.organizationId, branchId }
        : { organizationId: user.organizationId }
      : { organizationId: user.organizationId, branchId: user.branchId };
    const list = await this.prisma.staffMember.findMany({ where, orderBy: { createdAt: "asc" } });
    return list.map(sanitizeStaff);
  }

  @Post("users")
  @RequirePermissions("super_admin", "operations")
  async createUser(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    const data = parseBody(createUserSchema, body);
    const email = data.email.toLowerCase().trim();
    const existing = await this.prisma.staffMember.findUnique({ where: { email } });
    if (existing) throw new ConflictException("Email already registered");

    const branchId = canAccessAllBranches(user.roleId) ? data.branchId : user.branchId;
    const roleDef = ROLES[data.roleId as RoleId];
    const initials = data.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");

    const created = await this.prisma.staffMember.create({
      data: {
        organizationId: user.organizationId,
        branchId,
        fullName: data.fullName,
        email,
        phone: data.phone,
        passwordHash: hashPassword(data.password),
        roleId: data.roleId,
        roleLabel: roleDef.label,
        department: data.department,
        designation: data.designation,
        availability: "Available",
        activeWorkload: 0,
        avatarInitials: initials || "ST",
      },
    });
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Created staff user",
      entityType: "User",
      entityLabel: created.fullName,
      detail: `${created.email} · ${created.roleLabel}`,
    });
    return sanitizeStaff(created);
  }

  @Patch("users/:id")
  @RequirePermissions("super_admin", "operations")
  async updateUser(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() body: unknown) {
    const data = parseBody(updateUserSchema, body);
    const existing = await this.prisma.staffMember.findFirst({ where: { id, organizationId: user.organizationId } });
    if (!existing) throw new NotFoundException("User not found");
    if (!canAccessAllBranches(user.roleId) && existing.branchId !== user.branchId) {
      throw new NotFoundException("User not found in your branch");
    }

    const updated = await this.prisma.staffMember.update({
      where: { id },
      data: {
        ...(data.roleId ? { roleId: data.roleId, roleLabel: ROLES[data.roleId].label } : {}),
        ...(data.branchId && canAccessAllBranches(user.roleId) ? { branchId: data.branchId } : {}),
        ...(data.availability ? { availability: data.availability } : {}),
        ...(typeof data.isActive === "boolean" ? { isActive: data.isActive } : {}),
        ...(data.customPermissions ? { customPermissions: data.customPermissions } : {}),
      },
    });
    invalidateAuthStatusCache(id);
    await this.audit.log({
      organizationId: user.organizationId,
      actorId: user.staffId,
      action: "Updated staff user",
      entityType: "User",
      entityLabel: updated.fullName,
      detail: JSON.stringify(data),
    });
    return sanitizeStaff(updated);
  }

  @Get("roles")
  @RequirePermissions("staff_directory")
  listRoles() {
    return ROLE_LIST;
  }
}

@Module({
  controllers: [OrgController],
})
export class OrgModule {}
