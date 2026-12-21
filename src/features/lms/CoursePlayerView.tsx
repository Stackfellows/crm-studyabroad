"use client";

import React, { useEffect, useState } from "react";
import {
  PlayCircle,
  FileText,
  CheckCircle2,
  ShieldAlert,
  Lock,
  Clock,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { IS_API_MODE, apiJson } from "@/lib/api-client";
import { Dialog, StatusBadge } from "@/components/ui/primitives";
import { CourseQuizPanel } from "./CourseQuizPanel";
import { getCourseProgressPercent, toYoutubeEmbedUrl } from "./utils";
import type { LmsCourse, LmsPdfMaterial } from "@/types/domain";

interface SignedFileResponse {
  url: string;
  provider: "r2" | "local-fallback";
  expiresIn: number;
}

export function CoursePlayerView({ course }: { course: LmsCourse }) {
  const store = useDemoStore();
  const [activeVideoIndex, setActiveVideoIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"overview" | "pdfs" | "quiz">("overview");
  const [openPdf, setOpenPdf] = useState<LmsPdfMaterial | null>(null);
  const [videoState, setVideoState] = useState<{ key: string; url: string | null; error: string | null } | null>(null);
  const [pdfState, setPdfState] = useState<{ key: string; url: string | null } | null>(null);

  const progress = store.lmsProgress.find(
    (p) => p.courseId === course.id && p.learnerId === store.currentUserId
  );
  const pct = getCourseProgressPercent(course, progress?.completedVideoIds ?? [], progress?.quizScore);
  const currentVideo = course.videos[activeVideoIndex] ?? course.videos[0];
  const instructor = store.staff.find((s) => s.id === course.instructorId);

  useEffect(() => {
    const key = currentVideo?.fileKey;
    if (!key || !IS_API_MODE) return;
    let cancelled = false;
    void apiJson<SignedFileResponse>(`/api/v1/lms/files/url?key=${encodeURIComponent(key)}`)
      .then((res) => {
        if (!cancelled) setVideoState({ key, url: res.url, error: null });
      })
      .catch((err) => {
        if (!cancelled) setVideoState({ key, url: null, error: (err as Error).message });
      });
    return () => {
      cancelled = true;
    };
  }, [currentVideo?.fileKey]);

  useEffect(() => {
    const key = openPdf?.fileKey;
    if (!key || !IS_API_MODE) return;
    let cancelled = false;
    void apiJson<SignedFileResponse>(`/api/v1/lms/files/url?key=${encodeURIComponent(key)}`)
      .then((res) => {
        if (!cancelled) setPdfState({ key, url: res.url });
      })
      .catch(() => {
        if (!cancelled) setPdfState({ key, url: null });
      });
    return () => {
      cancelled = true;
    };
  }, [openPdf?.fileKey]);

  const videoSignedUrl = currentVideo?.fileKey && videoState?.key === currentVideo.fileKey ? videoState.url : null;
  const videoUrlError = currentVideo?.fileKey && videoState?.key === currentVideo.fileKey ? videoState.error : null;
  const pdfSignedUrl = openPdf?.fileKey && pdfState?.key === openPdf.fileKey ? pdfState.url : null;

  const isPrivateVideo = Boolean(currentVideo?.fileKey);

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="overflow-hidden rounded-xl border border-[#E8EAF1] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EAF1] px-5 py-3.5">
              <div>
                <h2 className="text-base font-semibold text-[#182033]">{course.title}</h2>
                <p className="text-xs text-[#778096]">
                  Instructor: {instructor?.fullName ?? "Lead Trainer"} ·{" "}
                  {currentVideo ? currentVideo.title : "Course Overview"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#168B79]/10 px-2.5 py-1 text-[11px] font-semibold text-[#168B79]">
                <Lock className="h-3 w-3" />
                {isPrivateVideo ? "Signed Private Stream" : "Embedded Lesson"}
              </span>
            </div>

            <div className="p-5">
              {currentVideo ? (
                <div
                  className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#E8EAF1] bg-black"
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {isPrivateVideo ? (
                    videoUrlError ? (
                      <div className="flex h-full items-center justify-center px-4 text-center text-xs text-red-300">
                        Failed to load video stream: {videoUrlError}
                      </div>
                    ) : videoSignedUrl ? (
                      <video
                        key={videoSignedUrl}
                        src={videoSignedUrl}
                        controls
                        controlsList="nodownload"
                        disablePictureInPicture
                        onContextMenu={(e) => e.preventDefault()}
                        className="h-full w-full"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-300">
                        Generating signed stream URL...
                      </div>
                    )
                  ) : (
                    <iframe
                      src={toYoutubeEmbedUrl(currentVideo.youtubeUrl ?? "")}
                      title={currentVideo.title}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  )}
                </div>
              ) : (
                <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#E8EAF1] text-xs text-[#778096]">
                  No video tutorial added to this course yet.
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#778096]">
                  <Clock className="h-3.5 w-3.5 text-[#6258D9]" />
                  <span>
                    Lesson {activeVideoIndex + 1} of {Math.max(1, course.videos.length)} ·{" "}
                    {currentVideo?.durationMinutes ?? 0} mins
                    {currentVideo?.fileSize ? ` · ${currentVideo.fileSize}` : ""}
                  </span>
                </div>
                {currentVideo && (
                  <button
                    type="button"
                    onClick={() => store.markVideoWatched(course.id, currentVideo.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#168B79] px-4 py-2 text-xs font-medium text-white hover:bg-[#127666]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {progress?.completedVideoIds.includes(currentVideo.id)
                        ? "Watched ✓"
                        : "Mark Lesson Complete"}
                    </span>
                  </button>
                )}
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#D99A28]/30 bg-[#D99A28]/10 px-3 py-2 text-[11px] text-[#8A5A00]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {isPrivateVideo ? (
                    <>
                      <strong>Protected Playback:</strong> Served via short-lived signed URL with direct download
                      controls disabled for authenticated learners. Screen recording cannot be completely prevented.
                    </>
                  ) : (
                    <>
                      <strong>External YouTube Embed:</strong> This legacy lesson is hosted on YouTube. Upload new videos
                      in LMS Studio to serve them privately from Cloudflare R2 with signed URLs.
                    </>
                  )}
                </span>
              </div>
            </div>

            <div className="flex border-t border-[#E8EAF1] bg-[#F5F6FA] px-5">
              {[
                { id: "overview", label: "Course Overview" },
                { id: "pdfs", label: `PDF Materials (${course.pdfs.length})` },
                { id: "quiz", label: `Quiz Assessment (${course.quiz.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as "overview" | "pdfs" | "quiz")}
                  className={`border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? "border-[#6258D9] text-[#6258D9]"
                      : "border-transparent text-[#778096] hover:text-[#182033]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-5 text-xs">
              {activeTab === "overview" && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-[#182033]">About this Course</h3>
                  <p className="leading-relaxed text-[#778096]">{course.description}</p>
                  {pct === 100 && (
                    <div className="mt-4 flex items-center justify-between rounded-xl border border-[#168B79]/30 bg-[#168B79]/10 p-4">
                      <div className="flex items-center gap-3">
                        <Sparkles className="h-5 w-5 text-[#168B79]" />
                        <div>
                          <div className="font-semibold text-[#182033]">Course Completed!</div>
                          <div className="text-[11px] text-[#778096]">
                            All lessons and knowledge checks are complete.
                          </div>
                        </div>
                      </div>
                      <StatusBadge label="Completed" />
                    </div>
                  )}
                </div>
              )}

              {activeTab === "pdfs" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {course.pdfs.map((pdf) => {
                    const opened = progress?.openedPdfIds.includes(pdf.id);
                    return (
                      <div key={pdf.id} className="rounded-xl border border-[#E8EAF1] p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#6258D9]" />
                            <div>
                              <div className="font-semibold text-[#182033]">{pdf.title}</div>
                              <div className="text-[11px] text-[#778096]">
                                {pdf.fileName} · {pdf.fileSize}
                              </div>
                            </div>
                          </div>
                          {opened && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#168B79]" />}
                        </div>
                        <p className="mt-2 text-[#778096]">{pdf.summary}</p>
                        <button
                          type="button"
                          onClick={() => {
                            store.markPdfOpened(course.id, pdf.id);
                            setOpenPdf(pdf);
                          }}
                          className="mt-3 rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] px-3 py-1.5 font-medium text-[#182033]"
                        >
                          Open Protected PDF
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === "quiz" && (
                <CourseQuizPanel
                  course={course}
                  progress={progress}
                  onSubmit={(answers) => store.submitLmsQuiz(course.id, answers)}
                />
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#E8EAF1] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#182033]">Course Curriculum</h3>
            <span className="text-xs font-semibold text-[#168B79] tabular-nums">{pct}%</span>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold tracking-wider text-[#778096] uppercase">
              Recorded Tutorials
            </p>
            {course.videos.map((v, idx) => {
              const watched = progress?.completedVideoIds.includes(v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveVideoIndex(idx)}
                  className={`flex w-full items-center justify-between rounded-lg border p-2.5 text-left text-xs ${
                    activeVideoIndex === idx
                      ? "border-[#6258D9] bg-[#6258D9]/5 text-[#182033]"
                      : "border-[#E8EAF1] hover:bg-[#F5F6FA]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <PlayCircle className="h-4 w-4 shrink-0 text-[#6258D9]" />
                    <span>
                      {idx + 1}. {v.title}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-[#778096]">
                    <span>{v.durationMinutes}m</span>
                    {watched && <CheckCircle2 className="h-3.5 w-3.5 text-[#168B79]" />}
                  </span>
                </button>
              );
            })}
            <p className="pt-3 text-[11px] font-semibold tracking-wider text-[#778096] uppercase">
              PDF Materials
            </p>
            {course.pdfs.map((pdf) => (
              <button
                key={pdf.id}
                type="button"
                onClick={() => {
                  store.markPdfOpened(course.id, pdf.id);
                  setOpenPdf(pdf);
                }}
                className="flex w-full items-center justify-between rounded-lg border border-[#E8EAF1] p-2.5 text-left text-xs hover:bg-[#F5F6FA]"
              >
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-[#168B79]" />
                  <span>{pdf.title}</span>
                </span>
                {progress?.openedPdfIds.includes(pdf.id) && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#168B79]" />
                )}
              </button>
            ))}
            <p className="pt-3 text-[11px] font-semibold tracking-wider text-[#778096] uppercase">
              Assessment
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className="flex w-full items-center justify-between rounded-lg border border-[#E8EAF1] p-2.5 text-left text-xs hover:bg-[#F5F6FA]"
            >
              <span className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 shrink-0 text-[#D99A28]" />
                <span>Course Quiz ({course.quiz.length} Qs)</span>
              </span>
              {progress?.quizScore !== undefined && (
                <span className="font-semibold text-[#168B79]">
                  {progress.quizScore}/{progress.quizTotal}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <Dialog
        open={Boolean(openPdf)}
        onClose={() => setOpenPdf(null)}
        title={openPdf?.title ?? "PDF Viewer"}
        subtitle={openPdf ? `${openPdf.fileName} · Protected In-App Reader` : undefined}
      >
        {openPdf && (
          <div className="space-y-3 text-xs">
            {openPdf.fileKey && pdfSignedUrl ? (
              <iframe
                src={`${pdfSignedUrl}#toolbar=0&navpanes=0`}
                title={openPdf.title}
                className="h-[60vh] w-full rounded-xl border border-[#E8EAF1]"
              />
            ) : (
              <div className="rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4 leading-relaxed text-[#182033]">
                <p className="font-semibold">
                  {openPdf.fileKey ? "Loading signed PDF preview..." : "Document Summary (Metadata Preview):"}
                </p>
                <p className="mt-2">{openPdf.summary}</p>
                <p className="mt-3 text-[#778096]">
                  Authenticated learner access verified. Direct file download is disabled.
                </p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              {openPdf.fileKey && pdfSignedUrl && (
                <a
                  href={pdfSignedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-[#E8EAF1] px-4 py-2 font-medium text-[#182033]"
                >
                  Open in New Tab
                </a>
              )}
              <button
                type="button"
                onClick={() => setOpenPdf(null)}
                className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
              >
                Close Reader
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}
