"use client";

import React, { useState } from "react";
import { useDemoStore } from "@/store/demo-store";
import { Dialog } from "@/components/ui/primitives";
import type { LmsCourse } from "@/types/domain";

export function CreateCourseDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const store = useDemoStore();
  const [form, setForm] = useState({
    title: "",
    description: "",
    thumbnailLabel: "TRAINING",
    thumbnailColor: "from-[#6258D9] to-[#4338CA]",
    category: "Staff Onboarding" as LmsCourse["category"],
    youtubeTitle: "",
    youtubeUrl: "https://www.youtube.com/watch?v=M7lc1UVf-VE",
    durationMinutes: 12,
    pdfTitle: "",
    pdfFileName: "Training_Guide.pdf",
  });

  return (
    <Dialog open={open} onClose={onClose} title="Create LMS Course">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          store.createLmsCourse(form);
          onClose();
          setForm({ ...form, title: "", description: "", youtubeTitle: "", pdfTitle: "" });
        }}
        className="space-y-3 text-xs"
      >
        <div>
          <label className="mb-1 block font-medium">Course Title *</label>
          <input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          />
        </div>
        <div>
          <label className="mb-1 block font-medium">Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-medium">Thumbnail Badge</label>
            <input
              value={form.thumbnailLabel}
              onChange={(e) => setForm({ ...form, thumbnailLabel: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Category</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as LmsCourse["category"] })
              }
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            >
              <option value="Staff Onboarding">Staff Onboarding</option>
              <option value="Student Prep">Student Prep</option>
              <option value="Visa & Compliance">Visa & Compliance</option>
              <option value="CRM Operations">CRM Operations</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block font-medium">YouTube Video Title</label>
            <input
              value={form.youtubeTitle}
              onChange={(e) => setForm({ ...form, youtubeTitle: e.target.value })}
              placeholder="Intro Tutorial"
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">YouTube URL</label>
            <input
              value={form.youtubeUrl}
              onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
              className="w-full rounded-lg border border-[#E8EAF1] px-3 py-2"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E8EAF1] px-3.5 py-2"
          >
            Cancel
          </button>
          <button type="submit" className="rounded-lg bg-[#6258D9] px-4 py-2 font-medium text-white">
            Create Course
          </button>
        </div>
      </form>
    </Dialog>
  );
}
