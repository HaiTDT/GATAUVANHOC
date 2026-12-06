"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, type ExamSummary, type MyExamSubmission } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ErrorMessage } from "@/components/ui";

type ModeFilter = "ALL" | "PRACTICE" | "STRICT";

export default function ExamsCatalogClient({
  initialExams
}: {
  initialExams: ExamSummary[];
}) {
  const { user } = useAuth();
  const [exams, setExams] = useState<ExamSummary[]>(initialExams);
  const [myHistory, setMyHistory] = useState<MyExamSubmission[]>([]);
  const [loading, setLoading] = useState(initialExams.length === 0);
  const [error, setError] = useState("");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("ALL");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"catalog" | "history">("catalog");

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      // Only refetch catalog client-side if SSR had no data or user logged in (to load personal latest score)
      if (initialExams.length === 0 || user) {
        if (initialExams.length === 0) setLoading(true);
        try {
          const [list, history] = await Promise.all([
            api.getExams(),
            user ? api.getMyExamSubmissions().catch(() => []) : Promise.resolve([])
          ]);
          if (!mounted) return;
          setExams(list);
          if (user) setMyHistory(history);
        } catch (err: any) {
          if (mounted && initialExams.length === 0) {
            setError(err?.message || "Không thể tải danh sách đề kiểm tra.");
          }
        } finally {
          if (mounted) setLoading(false);
        }
      }
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, [user, initialExams.length]);

  const filteredExams = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return exams.filter((exam) => {
      if (modeFilter !== "ALL" && exam.examMode !== modeFilter) return false;
      if (!keyword) return true;
      return (
        exam.title.toLowerCase().includes(keyword) ||
        exam.categoryLabel.toLowerCase().includes(keyword) ||
        (exam.sourceAttribution || "").toLowerCase().includes(keyword)
      );
    });
  }, [exams, modeFilter, search]);

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl academy-gradient text-white p-8 md:p-14 shadow-editorial">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-24 w-64 h-64 rounded-full bg-amber-200/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 backdrop-blur text-[11px] font-bold uppercase tracking-[0.2em] text-amber-100 mb-4">
            <span className="material-symbols-outlined text-sm">quiz</span>
            Trạm luyện đề · Ga Tàu Văn Học
          </span>
          <h1 className="font-serif text-3xl md:text-5xl font-bold leading-tight mb-4">
            Mỗi ngày một chuyến tàu
            <br />
            <span className="italic text-amber-200 font-semibold">chinh phục môn Văn.</span>
          </h1>
          <p className="text-amber-50/90 text-sm md:text-base leading-relaxed max-w-2xl">
            Luyện đọc hiểu với bố cục văn bản song song, trắc nghiệm tự chấm điểm và khung tự luận
            hướng dẫn từng bước để giáo viên nhận xét chi tiết.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur text-xs font-semibold">
              {exams.length} đề đang mở
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/15 backdrop-blur text-xs font-semibold">
              {exams.filter((e) => e.examMode === "STRICT").length} đề kiểm tra nghiêm ngặt
            </div>
            {user?.role === "ADMIN" && (
              <Link
                href="/admin/exams"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-primary text-xs font-bold shadow hover:bg-pearl transition-colors"
              >
                <span className="material-symbols-outlined text-sm">edit_document</span>
                Quản lý đề (Giáo viên)
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Tabs & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === "catalog"
                ? "bg-primary text-white shadow-md"
                : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
            }`}
          >
            Kho đề luyện tập ({exams.length})
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeTab === "history"
                  ? "bg-primary text-white shadow-md"
                  : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50"
              }`}
            >
              Bài đã nộp ({myHistory.length})
            </button>
          )}
        </div>

        {activeTab === "catalog" && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-lg">
                search
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên đề, tác phẩm..."
                className="w-full sm:w-64 pl-9 pr-4 py-2.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="inline-flex rounded-xl bg-white border border-stone-200 p-1">
              {(
                [
                  { id: "ALL", label: "Tất cả" },
                  { id: "PRACTICE", label: "Luyện tập" },
                  { id: "STRICT", label: "Nghiêm ngặt" }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    modeFilter === tab.id
                      ? "bg-pearl text-primary"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-white border border-stone-200 p-6 animate-pulse space-y-4">
              <div className="h-5 w-32 bg-stone-200 rounded-full" />
              <div className="h-7 w-3/4 bg-stone-200 rounded-lg" />
              <div className="h-4 w-1/2 bg-stone-100 rounded" />
              <div className="h-11 w-full bg-stone-200 rounded-xl mt-auto" />
            </div>
          ))}
        </div>
      ) : activeTab === "history" && user ? (
        <div className="space-y-4">
          {myHistory.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 border-dashed">
              <span className="material-symbols-outlined text-5xl text-stone-300 mb-3">
                assignment
              </span>
              <p className="text-stone-600 font-medium">Bạn chưa nộp bài kiểm tra nào.</p>
            </div>
          ) : (
            myHistory.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-pearl text-primary text-[11px] font-bold uppercase tracking-wider">
                      {item.exam.categoryLabel}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.status === "GRADED"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {item.status === "GRADED" ? "Đã chấm điểm" : "Chờ chấm tự luận"}
                    </span>
                    {item.isLate && (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold">
                        Nộp quá giờ
                      </span>
                    )}
                  </div>
                  <h3 className="font-headline font-bold text-lg text-stone-900">
                    {item.exam.title}
                  </h3>
                  <p className="text-xs text-stone-500">
                    Lớp {item.className} · Nộp lúc{" "}
                    {new Date(item.submittedAt).toLocaleString("vi-VN")}
                  </p>
                  {item.feedback && (
                    <p className="mt-2 text-sm text-stone-700 bg-stone-50 border border-stone-200/70 rounded-xl px-4 py-2.5 italic">
                      Nhận xét của cô: “{item.feedback}”
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="text-xs text-stone-500 font-medium">
                      {item.mcMaxScore > 0 && (
                        <span>
                          TN: <b>{item.mcScore}</b>/{item.mcMaxScore}
                        </span>
                      )}
                      {item.mcMaxScore > 0 && item.essayMaxScore > 0 && " · "}
                      {item.essayMaxScore > 0 && (
                        <span>
                          TL:{" "}
                          <b>{item.essayScore !== null ? item.essayScore : "—"}</b>/
                          {item.essayMaxScore}
                        </span>
                      )}
                    </div>
                    <div className="text-2xl font-headline font-extrabold text-primary mt-0.5">
                      {item.totalScore !== null ? `${item.totalScore} / ${item.maxScore}` : "Đang chấm"}
                    </div>
                  </div>
                  <Link
                    href={`/exams/${item.examId}`}
                    className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    Mở đề
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200 border-dashed">
          <span className="material-symbols-outlined text-5xl text-stone-300 mb-3">menu_book</span>
          <p className="text-stone-600 font-medium">
            {exams.length === 0
              ? "Chưa có đề kiểm tra nào được công bố."
              : "Không tìm thấy đề phù hợp với bộ lọc hiện tại."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExams.map((exam) => (
            <article
              key={exam.id}
              className="bg-white rounded-2xl p-6 border border-outline-variant/80 shadow-editorial hover:shadow-editorial-hover hover:border-primary/40 hover:-translate-y-1 transition-all flex flex-col"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary-dark bg-primary-fixed px-3 py-1 rounded-lg">
                  {exam.categoryLabel} · {exam.minutes} phút
                </span>
                {exam.examMode === "STRICT" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-accent-soft text-amber-900 border border-amber-200">
                    <span className="material-symbols-outlined text-xs">shield</span>
                    Nghiêm ngặt
                  </span>
                ) : (
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-secondary-fixed text-secondary border border-secondary/20">
                    Luyện tập
                  </span>
                )}
              </div>

              <h2 className="font-serif font-bold text-xl text-on-surface leading-snug mb-2">
                {exam.title}
              </h2>

              {exam.sourceAttribution && (
                <p className="text-xs font-medium text-stone-500 mb-3 italic">
                  Văn bản: {exam.sourceAttribution}
                </p>
              )}

              <div className="text-sm text-stone-600 space-y-1 mb-5">
                <p className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base text-primary">fact_check</span>
                  <span>
                    {exam.mcCount > 0 ? `${exam.mcCount} câu trắc nghiệm` : ""}
                    {exam.mcCount > 0 && exam.essayCount > 0 ? " + " : ""}
                    {exam.essayCount > 0 ? `${exam.essayCount} câu tự luận` : ""}
                  </span>
                </p>
                <p className="flex items-center gap-2 text-xs text-stone-500">
                  <span className="material-symbols-outlined text-base text-stone-400">
                    {exam.allowGuest ? "public" : "lock"}
                  </span>
                  <span>
                    Thang {exam.maxScore} điểm ·{" "}
                    {exam.allowGuest ? "Mở cho học sinh & khách" : "Yêu cầu đăng nhập"}
                  </span>
                </p>
              </div>

              {exam.myLatestSubmission && (
                <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-200/70 text-xs flex items-center justify-between">
                  <span className="text-stone-600 font-medium">Lần làm gần nhất:</span>
                  <span className="font-bold text-primary">
                    {exam.myLatestSubmission.totalScore !== null
                      ? `${exam.myLatestSubmission.totalScore} / ${exam.myLatestSubmission.maxScore} điểm`
                      : `TN ${exam.myLatestSubmission.mcScore}/${exam.myLatestSubmission.mcMaxScore} (chờ chấm TL)`}
                  </span>
                </div>
              )}

              <div className="mt-auto pt-3 border-t border-stone-100">
                <Link
                  href={`/exams/${exam.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow-sm hover:bg-primary/90 transition-colors"
                >
                  <span>Bắt đầu làm bài</span>
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
