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
        assignedStaffIds: [state.currentUserId, "stf-4", "stf-8"],
        assignedStudentIds: ["stu-1"],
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
    },

    addLmsVideo: (courseId, title, youtubeUrl, durationMinutes) => {
      if (!title.trim() || !youtubeUrl.trim()) return;
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId
            ? { ...c, videos: [...c.videos, { id: uid("vid"), title: title.trim(), youtubeUrl: youtubeUrl.trim(), durationMinutes }] }
            : c
        ),
      }));
      get().pushToast("Tutorial video added to course", "success");
    },

    addLmsPdf: (courseId, title, fileName, summary) => {
      if (!title.trim()) return;
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId
            ? { ...c, pdfs: [...c.pdfs, { id: uid("pdf"), title: title.trim(), fileName: fileName.trim() || "Document.pdf", fileSize: "980 KB", summary: summary.trim() || "Attached learning PDF." }] }
            : c
        ),
      }));
      get().pushToast("PDF material attached", "success");
    },

    addLmsQuizQuestion: (courseId, q) => {
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId ? { ...c, quiz: [...c.quiz, { ...q, id: uid("q") }] } : c
        ),
      }));
      get().pushToast("Quiz question added", "success");
    },

    assignLmsCourse: (courseId, staffIds, studentIds) => {
      withPersist(set, (s) => ({
        lmsCourses: s.lmsCourses.map((c) =>
          c.id === courseId ? { ...c, assignedStaffIds: staffIds, assignedStudentIds: studentIds } : c
        ),
      }));
      get().pushToast("Course assignments updated", "success");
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
      return { score, total };
    },
  };
}
