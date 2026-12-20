"use client";

import React, { useState } from "react";
import { Users, GraduationCap, CheckCircle2 } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import type { LmsCourse } from "@/types/domain";

export function CourseStudioPanel({ course }: { course: LmsCourse }) {
  const store = useDemoStore();
  const [tab, setTab] = useState<"videos" | "pdfs" | "quiz" | "assign">("videos");

  const [vidTitle, setVidTitle] = useState("");
  const [vidUrl, setVidUrl] = useState("https://www.youtube.com/watch?v=aqz-KE-bpKQ");
  const [vidDuration, setVidDuration] = useState("10");

  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfFile, setPdfFile] = useState("Handout.pdf");
  const [pdfSummary, setPdfSummary] = useState("");

  const [qType, setQType] = useState<"MCQ" | "TrueFalse">("MCQ");
  const [qText, setQText] = useState("");
  const [qOpt1, setQOpt1] = useState("");
  const [qOpt2, setQOpt2] = useState("");
  const [qOpt3, setQOpt3] = useState("");
  const [qCorrect, setQCorrect] = useState("0");

  return (
    <div className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
      <div className="mb-4 flex flex-wrap gap-1.5 border-b border-[#E8EAF1] pb-3">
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

      {tab === "videos" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            {course.videos.map((v, i) => (
              <div key={v.id} className="rounded-lg border border-[#E8EAF1] p-3">
                <div className="font-semibold text-[#182033]">
                  {i + 1}. {v.title} ({v.durationMinutes}m)
                </div>
                <div className="truncate text-[11px] text-[#778096]">{v.youtubeUrl}</div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4">
            <div className="font-semibold text-[#182033]">Add YouTube Tutorial Video</div>
            <input
              value={vidTitle}
              onChange={(e) => setVidTitle(e.target.value)}
              placeholder="Lesson title"
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            <div className="flex gap-2">
              <input
                value={vidUrl}
                onChange={(e) => setVidUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="flex-1 rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
              />
              <input
                type="number"
                min="1"
                value={vidDuration}
                onChange={(e) => setVidDuration(e.target.value)}
                className="w-20 rounded-lg border border-[#E8EAF1] bg-white px-2 py-2"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                store.addLmsVideo(course.id, vidTitle, vidUrl, Number(vidDuration));
                setVidTitle("");
              }}
              className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
            >
              + Add Video
            </button>
          </div>
        </div>
      )}

      {tab === "pdfs" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-2">
            {course.pdfs.map((p) => (
              <div key={p.id} className="rounded-lg border border-[#E8EAF1] p-3">
                <div className="font-semibold text-[#182033]">{p.title}</div>
                <div className="text-[11px] text-[#778096]">
                  {p.fileName} · {p.summary}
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
            <input
              value={pdfFile}
              onChange={(e) => setPdfFile(e.target.value)}
              placeholder="Filename.pdf"
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            <input
              value={pdfSummary}
              onChange={(e) => setPdfSummary(e.target.value)}
              placeholder="Summary..."
              className="w-full rounded-lg border border-[#E8EAF1] bg-white px-3 py-2"
            />
            <button
              type="button"
              onClick={() => {
                store.addLmsPdf(course.id, pdfTitle, pdfFile, pdfSummary);
                setPdfTitle("");
                setPdfSummary("");
              }}
              className="rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white"
            >
              + Attach PDF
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
