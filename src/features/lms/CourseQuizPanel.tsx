"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import type { LmsCourse, LmsProgress } from "@/types/domain";

export function CourseQuizPanel({
  course,
  progress,
  onSubmit,
}: {
  course: LmsCourse;
  progress?: LmsProgress;
  onSubmit: (answers: Record<string, number>) => void;
}) {
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  if (course.quiz.length === 0) {
    return <p className="text-xs text-[#778096]">No quiz questions added to this course yet.</p>;
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(quizAnswers);
        setSubmitted(true);
      }}
      className="space-y-4 text-xs"
    >
      {course.quiz.map((q, idx) => (
        <div key={q.id} className="rounded-xl border border-[#E8EAF1] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-[#182033]">
              Q{idx + 1}. {q.question}
            </span>
            <span className="rounded bg-[#F5F6FA] px-2 py-0.5 text-[10px] font-medium text-[#778096]">
              {q.type === "TrueFalse" ? "True / False" : "MCQ"}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((opt, optIdx) => {
              const selected = quizAnswers[q.id] === optIdx;
              const isCorrect = q.correctIndex === optIdx;
              return (
                <label
                  key={optIdx}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 ${
                    submitted && isCorrect
                      ? "border-[#168B79] bg-[#168B79]/10"
                      : selected
                      ? "border-[#6258D9] bg-[#6258D9]/5"
                      : "border-[#E8EAF1] hover:bg-[#F5F6FA]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={q.id}
                      checked={selected}
                      onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: optIdx })}
                    />
                    <span>{opt}</span>
                  </span>
                  {submitted && isCorrect && <CheckCircle2 className="h-3.5 w-3.5 text-[#168B79]" />}
                </label>
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between">
        <button
          type="submit"
          className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white hover:bg-[#5248c7]"
        >
          Submit Quiz & View Score
        </button>
        {progress?.quizScore !== undefined && (
          <span className="rounded-full bg-[#168B79]/15 px-3 py-1 font-semibold text-[#168B79]">
            Score: {progress.quizScore} / {progress.quizTotal}
          </span>
        )}
      </div>
    </form>
  );
}
