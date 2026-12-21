"use client";

import React, { useEffect, useState } from "react";
import { Users, GraduationCap, CheckCircle2, Upload, Cloud, HardDrive } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { IS_API_MODE, apiJson } from "@/lib/api-client";
import type { LmsCourse } from "@/types/domain";

interface StorageStatus {
  provider: "r2" | "local-fallback";
  configured: boolean;
  bucket: string | null;
}

interface UploadTarget {
  key: string;
  uploadUrl: string;
  method: "PUT";
  provider: "r2" | "local-fallback";
  headers: Record<string, string>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function uploadLmsFile(courseId: string, kind: "video" | "pdf", file: File) {
  const mimeType =
    file.type || (kind === "pdf" ? "application/pdf" : file.name.endsWith(".webm") ? "video/webm" : "video/mp4");

  const target = await apiJson<UploadTarget>(`/api/v1/lms/courses/${courseId}/upload-url`, {
    method: "POST",
    body: JSON.stringify({
      kind,
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
    }),
  });

  const isLocal = target.provider === "local-fallback";
  const putRes = await fetch(target.uploadUrl, {
    method: target.method,
    headers: target.headers,
    body: file,
    credentials: isLocal ? "include" : "omit",
  });
  if (!putRes.ok) {
    throw new Error(`Upload failed (${putRes.status})`);
  }

  return {
    fileKey: target.key,
    fileSize: formatBytes(file.size),
    provider: target.provider,
  };
}

export function CourseStudioPanel({ course }: { course: LmsCourse }) {
  const store = useDemoStore();
  const [tab, setTab] = useState<"videos" | "pdfs" | "quiz" | "assign">("videos");
  const [storageStatus, setStorageStatus] = useState<StorageStatus | null>(null);

  const [vidMode, setVidMode] = useState<"upload" | "youtube">("upload");
  const [vidTitle, setVidTitle] = useState("");
  const [vidUrl, setVidUrl] = useState("https://www.youtube.com/watch?v=aqz-KE-bpKQ");
  const [vidFile, setVidFile] = useState<File | null>(null);
  const [vidDuration, setVidDuration] = useState("10");
  const [vidUploading, setVidUploading] = useState(false);

  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfFileName, setPdfFileName] = useState("Handout.pdf");
  const [pdfFileObj, setPdfFileObj] = useState<File | null>(null);
  const [pdfSummary, setPdfSummary] = useState("");
  const [pdfUploading, setPdfUploading] = useState(false);

  const [qType, setQType] = useState<"MCQ" | "TrueFalse">("MCQ");
  const [qText, setQText] = useState("");
  const [qOpt1, setQOpt1] = useState("");
  const [qOpt2, setQOpt2] = useState("");
  const [qOpt3, setQOpt3] = useState("");
  const [qCorrect, setQCorrect] = useState("0");

  useEffect(() => {
    if (!IS_API_MODE) return;
    void apiJson<StorageStatus>("/api/v1/storage/status")
      .then(setStorageStatus)
      .catch(() => setStorageStatus(null));
  }, []);

  const handleAddVideo = async () => {
    if (!vidTitle.trim()) {
      store.pushToast("Please enter a lesson title", "error");
      return;
    }
    if (vidMode === "upload" && IS_API_MODE) {
      if (!vidFile) {
        store.pushToast("Please choose a video file to upload", "error");
        return;
      }
      setVidUploading(true);
      try {
        const uploaded = await uploadLmsFile(course.id, "video", vidFile);
        store.addLmsVideo(course.id, vidTitle, "", Number(vidDuration) || 10, {
          fileKey: uploaded.fileKey,
          fileSize: uploaded.fileSize,
        });
        setVidTitle("");
        setVidFile(null);
      } catch (err) {
        store.pushToast((err as Error).message, "error");
      } finally {
        setVidUploading(false);
      }
      return;
    }
    store.addLmsVideo(course.id, vidTitle, vidUrl, Number(vidDuration) || 10);
    setVidTitle("");
  };

  const handleAddPdf = async () => {
    if (!pdfTitle.trim()) {
      store.pushToast("Please enter a PDF title", "error");
      return;
    }
    if (pdfFileObj && IS_API_MODE) {
      setPdfUploading(true);
      try {
        const uploaded = await uploadLmsFile(course.id, "pdf", pdfFileObj);
        store.addLmsPdf(course.id, pdfTitle, pdfFileObj.name, pdfSummary, {
          fileKey: uploaded.fileKey,
          fileSize: uploaded.fileSize,
        });
        setPdfTitle("");
        setPdfFileObj(null);
        setPdfFileName("Handout.pdf");
        setPdfSummary("");
      } catch (err) {
        store.pushToast((err as Error).message, "error");
      } finally {
        setPdfUploading(false);
      }
      return;
    }
    store.addLmsPdf(course.id, pdfTitle, pdfFileName, pdfSummary);
    setPdfTitle("");
    setPdfSummary("");
  };

  return (
    <div className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EAF1] pb-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "videos", label: `Videos (${course.videos.length})` },
            { id: "pdfs", label: `PDFs (${course.pdfs.length})` },
            { id: "quiz", label: `Quiz (${course.quiz.length})` },
            { id: "assign", label: "Assign Learners" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as "videos" | "pdfs" | "quiz" | "assign")}
              className={`rounded-lg px-3.5 py-1.5 font-semibold ${
                tab === t.id ? "bg-[#6258D9] text-white" : "bg-[#F5F6FA] text-[#778096] hover:text-[#182033]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {IS_API_MODE && storageStatus && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              storageStatus.provider === "r2"
                ? "bg-[#168B79]/10 text-[#168B79]"
                : "bg-[#D99A28]/10 text-[#8A5A00]"
            }`}
            title={
              storageStatus.provider === "r2"
                ? `Connected to Cloudflare R2 bucket: ${storageStatus.bucket}`
                : "R2 env vars not set yet — using authenticated local disk fallback"
            }
          >
            {storageStatus.provider === "r2" ? <Cloud className="h-3.5 w-3.5" /> : <HardDrive className="h-3.5 w-3.5" />}
            {storageStatus.provider === "r2" ? `Cloudflare R2 · ${storageStatus.bucket}` : "Local Fallback (Set R2 env)"}
          </span>
        )}
      </div>

      {tab === "videos" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            {course.videos.map((v, i) => (
              <div key={v.id} className="rounded-lg border border-[#E8EAF1] p-3">
                <div className="flex items-center justify-between gap-2 font-semibold text-[#182033]">
                  <span>
                    {i + 1}. {v.title} ({v.durationMinutes}m)
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      v.fileKey ? "bg-[#168B79]/10 text-[#168B79]" : "bg-[#F5F6FA] text-[#778096]"
                    }`}
                  >
                    {v.fileKey ? "R2 / Private" : "YouTube"}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#778096]">
                  {v.fileKey ? `${v.fileKey}${v.fileSize ? ` · ${v.fileSize}` : ""}` : v.youtubeUrl}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-[#182033]">Add Tutorial Video</div>
              <div className="flex rounded-lg border border-[#E8EAF1] bg-white p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setVidMode("upload")}
                  className={`rounded-md px-2 py-1 font-medium ${
                    vidMode === "upload" ? "bg-[#6258D9] text-white" : "text-[#778096]"
                  }`}
                >
                  Upload (R2)
                </button>
                <button
                  type="button"
                  onClick={() => setVidMode("youtube")}
                  className={`rounded-md px-2 py-1 font-medium ${
                    vidMode === "youtube" ? "bg-[#6258D9] text-white" : "text-[#778096]"
                  }`}
                >
                  YouTube Link
                </button>
              </div>
            </div>

            <input
              value={vidTitle}
              onChange={(e) => setVidTitle(e.target.value)}
              placeholder="Lesson title"
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            <div className="flex items-center gap-2">
              {vidMode === "upload" && IS_API_MODE ? (
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#6258D9]/50 bg-white px-3 py-2 text-[#182033] hover:bg-[#6258D9]/5">
                  <Upload className="h-3.5 w-3.5 shrink-0 text-[#6258D9]" />
                  <span className="truncate">{vidFile ? `${vidFile.name} (${formatBytes(vidFile.size)})` : "Choose MP4 / WebM / MOV"}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime"
                    className="hidden"
                    onChange={(e) => setVidFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              ) : (
                <input
                  value={vidUrl}
                  onChange={(e) => setVidUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="flex-1 rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
                />
              )}
              <input
                type="number"
                min="1"
                value={vidDuration}
                onChange={(e) => setVidDuration(e.target.value)}
                title="Duration in minutes"
                className="w-20 rounded-lg border border-[#E8EAF1] bg-white px-2 py-2"
              />
            </div>
            <button
              type="button"
              disabled={vidUploading}
              onClick={() => void handleAddVideo()}
              className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white disabled:opacity-60"
            >
              {vidUploading ? "Uploading..." : "+ Add Video"}
            </button>
          </div>
        </div>
      )}

      {tab === "pdfs" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            {course.pdfs.map((p) => (
              <div key={p.id} className="rounded-lg border border-[#E8EAF1] p-3">
                <div className="flex items-center justify-between gap-2 font-semibold text-[#182033]">
                  <span>{p.title}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      p.fileKey ? "bg-[#168B79]/10 text-[#168B79]" : "bg-[#F5F6FA] text-[#778096]"
                    }`}
                  >
                    {p.fileKey ? "R2 / Private" : "Metadata Only"}
                  </span>
                </div>
                <div className="text-[11px] text-[#778096]">
                  {p.fileName} · {p.fileSize} · {p.summary}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4">
            <div className="font-semibold text-[#182033]">Attach PDF Material</div>
            <input
              value={pdfTitle}
              onChange={(e) => setPdfTitle(e.target.value)}
              placeholder="PDF title"
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            {IS_API_MODE ? (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#168B79]/50 bg-white px-3 py-2 text-[#182033] hover:bg-[#168B79]/5">
                <Upload className="h-3.5 w-3.5 shrink-0 text-[#168B79]" />
                <span className="truncate">
                  {pdfFileObj ? `${pdfFileObj.name} (${formatBytes(pdfFileObj.size)})` : "Choose PDF file to upload (optional)"}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setPdfFileObj(f);
                    if (f) setPdfFileName(f.name);
                  }}
                />
              </label>
            ) : (
              <input
                value={pdfFileName}
                onChange={(e) => setPdfFileName(e.target.value)}
                placeholder="Filename.pdf"
                className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
              />
            )}
            <input
              value={pdfSummary}
              onChange={(e) => setPdfSummary(e.target.value)}
              placeholder="Summary..."
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            <button
              type="button"
              disabled={pdfUploading}
              onClick={() => void handleAddPdf()}
              className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white disabled:opacity-60"
            >
              {pdfUploading ? "Uploading..." : "+ Attach PDF"}
            </button>
          </div>
        </div>
      )}

      {tab === "quiz" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            {course.quiz.map((q, idx) => (
              <div key={q.id} className="rounded-lg border border-[#E8EAF1] p-3">
                <div className="flex items-center justify-between font-semibold text-[#182033]">
                  <span>
                    Q{idx + 1}. {q.question}
                  </span>
                  <span className="text-[10px] text-[#6258D9]">{q.type}</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-[#168B79]">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Answer: {q.options[q.correctIndex]}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4">
            <div className="font-semibold text-[#182033]">Add Quiz Question (MCQ / True-False)</div>
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as "MCQ" | "TrueFalse")}
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            >
              <option value="MCQ">Multiple Choice (MCQ)</option>
              <option value="TrueFalse">True / False</option>
            </select>
            <input
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Question text..."
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            {qType === "MCQ" && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={qOpt1}
                  onChange={(e) => setQOpt1(e.target.value)}
                  placeholder="Option A"
                  className="rounded-lg border border-[#E8EAF1] bg-white px-2 py-1.5"
                />
                <input
                  value={qOpt2}
                  onChange={(e) => setQOpt2(e.target.value)}
                  placeholder="Option B"
                  className="rounded-lg border border-[#E8EAF1] bg-white px-2 py-1.5"
                />
                <input
                  value={qOpt3}
                  onChange={(e) => setQOpt3(e.target.value)}
                  placeholder="Option C"
                  className="rounded-lg border border-[#E8EAF1] bg-white px-2 py-1.5"
                />
              </div>
            )}
            <select
              value={qCorrect}
              onChange={(e) => setQCorrect(e.target.value)}
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            >
              {qType === "TrueFalse" ? (
                <>
                  <option value="0">Correct: True</option>
                  <option value="1">Correct: False</option>
                </>
              ) : (
                <>
                  <option value="0">Correct: Option A</option>
                  <option value="1">Correct: Option B</option>
                  <option value="2">Correct: Option C</option>
                </>
              )}
            </select>
            <button
              type="button"
              onClick={() => {
                if (!qText.trim()) return;
                const options =
                  qType === "TrueFalse"
                    ? ["True", "False"]
                    : [qOpt1 || "Option A", qOpt2 || "Option B", qOpt3 || "Option C"];
                store.addLmsQuizQuestion(course.id, {
                  type: qType,
                  question: qText,
                  options,
                  correctIndex: Number(qCorrect),
                });
                setQText("");
                setQOpt1("");
                setQOpt2("");
                setQOpt3("");
              }}
              className="rounded-lg bg-[#D99A28] px-4 py-2 font-medium text-white"
            >
              + Add Question
            </button>
          </div>
        </div>
      )}

      {tab === "assign" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E8EAF1] p-4">
            <div className="mb-3 flex items-center gap-1.5 font-semibold text-[#182033]">
              <Users className="h-4 w-4 text-[#6258D9]" />
              <span>Assign Staff / Employees</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {store.staff.map((st) => {
                const checked = course.assignedStaffIds.includes(st.id);
                return (
                  <label key={st.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked
                          ? course.assignedStaffIds.filter((id) => id !== st.id)
                          : [...course.assignedStaffIds, st.id];
                        store.assignLmsCourse(course.id, next, course.assignedStudentIds);
                      }}
                    />
                    <span>{st.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#E8EAF1] p-4">
            <div className="mb-3 flex items-center gap-1.5 font-semibold text-[#182033]">
              <GraduationCap className="h-4 w-4 text-[#168B79]" />
              <span>Assign Students</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {store.students.map((stu) => {
                const checked = course.assignedStudentIds.includes(stu.id);
                return (
                  <label key={stu.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked
                          ? course.assignedStudentIds.filter((id) => id !== stu.id)
                          : [...course.assignedStudentIds, stu.id];
                        store.assignLmsCourse(course.id, course.assignedStaffIds, next);
                      }}
                    />
                    <span>{stu.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
