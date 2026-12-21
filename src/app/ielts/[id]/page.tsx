"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Clock, CheckCircle2, ArrowLeft, Send } from "lucide-react";
import { apiJson } from "@/lib/api-client";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader, StatusBadge } from "@/components/ui/primitives";

interface IeltsQuestion {
  id: string;
  questionType: "MCQ" | "TrueFalseNotGiven" | "FillBlank" | "Essay" | "SpeakingPrompt";
  prompt: string;
  options: string[];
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
  title: string;
  moduleType: string;
  description: string;
  durationMinutes: number;
  sections: IeltsSection[];
}

interface AttemptResult {
  id: string;
  status: string;
  listeningBand?: number | null;
  readingBand?: number | null;
  writingBand?: number | null;
  speakingBand?: number | null;
  overallBand?: number | null;
}

export default function IeltsRunnerPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const store = useDemoStore();
  const testId = params.id;
  const [attemptId, setAttemptId] = useState<string | null>(searchParams.get("attemptId"));

  const [test, setTest] = useState<IeltsMockTest | null>(null);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);

  useEffect(() => {
    void apiJson<IeltsMockTest>(`/api/v1/ielts/tests/${testId}`)
      .then((t) => {
        setTest(t);
        setSecondsLeft(t.durationMinutes * 60);
      })
      .catch((err) => store.pushToast((err as Error).message, "error"));
  }, [testId]);

  const handleSubmit = useCallback(async () => {
    if (!test) return;
    setSubmitting(true);
    try {
      let activeAttemptId = attemptId;
      if (!activeAttemptId) {
        const started = await apiJson<{ id: string }>(`/api/v1/ielts/tests/${test.id}/start`, {
          method: "POST",
          body: JSON.stringify({}),
        });
        activeAttemptId = started.id;
        setAttemptId(activeAttemptId);
      }
      const res = await apiJson<AttemptResult>(`/api/v1/ielts/attempts/${activeAttemptId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setResult(res);
      store.pushToast(
        res.overallBand ? `Mock test graded: Band ${res.overallBand}` : "Submitted for Writing/Speaking grading",
        "success"
      );
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  }, [test, attemptId, answers, store]);

  useEffect(() => {
    if (!test || result || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (!submitting && attemptId) void handleSubmit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [test, result, secondsLeft, submitting, attemptId, handleSubmit]);

  const currentSection = test?.sections[activeSectionIdx];
  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => v.trim().length > 0).length,
    [answers]
  );
  const totalQuestions = useMemo(
    () => test?.sections.reduce((acc, s) => acc + s.questions.length, 0) ?? 0,
    [test]
  );

  if (!test) {
    return (
      <div className="rounded-xl border border-[#E8EAF1] bg-white p-8 text-center text-xs text-[#778096]">
        Loading IELTS mock test...
      </div>
    );
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-5">
      <PageHeader
        title={test.title}
        subtitle={`${test.moduleType} · ${answeredCount}/${totalQuestions} answered`}
        breadcrumbs={["IELTS Mock Tests", test.moduleType]}
        actions={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs font-semibold tabular-nums text-[#182033]">
              <Clock className="h-3.5 w-3.5 text-[#6258D9]" />
              {mm}:{ss}
            </span>
            <Link
              href={store.currentRoleId === "student" ? "/student-portal" : "/ielts"}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs font-medium text-[#182033]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </Link>
          </div>
        }
      />

      {result ? (
        <div className="rounded-xl border border-[#168B79]/30 bg-white p-6 text-xs">
          <div className="flex items-center gap-2 text-base font-semibold text-[#182033]">
            <CheckCircle2 className="h-5 w-5 text-[#168B79]" />
            <span>Mock Test {result.status}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            {[
              { label: "Listening", val: result.listeningBand },
              { label: "Reading", val: result.readingBand },
              { label: "Writing", val: result.writingBand },
              { label: "Speaking", val: result.speakingBand },
              { label: "Overall Band", val: result.overallBand },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-3">
                <div className="text-[11px] text-[#778096]">{item.label}</div>
                <div className="mt-1 text-lg font-bold text-[#6258D9] tabular-nums">
                  {typeof item.val === "number" ? item.val.toFixed(1) : "Pending"}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-end">
            <Link
              href={store.currentRoleId === "student" ? "/student-portal" : "/ielts"}
              className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
            >
              {store.currentRoleId === "student" ? "Back to Student Portal" : "View All Attempts"}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 rounded-xl border border-[#E8EAF1] bg-white p-3 text-xs">
            {test.sections.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSectionIdx(idx)}
                className={`rounded-lg px-3.5 py-2 font-semibold ${
                  activeSectionIdx === idx
                    ? "bg-[#6258D9] text-white"
                    : "bg-[#F5F6FA] text-[#778096] hover:text-[#182033]"
                }`}
              >
                {idx + 1}. {s.skill}
              </button>
            ))}
          </div>

          {currentSection && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
                <div className="flex items-center justify-between">
                  <StatusBadge label={currentSection.skill} />
                  <span className="text-[#778096]">{currentSection.durationMinutes} mins suggested</span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#182033]">{currentSection.title}</h3>
                <p className="mt-1 text-[#778096]">{currentSection.instructions}</p>
                <div className="mt-4 whitespace-pre-wrap rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4 leading-relaxed text-[#182033]">
                  {currentSection.passageOrPrompt}
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs">
                {currentSection.questions.map((q, qIdx) => {
                  const val = answers[q.id] ?? "";
                  const wordCount = val.trim() ? val.trim().split(/\s+/).length : 0;
                  return (
                    <div key={q.id} className="rounded-xl border border-[#E8EAF1] p-4">
                      <div className="font-semibold text-[#182033]">
                        Q{qIdx + 1}. {q.prompt}
                      </div>

                      {(q.questionType === "MCQ" || q.questionType === "TrueFalseNotGiven") && (
                        <div className="mt-2.5 space-y-1.5">
                          {q.options.map((opt) => (
                            <label key={opt} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E8EAF1] px-3 py-2 hover:bg-[#F5F6FA]">
                              <input
                                type="radio"
                                name={q.id}
                                checked={val === opt}
                                onChange={() => setAnswers({ ...answers, [q.id]: opt })}
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      )}

                      {q.questionType === "FillBlank" && (
                        <input
                          value={val}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                          placeholder="Type your exact answer..."
                          className="mt-2.5 w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
                        />
                      )}

                      {(q.questionType === "Essay" || q.questionType === "SpeakingPrompt") && (
                        <div className="mt-2.5">
                          <textarea
                            rows={7}
                            value={val}
                            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                            placeholder="Write your response here..."
                            className="w-full rounded-lg border border-[#E8EAF1] p-3 leading-relaxed"
                          />
                          <div className="mt-1 text-right text-[11px] text-[#778096]">
                            Word count: {wordCount}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex items-center justify-between border-t border-[#E8EAF1] pt-3">
                  <button
                    type="button"
                    disabled={activeSectionIdx === 0}
                    onClick={() => setActiveSectionIdx((i) => Math.max(0, i - 1))}
                    className="rounded-lg border border-[#E8EAF1] px-3.5 py-2 font-medium text-[#182033] disabled:opacity-40"
                  >
                    Previous Section
                  </button>
                  {activeSectionIdx < test.sections.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setActiveSectionIdx((i) => i + 1)}
                      className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
                    >
                      Next Section
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmit()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {submitting ? "Submitting..." : "Submit Mock Test"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
