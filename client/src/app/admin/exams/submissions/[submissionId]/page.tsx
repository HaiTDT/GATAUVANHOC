"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, type AdminExamSubmissionDetail } from "@/lib/api";
import { ErrorMessage } from "@/components/ui";
import { normalizeExamRichHtml } from "@/lib/article-utils";

const OPTION_LETTERS = ["A", "B", "C", "D"];

export default function AdminExamSubmissionDetailPage() {
  const params = useParams();
  const submissionId = String(params?.submissionId || "");

  const [detail, setDetail] = useState<AdminExamSubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  const [essayScore, setEssayScore] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");

  const load = async () => {
    if (!submissionId) return;
    setLoading(true);
    setError("");
    try {
      const data = await api.getAdminExamSubmissionDetail(submissionId);
      setDetail(data);
      setEssayScore(data.essayScore !== null ? String(data.essayScore) : "");
      setFeedback(data.feedback || "");
    } catch (err: any) {
      setError(err?.message || "Không thể tải chi tiết bài nộp.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submissionId]);

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setError("");
    setSuccess("");

    const num = detail.essayMaxScore === 0 ? 0 : Number(essayScore);
    if (!Number.isFinite(num) || num < 0 || num > detail.essayMaxScore) {
      setError(`Điểm tự luận phải nằm trong khoảng 0 đến ${detail.essayMaxScore}.`);
      return;
    }

    setSaving(true);
    try {
      await api.gradeAdminExamSubmission(detail.id, num, feedback);
      setSuccess("Đã lưu điểm và nhận xét thành công!");
      await load();
    } catch (err: any) {
      setError(err?.message || "Không thể lưu kết quả chấm.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-stone-500 text-sm">Đang tải bài làm...</div>;
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <ErrorMessage message={error || "Không tìm thấy bài nộp."} />
        <Link href="/admin/exams" className="text-sm font-bold text-primary hover:underline">
          ← Quay lại quản lý kho đề
        </Link>
      </div>
    );
  }

  const mcQuestions = detail.questions.filter((q) => q.kind === "MC");
  const essayQuestions = detail.questions.filter((q) => q.kind === "ESSAY");

  const previewEssayNum = Number(essayScore);
  const previewTotal =
    essayScore !== "" && Number.isFinite(previewEssayNum)
      ? Math.round((detail.mcScore + previewEssayNum) * 100) / 100
      : detail.totalScore;

  const formatDuration = (sec: number | null | undefined) => {
    if (sec === null || sec === undefined) return "—";
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins} phút ${rem} giây`;
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
        <Link
          href={`/admin/exams/${detail.examId}/submissions`}
          className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Danh sách bài nộp – {detail.exam.title}
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-2xl font-extrabold text-stone-900">
              Bài làm: {detail.studentName}
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              Lớp <b>{detail.className}</b>
              {detail.userEmail && <span> · {detail.userEmail}</span>} · Nộp lúc{" "}
              <b>{detail.submittedAtVn}</b> (UTC+7)
            </p>
            <div className="flex flex-wrap gap-2 mt-2 text-xs font-bold">
              {detail.attempt && (
                <span className="px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700">
                  Thời gian làm: {formatDuration(detail.attempt.durationSeconds)}
                </span>
              )}
              {detail.isLate && (
                <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200">
                  Nộp quá giờ quy định
                </span>
              )}
              {detail.attempt?.forcedAt && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                  Tự nộp do vượt giới hạn vi phạm ({detail.attempt.forcedAtVn})
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-3 shrink-0">
            {detail.mcMaxScore > 0 && (
              <div className="px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-center">
                <p className="text-[10px] font-bold uppercase text-stone-400">Trắc nghiệm</p>
                <p className="text-lg font-headline font-extrabold text-stone-900">
                  {detail.mcScore} / {detail.mcMaxScore}
                </p>
              </div>
            )}
            <div className="px-4 py-2.5 rounded-xl bg-pearl border border-primary/20 text-center">
              <p className="text-[10px] font-bold uppercase text-primary">Tổng điểm</p>
              <p className="text-lg font-headline font-extrabold text-primary">
                {detail.totalScore !== null ? `${detail.totalScore} / ${detail.maxScore}` : "Chờ chấm"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ErrorMessage message={error} />
      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {success}
        </div>
      )}

      {/* Section I: Detailed MC Breakdown */}
      {mcQuestions.length > 0 && (
        <section className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="font-headline font-bold text-lg text-stone-900">
              I. Chi tiết phần Trắc nghiệm ({detail.mcScore}/{detail.mcMaxScore} điểm)
            </h2>
            <span className="text-xs font-bold text-stone-500">
              Đúng {mcQuestions.filter((q) => q.isCorrect).length}/{mcQuestions.length} câu
            </span>
          </div>

          <div className="space-y-3">
            {mcQuestions.map((q, idx) => (
              <div
                key={q.id}
                className={`p-4 rounded-xl border ${
                  q.isCorrect
                    ? "bg-emerald-50/40 border-emerald-200"
                    : "bg-red-50/40 border-red-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2 min-w-0">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <span className="font-bold text-sm text-stone-900 shrink-0">
                      Câu {idx + 1}.
                    </span>
                    <div
                      className="flex-1 min-w-0 text-sm font-semibold text-stone-900 exam-rich"
                      dangerouslySetInnerHTML={{ __html: normalizeExamRichHtml(q.prompt) }}
                    />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      q.isCorrect ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {q.isCorrect ? "Đúng" : q.selectedIndex === null ? "Bỏ trống" : "Sai"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {q.options.map((opt, optIdx) => {
                    const isRight = optIdx === q.correctIndex;
                    const isChosen = optIdx === q.selectedIndex;
                    return (
                      <div
                        key={optIdx}
                        className={`px-3 py-1.5 rounded-lg border ${
                          isRight
                            ? "bg-emerald-100/70 border-emerald-400 text-emerald-950 font-bold"
                            : isChosen
                            ? "bg-red-100/70 border-red-300 text-red-900 font-semibold"
                            : "bg-white border-stone-200 text-stone-600"
                        }`}
                      >
                        <b>{OPTION_LETTERS[optIdx]}.</b> {opt}
                        {isRight && " ✓"}
                        {isChosen && !isRight && " (HS chọn)"}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Section II: Guided Essay Answers */}
      {essayQuestions.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-headline font-bold text-lg text-stone-900">
            {mcQuestions.length > 0 ? "II. " : "I. "}Bài làm Tự luận theo khung (tối đa{" "}
            {detail.essayMaxScore} điểm)
          </h2>

          {essayQuestions.map((q, idx) => {
            const qNum = mcQuestions.length + idx + 1;
            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4"
              >
                <div className="flex items-start gap-2.5 border-b border-stone-100 pb-3 min-w-0">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-primary text-white text-xs font-bold shrink-0">
                    {qNum}
                  </span>
                  <div
                    className="flex-1 min-w-0 font-bold text-stone-900 text-base exam-rich"
                    dangerouslySetInnerHTML={{ __html: normalizeExamRichHtml(q.prompt) }}
                  />
                </div>

                <div className="space-y-3">
                  {q.steps.map((step, sIdx) => {
                    const responseText = q.stepResponses[sIdx] || "";
                    return (
                      <div
                        key={sIdx}
                        className="rounded-xl bg-stone-50 border border-stone-200/80 p-4 space-y-1.5"
                      >
                        <div className="font-bold text-sm text-stone-800">{step.label}</div>
                        {step.hint && (
                          <div className="text-xs text-stone-400">Gợi ý: {step.hint}</div>
                        )}
                        <p className="text-sm text-stone-900 whitespace-pre-wrap leading-relaxed pt-1 font-serif">
                          {responseText || (
                            <span className="italic text-stone-400 font-sans">Không trả lời</span>
                          )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Section III: Proctoring Event Log */}
      <section className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-headline font-bold text-lg text-stone-900 flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-700">shield</span>
            Nhật ký kiểm tra ({detail.violations} vi phạm được tính)
          </h2>
        </div>
        <p className="text-xs text-stone-500">
          Nhật ký chỉ phản ánh hành vi trình duyệt ghi nhận theo giờ Việt Nam (UTC+7), dùng làm tín
          hiệu để giáo viên xem xét, không phải bằng chứng tuyệt đối học sinh gian lận.
        </p>

        {detail.events.length === 0 ? (
          <p className="text-sm text-emerald-700 font-medium pt-1">
            Chưa ghi nhận bất kỳ sự kiện bất thường nào.
          </p>
        ) : (
          <div className="overflow-x-auto pt-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-stone-500 uppercase">
                  <th className="py-2.5 px-3">Thời gian (UTC+7)</th>
                  <th className="py-2.5 px-3">Sự kiện</th>
                  <th className="py-2.5 px-3">Phân loại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {detail.events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 px-3 font-mono text-stone-700">{ev.occurredAtVn}</td>
                    <td className="py-2.5 px-3 font-semibold text-stone-900">{ev.label}</td>
                    <td className="py-2.5 px-3">
                      {ev.counted ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-bold">
                          Tính vi phạm
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 font-medium">
                          Log tham khảo
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section IV: Grading Form */}
      <form
        onSubmit={handleGrade}
        className="bg-white rounded-2xl p-6 md:p-8 border border-stone-200 shadow-sm space-y-5 max-w-2xl"
      >
        <h2 className="font-headline font-bold text-lg text-stone-900">
          Chấm điểm & Nhận xét của giáo viên
        </h2>

        {detail.essayMaxScore > 0 && (
          <div className="space-y-1.5">
            <label className="block text-sm font-bold text-stone-700">
              Điểm tự luận (0 – {detail.essayMaxScore})
            </label>
            <div className="flex items-center gap-4">
              <input
                type="number"
                min={0}
                max={detail.essayMaxScore}
                step={0.1}
                required
                value={essayScore}
                onChange={(e) => setEssayScore(e.target.value)}
                placeholder={`VD: ${Math.min(detail.essayMaxScore, 5)}`}
                className="w-44 px-4 py-3 rounded-xl border border-stone-300 font-bold text-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              {previewTotal !== null && (
                <div className="text-sm text-stone-600">
                  Tổng điểm dự kiến:{" "}
                  <b className="text-primary text-lg">
                    {previewTotal} / {detail.maxScore}
                  </b>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-sm font-bold text-stone-700">Nhận xét của cô</label>
          <textarea
            rows={4}
            maxLength={3000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Nhập nhận xét chi tiết, ưu điểm và hướng cải thiện cho học sinh..."
            className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-7 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {saving ? "Đang lưu..." : "Lưu kết quả chấm"}
        </button>
      </form>
    </div>
  );
}
