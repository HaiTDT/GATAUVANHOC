"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorMessage } from "@/components/ui";
import { api } from "@/lib/api";

const SubmissionTrendChart = dynamic(
  () => import("@/components/admin/SubmissionTrendChart"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full rounded-xl bg-stone-50 animate-pulse flex items-center justify-center text-xs text-stone-400">
        Đang tải biểu đồ...
      </div>
    )
  }
);

type Dashboard = {
  overview: Array<{ label: string; value: number }>;
  recentSubmissions: Array<{
    id: string;
    createdAt: string;
    status: string;
    user: { fullName: string; email: string };
    assignment: { title: string };
  }>;
  submissionTrend: Array<{ date: string; submissions: number }>;
};

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getAdminDashboard()
      .then(setDashboard)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Cannot load dashboard")
      );
  }, []);

  return (
    <div className="space-y-8">
      <ErrorMessage message={error} />
      {!dashboard ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-10 h-10 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {dashboard.overview.map((item, index) => {
              const icons = ["group", "menu_book", "pending_actions", "task_alt"];
              const colors = ["text-primary", "text-secondary", "text-amber-700", "text-secondary"];
              const bgColors = ["bg-primary-fixed", "bg-secondary-fixed", "bg-accent-soft", "bg-secondary-fixed"];
              
              return (
                <div key={item.label} className="bg-white p-6 rounded-2xl shadow-editorial border border-outline-variant/80 relative overflow-hidden group">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`w-12 h-12 ${bgColors[index]} rounded-xl flex items-center justify-center ${colors[index]} group-hover:scale-105 transition-transform duration-300`}>
                      <span className="material-symbols-outlined text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>{icons[index]}</span>
                    </div>
                  </div>
                  <h3 className="text-on-surface-variant text-xs font-bold uppercase tracking-wider">{item.label}</h3>
                  <div className="mt-1.5 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold font-headline text-on-surface">{item.value}</span>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white p-7 rounded-2xl shadow-editorial border border-outline-variant/80 flex flex-col h-[460px]">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-bold font-serif text-on-surface">Biểu đồ nộp bài</h2>
                  <p className="text-xs text-on-surface-variant mt-1">Số lượng bài tập được nộp trong 7 ngày gần nhất</p>
                </div>
                <Link href="/admin/submissions" className="text-primary text-xs font-bold hover:underline flex items-center gap-1">
                  Xem tất cả
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
              </div>
              <div className="flex-1 min-h-0">
                {dashboard.submissionTrend && (
                  <SubmissionTrendChart trend={dashboard.submissionTrend} />
                )}
              </div>
            </div>

            <div className="academy-gradient p-7 rounded-2xl shadow-editorial flex flex-col text-white relative overflow-hidden h-[460px]">
              <div className="relative z-10 flex flex-col h-full">
                <h2 className="text-2xl font-bold font-serif mb-1 leading-tight">Hoạt động gần đây</h2>
                <p className="text-xs text-amber-100/80">Bài làm mới nhất từ học sinh</p>
                
                <div className="mt-6 space-y-3.5 flex-1">
                  {dashboard.recentSubmissions.slice(0, 4).map((sub) => (
                    <div className="flex items-center justify-between border-b border-white/15 pb-3" key={sub.id}>
                      <div className="min-w-0 pr-4">
                        <p className="text-sm font-bold truncate text-white">{sub.user.fullName}</p>
                        <p className="text-xs text-amber-100/75 truncate mt-0.5">{sub.assignment.title}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${sub.status === 'GRADED' ? 'bg-white/20 text-white' : 'bg-accent/80 text-white'}`}>
                        {sub.status === 'GRADED' ? 'Đã chấm' : 'Chờ chấm'}
                      </span>
                    </div>
                  ))}
                  {dashboard.recentSubmissions.length === 0 && (
                    <p className="text-xs text-amber-100/75 italic pt-4">Chưa có bài nộp gần đây.</p>
                  )}
                </div>

                <Link
                  href="/admin/exams"
                  className="mt-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white text-primary-dark text-xs font-extrabold hover:bg-primary-fixed transition-colors"
                >
                  <span className="material-symbols-outlined text-base">quiz</span>
                  Mở quản lý Kho đề →
                </Link>
              </div>
            </div>
          </div>

          <section className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
            <div className="px-8 py-6 flex justify-between items-center border-b border-stone-100">
              <h2 className="text-xl font-bold font-headline text-stone-900">Bài nộp mới nhất</h2>
              <Link className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline" href="/admin/submissions">
                Tất cả bài nộp
                <span className="material-symbols-outlined text-sm">open_in_new</span>
              </Link>
            </div>
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-stone-50 text-stone-500 text-[11px] uppercase tracking-widest font-bold">
                    <th className="px-8 py-4">Học sinh</th>
                    <th className="px-8 py-4">Bài tập</th>
                    <th className="px-8 py-4">Thời gian</th>
                    <th className="px-8 py-4">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {dashboard.recentSubmissions.map((sub) => (
                    <tr className="hover:bg-stone-50 transition-colors" key={sub.id}>
                      <td className="px-8 py-5">
                        <p className="font-bold text-stone-900">{sub.user.fullName}</p>
                        <p className="text-[10px] text-stone-500 italic">{sub.user.email}</p>
                      </td>
                      <td className="px-8 py-5">
                        <span className="font-medium text-stone-700">{sub.assignment.title}</span>
                      </td>
                      <td className="px-8 py-5 text-stone-600">
                        {new Date(sub.createdAt).toLocaleString("vi-VN")}
                      </td>
                      <td className="px-8 py-5">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${sub.status === 'GRADED' ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-50 text-orange-600'}`}>
                          {sub.status === 'GRADED' ? 'Đã chấm' : 'Chờ chấm'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
