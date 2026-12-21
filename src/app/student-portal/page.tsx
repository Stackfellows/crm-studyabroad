"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  GraduationCap,
  Upload,
  Award,
  CreditCard,
  Bell,
  Play,
  Download,
} from "lucide-react";
import { apiJson } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

interface StudentPortalPayload {
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    email: string;
    phone: string;
    destinationCountry: string;
    studyLevel: string;
    branch: { name: string; city: string; currency: string };
    documents: Array<{ id: string; name: string; required: boolean; status: string; fileKey?: string | null; updatedAt: string }>;
  };
  applications: Array<{ id: string; programName: string; intake: string; status: string; deadline: string; university: { name: string; country: string } }>;
  visaCases: Array<{ id: string; country: string; stage: string; lastNote: string }>;
  feeAgreements: Array<{ id: string; packageName: string; totalAmount: number; paidAmount: number; currency: string }>;
  payments: Array<{ id: string; reference: string; amount: number; method: string; paidAt: string }>;
  ieltsTests: Array<{ id: string; title: string; moduleType: string; durationMinutes: number; sections: Array<{ id: string; skill: string }> }>;
  ieltsAttempts: Array<{ id: string; status: string; overallBand?: number | null; listeningBand?: number | null; readingBand?: number | null; test: { title: string; moduleType: string } }>;
  notifications: Array<{ id: string; title: string; message: string; category: string }>;
}

export default function StudentPortalPage() {
  const store = useDemoStore();
  const router = useRouter();
  const [data, setData] = useState<StudentPortalPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  const loadPortal = useCallback(async () => {
    try {
      const res = await apiJson<StudentPortalPayload>("/api/v1/student-portal/me");
      setData(res);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void apiJson<StudentPortalPayload>("/api/v1/student-portal/me")
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) store.pushToast((err as Error).message, "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUploadDoc = async (docId: string, file: File) => {
    setUploadingDocId(docId);
    try {
      const target = await apiJson<{ key: string; uploadUrl: string; method: "PUT"; provider: string; headers: Record<string, string> }>(
        `/api/v1/student-portal/documents/${docId}/upload-url`,
        {
          method: "POST",
          body: JSON.stringify({ fileName: file.name, mimeType: file.type || "application/pdf", sizeBytes: file.size }),
        }
      );
      const putRes = await fetch(target.uploadUrl, {
        method: target.method,
        headers: target.headers,
        body: file,
        credentials: target.provider === "local-fallback" ? "include" : "omit",
      });
      if (!putRes.ok) throw new Error(`Upload failed (${putRes.status})`);
      await apiJson(`/api/v1/student-portal/documents/${docId}/complete`, {
        method: "POST",
        body: JSON.stringify({ fileKey: target.key }),
      });
      store.pushToast("Document uploaded for verification", "success");
      await loadPortal();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setUploadingDocId(null);
    }
  };

  const handleStartIelts = async (testId: string) => {
    try {
      const att = await apiJson<{ id: string }>(`/api/v1/ielts/tests/${testId}/start`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      router.push(`/ielts/${testId}?attemptId=${encodeURIComponent(att.id)}`);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  };

  if (loading || !data) {
    return (
      <div className="rounded-xl border border-[#E8EAF1] bg-white p-8 text-center text-xs text-[#778096]">
        {loading ? "Loading Student Web Portal..." : "Sign in as a Student to view your portal."}
      </div>
    );
  }

  const { student } = data;
  const totalFees = data.feeAgreements.reduce((a, f) => a + f.totalAmount, 0);
  const totalPaid = data.feeAgreements.reduce((a, f) => a + f.paidAmount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${student.fullName}`}
        subtitle={`${student.studentCode} · ${student.destinationCountry} (${student.studyLevel}) · ${student.branch.name}`}
        breadcrumbs={["Student Web Portal"]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Applications" value={data.applications.length} hint="University submissions" icon={GraduationCap} />
        <KpiCard label="Documents Verified" value={`${student.documents.filter((d) => d.status === "Verified").length}/${student.documents.length}`} hint="Required checklist" icon={FileText} tone="teal" />
        <KpiCard label="Fee Balance" value={`${student.branch.currency} ${(totalFees - totalPaid).toLocaleString()}`} hint={`Paid ${student.branch.currency} ${totalPaid.toLocaleString()}`} icon={CreditCard} tone="amber" />
        <KpiCard label="IELTS Attempts" value={data.ieltsAttempts.length} hint="Mock tests & bands" icon={Award} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">Document Checklist & Upload</h2>
          <div className="space-y-2.5 text-xs">
            {student.documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E8EAF1] p-3">
                <div>
                  <div className="font-semibold text-[#182033]">{doc.name}</div>
                  <div className="text-[11px] text-[#778096]">Updated {doc.updatedAt}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge label={doc.status} />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#6258D9] px-2.5 py-1.5 font-medium text-white hover:bg-[#5248C7]">
                    <Upload className="h-3 w-3" />
                    <span>{uploadingDocId === doc.id ? "Uploading..." : "Upload"}</span>
                    <input
                      type="file"
                      accept="application/pdf,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUploadDoc(doc.id, f);
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">Applications & Visa Progress</h2>
          <div className="space-y-2.5 text-xs">
            {data.applications.map((app) => (
              <div key={app.id} className="flex items-center justify-between rounded-lg border border-[#E8EAF1] p-3">
                <div>
                  <div className="font-semibold text-[#182033]">{app.university.name}</div>
                  <div className="text-[11px] text-[#778096]">{app.programName} · {app.intake}</div>
                </div>
                <StatusBadge label={app.status} />
              </div>
            ))}
            {data.visaCases.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-lg border border-[#168B79]/30 bg-[#168B79]/5 p-3">
                <div>
                  <div className="font-semibold text-[#182033]">Visa Case · {v.country}</div>
                  <div className="text-[11px] text-[#778096]">{v.lastNote}</div>
                </div>
                <StatusBadge label={v.stage} />
              </div>
            ))}
            {data.applications.length === 0 && data.visaCases.length === 0 && (
              <p className="text-[#778096]">No applications submitted yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">IELTS Mock Tests & Results</h2>
          <div className="space-y-2.5 text-xs">
            {data.ieltsTests.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-[#E8EAF1] p-3">
                <div>
                  <div className="font-semibold text-[#182033]">{t.title}</div>
                  <div className="text-[11px] text-[#778096]">{t.moduleType} · {t.durationMinutes} mins</div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleStartIelts(t.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#168B79] px-3 py-1.5 font-medium text-white"
                >
                  <Play className="h-3 w-3" />
                  Start Test
                </button>
              </div>
            ))}
            {data.ieltsAttempts.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-lg bg-[#F5F6FA] p-2.5">
                <span>{a.test.title}</span>
                <span className="font-semibold text-[#6258D9]">
                  {typeof a.overallBand === "number" ? `Band ${a.overallBand.toFixed(1)}` : a.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#182033]">Payments & Notifications</h2>
          <div className="space-y-2.5 text-xs">
            {data.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-[#E8EAF1] p-3">
                <div>
                  <div className="font-semibold text-[#182033]">{p.reference}</div>
                  <div className="text-[11px] text-[#778096]">{p.method} · {new Date(p.paidAt).toISOString().slice(0, 10)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#168B79]">{student.branch.currency} {p.amount.toLocaleString()}</span>
                  <a
                    href={`/api/v1/finance/payments/${p.id}/receipt.pdf`}
                    className="inline-flex items-center gap-1 rounded border border-[#E8EAF1] px-2 py-1 text-[11px] text-[#182033] hover:bg-[#F5F6FA]"
                  >
                    <Download className="h-3 w-3" />
                    PDF
                  </a>
                </div>
              </div>
            ))}
            {data.notifications.slice(0, 3).map((n) => (
              <div key={n.id} className="flex items-start gap-2 rounded-lg bg-[#F5F6FA] p-2.5">
                <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6258D9]" />
                <div>
                  <div className="font-medium text-[#182033]">{n.title}</div>
                  <div className="text-[11px] text-[#778096]">{n.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
