import {
  BadRequestException,
  Controller,
  Get,
  Global,
  Injectable,
  Module,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RequirePermissions } from "../common/auth.utils";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";

export type StorageProvider = "r2" | "local-fallback";

export interface UploadTarget {
  key: string;
  uploadUrl: string;
  method: "PUT";
  provider: StorageProvider;
  headers: Record<string, string>;
  expiresIn: number;
}

export interface SignedReadUrl {
  url: string;
  provider: StorageProvider;
  expiresIn: number;
}

const ALLOWED_KEY_PREFIXES = ["lms/"];

@Injectable()
export class R2StorageService {
  private readonly accountId = process.env.R2_ACCOUNT_ID?.trim() || "";
  private readonly accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || "";
  private readonly secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || "";
  private readonly bucket = process.env.R2_BUCKET?.trim() || "";
  private readonly ttlSeconds = Math.max(60, Number(process.env.R2_SIGNED_URL_TTL_SECONDS || 900));
  private readonly localRoot = path.resolve(process.cwd(), process.env.STORAGE_DIR || "./uploads");
  private readonly s3: S3Client | null;

  constructor() {
    if (this.isR2Configured()) {
      this.s3 = new S3Client({
        region: "auto",
        endpoint: `https://${this.accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: this.accessKeyId,
          secretAccessKey: this.secretAccessKey,
        },
        forcePathStyle: true,
      });
    } else {
      this.s3 = null;
      fs.mkdirSync(this.localRoot, { recursive: true });
    }
  }

  isR2Configured(): boolean {
    return Boolean(this.accountId && this.accessKeyId && this.secretAccessKey && this.bucket);
  }

  getProvider(): StorageProvider {
    return this.isR2Configured() ? "r2" : "local-fallback";
  }

  getStatus() {
    return {
      provider: this.getProvider(),
      configured: this.isR2Configured(),
      bucket: this.isR2Configured() ? this.bucket : null,
      signedUrlTtlSeconds: this.ttlSeconds,
    };
  }

  buildLmsObjectKey(courseId: string, kind: "video" | "pdf", originalName: string): string {
    const safeCourseId = courseId.replace(/[^a-zA-Z0-9_-]/g, "");
    const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, "");
    const base = path
      .basename(originalName, path.extname(originalName))
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || kind;
    const id = crypto.randomUUID().slice(0, 12);
    return `lms/courses/${safeCourseId}/${kind}s/${id}-${base}${ext}`;
  }

  assertValidKey(key: string): string {
    const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!normalized || normalized.includes("..") || !ALLOWED_KEY_PREFIXES.some((p) => normalized.startsWith(p))) {
      throw new BadRequestException("Invalid storage key");
    }
    return normalized;
  }

  resolveLocalPath(key: string): string {
    const safeKey = this.assertValidKey(key);
    const fullPath = path.resolve(this.localRoot, safeKey);
    if (!fullPath.startsWith(this.localRoot + path.sep)) {
      throw new BadRequestException("Invalid storage path");
    }
    return fullPath;
  }

  async createUploadTarget(key: string, mimeType: string): Promise<UploadTarget> {
    const safeKey = this.assertValidKey(key);

    if (this.s3 && this.isR2Configured()) {
      const cmd = new PutObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
        ContentType: mimeType,
      });
      const uploadUrl = await getSignedUrl(this.s3, cmd, { expiresIn: this.ttlSeconds });
      return {
        key: safeKey,
        uploadUrl,
        method: "PUT",
        provider: "r2",
        headers: { "Content-Type": mimeType },
        expiresIn: this.ttlSeconds,
      };
    }

    return {
      key: safeKey,
      uploadUrl: `/api/v1/lms/files/local?key=${encodeURIComponent(safeKey)}`,
      method: "PUT",
      provider: "local-fallback",
      headers: { "Content-Type": mimeType },
      expiresIn: this.ttlSeconds,
    };
  }

  async getSignedReadUrl(key: string): Promise<SignedReadUrl> {
    const safeKey = this.assertValidKey(key);

    if (this.s3 && this.isR2Configured()) {
      const cmd = new GetObjectCommand({
        Bucket: this.bucket,
        Key: safeKey,
      });
      const url = await getSignedUrl(this.s3, cmd, { expiresIn: this.ttlSeconds });
      return { url, provider: "r2", expiresIn: this.ttlSeconds };
    }

    return {
      url: `/api/v1/lms/files/stream?key=${encodeURIComponent(safeKey)}`,
      provider: "local-fallback",
      expiresIn: this.ttlSeconds,
    };
  }

  async deleteObject(key: string): Promise<void> {
    const safeKey = this.assertValidKey(key);
    if (this.s3 && this.isR2Configured()) {
      await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: safeKey }));
      return;
    }
    const fullPath = this.resolveLocalPath(safeKey);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
}

@ApiTags("storage")
@Controller("api/v1/storage")
export class StorageController {
  constructor(private readonly storage: R2StorageService) {}

  @Get("status")
  @RequirePermissions("lms_admin", "student_portal")
  getStatus() {
    return this.storage.getStatus();
  }
}

@Global()
@Module({
  controllers: [StorageController],
  providers: [R2StorageService],
  exports: [R2StorageService],
})
export class StorageModule {}
