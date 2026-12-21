import { IS_API_MODE, apiJson } from "@/lib/api-client";
import type { LmsCourse } from "@/types/domain";
import { uid, withPersist, type DemoStore, type GetSlice, type SetSlice } from "../types";

export function createLmsSlice(
  set: SetSlice,
  get: GetSlice
): Pick<
  DemoStore,
  | "createLmsCourse"
  | "addLmsVideo"
  | "addLmsPdf"
  | "addLmsQuizQuestion"
  | "assignLmsCourse"
  | "markVideoWatched"
  | "markPdfOpened"
  | "submitLmsQuiz"
> {
  const sync = (path: string, body: unknown) => {
    if (!IS_API_MODE) return;
    void apiJson(path, { method: "POST", body: JSON.stringify(body) })
      .then(() => get().refreshFromServer(get().activeBranchId))
      .catch((err) => {
        get().pushToast((err as Error).message, "error");
        void get().refreshFromServer(get().activeBranchId);
      });
  };

  return {
    createLmsCourse: (input) => {
      const state = get();
      const course: LmsCourse = {
        id: uid("crs"),
        organizationId: state.organization.id,
        branchId: state.activeBranchId === "all" ? "br-london" : state.activeBranchId,
        title: input.title,
        description: input.description,
        thumbnailLabel: input.thumbnailLabel || "COURSE",
        thumbnailColor: input.thumbnailColor || "from-[#6258D9] to-[#4338CA]",
        category: input.category,
        instructorId: state.currentUserId,
        assignedStaffIds: [state.currentUserId],
        assignedStudentIds: [],
        videos: input.youtubeUrl.trim()
          ? [{ id: uid("vid"), title: input.youtubeTitle || "Introduction Video", youtubeUrl: input.youtubeUrl.trim(), durationMinutes: input.durationMinutes || 10 }]
          : [],
        pdfs: input.pdfTitle.trim()
          ? [{ id: uid("pdf"), title: input.pdfTitle.trim(), fileName: input.pdfFileName.trim() || "Course_Material.pdf", fileSize: "1.2 MB", summary: "Attached PDF learning material." }]
          : [],
        quiz: [],
        createdAt: new Date().toISOString(),
      };
      withPersist(set, (s) => ({ lmsCourses: [course, ...s.lmsCourses] }));
      get().pushToast(`Course "${course.title}" created`, "success");
      sync("/api/v1/lms/courses", {
        ...input,
        thumbnailLabel: input.thumbnailLabel || "COURSE",
        thumbnailColor: input.thumbnailColor || "from-[#6258D9] to-[#4338CA]",
        youtubeTitle: input.youtubeTitle || "Introduction Video",
        youtubeUrl: input.youtubeUrl || "https://www.youtube.com/watch?v=M7lc1UVf-VE",
        durationMinutes: input.durationMinutes || 10,
        pdfTitle: input.pdfTitle || "Course Guide",
        pdfFileName: input.pdfFileName || "Course_Material.pdf",
        branchId: course.branchId,
      });
    },

    addLmsVideo: (courseId, title, youtubeUrl, durationMinutes, options) => {
      const cleanUrl = youtubeUrl.trim();
      const fileKey = options?.fileKey?.trim();
      if (!title.trim() || (!cleanUrl && !fileKey)) return;
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId
            ? {
                ...c,
                videos: [
                  ...c.videos,
                  {
                    id: uid("vid"),
                    title: title.trim(),
                    youtubeUrl: cleanUrl || undefined,
                    fileKey: fileKey || undefined,
                    fileSize: options?.fileSize,
                    durationMinutes,
                  },
                ],
              }
            : c
        ),
      }));
      get().pushToast("Tutorial video added to course", "success");
      sync(`/api/v1/lms/courses/${courseId}/videos`, {
        title: title.trim(),
        ...(cleanUrl ? { youtubeUrl: cleanUrl } : {}),
        ...(fileKey ? { fileKey } : {}),
        ...(options?.fileSize ? { fileSize: options.fileSize } : {}),
        durationMinutes,
      });
    },

    addLmsPdf: (courseId, title, fileName, summary, options) => {
      if (!title.trim()) return;
      const fileKey = options?.fileKey?.trim();
      const fileSize = options?.fileSize || "980 KB";
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId
            ? {
                ...c,
                pdfs: [
                  ...c.pdfs,
                  {
                    id: uid("pdf"),
                    title: title.trim(),
                    fileName: fileName.trim() || "Document.pdf",
                    fileSize,
                    summary: summary.trim() || "Attached learning PDF.",
                    fileKey: fileKey || undefined,
                  },
                ],
              }
            : c
        ),
      }));
      get().pushToast("PDF material attached", "success");
      sync(`/api/v1/lms/courses/${courseId}/pdfs`, {
        title: title.trim(),
        fileName: fileName.trim() || "Document.pdf",
        summary: summary.trim(),
        ...(fileKey ? { fileKey } : {}),
        fileSize,
      });
    },

    addLmsQuizQuestion: (courseId, q) => {
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId ? { ...c, quiz: [...c.quiz, { ...q, id: uid("q") }] } : c
        ),
      }));
      get().pushToast("Quiz question added", "success");
      sync(`/api/v1/lms/courses/${courseId}/quiz-questions`, q);
    },

    assignLmsCourse: (courseId, staffIds, studentIds) => {
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId ? { ...c, assignedStaffIds: staffIds, assignedStudentIds: studentIds } : c
        ),
      }));
      get().pushToast("Course assignments updated", "success");
      sync(`/api/v1/lms/courses/${courseId}/assign`, { staffIds, studentIds });
    },

    markVideoWatched: (courseId, videoId) => {
      const state = get();
      const learnerId = state.currentUserId;
      const course = state.lmsCourses.find((c) => c.id === courseId);
      if (!course) return;
      withPersist(set, (s) => {
        const existing = s.lmsProgress.find((p) => p.courseId === courseId && p.learnerId === learnerId);
        if (existing) {
          const nextVideos = Array.from(new Set([...existing.completedVideoIds, videoId]));
          const done = nextVideos.length >= course.videos.length && (course.quiz.length === 0 || existing.quizScore !== undefined);
          return {
            lmsProgress: s.lmsProgress.map((p) =>
              p.id === existing.id ? { ...p, completedVideoIds: nextVideos, completed: done, updatedAt: new Date().toISOString() } : p
            ),
          };
        }
        return {
          lmsProgress: [
            ...s.lmsProgress,
            { id: uid("prog"), courseId, learnerId, completedVideoIds: [videoId], openedPdfIds: [], completed: false, updatedAt: new Date().toISOString() },
          ],
        };
      });
      get().pushToast("Video marked as watched", "success");
      sync(`/api/v1/lms/courses/${courseId}/progress/video`, { videoId });
    },

    markPdfOpened: (courseId, pdfId) => {
      const learnerId = get().currentUserId;
      withPersist(set, (s) => {
        const existing = s.lmsProgress.find((p) => p.courseId === courseId && p.learnerId === learnerId);
        if (existing) {
          const nextPdfs = Array.from(new Set([...existing.openedPdfIds, pdfId]));
          return {
            lmsProgress: s.lmsProgress.map((p) =>
              p.id === existing.id ? { ...p, openedPdfIds: nextPdfs, updatedAt: new Date().toISOString() } : p
            ),
          };
        }
        return {
          lmsProgress: [
            ...s.lmsProgress,
            { id: uid("prog"), courseId, learnerId, completedVideoIds: [], openedPdfIds: [pdfId], completed: false, updatedAt: new Date().toISOString() },
          ],
        };
      });
      sync(`/api/v1/lms/courses/${courseId}/progress/pdf`, { pdfId });
    },

    submitLmsQuiz: (courseId, answers) => {
      const state = get();
      const course = state.lmsCourses.find((c) => c.id === courseId);
      if (!course) return { score: 0, total: 0 };
      const total = course.quiz.length;
      const score = course.quiz.reduce((acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc), 0);
      const learnerId = state.currentUserId;

      withPersist(set, (s) => {
        const existing = s.lmsProgress.find((p) => p.courseId === courseId && p.learnerId === learnerId);
        if (existing) {
          const done = existing.completedVideoIds.length >= course.videos.length;
          return {
            lmsProgress: s.lmsProgress.map((p) =>
              p.id === existing.id ? { ...p, quizScore: score, quizTotal: total, completed: done, updatedAt: new Date().toISOString() } : p
            ),
          };
        }
        return {
          lmsProgress: [
            ...s.lmsProgress,
            { id: uid("prog"), courseId, learnerId, completedVideoIds: [], openedPdfIds: [], quizScore: score, quizTotal: total, completed: course.videos.length === 0, updatedAt: new Date().toISOString() },
          ],
        };
      });
      get().pushToast(`Quiz submitted: ${score} / ${total}`, "success");
      sync(`/api/v1/lms/courses/${courseId}/quiz/submit`, { answers });
      return { score, total };
    },
  };
}
