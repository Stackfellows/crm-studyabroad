"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Clock,
  Play,
  Plus,
  CheckCircle2,
  FileSpreadsheet,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
} from "lucide-react";
import { apiJson, IS_API_MODE } from "@/lib/api-client";
import { ROLES } from "@/lib/roles";
import { useDemoStore } from "@/store/demo-store";
import { Dialog, KpiCard, PageHeader, StatusBadge } from "@/components/ui/primitives";

interface IeltsQuestion {
  id: string;
  questionType: "MCQ" | "TrueFalseNotGiven" | "FillBlank" | "Essay" | "SpeakingPrompt";
  prompt: string;
  options: string[];
  correctAnswer?: string | null;
}

interface IeltsSection {
  id: string;
  skill: "Listening" | "Reading" | "Writing" | "Speaking";
  title: string;
  instructions: string;
  passageOrPrompt: string;
  durationMinutes: number;
  questions: IeltsQuestion[];
}

interface IeltsMockTest {
  id: string;
  branchId: string;
  title: string;
  moduleType: "Academic" | "General Training";
  description: string;
  durationMinutes: number;
  sections: IeltsSection[];
  _count?: { attempts: number };
}

interface IeltsAttempt {
  id: string;
  testId: string;
  studentId?: string | null;
  takenByStaffId: string;
  status: string;
  listeningBand?: number | null;
  readingBand?: number | null;
  writingBand?: number | null;
  speakingBand?: number | null;
  overallBand?: number | null;
  examinerFeedback?: string | null;
  startedAt: string;
  submittedAt?: string | null;
  test: { id: string; title: string; moduleType: string };
}

const SKILL_ICON: Record<string, React.ReactNode> = {
  Listening: <Headphones className="h-3.5 w-3.5 text-[#6258D9]" />,
  Reading: <BookOpen className="h-3.5 w-3.5 text-[#168B79]" />,
  Writing: <PenTool className="h-3.5 w-3.5 text-[#D99A28]" />,
  Speaking: <Mic className="h-3.5 w-3.5 text-[#3B82F6]" />,
};

export default function IeltsPage() {
  const store = useDemoStore();
  const router = useRouter();
  const [tab, setTab] = useState<"tests" | "attempts">("tests");
  const [tests, setTests] = useState<IeltsMockTest[]>([]);
  const [attempts, setAttempts] = useState<IeltsAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newModule, setNewModule] = useState<"Academic" | "General Training">("Academic");
  const [newDesc, setNewDesc] = useState("");
  const [newDuration, setNewDuration] = useState("45");

  const [gradingAttempt, setGradingAttempt] = useState<IeltsAttempt | null>(null);
  const [gradeForm, setGradeForm] = useState({
    writingBand: "7.0",
    speakingBand: "7.0",
    examinerFeedback: "",
  });

  const [builderTest, setBuilderTest] = useState<IeltsMockTest | null>(null);
  const [secForm, setSecForm] = useState({
    skill: "Reading" as "Listening" | "Reading" | "Writing" | "Speaking",
    title: "",
    passageOrPrompt: "",
    durationMinutes: "20",
  });
  const [qForm, setQForm] = useState({
    sectionId: "",
    questionType: "MCQ" as "MCQ" | "TrueFalseNotGiven" | "FillBlank" | "Essay" | "SpeakingPrompt",
    prompt: "",
    optionsCsv: "Option A, Option B, Option C, Option D",
    correctAnswer: "",
  });

  const perms = ROLES[store.currentRoleId]?.permissions ?? [];
  const canAdmin = perms.includes("all") || perms.includes("lms_admin");

  const loadData = useCallback(async () => {
    if (!IS_API_MODE) {
      setLoading(false);
      return;
    }
    try {
      const qs = store.activeBranchId !== "all" ? `?branchId=${encodeURIComponent(store.activeBranchId)}` : "";
      const [tRes, aRes] = await Promise.all([
        apiJson<IeltsMockTest[]>(`/api/v1/ielts/tests${qs}`),
        apiJson<IeltsAttempt[]>(`/api/v1/ielts/attempts${qs}`),
      ]);
      setTests(tRes);
      setAttempts(aRes);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [store.activeBranchId]);

  useEffect(() => {
    let active = true;
    if (!IS_API_MODE) return;
    const qs = store.activeBranchId !== "all" ? `?branchId=${encodeURIComponent(store.activeBranchId)}` : "";
    void Promise.all([
      apiJson<IeltsMockTest[]>(`/api/v1/ielts/tests${qs}`),
      apiJson<IeltsAttempt[]>(`/api/v1/ielts/attempts${qs}`),
    ])
      .then(([tRes, aRes]) => {
        if (!active) return;
        setTests(tRes);
        setAttempts(aRes);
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
  }, [store.activeBranchId]);

  const handleStartTest = async (testId: string) => {
    try {
      const attempt = await apiJson<{ id: string }>(`/api/v1/ielts/tests/${testId}/start`, {
        method: "POST",
        body: JSON.stringify({ studentId: selectedStudentId || undefined }),
      });
      router.push(`/ielts/${testId}?attemptId=${encodeURIComponent(attempt.id)}`);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiJson("/api/v1/ielts/tests", {
        method: "POST",
        body: JSON.stringify({
          title: newTitle,
          moduleType: newModule,
          description: newDesc,
          durationMinutes: Number(newDuration) || 45,
          branchId: store.activeBranchId === "all" ? undefined : store.activeBranchId,
        }),
      });
      store.pushToast("IELTS mock test created", "success");
      setCreateOpen(false);
      setNewTitle("");
      setNewDesc("");
      await loadData();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingAttempt) return;
    try {
      await apiJson(`/api/v1/ielts/attempts/${gradingAttempt.id}/grade`, {
        method: "POST",
        body: JSON.stringify({
          writingBand: Number(gradeForm.writingBand),
          speakingBand: Number(gradeForm.speakingBand),
          examinerFeedback: gradeForm.examinerFeedback,
        }),
      });
      store.pushToast("Band scores saved", "success");
      setGradingAttempt(null);
      await loadData();
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  };

  const gradedCount = attempts.filter((a) => a.status === "Graded").length;
  const pendingReviewCount = attempts.filter((a) => a.status === "Submitted").length;
  const avgBand = (() => {
    const scored = attempts.map((a) => a.overallBand).filter((b): b is number => typeof b === "number");
    if (scored.length === 0) return "—";
    return (scored.reduce((a, b) => a + b, 0) / scored.length).toFixed(1);
  })();

  return (
    <div className="space-y-6">
      <PageHeader
        title="IELTS Mock Tests & Band Evaluation"
        subtitle="Timed Listening, Reading, Writing & Speaking mock exams with automated objective scoring and trainer band grading"
        breadcrumbs={["Learning (LMS)", "IELTS Mock Tests"]}
        actions={
          canAdmin && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#5248C7]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Mock Test
            </button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Mock Test Sets" value={tests.length} hint="Academic & General Training" icon={Award} />
        <KpiCard label="Total Attempts" value={attempts.length} hint={`${gradedCount} graded`} icon={FileSpreadsheet} tone="teal" />
        <KpiCard label="Awaiting Grading" value={pendingReviewCount} hint="Writing / Speaking review" icon={Clock} tone="amber" />
        <KpiCard label="Average Overall Band" value={avgBand} hint="Official 0.5 band rounding" icon={CheckCircle2} tone="teal" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8EAF1] bg-white px-4 py-3 text-xs">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("tests")}
            className={`rounded-lg px-3.5 py-1.5 font-semibold ${
              tab === "tests" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"
            }`}
          >
            Mock Tests ({tests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("attempts")}
            className={`rounded-lg px-3.5 py-1.5 font-semibold ${
              tab === "attempts" ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096]"
            }`}
          >
            Attempts & Band Scores ({attempts.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[#778096]">Candidate (Optional):</span>
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] px-2.5 py-1.5 text-xs text-[#182033]"
          >
            <option value="">Staff Practice / Self</option>
            {store.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.studentCode})
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-8 text-center text-xs text-[#778096]">
          Loading IELTS mock tests...
        </div>
      ) : tab === "tests" ? (
        <div className="grid gap-5 md:grid-cols-2">
          {tests.map((t) => (
            <div key={t.id} className="flex flex-col justify-between rounded-xl border border-[#E8EAF1] bg-white p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <StatusBadge label={t.moduleType} />
                    <h3 className="mt-2 text-base font-semibold text-[#182033]">{t.title}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F6FA] px-2.5 py-1 text-[11px] font-medium text-[#778096]">
                    <Clock className="h-3 w-3" />
                    {t.durationMinutes} mins
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#778096]">{t.description}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {t.sections.map((s) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] px-2.5 py-1 text-[11px] font-medium text-[#182033]"
                    >
                      {SKILL_ICON[s.skill]}
                      {s.skill} ({s.questions.length})
                    </span>
                  ))}
                  {t.sections.length === 0 && (
                    <span className="text-[11px] text-[#778096]">No sections added yet</span>
                  )}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E8EAF1] pt-3.5 text-xs">
                <span className="text-[#778096]">{t._count?.attempts ?? 0} recorded attempts</span>
                <div className="flex items-center gap-2">
                  {canAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setBuilderTest(t);
                        setQForm((f) => ({ ...f, sectionId: t.sections[0]?.id ?? "" }));
                      }}
                      className="rounded-lg border border-[#E8EAF1] px-3 py-1.5 font-medium text-[#6258D9] hover:bg-[#6258D9]/5"
                    >
                      Builder
                    </button>
                  )}
                  <Link
                    href={`/ielts/${t.id}`}
                    className="rounded-lg border border-[#E8EAF1] px-3 py-1.5 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                  >
                    Preview
                  </Link>
                  <button
                    type="button"
                    disabled={t.sections.length === 0}
                    onClick={() => void handleStartTest(t.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#168B79] px-3.5 py-1.5 font-medium text-white hover:bg-[#127666] disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Start Mock Test
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E8EAF1] bg-[#F5F6FA] text-[11px] font-semibold text-[#778096] uppercase">
              <tr>
                <th className="px-4 py-3">Test</th>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">L / R / W / S</th>
                <th className="px-4 py-3">Overall</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF1]">
              {attempts.map((a) => {
                const student = store.students.find((s) => s.id === a.studentId);
                const staff = store.staff.find((s) => s.id === a.takenByStaffId);
                return (
                  <tr key={a.id} className="hover:bg-[#F5F6FA]/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#182033]">{a.test.title}</div>
                      <div className="text-[11px] text-[#778096]">{a.test.moduleType}</div>
                    </td>
                    <td className="px-4 py-3 text-[#182033]">
                      {student ? `${student.fullName} (${student.studentCode})` : staff?.fullName ?? "Staff Practice"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#778096]">
                      {[a.listeningBand, a.readingBand, a.writingBand, a.speakingBand]
                        .map((v) => (typeof v === "number" ? v.toFixed(1) : "—"))
                        .join(" / ")}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#6258D9] tabular-nums">
                      {typeof a.overallBand === "number" ? `Band ${a.overallBand.toFixed(1)}` : "Pending"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={a.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canAdmin && a.status !== "In Progress" && (
                        <button
                          type="button"
                          onClick={() => {
                            setGradingAttempt(a);
                            setGradeForm({
                              writingBand: String(a.writingBand ?? 7.0),
                              speakingBand: String(a.speakingBand ?? 7.0),
                              examinerFeedback: a.examinerFeedback ?? "",
                            });
                          }}
                          className="rounded-lg border border-[#E8EAF1] px-2.5 py-1 font-medium text-[#182033] hover:bg-[#F5F6FA]"
                        >
                          {a.status === "Graded" ? "Edit Bands" : "Grade W/S"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {attempts.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#778096]">
                    No IELTS mock test attempts recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create IELTS Mock Test">
        <form onSubmit={(e) => void handleCreateTest(e)} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-medium">Test Title *</label>
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. IELTS Academic Mock Set B"
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium">Module</label>
              <select
                value={newModule}
                onChange={(e) => setNewModule(e.target.value as "Academic" | "General Training")}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              >
                <option value="Academic">Academic</option>
                <option value="General Training">General Training</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium">Duration (mins)</label>
              <input
                type="number"
                min="5"
                max="240"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium">Description *</label>
            <textarea
              required
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
              Create Test
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(gradingAttempt)}
        onClose={() => setGradingAttempt(null)}
        title="Examiner Band Grading"
        subtitle={gradingAttempt?.test.title}
      >
        <form onSubmit={(e) => void handleGradeSubmit(e)} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium">Writing Band (0–9)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="9"
                value={gradeForm.writingBand}
                onChange={(e) => setGradeForm({ ...gradeForm, writingBand: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium">Speaking Band (0–9)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="9"
                value={gradeForm.speakingBand}
                onChange={(e) => setGradeForm({ ...gradeForm, speakingBand: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-medium">Examiner Feedback</label>
            <textarea
              rows={3}
              value={gradeForm.examinerFeedback}
              onChange={(e) => setGradeForm({ ...gradeForm, examinerFeedback: e.target.value })}
              placeholder="Notes on Task Achievement, Coherence, Lexical Resource..."
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setGradingAttempt(null)} className="rounded-lg border border-[#E8EAF1] px-3.5 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white">
              Save Official Band
            </button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={Boolean(builderTest)}
        onClose={() => setBuilderTest(null)}
        title={builderTest ? `Test Builder · ${builderTest.title}` : "Test Builder"}
      >
        {builderTest && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const created = await apiJson<IeltsSection>(`/api/v1/ielts/tests/${builderTest.id}/sections`, {
                    method: "POST",
                    body: JSON.stringify({
                      skill: secForm.skill,
                      title: secForm.title,
                      passageOrPrompt: secForm.passageOrPrompt,
                      durationMinutes: Number(secForm.durationMinutes) || 20,
                    }),
                  });
                  store.pushToast("Section added", "success");
                  setSecForm({ ...secForm, title: "", passageOrPrompt: "" });
                  setQForm((f) => ({ ...f, sectionId: created.id }));
                  await loadData();
                  setBuilderTest((prev) =>
                    prev ? { ...prev, sections: [...prev.sections, { ...created, questions: [] }] } : null
                  );
                } catch (err) {
                  store.pushToast((err as Error).message, "error");
                }
              }}
              className="space-y-2 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3"
            >
              <div className="font-semibold text-[#182033]">1. Add Skill Section</div>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={secForm.skill}
                  onChange={(e) => setSecForm({ ...secForm, skill: e.target.value as "Listening" | "Reading" | "Writing" | "Speaking" })}
                  className="rounded-lg border border-[#E8EAF1] bg-white px-2 py-1.5"
                >
                  <option value="Listening">Listening</option>
                  <option value="Reading">Reading</option>
                  <option value="Writing">Writing</option>
                  <option value="Speaking">Speaking</option>
                </select>
                <input
                  required
                  placeholder="Section title"
                  value={secForm.title}
                  onChange={(e) => setSecForm({ ...secForm, title: e.target.value })}
                  className="col-span-2 rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Passage, audio transcript, or prompt..."
                value={secForm.passageOrPrompt}
                onChange={(e) => setSecForm({ ...secForm, passageOrPrompt: e.target.value })}
                className="w-full rounded-lg border border-[#E8EAF1] bg-white p-2"
              />
              <button type="submit" className="rounded-lg bg-[#6258D9] px-3 py-1.5 font-medium text-white">
                + Add Section
              </button>
            </form>

            {builderTest.sections.length > 0 && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const targetSectionId = qForm.sectionId || builderTest.sections[0].id;
                  const options =
                    qForm.questionType === "TrueFalseNotGiven"
                      ? ["True", "False", "Not Given"]
                      : qForm.questionType === "MCQ"
                      ? qForm.optionsCsv.split(",").map((o) => o.trim()).filter(Boolean)
                      : [];
                  try {
                    await apiJson(`/api/v1/ielts/sections/${targetSectionId}/questions`, {
                      method: "POST",
                      body: JSON.stringify({
                        questionType: qForm.questionType,
                        prompt: qForm.prompt,
                        options,
                        correctAnswer: qForm.correctAnswer || undefined,
                      }),
                    });
                    store.pushToast("Question added to section", "success");
                    setQForm({ ...qForm, prompt: "", correctAnswer: "" });
                    await loadData();
                  } catch (err) {
                    store.pushToast((err as Error).message, "error");
                  }
                }}
                className="space-y-2 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3"
              >
                <div className="font-semibold text-[#182033]">2. Add Question to Section</div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={qForm.sectionId || builderTest.sections[0].id}
                    onChange={(e) => setQForm({ ...qForm, sectionId: e.target.value })}
                    className="rounded-lg border border-[#E8EAF1] bg-white px-2 py-1.5"
                  >
                    {builderTest.sections.map((s) => (
                      <option key={s.id} value={s.id}>{s.skill}: {s.title}</option>
                    ))}
                  </select>
                  <select
                    value={qForm.questionType}
                    onChange={(e) => setQForm({ ...qForm, questionType: e.target.value as "MCQ" | "TrueFalseNotGiven" | "FillBlank" | "Essay" | "SpeakingPrompt" })}
                    className="rounded-lg border border-[#E8EAF1] bg-white px-2 py-1.5"
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="TrueFalseNotGiven">True / False / Not Given</option>
                    <option value="FillBlank">Fill in the Blank</option>
                    <option value="Essay">Writing Essay</option>
                    <option value="SpeakingPrompt">Speaking Prompt</option>
                  </select>
                </div>
                <input
                  required
                  placeholder="Question prompt..."
                  value={qForm.prompt}
                  onChange={(e) => setQForm({ ...qForm, prompt: e.target.value })}
                  className="w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5"
                />
                {qForm.questionType === "MCQ" && (
                  <input
                    placeholder="Comma-separated options"
                    value={qForm.optionsCsv}
                    onChange={(e) => setQForm({ ...qForm, optionsCsv: e.target.value })}
                    className="w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5"
                  />
                )}
                {(qForm.questionType === "MCQ" || qForm.questionType === "TrueFalseNotGiven" || qForm.questionType === "FillBlank") && (
                  <input
                    placeholder="Exact expected answer (for auto-grading)"
                    value={qForm.correctAnswer}
                    onChange={(e) => setQForm({ ...qForm, correctAnswer: e.target.value })}
                    className="w-full rounded-lg border border-[#E8EAF1] bg-white px-2.5 py-1.5"
                  />
                )}
                <button type="submit" className="rounded-lg bg-[#168B79] px-3 py-1.5 font-medium text-white">
                  + Add Question
                </button>
              </form>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
