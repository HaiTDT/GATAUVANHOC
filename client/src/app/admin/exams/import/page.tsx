"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type AiImportStatus, type ImportedExamDraft } from "@/lib/api";
import ExamEditorForm from "@/components/admin/ExamEditorForm";
import { ErrorMessage } from "@/components/ui";

export default function AdminImportExamPage() {
  const [status, setStatus] = useState<AiImportStatus | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"mixed" | "mc" | "essay">("mixed");
  const [mcCount, setMcCount] = useState(8);
  const [essayCount, setEssayCount] = useState(4);
  const [provider, setProvider] = useState<"auto" | "gemini" | "openai" | "none">("auto");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<ImportedExamDraft | null>(null);

  useEffect(() => {
    api
      .getAdminExamImportStatus()
      .then((res) => {
        setStatus(res);
        if (!res.gemini && !res.openai) {
          setProvider("none");
        }
      })
      .catch(() => {});
  }, []);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!file) {
      setError("Vui lòng chọn một tệp PDF, DOCX hoặc TXT.");
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setError("Tệp vượt quá giới hạn 12 MB.");
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("mode", mode);
      formData.append("mcCount", String(mode === "essay" ? 0 : mcCount));
      formData.append("essayCount", String(mode === "mc" ? 0 : essayCount));
      formData.append("provider", provider);

      const result = await api.importAdminExamFile(formData);
      setDraft(result);
    } catch (err: any) {
      setError(err?.message || "Không thể trích xuất tệp.");
    } finally {
      setLoading(false);
    }
  };

  if (draft) {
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
            Rà soát bản nháp đề kiểm tra
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Kiểm tra lại văn bản đọc hiểu, câu hỏi và đáp án trước khi lưu vào hệ thống.
          </p>
        </div>

        <ExamEditorForm
          importedDraft={draft}
          onResetImport={() => {
            setDraft(null);
            setFile(null);
          }}
        />
      </div>
    );
  }

  const anyAiAvailable = Boolean(status?.gemini || status?.openai);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link
          href="/admin/exams"
          className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 mb-2"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          Quản lý kho đề
        </Link>
        <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
          Công cụ giáo viên
        </p>
        <h1 className="font-headline text-2xl md:text-3xl font-extrabold text-stone-900 mt-1">
          Nhập PDF / Word → Tạo đề tự động
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          Tải lên tệp Word (.docx), PDF có lớp văn bản hoặc .txt. Hệ thống xử lý trong bộ nhớ (không
          lưu file) và chuyển sang trình chỉnh sửa ở chế độ ẩn để cô rà soát.
        </p>
      </div>

      {/* Live AI Provider Status */}
      {status && (
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span
            className={`px-3 py-1.5 rounded-xl border ${
              status.gemini
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-stone-100 border-stone-200 text-stone-500"
            }`}
          >
            Google Gemini ({status.geminiModel}): {status.gemini ? "Sẵn sàng" : "Chưa cấu hình"}
          </span>
          <span
            className={`px-3 py-1.5 rounded-xl border ${
              status.openai
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-stone-100 border-stone-200 text-stone-500"
            }`}
          >
            OpenAI ({status.openaiModel}): {status.openai ? "Sẵn sàng" : "Chưa cấu hình"}
          </span>
        </div>
      )}

      <ErrorMessage message={error} />

      <form
        onSubmit={handleExtract}
        className="bg-white rounded-2xl p-6 md:p-8 border border-stone-200 shadow-sm space-y-6"
      >
        <div>
          <label className="block text-sm font-bold text-stone-800 mb-2">
            1. Chọn tài liệu (.pdf, .docx, .txt)
          </label>
          <div className="border-2 border-dashed border-stone-300 rounded-2xl p-6 text-center hover:border-primary/60 transition-colors bg-stone-50/70">
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              required
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-stone-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-primary file:text-white hover:file:bg-primary/90 cursor-pointer"
            />
            <p className="text-xs text-stone-500 mt-3">
              Giới hạn tối đa 12 MB, PDF tối đa 80 trang. File PDF dạng ảnh scan cần OCR trước khi
              tải lên; file Word cũ (.doc) hãy lưu thành .docx.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              2. Dạng đề
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as any)}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm font-medium"
            >
              <option value="mixed">Kết hợp TN & Tự luận</option>
              <option value="mc">Chỉ trắc nghiệm</option>
              <option value="essay">Chỉ tự luận</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Số câu trắc nghiệm
            </label>
            <input
              type="number"
              min={0}
              max={30}
              disabled={mode === "essay"}
              value={mode === "essay" ? 0 : mcCount}
              onChange={(e) => setMcCount(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Số câu tự luận
            </label>
            <input
              type="number"
              min={0}
              max={20}
              disabled={mode === "mc"}
              value={mode === "mc" ? 0 : essayCount}
              onChange={(e) => setEssayCount(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
            3. Chế độ xử lý & Bộ máy AI
          </label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as any)}
            className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm font-medium"
          >
            {anyAiAvailable && (
              <option value="auto">
                Tự động dùng AI (ưu tiên Google Gemini → dự phòng OpenAI)
              </option>
            )}
            {status?.gemini && (
              <option value="gemini">Google Gemini ({status.geminiModel})</option>
            )}
            {status?.openai && <option value="openai">OpenAI ({status.openaiModel})</option>}
            <option value="none">
              Không dùng AI – Chỉ tách câu hỏi & đáp án có sẵn trong tài liệu
            </option>
          </select>

          {!anyAiAvailable ? (
            <div className="mt-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              Máy chủ chưa thiết lập <code>GEMINI_API_KEY</code> hay <code>OPENAI_API_KEY</code>.
              Chế độ tách thủ công vẫn hoạt động với các tệp có sẵn câu hỏi (<code>Câu 1.</code>,{" "}
              <code>A. B. C. D.</code> và <code>Đáp án: A</code>).
            </div>
          ) : (
            <p className="text-xs text-stone-500 mt-2 leading-relaxed">
              Khi bật AI, nội dung văn bản trích xuất được gửi đến nhà cung cấp AI đã chọn để soạn
              bản nháp câu hỏi, 4 phương án và gợi ý tự luận. Với bài thơ/đoạn thơ, hệ thống tự động
              giữ nguyên từng dòng thơ, khổ thơ và thụt đầu dòng như bản gốc (không gộp thành văn
              xuôi). Giáo viên luôn cần kiểm tra lại đáp án trước khi công bố.
            </p>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            <span className="material-symbols-outlined text-lg">
              {loading ? "hourglass_top" : "auto_fix_high"}
            </span>
            {loading ? "Đang trích xuất & soạn bản nháp..." : "Trích xuất & tạo bản nháp →"}
          </button>
        </div>
      </form>

      <div className="bg-pearl/50 rounded-2xl p-5 border border-primary/15 text-xs text-stone-700 space-y-1.5">
        <p className="font-bold text-stone-900">Quy trình an toàn 5 bước</p>
        <p>
          ① Tải file tài liệu → ② Chọn dạng câu hỏi & bộ máy AI → ③ Rà soát, chỉnh sửa câu hỏi &
          đáp án trong trình soạn đề → ④ Lưu đề ở chế độ <b>Ẩn</b> → ⑤ Kiểm tra lại rồi mới bấm{" "}
          <b>Công bố</b>.
        </p>
      </div>
    </div>
  );
}
