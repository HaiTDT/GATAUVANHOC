"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { api, type AdminExamSubmissionItem } from "@/lib/api";
import { ErrorMessage } from "@/components/ui";

export default function AdminExamSubmissionsPage() {
  const params = useParams();
  const examId = String(params?.id || "");

  const [examInfo, setExamInfo] = useState<{
    id: string;
    title: string;
    categoryLabel: string;
    minutes: number;
    examMode: "PRACTICE" | "STRICT";
    mcMaxScore: number;
    essayMaxScore: number;
    maxScore: number;
    violationLimit: number;
  } | null>(null);
  const [submissions, setSubmissions] = useState<AdminExamSubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "GRADED">("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!examId) return;
    let mounted = true;
    setLoading(true);
    api
      .getAdminExamSubmissions(examId)
      .then((res) => {
        if (!mounted) return;
        setExamInfo(res.exam);
        setSubmissions(res.submissions);
      })
      .catch((err: any) => {
        if (mounted) setError(err?.message || "Không thể tải danh sách bài nộp.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [examId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q) ||
        (s.userEmail || "").toLowerCase().includes(q)
      );
    });
  }, [submissions, statusFilter, search]);

  const handleExportCsv = async () => {
    if (!examInfo) return;
    setExporting(true);
    setError("");
    try {
      await api.downloadAdminExamCsv(examInfo.id, examInfo.title);
    } catch (err: any) {
      setError(err?.message || "Không thể xuất CSV.");
    } finally {
      setExporting(false);
    }
  };

  const formatTimeVn = (iso: string) =>
    new Date(iso).toLocaleString("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour12: false
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Link
            href="/admin/exams"
            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 mb-2"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Quản lý kho đề
          </Link>
          <h1 className="font-headline text-2xl md:text-3xl font-extrabold text-stone-900">
            {examInfo?.title || "Danh sách bài nộp"}
          </h1>
          {examInfo && (
            <p className="text-sm text-stone-500 mt-1">
              {examInfo.categoryLabel} · {examInfo.minutes} phút · Thang {examInfo.maxScore} điểm
              (TN {examInfo.mcMaxScore} + TL {examInfo.essayMaxScore}) ·{" "}
              {examInfo.examMode === "STRICT" ? "🛡️ Chế độ nghiêm ngặt" : "Luyện tập"}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={exporting || !examInfo}
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-bold shadow hover:bg-primary/90 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-lg">download</span>
          {exporting ? "Đang xuất..." : "Xuất bảng điểm CSV"}
        </button>
      </div>

      <ErrorMessage message={error} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-lg">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên học sinh, lớp, email..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="inline-flex rounded-xl bg-white border border-stone-200 p-1 self-start">
          {(
            [
              { id: "ALL", label: `Tất cả (${submissions.length})` },
              {
                id: "PENDING",
                label: `Chờ chấm (${submissions.filter((s) => s.status === "PENDING").length})`
              },
              {
                id: "GRADED",
                label: `Đã chấm (${submissions.filter((s) => s.status === "GRADED").length})`
              }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                statusFilter === tab.id
                  ? "bg-pearl text-primary"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-stone-500 text-sm">Đang tải bài nộp...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-stone-500 text-sm">
            Chưa có bài nộp nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs font-bold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-5">Học sinh</th>
                  <th className="py-3.5 px-3">Lớp</th>
                  <th className="py-3.5 px-3">Thời gian nộp (VN)</th>
                  <th className="py-3.5 px-3">Trắc nghiệm</th>
                  <th className="py-3.5 px-3">Tự luận</th>
                  <th className="py-3.5 px-3">Tổng</th>
                  <th className="py-3.5 px-3 text-center">Vi phạm</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-bold text-stone-900">{s.studentName}</div>
                      <div className="text-xs text-stone-400">
                        {s.userEmail || "Khách (không đăng nhập)"}
                      </div>
                    </td>
                    <td className="py-4 px-3 font-medium text-stone-700">{s.className}</td>
                    <td className="py-4 px-3 text-xs text-stone-600">
                      <div>{formatTimeVn(s.submittedAt)}</div>
                      {s.isLate && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded bg-red-50 text-red-700 font-bold text-[10px]">
                          Nộp quá giờ
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-3 font-semibold text-stone-800">
                      {s.mcMaxScore > 0 ? `${s.mcScore} / ${s.mcMaxScore}` : "—"}
                    </td>
                    <td className="py-4 px-3">
                      {s.essayMaxScore === 0 ? (
                        <span className="text-stone-400">—</span>
                      ) : s.essayScore !== null ? (
                        <span className="font-semibold text-stone-800">
                          {s.essayScore} / {s.essayMaxScore}
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                          Chưa chấm
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-3 font-headline font-extrabold text-primary">
                      {s.totalScore !== null ? `${s.totalScore} / ${s.maxScore}` : "—"}
                    </td>
                    <td className="py-4 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          s.violations > 0
                            ? "bg-red-50 text-red-700 border border-red-200"
                            : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {s.violations}
                        {s.wasForced ? " (Tự nộp)" : ""}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        href={`/admin/exams/submissions/${s.id}`}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-colors"
                      >
                        {s.status === "PENDING" ? "Chấm bài →" : "Xem / Sửa →"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
