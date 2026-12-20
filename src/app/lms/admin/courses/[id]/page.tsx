"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, PlayCircle } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader } from "@/components/ui/primitives";
import { CourseStudioPanel } from "@/features/lms/CourseStudioPanel";

export default function LmsAdminCourseStudioPage() {
  const params = useParams<{ id: string }>();
  const store = useDemoStore();
  const course = store.lmsCourses.find((c) => c.id === params.id);

  if (!course) {
    return (
      <div className="rounded-xl border border-[#E8EAF1] bg-white p-8 text-center text-xs">
        <p className="font-semibold text-[#182033]">Course not found.</p>
        <Link href="/lms/admin" className="mt-3 inline-block text-[#6258D9] underline">
          Back to LMS Admin Studio
        </Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Studio · ${course.title}`}
        subtitle="Manage YouTube tutorial videos, PDF materials, MCQ/True-False quizzes, and learner assignments"
        breadcrumbs={["Learning (LMS)", "Admin Studio", course.thumbnailLabel]}
        actions={
          <>
            <Link
              href={`/lms/courses/${course.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Preview as Learner</span>
            </Link>
            <Link
              href="/lms/admin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6258D9] px-3 py-2 text-xs font-medium text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Courses</span>
            </Link>
          </>
        }
      />
      <CourseStudioPanel course={course} />
    </div>
  );
}
