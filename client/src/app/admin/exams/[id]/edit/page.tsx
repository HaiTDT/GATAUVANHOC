"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type AdminExamDetail } from "@/lib/api";
import ExamEditorForm from "@/components/admin/ExamEditorForm";
import { ErrorMessage } from "@/components/ui";

export default function AdminEditExamPage() {
  const params = useParams();
  const router = useRouter();
  const examId = String(params?.id || "");

  const [exam, setExam] = useState<AdminExamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cloning, setCloning] = useState(false);

  useEffect(() => {
    if (!examId) return;
    let mounted = true;
    api
      .getAdminExam(examId)
      .then((data) => {
        if (mounted) setExam(data);
      })
      .catch((err: any) => {
        if (mounted) setError(err?.message || "Không thể tải đề kiểm tra.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [examId]);

  const handleDuplicateAndEdit = async () => {
    if (!exam) return;
    setCloning(true);
    try {
      const cloned = await api.duplicateAdminExam(exam.id);
      router.push(`/admin/exams/${cloned.id}/edit`);
    } catch (err: any) {
      setError(err?.message || "Không thể nhân bản đề.");
      setCloning(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-stone-500 text-sm">Đang tải đề kiểm tra...</div>;
  }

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
          Chỉnh sửa đề kiểm tra
        </h1>
      </div>

      <ErrorMessage message={error} />

      {exam && exam.submissionsCount > 0 && (
        <div className="max-w-5xl bg-amber-50/80 rounded-2xl p-5 border border-amber-200/90 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-2xl text-amber-700 shrink-0 mt-0.5">
              warning
            </span>
            <div className="space-y-1">
              <h2 className="font-headline font-bold text-sm text-amber-950">
                Đề này đã có {exam.submissionsCount} bài nộp của học sinh
              </h2>
              <p className="text-xs text-amber-900/90 leading-relaxed">
                Cô vẫn có thể chỉnh sửa tiêu đề, văn bản đọc hiểu, câu hỏi, đáp án, thời gian và
                cấu hình thi bình thường — hệ thống giữ nguyên các câu trả lời đã nộp (trừ những
                câu hỏi cô xóa hẳn). Nếu muốn giữ bản gốc riêng, cô có thể nhân bản thành đề mới.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={cloning}
              onClick={handleDuplicateAndEdit}
              className="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100/70 disabled:opacity-50"
            >
              {cloning ? "Đang nhân bản..." : "Nhân bản thành đề mới"}
            </button>
            <Link
              href={`/admin/exams/${exam.id}/submissions`}
              className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 text-xs font-bold hover:bg-stone-50"
            >
              Xem {exam.submissionsCount} bài nộp
            </Link>
          </div>
        </div>
      )}

      {exam && <ExamEditorForm initialExam={exam} />}
    </div>
  );
}
