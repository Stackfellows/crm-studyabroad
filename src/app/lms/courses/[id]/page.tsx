"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useDemoStore } from "@/store/demo-store";
import { PageHeader } from "@/components/ui/primitives";
import { CoursePlayerView } from "@/features/lms/CoursePlayerView";

export default function LmsCourseDetailPage() {
  const params = useParams<{ id: string }>();
  const store = useDemoStore();
  const course = store.lmsCourses.find((c) => c.id === params.id);

  if (!course) {
    return (
      <div className="rounded-xl border border-[#E8EAF1] bg-white p-8 text-center text-xs">
        <p className="font-semibold text-[#182033]">Course not found.</p>
        <Link href="/lms" className="mt-3 inline-block text-[#6258D9] underline">
          Back to Learning Portal
        </Link>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={course.title}
        subtitle={`${course.category} · ${course.videos.length} Videos · ${course.pdfs.length} PDFs · ${course.quiz.length} Quiz Questions`}
        breadcrumbs={["Learning (LMS)", "Courses", course.thumbnailLabel]}
        actions={
          <Link
            href="/lms"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8EAF1] bg-white px-3 py-2 text-xs font-medium text-[#182033] hover:bg-[#F5F6FA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Courses</span>
          </Link>
        }
      />
      <CoursePlayerView course={course} />
    </div>
  );
}
