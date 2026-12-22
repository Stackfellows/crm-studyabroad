"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  ArrowLeft,
  Send,
  Lock,
  Headphones,
  Highlighter,
  Mic,
  Square,
  FileText,
  Play,
} from "lucide-react";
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
  audioFileKey?: string | null;
  imageFileKey?: string | null;
  durationMinutes: number;
  prepSeconds?: number;
  speakSeconds?: number;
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
  const [started, setStarted] = useState<boolean>(Boolean(searchParams.get("attemptId")));
  const [test, setTest] = useState<IeltsMockTest | null>(null);
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [lockedSections, setLockedSections] = useState<Record<number, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [speakingAudioKeys, setSpeakingAudioKeys] = useState<Record<string, string>>({});
  const [sectionSecondsLeft, setSectionSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);

  // Media URLs for current section
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [audioPlayedOnce, setAudioPlayedOnce] = useState<Record<string, boolean>>({});
  const [audioPlayingId, setAudioPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Reading highlights per section
  const [highlights, setHighlights] = useState<Record<string, string[]>>({});
  const passageRef = useRef<HTMLDivElement | null>(null);

  // Speaking cue-card prep/speak timers & mic recording
  const [speakingPhase, setSpeakingPhase] = useState<"idle" | "prep" | "speak" | "done">("idle");
  const [phaseSeconds, setPhaseSeconds] = useState(0);
  const [recordingQId, setRecordingQId] = useState<string | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [draftRestored, setDraftRestored] = useState(false);

  useEffect(() => {
    void apiJson<IeltsMockTest>(`/api/v1/ielts/tests/${testId}`)
      .then(async (t) => {
        setTest(t);
        let restoredSec = t.sections.length > 0 ? t.sections[0].durationMinutes * 60 : 0;

        if (attemptId) {
          try {
            const existing = await apiJson<
              AttemptResult & {
                answers?: Record<string, string>;
                speakingAudioKeys?: Record<string, string> | null;
                deadlineAt?: string | null;
              }
            >(`/api/v1/ielts/attempts/${attemptId}`);
            if (existing.status !== "In Progress") {
              setResult(existing);
              setDraftRestored(true);
              return;
            }
            const draftRaw = window.localStorage.getItem(`edupath_ielts_draft_${attemptId}`);
            const draft = draftRaw ? (JSON.parse(draftRaw) as {
              answers?: Record<string, string>;
              speakingAudioKeys?: Record<string, string>;
              activeSectionIdx?: number;
              lockedSections?: Record<number, boolean>;
              sectionDeadlineMs?: number;
            }) : null;

            const mergedAnswers = { ...(existing.answers ?? {}), ...(draft?.answers ?? {}) };
            const mergedAudio = { ...(existing.speakingAudioKeys ?? {}), ...(draft?.speakingAudioKeys ?? {}) };
            if (Object.keys(mergedAnswers).length > 0) setAnswers(mergedAnswers);
            if (Object.keys(mergedAudio).length > 0) setSpeakingAudioKeys(mergedAudio);
            if (draft?.lockedSections) setLockedSections(draft.lockedSections);

            const idx = typeof draft?.activeSectionIdx === "number" && draft.activeSectionIdx < t.sections.length
              ? draft.activeSectionIdx
              : 0;
            setActiveSectionIdx(idx);

            const serverRem = existing.deadlineAt
              ? Math.max(0, Math.floor((new Date(existing.deadlineAt).getTime() - Date.now()) / 1000))
              : null;
            const localRem = draft?.sectionDeadlineMs
              ? Math.max(0, Math.floor((draft.sectionDeadlineMs - Date.now()) / 1000))
              : (t.sections[idx]?.durationMinutes ?? 30) * 60;
            restoredSec = serverRem !== null ? Math.min(serverRem, localRem) : localRem;
          } catch {
            // Fall back to fresh section timer if attempt fetch fails
          }
        }
        setSectionSecondsLeft(restoredSec);
        setDraftRestored(true);
      })
      .catch((err) => store.pushToast((err as Error).message, "error"));
  }, [testId, attemptId]);

  const currentSection = test?.sections[activeSectionIdx];

  // Fetch signed URLs for section audio/image when section changes
  useEffect(() => {
    setAudioUrl(null);
    setImageUrl(null);
    setSpeakingPhase("idle");
    setPhaseSeconds(0);
    if (!currentSection) return;
    if (currentSection.audioFileKey) {
      void apiJson<{ url: string }>(`/api/v1/ielts/files/url?key=${encodeURIComponent(currentSection.audioFileKey)}`)
        .then((r) => setAudioUrl(r.url))
        .catch(() => {});
    }
    if (currentSection.imageFileKey) {
      void apiJson<{ url: string }>(`/api/v1/ielts/files/url?key=${encodeURIComponent(currentSection.imageFileKey)}`)
        .then((r) => setImageUrl(r.url))
        .catch(() => {});
    }
  }, [currentSection?.id]);

  const startOfficialTest = async () => {
    if (!test) return;
    try {
      if (!attemptId) {
        const res = await apiJson<{ id: string }>(`/api/v1/ielts/tests/${test.id}/start`, {
          method: "POST",
          body: JSON.stringify({}),
        });
        setAttemptId(res.id);
      }
      if (test.sections.length > 0) {
        setSectionSecondsLeft(test.sections[0].durationMinutes * 60);
      }
      setStarted(true);
    } catch (err) {
      store.pushToast((err as Error).message, "error");
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!test || submitting) return;
    setSubmitting(true);
    try {
      let activeAttemptId = attemptId;
      if (!activeAttemptId) {
        const startedAttempt = await apiJson<{ id: string }>(`/api/v1/ielts/tests/${test.id}/start`, {
          method: "POST",
          body: JSON.stringify({}),
        });
        activeAttemptId = startedAttempt.id;
        setAttemptId(activeAttemptId);
      }
      const res = await apiJson<AttemptResult>(`/api/v1/ielts/attempts/${activeAttemptId}/submit`, {
        method: "POST",
        body: JSON.stringify({
          answers,
          ...(Object.keys(speakingAudioKeys).length > 0 ? { speakingAudioKeys } : {}),
        }),
      });
      if (activeAttemptId) {
        window.localStorage.removeItem(`edupath_ielts_draft_${activeAttemptId}`);
      }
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
  }, [test, attemptId, answers, speakingAudioKeys, submitting, store]);

  const persistDraft = useCallback(
    (nextIdx: number, nextLocked: Record<number, boolean>, nextSec: number) => {
      if (!attemptId || result) return;
      try {
        window.localStorage.setItem(
          `edupath_ielts_draft_${attemptId}`,
          JSON.stringify({
            answers,
            speakingAudioKeys,
            activeSectionIdx: nextIdx,
            lockedSections: nextLocked,
            sectionDeadlineMs: Date.now() + nextSec * 1000,
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [attemptId, result, answers, speakingAudioKeys]
  );

  // Auto-save draft locally and to backend while test is In Progress
  useEffect(() => {
    if (!started || !attemptId || result || !draftRestored) return;
    persistDraft(activeSectionIdx, lockedSections, sectionSecondsLeft);
    const t = window.setTimeout(() => {
      void apiJson(`/api/v1/ielts/attempts/${attemptId}/draft`, {
        method: "PATCH",
        body: JSON.stringify({
          answers,
          ...(Object.keys(speakingAudioKeys).length > 0 ? { speakingAudioKeys } : {}),
        }),
      }).catch(() => {});
    }, 2500);
    return () => window.clearTimeout(t);
  }, [started, attemptId, result, draftRestored, answers, speakingAudioKeys, activeSectionIdx, lockedSections]);

  // Warn before closing or refreshing tab mid-test
  useEffect(() => {
    if (!started || result) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [started, result]);

  const lockAndAdvance = useCallback(() => {
    if (!test) return;
    const nextLocked = { ...lockedSections, [activeSectionIdx]: true };
    setLockedSections(nextLocked);
    if (attemptId) {
      void apiJson(`/api/v1/ielts/attempts/${attemptId}/draft`, {
        method: "PATCH",
        body: JSON.stringify({
          answers,
          ...(Object.keys(speakingAudioKeys).length > 0 ? { speakingAudioKeys } : {}),
        }),
      }).catch(() => {});
    }
    if (activeSectionIdx < test.sections.length - 1) {
      const nextIdx = activeSectionIdx + 1;
      const nextSec = test.sections[nextIdx].durationMinutes * 60;
      setActiveSectionIdx(nextIdx);
      setSectionSecondsLeft(nextSec);
      persistDraft(nextIdx, nextLocked, nextSec);
    } else {
      void handleSubmit();
    }
  }, [test, activeSectionIdx, lockedSections, attemptId, answers, speakingAudioKeys, persistDraft, handleSubmit]);

  // Per-section strict countdown timer
  useEffect(() => {
    if (!test || !started || result || sectionSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSectionSecondsLeft((s) => {
        if (s <= 1) {
          lockAndAdvance();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [test, started, result, sectionSecondsLeft, lockAndAdvance]);

  // Speaking Cue-Card prep & speak countdown
  useEffect(() => {
    if (speakingPhase !== "prep" && speakingPhase !== "speak") return;
    if (phaseSeconds <= 0) {
      if (speakingPhase === "prep") {
        const speakSec = currentSection?.speakSeconds || 120;
        setSpeakingPhase("speak");
        setPhaseSeconds(speakSec);
      } else {
        setSpeakingPhase("done");
      }
      return;
    }
    const t = window.setTimeout(() => setPhaseSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [speakingPhase, phaseSeconds, currentSection]);

  const startRecording = async (questionId: string) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        setUploadingAudio(true);
        try {
          const target = await apiJson<{ key: string; uploadUrl: string; headers: Record<string, string> }>(
            "/api/v1/ielts/upload-url",
            {
              method: "POST",
              body: JSON.stringify({
                kind: "speaking",
                fileName: `speaking-${questionId}.webm`,
                mimeType: blob.type || "audio/webm",
                sizeBytes: blob.size,
              }),
            }
          );
          const putRes = await fetch(target.uploadUrl, {
            method: "PUT",
            headers: target.headers,
            body: blob,
            credentials: "include",
          });
          if (!putRes.ok) throw new Error(`Audio upload failed (${putRes.status})`);
          setSpeakingAudioKeys((prev) => ({ ...prev, [questionId]: target.key }));
          store.pushToast("Speaking audio recorded & saved", "success");
        } catch (err) {
          store.pushToast((err as Error).message, "error");
        } finally {
          setUploadingAudio(false);
        }
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setRecordingQId(questionId);
    } catch {
      store.pushToast("Microphone access denied or unavailable. You can still type your response.", "error");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecordingQId(null);
  };

  const highlightSelection = () => {
    if (!currentSection) return;
    const sel = window.getSelection()?.toString().trim();
    if (!sel || sel.length < 2) {
      store.pushToast("Select text in the passage first to highlight", "info");
      return;
    }
    setHighlights((prev) => ({
      ...prev,
      [currentSection.id]: Array.from(new Set([...(prev[currentSection.id] ?? []), sel])),
    }));
  };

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

  const mm = String(Math.floor(sectionSecondsLeft / 60)).padStart(2, "0");
  const ss = String(sectionSecondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-5">
      <PageHeader
        title={test.title}
        subtitle={`${test.moduleType} · ${answeredCount}/${totalQuestions} answered`}
        breadcrumbs={["IELTS Mock Tests", test.moduleType]}
        actions={
          <div className="flex items-center gap-2">
            {started && !result && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3 py-1.5 text-xs font-semibold tabular-nums text-[#182033]">
                <Clock className="h-3.5 w-3.5 text-[#6258D9]" />
                Section Timer: {mm}:{ss}
              </span>
            )}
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-base font-semibold text-[#182033]">
              <CheckCircle2 className="h-5 w-5 text-[#168B79]" />
              <span>Mock Test {result.status}</span>
            </div>
            <a
              href={`/api/v1/ielts/attempts/${result.id}/trf.pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#168B79] bg-[#168B79]/10 px-3.5 py-2 font-semibold text-[#168B79] hover:bg-[#168B79]/20"
            >
              <FileText className="h-4 w-4" />
              Download Official TRF (PDF)
            </a>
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
      ) : !started ? (
        <div className="rounded-xl border border-[#E8EAF1] bg-white p-6 text-xs">
          <h2 className="text-base font-semibold text-[#182033]">Official Computer-Delivered IELTS Instructions</h2>
          <p className="mt-1 text-[#778096]">{test.description}</p>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-[#182033]">
            <li>Sections run sequentially in official order. Once a section is completed or its timer expires, it locks automatically.</li>
            <li><strong>Listening:</strong> Audio plays <strong>once only</strong> (no pause or replay).</li>
            <li><strong>Reading & Writing:</strong> Split-screen view with passage highlighting and live word count (no spellcheck).</li>
            <li><strong>Speaking:</strong> Includes Cue-Card preparation & speaking timers with optional microphone recording.</li>
          </ul>
          <div className="mt-4 grid gap-2 sm:grid-cols-4">
            {test.sections.map((s, idx) => (
              <div key={s.id} className="rounded-lg border border-[#E8EAF1] bg-[#F5F6FA] p-3">
                <div className="font-semibold text-[#182033]">{idx + 1}. {s.skill}</div>
                <div className="mt-0.5 text-[11px] text-[#778096]">{s.durationMinutes} mins · {s.questions.length} items</div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => void startOfficialTest()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-5 py-2.5 font-semibold text-white hover:bg-[#5248c7]"
            >
              <Play className="h-4 w-4" />
              Start Official Mock Test
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E8EAF1] bg-white p-3 text-xs">
            {test.sections.map((s, idx) => {
              const isLocked = Boolean(lockedSections[idx]);
              const isActive = activeSectionIdx === idx;
              return (
                <div
                  key={s.id}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold ${
                    isActive
                      ? "bg-[#6258D9] text-white"
                      : isLocked
                        ? "bg-[#F5F6FA] text-[#778096] opacity-70"
                        : "bg-[#F5F6FA] text-[#778096]"
                  }`}
                >
                  {isLocked && <Lock className="h-3 w-3" />}
                  <span>{idx + 1}. {s.skill}</span>
                </div>
              );
            })}
            <span className="ml-auto text-[11px] text-[#778096]">
              Sequential mode: previous sections cannot be reopened
            </span>
          </div>

          {currentSection && (
            <div className="grid gap-5 lg:grid-cols-2">
              {/* Left Split-Screen Pane: Audio / Image / Passage / Notes */}
              <div className="rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs lg:max-h-[75vh] lg:overflow-y-auto">
                <div className="flex items-center justify-between">
                  <StatusBadge label={currentSection.skill} />
                  {currentSection.skill === "Reading" && (
                    <button
                      type="button"
                      onClick={highlightSelection}
                      className="inline-flex items-center gap-1 rounded border border-[#E8EAF1] px-2.5 py-1 text-[11px] font-medium text-[#182033] hover:bg-[#F5F6FA]"
                    >
                      <Highlighter className="h-3.5 w-3.5 text-[#D99A28]" />
                      Highlight Selection
                    </button>
                  )}
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#182033]">{currentSection.title}</h3>
                <p className="mt-1 text-[#778096]">{currentSection.instructions}</p>

                {currentSection.skill === "Listening" && audioUrl && (
                  <div className="mt-4 rounded-xl border border-[#6258D9]/30 bg-[#6258D9]/5 p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#182033]">
                        <Headphones className="h-4 w-4 text-[#6258D9]" />
                        Official Listening Audio (Play Once Only)
                      </span>
                      {audioPlayedOnce[currentSection.id] ? (
                        <span className="text-[11px] font-semibold text-[#168B79]">Audio Completed</span>
                      ) : audioPlayingId === currentSection.id ? (
                        <span className="text-[11px] font-semibold text-[#6258D9]">Playing (1 of 1)...</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAudioPlayingId(currentSection.id);
                            void audioRef.current?.play();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#6258D9] px-3 py-1.5 font-medium text-white"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Play Audio
                        </button>
                      )}
                    </div>
                    <audio
                      ref={audioRef}
                      src={audioUrl}
                      onEnded={() => {
                        setAudioPlayingId(null);
                        setAudioPlayedOnce((p) => ({ ...p, [currentSection.id]: true }));
                      }}
                      className="hidden"
                    />
                  </div>
                )}

                {imageUrl && (
                  <div className="mt-4 overflow-hidden rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-2">
                    <img src={imageUrl} alt={currentSection.title} className="max-h-80 w-full object-contain" />
                  </div>
                )}

                {currentSection.skill === "Speaking" && (
                  <div className="mt-4 rounded-xl border border-[#3B82F6]/30 bg-[#3B82F6]/5 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#182033]">Cue Card Timers</span>
                      {speakingPhase === "idle" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSpeakingPhase("prep");
                            setPhaseSeconds(currentSection.prepSeconds || 60);
                          }}
                          className="rounded-lg bg-[#3B82F6] px-3 py-1 text-[11px] font-medium text-white"
                        >
                          Start Prep ({currentSection.prepSeconds || 60}s)
                        </button>
                      ) : (
                        <span className="font-semibold tabular-nums text-[#3B82F6]">
                          {speakingPhase === "prep"
                            ? `Prep Time: ${phaseSeconds}s`
                            : speakingPhase === "speak"
                              ? `Speaking Time: ${phaseSeconds}s`
                              : "Speaking Time Complete"}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div
                  ref={passageRef}
                  className="mt-4 whitespace-pre-wrap rounded-xl border border-[#E8EAF1] bg-[#F5F6FA] p-4 leading-relaxed text-[#182033] select-text"
                >
                  {currentSection.passageOrPrompt}
                </div>

                {(highlights[currentSection.id]?.length ?? 0) > 0 && (
                  <div className="mt-3 rounded-lg border border-[#D99A28]/30 bg-[#D99A28]/10 p-3">
                    <div className="mb-1 font-semibold text-[#8A5A00]">Highlighted Excerpts</div>
                    <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-[#182033]">
                      {highlights[currentSection.id].map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right Split-Screen Pane: Questions & Answer Sheet */}
              <div className="space-y-4 rounded-xl border border-[#E8EAF1] bg-white p-5 text-xs lg:max-h-[75vh] lg:overflow-y-auto">
                {currentSection.questions.map((q, qIdx) => {
                  const val = answers[q.id] ?? "";
                  const wordCount = val.trim() ? val.trim().split(/\s+/).length : 0;
                  const minTarget = qIdx === 0 && currentSection.skill === "Writing" ? 150 : 250;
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
                          spellCheck={false}
                          onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                          placeholder="Type your exact answer..."
                          className="mt-2.5 w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
                        />
                      )}

                      {q.questionType === "Essay" && (
                        <div className="mt-2.5">
                          <textarea
                            rows={10}
                            value={val}
                            spellCheck={false}
                            autoCorrect="off"
                            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                            placeholder="Write your response here (spellcheck disabled per official IELTS)..."
                            className="w-full rounded-lg border border-[#E8EAF1] p-3 leading-relaxed"
                          />
                          <div className="mt-1 flex items-center justify-between text-[11px]">
                            <span className="text-[#778096]">Recommended minimum: {minTarget} words</span>
                            <span className={`font-semibold ${wordCount >= minTarget ? "text-[#168B79]" : "text-[#D99A28]"}`}>
                              Word count: {wordCount}
                            </span>
                          </div>
                        </div>
                      )}

                      {q.questionType === "SpeakingPrompt" && (
                        <div className="mt-2.5 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {recordingQId === q.id ? (
                              <button
                                type="button"
                                onClick={stopRecording}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D95757] px-3 py-1.5 font-medium text-white"
                              >
                                <Square className="h-3.5 w-3.5" />
                                Stop Recording
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={uploadingAudio}
                                onClick={() => void startRecording(q.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3 py-1.5 font-medium text-white disabled:opacity-60"
                              >
                                <Mic className="h-3.5 w-3.5" />
                                {uploadingAudio ? "Uploading..." : speakingAudioKeys[q.id] ? "Re-record Speaking" : "Record Speaking Answer"}
                              </button>
                            )}
                            {speakingAudioKeys[q.id] && (
                              <span className="text-[11px] font-semibold text-[#168B79]">Audio Saved ✓</span>
                            )}
                          </div>
                          <textarea
                            rows={4}
                            value={val}
                            onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                            placeholder="Optional notes or typed transcript..."
                            className="w-full rounded-lg border border-[#E8EAF1] p-3 leading-relaxed"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex items-center justify-end border-t border-[#E8EAF1] pt-3">
                  {activeSectionIdx < test.sections.length - 1 ? (
                    <button
                      type="button"
                      onClick={lockAndAdvance}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Lock & Next Section
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmit()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#168B79] px-4 py-2 font-medium text-white disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {submitting ? "Submitting..." : "Submit Official Mock Test"}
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
