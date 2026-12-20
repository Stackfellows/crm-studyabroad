import type { LmsCourse } from "@/types/domain";

export function toYoutubeEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}?rel=0&modestbranding=1`;
    }
    const v = u.searchParams.get("v");
    if (v) {
      return `https://www.youtube.com/embed/${v}?rel=0&modestbranding=1`;
    }
    if (url.includes("/embed/")) return url;
  } catch {
    // Fallback
  }
  return "https://www.youtube.com/embed/M7lc1UVf-VE?rel=0&modestbranding=1";
}

export function getCourseProgressPercent(
  course: LmsCourse,
  completedVideos: string[],
  quizScore?: number
): number {
  const totalSteps = Math.max(1, course.videos.length + (course.quiz.length > 0 ? 1 : 0));
  const doneSteps = completedVideos.length + (quizScore !== undefined ? 1 : 0);
  return Math.min(100, Math.round((doneSteps / totalSteps) * 100));
}
