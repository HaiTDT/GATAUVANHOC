"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, type AdminExamSummary } from "@/lib/api";
import { ErrorMessage, PageHeader } from "@/components/ui";

export default function AdminExamsPage() {
  const [exams, setExams] = useState<AdminExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getAdminExams();
      setExams(data);
    } catch (err: any) {
      setError(err?.message || "Không thể tải danh sách đề kiểm tra.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return exams;
    return exams.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.categoryLabel.toLowerCase().includes(q)
    );
  }, [exams, search]);

  const handleTogglePublish = async (exam: AdminExamSummary) => {
    setBusyId(exam.id);
    setError("");
    setNotice("");
    try {
      const updated = await api.togglePublishAdminExam(exam.id);
      setExams((prev) =>
        prev.map((item) =>
          item.id === exam.id ? { ...item, published: updated.published } : item
        )
      );
      setNotice(
        updated.published
          ? `Đã công bố đề "${exam.title}".`
          : `Đã ẩn đề "${exam.title}".`
      );
    } catch (err: any) {
      setError(err?.message || "Không thể thay đổi trạng thái công bố.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (exam: AdminExamSummary) => {
    setBusyId(exam.id);
    setError("");
    setNotice("");
    try {
      await api.duplicateAdminExam(exam.id);
      setNotice(`Đã nhân bản đề "${exam.title}" thành bản nháp chưa công bố.`);
      await load();
    } catch (err: any) {
      setError(err?.message || "Không thể nhân bản đề.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (exam: AdminExamSummary) => {
    const msg =
      exam.submissionsCount > 0
        ? `Đề "${exam.title}" hiện có ${exam.submissionsCount} bài nộp của học sinh. Xóa đề sẽ xóa toàn bộ bài nộp này! Bạn có chắc chắn muốn xóa không?`
        : `Xác nhận xóa đề "${exam.title}"?`;

    if (!window.confirm(msg)) return;

    setBusyId(exam.id);
    setError("");
    setNotice("");
    try {
      await api.deleteAdminExam(exam.id, exam.submissionsCount > 0);
      setExams((prev) => prev.filter((item) => item.id !== exam.id));
      setNotice(`Đã xóa đề "${exam.title}".`);
    } catch (err: any) {
      setError(err?.message || "Không thể xóa đề.");
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = async (exam: AdminExamSummary) => {
    setBusyId(exam.id);
    setError("");
    try {
      await api.downloadAdminExamCsv(exam.id, exam.title);
    } catch (err: any) {
      setError(err?.message || "Không thể xuất bảng điểm CSV.");
    } finally {
      setBusyId(null);
    }
  };

  const totalSubmissions = exams.reduce((sum, e) => sum + e.submissionsCount, 0);
  const publishedCount = exams.filter((e) => e.published).length;
  const strictCount = exams.filter((e) => e.examMode === "STRICT").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <PageHeader
          title="Quản lý Kho đề kiểm tra"
          description="Soạn đề đọc hiểu (trắc nghiệm + tự luận theo khung), nhập PDF/Word tự động, giám sát thi nghiêm ngặt và chấm bài."
        />
        <div className="flex flex-wrap gap-3 mb-6 md:mb-6">
          <Link
            href="/admin/exams/import"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-primary text-primary text-sm font-bold hover:bg-pearl transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-lg">upload_file</span>
            Nhập PDF / Word → Tạo đề
          </Link>
          <Link
            href="/admin/exams/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-colors shadow-md"
          >
            <span className="material-symbols-outlined text-lg">add</span>
            Tạo đề mới
          </Link>
        </div>
      </div>

      {/* Stat summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Tổng số đề</p>
          <p className="text-3xl font-headline font-extrabold text-stone-900 mt-1">{exams.length}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Đang công bố</p>
          <p className="text-3xl font-headline font-extrabold text-emerald-700 mt-1">
            {publishedCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
            Chế độ nghiêm ngặt
          </p>
          <p className="text-3xl font-headline font-extrabold text-amber-700 mt-1">{strictCount}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-stone-400">Tổng bài nộp</p>
          <p className="text-3xl font-headline font-extrabold text-primary mt-1">
            {totalSubmissions}
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {notice}
        </div>
      )}

      {/* Search bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-lg">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm đề theo tiêu đề hoặc thể loại..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-stone-500 text-sm">Đang tải danh sách đề...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <span className="material-symbols-outlined text-5xl text-stone-300">quiz</span>
            <p className="text-stone-500 text-sm">
              Chưa có đề kiểm tra nào. Hãy bấm <b>Tạo đề mới</b> hoặc <b>Nhập PDF / Word</b>.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-5">Đề kiểm tra</th>
                  <th className="py-3.5 px-4">Cấu trúc & Thời gian</th>
                  <th className="py-3.5 px-4 text-center">Bài nộp</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filtered.map((exam) => {
                  const locked = exam.submissionsCount > 0;
                  const isBusy = busyId === exam.id;

                  return (
                    <tr key={exam.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-bold text-stone-900">{exam.title}</div>
                        <div className="text-xs text-stone-500 mt-0.5 flex flex-wrap items-center gap-2">
                          <span>{exam.categoryLabel}</span>
                          <span>·</span>
                          <span>{exam.allowGuest ? "Mở cho khách" : "Cần đăng nhập"}</span>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs text-stone-600">
                        <div className="font-semibold text-stone-800">{exam.minutes} phút</div>
                        <div className="mt-0.5">
                          {exam.mcCount} TN ({exam.mcMaxScore}đ) + {exam.essayCount} TL (
                          {exam.essayMaxScore}đ)
                        </div>
                      </td>

                      <td className="py-4 px-4 text-center">
                        <Link
                          href={`/admin/exams/${exam.id}/submissions`}
                          className="inline-flex items-center justify-center min-w-[36px] px-2.5 py-1 rounded-full bg-pearl text-primary font-bold text-xs hover:bg-primary hover:text-white transition-colors"
                        >
                          {exam.submissionsCount}
                        </Link>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              exam.published
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-stone-100 text-stone-600 border border-stone-200"
                            }`}
                          >
                            {exam.published ? "Đang mở" : "Đã ẩn"}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              exam.examMode === "STRICT" ? "text-amber-700" : "text-stone-500"
                            }`}
                          >
                            {exam.examMode === "STRICT"
                              ? `🛡️ Nghiêm ngặt (${exam.violationLimit} lỗi)`
                              : "Luyện tập"}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2 text-xs font-bold">
                          {!locked ? (
                            <Link
                              href={`/admin/exams/${exam.id}/edit`}
                              className="px-2.5 py-1.5 rounded-lg bg-pearl/70 text-primary hover:bg-pearl"
                            >
                              ✏️ Sửa đề
                            </Link>
                          ) : (
                            <span
                              title="Đề đã có bài nộp nên bị khóa sửa để bảo vệ kết quả chấm. Dùng nút Nhân bản để tạo bản mới."
                              className="px-2.5 py-1.5 rounded-lg bg-stone-100 text-stone-400 cursor-not-allowed"
                            >
                              🔒 Khóa sửa
                            </span>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDuplicate(exam)}
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                          >
                            Nhân bản
                          </button>

                          <Link
                            href={`/admin/exams/${exam.id}/submissions`}
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-primary hover:bg-pearl/50"
                          >
                            Xem bài
                          </Link>

                          <Link
                            href={`/exams/${exam.id}`}
                            target="_blank"
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100"
                          >
                            Xem đề
                          </Link>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleExportCsv(exam)}
                            className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                          >
                            CSV
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTogglePublish(exam)}
                            className={`px-2.5 py-1.5 rounded-lg border disabled:opacity-50 ${
                              exam.published
                                ? "border-amber-200 text-amber-800 hover:bg-amber-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {exam.published ? "Ẩn đề" : "Công bố"}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(exam)}
                            className="px-2 py-1.5 rounded-lg text-red-600 hover:bg-red-50 disabled:opacity-50"
                            title="Xóa đề"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
