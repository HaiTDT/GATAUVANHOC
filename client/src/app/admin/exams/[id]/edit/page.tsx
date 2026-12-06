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

      {exam && exam.submissionsCount > 0 ? (
        <div className="max-w-2xl bg-white rounded-2xl p-8 border border-amber-200 shadow-sm space-y-4">
          <div className="flex items-center gap-3 text-amber-800">
            <span className="material-symbols-outlined text-3xl">lock</span>
            <h2 className="font-headline font-bold text-lg">Đề đã khóa chỉnh sửa</h2>
          </div>
          <p className="text-sm text-stone-600 leading-relaxed">
            Đề <b>{exam.title}</b> hiện đã có <b>{exam.submissionsCount} bài nộp</b> của học sinh
            nên hệ thống khóa sửa câu hỏi, đáp án và cấu hình thi nhằm bảo vệ tính chính xác của kết
            quả đã chấm.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              disabled={cloning}
              onClick={handleDuplicateAndEdit}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold shadow hover:bg-primary/90 disabled:opacity-50"
            >
              {cloning ? "Đang nhân bản..." : "Nhân bản thành đề mới để chỉnh sửa"}
            </button>
            <Link
              href={`/admin/exams/${exam.id}/submissions`}
              className="px-5 py-2.5 rounded-xl border border-stone-200 text-stone-700 text-sm font-bold hover:bg-stone-50"
            >
              Xem danh sách bài nộp
            </Link>
          </div>
        </div>
      ) : (
        exam && <ExamEditorForm initialExam={exam} />
      )}
    </div>
  );
}
