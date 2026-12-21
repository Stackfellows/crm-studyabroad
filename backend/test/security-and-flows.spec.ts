import { decryptSecret, encryptSecret, hashPassword, verifyPassword } from "../src/common/crypto";
import { canAccessAllBranches, hasAnyPermission } from "../src/common/roles";

describe("Security & Domain Unit Tests", () => {
  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = "unit-test-secret-key-32-chars-minimum";
  });

  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("Password123!");
    expect(verifyPassword("Password123!", hash)).toBe(true);
    expect(verifyPassword("wrong", hash)).toBe(false);
  });

  it("encrypts and decrypts SMTP secrets with AES-256-GCM", () => {
    const enc = encryptSecret("my-smtp-app-password");
    expect(enc.startsWith("enc:v1:")).toBe(true);
    expect(decryptSecret(enc)).toBe("my-smtp-app-password");
  });

  it("enforces role permissions and custom per-user overrides", () => {
    expect(hasAnyPermission("student", ["crm"])).toBe(false);
    expect(hasAnyPermission("student", ["staff_directory"])).toBe(false);
    expect(hasAnyPermission("student", ["student_portal"])).toBe(true);
    expect(hasAnyPermission("counsellor", ["finance"])).toBe(false);
    expect(hasAnyPermission("counsellor", ["finance"], ["finance"])).toBe(true);
    expect(canAccessAllBranches("super_admin")).toBe(true);
    expect(canAccessAllBranches("branch_admin")).toBe(false);
  });
});
