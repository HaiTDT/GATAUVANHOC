"use client";

import Link from "next/link";
import ExamEditorForm from "@/components/admin/ExamEditorForm";

export default function AdminNewExamPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/exams"
          className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 mb-2"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Quản lý kho đề
        </Link>
        <h1 className="font-headline text-2xl md:text-3xl font-extrabold text-stone-900">
          Tạo bài kiểm tra mới
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          Đề mới mặc định ở chế độ ẩn để cô xem lại trước khi công bố cho học sinh.
        </p>
      </div>

      <ExamEditorForm />
    </div>
  );
}
