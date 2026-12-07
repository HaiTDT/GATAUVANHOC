"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  api,
  type AdminExamDetail,
  type ExamMode,
  type ExamQuestion,
  type ImportedExamDraft
} from "@/lib/api";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { ErrorMessage } from "@/components/ui";
import { normalizeExamRichHtml } from "@/lib/article-utils";

const OPTION_LETTERS = ["A", "B", "C", "D"];

interface ExamEditorFormProps {
  initialExam?: AdminExamDetail | null;
  importedDraft?: ImportedExamDraft | null;
  onResetImport?: () => void;
}

type EditableQuestion = {
  id?: string;
  localId: string;
  kind: "MC" | "ESSAY";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  steps: Array<{ label: string; hint: string }>;
};

let seq = 1;
const nextLocalId = () => `q_${Date.now()}_${seq++}`;

function toEditableQuestions(questions?: ExamQuestion[]): EditableQuestion[] {
  if (!questions || questions.length === 0) {
    return [
      {
        localId: nextLocalId(),
        kind: "MC",
        prompt: "",
        options: ["", "", "", ""],
        correctIndex: 0,
        explanation: "",
        steps: []
      },
      {
        localId: nextLocalId(),
        kind: "ESSAY",
        prompt: "",
        options: ["", "", "", ""],
        correctIndex: 0,
        explanation: "",
        steps: [
          { label: "Bước 1 – Nhận xét chung", hint: "Nêu ý chính trả lời trọng tâm câu hỏi." },
          { label: "Bước 2 – Dẫn chứng & phân tích", hint: "Trích dẫn chi tiết từ văn bản và lí giải." },
          { label: "Bước 3 – Đánh giá", hint: "Khái quát ý nghĩa hoặc liên hệ." }
        ]
      }
    ];
  }

  return questions.map((q) => ({
    id: q.id,
    localId: nextLocalId(),
    kind: q.kind,
    prompt: q.prompt || "",
    options:
      q.kind === "MC"
        ? [0, 1, 2, 3].map((i) => (q.options && q.options[i]) || "")
        : ["", "", "", ""],
    correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0,
    explanation: q.explanation || "",
    steps:
      q.kind === "ESSAY"
        ? q.steps && q.steps.length > 0
          ? q.steps.map((s) => ({ label: s.label || "", hint: s.hint || "" }))
          : [{ label: "Bước 1 – Trả lời", hint: "Viết câu trả lời rõ ràng, đủ ý." }]
        : []
  }));
}

export default function ExamEditorForm({
  initialExam,
  importedDraft,
  onResetImport
}: ExamEditorFormProps) {
  const router = useRouter();
  const isEdit = Boolean(initialExam);

  const [title, setTitle] = useState(initialExam?.title ?? importedDraft?.title ?? "");
  const [categoryLabel, setCategoryLabel] = useState(
    initialExam?.categoryLabel ?? importedDraft?.categoryLabel ?? "Đọc hiểu Ngữ văn"
  );
  const [sourceAttribution, setSourceAttribution] = useState(
    initialExam?.sourceAttribution ?? importedDraft?.sourceAttribution ?? ""
  );
  const [readingNotes, setReadingNotes] = useState(initialExam?.readingNotes ?? "");
  const [readingContent, setReadingContent] = useState(
    initialExam?.readingContent ?? importedDraft?.readingContent ?? ""
  );
  const [minutes, setMinutes] = useState<number>(initialExam?.minutes ?? 20);
  const [mcMaxScore, setMcMaxScore] = useState<number>(
    initialExam?.mcMaxScore ?? importedDraft?.mcMaxScore ?? 4
  );
  const [essayMaxScore, setEssayMaxScore] = useState<number>(
    initialExam?.essayMaxScore ?? importedDraft?.essayMaxScore ?? 6
  );

  const [examMode, setExamMode] = useState<ExamMode>(initialExam?.examMode ?? "PRACTICE");
  const [allowGuest, setAllowGuest] = useState<boolean>(initialExam?.allowGuest ?? true);
  const [showAnswersAfterSubmit, setShowAnswersAfterSubmit] = useState<boolean>(
    initialExam?.showAnswersAfterSubmit ?? true
  );
  const [violationLimit, setViolationLimit] = useState<number>(initialExam?.violationLimit ?? 3);
  const [blockPaste, setBlockPaste] = useState<boolean>(initialExam?.blockPaste ?? true);
  const [blockCopy, setBlockCopy] = useState<boolean>(initialExam?.blockCopy ?? true);
  const [requireFullscreen, setRequireFullscreen] = useState<boolean>(
    initialExam?.requireFullscreen ?? true
  );
  const [autoSubmit, setAutoSubmit] = useState<boolean>(initialExam?.autoSubmit ?? true);

  const [questions, setQuestions] = useState<EditableQuestion[]>(() =>
    toEditableQuestions(initialExam?.questions ?? importedDraft?.questions)
  );
  // Mount only ONE Quill rich-text editor at a time for question prompts (huge typing & render speedup!)
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [regradeSubmissions, setRegradeSubmissions] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const hasSubmissions = Boolean(isEdit && initialExam && initialExam.submissionsCount > 0);
  const originalQuestionIds = new Set(
    (initialExam?.questions || []).map((q) => q.id).filter(Boolean)
  );
  const keptQuestionIds = new Set(questions.map((q) => q.id).filter(Boolean));
  const removedExistingCount = Array.from(originalQuestionIds).filter(
    (id) => !keptQuestionIds.has(id)
  ).length;

  const mcCount = questions.filter((q) => q.kind === "MC").length;
  const essayCount = questions.filter((q) => q.kind === "ESSAY").length;
  const totalScorePreview =
    (mcCount > 0 ? Number(mcMaxScore) || 0 : 0) +
    (essayCount > 0 ? Number(essayMaxScore) || 0 : 0);

  const addMcQuestion = () => {
    const id = nextLocalId();
    setQuestions((prev) => [
      ...prev,
      {
        localId: id,
        kind: "MC",
        prompt: "",
        options: ["", "", "", ""],
        correctIndex: 0,
        explanation: "",
        steps: []
      }
    ]);
    setActivePromptId(id);
  };

  const addEssayQuestion = () => {
    const id = nextLocalId();
    setQuestions((prev) => [
      ...prev,
      {
        localId: id,
        kind: "ESSAY",
        prompt: "",
        options: ["", "", "", ""],
        correctIndex: 0,
        explanation: "",
        steps: [
          { label: "Bước 1 – Xác định yêu cầu", hint: "Xác định vấn đề và từ khóa trọng tâm." },
          { label: "Bước 2 – Dẫn chứng & phân tích", hint: "Chọn dẫn chứng phù hợp từ văn bản." },
          { label: "Bước 3 – Kết luận", hint: "Khẳng định ý nghĩa và bài học." }
        ]
      }
    ]);
    setActivePromptId(id);
  };

  const updateQuestion = (localId: string, updater: (q: EditableQuestion) => EditableQuestion) => {
    setQuestions((prev) => prev.map((q) => (q.localId === localId ? updater(q) : q)));
  };

  const removeQuestion = (localId: string) => {
    setQuestions((prev) => prev.filter((q) => q.localId !== localId));
  };

  const moveQuestion = (index: number, delta: -1 | 1) => {
    setQuestions((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Vui lòng nhập tiêu đề đề kiểm tra.");
      return;
    }

    if (questions.length === 0) {
      setError("Vui lòng thêm ít nhất một câu hỏi.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const plain = q.prompt.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
      if (!plain) {
        setError(`Câu số ${i + 1} chưa có nội dung câu hỏi.`);
        return;
      }
      if (q.kind === "MC" && q.options.some((opt) => !opt.trim())) {
        setError(`Câu trắc nghiệm số ${i + 1} cần điền đủ cả 4 phương án A, B, C, D.`);
        return;
      }
      if (q.kind === "ESSAY" && q.steps.filter((s) => s.label.trim()).length === 0) {
        setError(`Câu tự luận số ${i + 1} cần ít nhất một bước hướng dẫn.`);
        return;
      }
    }

    if (hasSubmissions && removedExistingCount > 0) {
      const ok = window.confirm(
        `Đề này đã có ${initialExam!.submissionsCount} bài nộp. Cô đang xóa ${removedExistingCount} câu hỏi cũ — phần trả lời của học sinh cho các câu bị xóa này sẽ bị gỡ bỏ (các câu còn lại vẫn giữ nguyên). Cô có chắc muốn lưu không?`
      );
      if (!ok) return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        categoryLabel: categoryLabel.trim() || "Đọc hiểu Ngữ văn",
        sourceAttribution: sourceAttribution.trim(),
        readingNotes: readingNotes.trim(),
        readingContent,
        minutes,
        mcMaxScore: mcCount > 0 ? mcMaxScore : 0,
        essayMaxScore: essayCount > 0 ? essayMaxScore : 0,
        examMode,
        allowGuest,
        showAnswersAfterSubmit,
        violationLimit,
        blockPaste,
        blockCopy,
        requireFullscreen,
        autoSubmit,
        regradeSubmissions: hasSubmissions ? regradeSubmissions : false,
        questions: questions.map((q, idx) => ({
          id: q.id,
          kind: q.kind,
          prompt: q.prompt,
          options: q.kind === "MC" ? q.options.map((o) => o.trim()) : undefined,
          correctIndex: q.kind === "MC" ? q.correctIndex : undefined,
          explanation: q.kind === "MC" ? q.explanation.trim() : undefined,
          steps:
            q.kind === "ESSAY"
              ? q.steps
                  .filter((s) => s.label.trim())
                  .map((s) => ({ label: s.label.trim(), hint: s.hint.trim() }))
              : undefined,
          sortOrder: idx
        }))
      };

      if (isEdit && initialExam) {
        await api.updateAdminExam(initialExam.id, payload);
      } else {
        await api.createAdminExam(payload);
      }

      router.push("/admin/exams");
    } catch (err: any) {
      setError(err?.message || "Không thể lưu đề kiểm tra.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-5xl">
      {importedDraft && (
        <div className="rounded-2xl p-5 bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-bold text-sm flex items-center gap-2">
              <span className="material-symbols-outlined text-lg">auto_awesome</span>
              Bản nháp đã được trích xuất thành công
            </p>
            <p className="text-xs leading-relaxed">
              {importedDraft.importNote} Đề mới sẽ được lưu ở chế độ <b>Ẩn</b>, cô có thể kiểm tra
              kỹ rồi mới bấm Công bố.
            </p>
          </div>
          {onResetImport && (
            <button
              type="button"
              onClick={onResetImport}
              className="px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100/60 shrink-0"
            >
              Nhập file khác
            </button>
          )}
        </div>
      )}

      <ErrorMessage message={error} />

      {/* Section 1: Basic Info & Metadata */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-stone-200 shadow-sm space-y-5">
        <h2 className="font-headline font-bold text-lg text-stone-900 border-b border-stone-100 pb-3">
          1. Thông tin chung & Thang điểm
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Tiêu đề đề kiểm tra *
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Đề 9 – Truyện Lục Vân Tiên"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Chủ đề / Thể loại hiển thị
            </label>
            <input
              type="text"
              maxLength={120}
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="Ví dụ: Truyện thơ Nôm · Đọc hiểu"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Nguồn văn bản / Tác giả (tùy chọn)
            </label>
            <input
              type="text"
              maxLength={200}
              value={sourceAttribution}
              onChange={(e) => setSourceAttribution(e.target.value)}
              placeholder="Ví dụ: Truyện Kiều – Nguyễn Du"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Thời gian làm bài (phút, 5–180)
            </label>
            <input
              type="number"
              min={5}
              max={180}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Điểm Trắc nghiệm
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                disabled={mcCount === 0}
                value={mcCount === 0 ? 0 : mcMaxScore}
                onChange={(e) => setMcMaxScore(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                Điểm Tự luận
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                disabled={essayCount === 0}
                value={essayCount === 0 ? 0 : essayMaxScore}
                onChange={(e) => setEssayMaxScore(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 text-sm disabled:opacity-50"
              />
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-pearl/50 border border-primary/15 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-700">
          <span>
            Cấu trúc hiện tại: <b>{mcCount} trắc nghiệm</b> + <b>{essayCount} tự luận</b> · Tổng
            thang điểm: <b className="text-primary text-sm">{totalScorePreview} điểm</b>
          </span>
          {mcCount > 0 && (
            <span className="text-stone-500">
              Mỗi câu TN ≈ <b>{(mcMaxScore / mcCount).toFixed(2)} điểm</b>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <label className="flex items-center gap-3 p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={allowGuest}
              onChange={(e) => setAllowGuest(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <div>
              <span className="text-sm font-bold text-stone-800 block">
                Cho phép khách làm bài tự do
              </span>
              <span className="text-xs text-stone-500">
                Học sinh chưa đăng nhập vẫn có thể nhập Họ tên + Lớp để nộp bài
              </span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3.5 rounded-xl border border-stone-200 bg-stone-50/70 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnswersAfterSubmit}
              onChange={(e) => setShowAnswersAfterSubmit(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <div>
              <span className="text-sm font-bold text-stone-800 block">
                Hiện đáp án TN sau khi nộp
              </span>
              <span className="text-xs text-stone-500">
                Áp dụng cho chế độ Luyện tập (chế độ Nghiêm ngặt luôn ẩn đáp án)
              </span>
            </div>
          </label>
        </div>
      </section>

      {/* Section 2: Anti-cheating configuration */}
      <section className="bg-amber-50/50 rounded-2xl p-6 md:p-8 border border-amber-200/90 space-y-5">
        <div className="flex items-center gap-2 text-amber-950 font-headline font-bold text-lg">
          <span className="material-symbols-outlined">shield</span>
          <h2>2. Chế độ chống gian lận theo từng đề</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
              Chế độ kiểm tra
            </label>
            <select
              value={examMode}
              onChange={(e) => setExamMode(e.target.value as ExamMode)}
              className="w-full px-4 py-3 rounded-xl border border-amber-200 bg-white text-sm font-medium"
            >
              <option value="PRACTICE">Luyện tập – không giám sát</option>
              <option value="STRICT">Nghiêm ngặt – giám sát chuyển tab và thao tác</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
              Giới hạn số lần vi phạm (1–10)
            </label>
            <input
              type="number"
              min={1}
              max={10}
              disabled={examMode !== "STRICT"}
              value={violationLimit}
              onChange={(e) => setViolationLimit(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-amber-200 bg-white text-sm disabled:opacity-50"
            />
          </div>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${
            examMode !== "STRICT" ? "opacity-50 pointer-events-none" : ""
          }`}
        >
          {(
            [
              {
                checked: blockPaste,
                set: setBlockPaste,
                label: "Ngăn dán nội dung vào câu tự luận"
              },
              {
                checked: blockCopy,
                set: setBlockCopy,
                label: "Hạn chế sao chép & chuột phải trên đề"
              },
              {
                checked: requireFullscreen,
                set: setRequireFullscreen,
                label: "Yêu cầu chế độ toàn màn hình"
              },
              {
                checked: autoSubmit,
                set: setAutoSubmit,
                label: "Tự động nộp bài khi đạt giới hạn vi phạm"
              }
            ] as const
          ).map((item, idx) => (
            <label
              key={idx}
              className="flex items-center gap-3 p-3 rounded-xl bg-white border border-amber-200/70 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.set(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-sm font-medium text-stone-800">{item.label}</span>
            </label>
          ))}
        </div>

        <p className="text-xs text-stone-600 leading-relaxed">
          Lưu ý: Trình duyệt không thể khóa hệ điều hành tuyệt đối. Các hành vi rời tab, thoát toàn
          màn hình và cố dán được ghi nhật ký kèm thời gian (giờ VN) để giáo viên xem xét trước khi
          đánh giá.
        </p>
      </section>

      {/* Section 3: Reading Passage */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-stone-200 shadow-sm space-y-5">
        <div>
          <h2 className="font-headline font-bold text-lg text-stone-900">3. Văn bản đọc hiểu</h2>
          <p className="text-xs text-stone-500 mt-1">
            Hỗ trợ định dạng in đậm, in nghiêng, căn lề, màu chữ... Nội dung sẽ được lọc HTML an
            toàn phía máy chủ.
          </p>
        </div>

        <RichTextEditor
          value={readingContent}
          onChange={setReadingContent}
          placeholder="Nhập hoặc dán ngữ liệu đọc hiểu (đoạn thơ, đoạn trích văn xuôi...)..."
        />

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
            Chú thích từ ngữ / ghi chú cuối văn bản (tùy chọn)
          </label>
          <textarea
            rows={2}
            maxLength={2000}
            value={readingNotes}
            onChange={(e) => setReadingNotes(e.target.value)}
            placeholder="Ví dụ: Chú thích: Sâm, Thương là hai ngôi sao gợi sự chia lìa..."
            className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </section>

      {/* Section 4: Question Builder */}
      <section className="bg-white rounded-2xl p-6 md:p-8 border border-stone-200 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4">
          <div>
            <h2 className="font-headline font-bold text-lg text-stone-900">
              4. Danh sách câu hỏi ({questions.length})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Có thể sắp xếp thứ tự câu hỏi bằng mũi tên lên/xuống.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addMcQuestion}
              className="px-4 py-2 rounded-xl border border-primary text-primary text-xs font-bold hover:bg-pearl transition-colors"
            >
              + Thêm Trắc nghiệm
            </button>
            <button
              type="button"
              onClick={addEssayQuestion}
              className="px-4 py-2 rounded-xl bg-pearl text-primary text-xs font-bold hover:bg-primary hover:text-white transition-colors"
            >
              + Thêm Tự luận
            </button>
          </div>
        </div>

        <div className="space-y-5">
          {questions.map((q, index) => (
            <div
              key={q.localId}
              className="p-5 md:p-6 rounded-2xl bg-stone-50 border border-stone-200/90 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-stone-900 text-white text-xs font-bold flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                      q.kind === "MC"
                        ? "bg-orange-100 text-orange-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {q.kind === "MC" ? "Trắc nghiệm" : "Tự luận theo bước"}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveQuestion(index, -1)}
                    title="Chuyển lên"
                    className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200 disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-lg">arrow_upward</span>
                  </button>
                  <button
                    type="button"
                    disabled={index === questions.length - 1}
                    onClick={() => moveQuestion(index, 1)}
                    title="Chuyển xuống"
                    className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200 disabled:opacity-30"
                  >
                    <span className="material-symbols-outlined text-lg">arrow_downward</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeQuestion(q.localId)}
                    className="ml-2 px-3 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    Xóa câu
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
                    Nội dung câu hỏi *
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePromptId((curr) => (curr === q.localId ? null : q.localId))
                    }
                    className="text-[11px] font-bold text-primary hover:underline"
                  >
                    {activePromptId === q.localId ? "Thu gọn thanh định dạng" : "✏️ Sửa định dạng Rich Text"}
                  </button>
                </div>
                {activePromptId === q.localId ? (
                  <RichTextEditor
                    compact
                    value={q.prompt}
                    onChange={(val) =>
                      updateQuestion(q.localId, (curr) => ({ ...curr, prompt: val }))
                    }
                    placeholder="Nhập nội dung câu hỏi..."
                  />
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActivePromptId(q.localId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActivePromptId(q.localId);
                      }
                    }}
                    className="w-full min-w-0 overflow-hidden min-h-[58px] px-4 py-3 rounded-xl border border-stone-200 bg-white text-sm text-stone-800 hover:border-primary/60 cursor-text transition-colors exam-rich"
                  >
                    {q.prompt && q.prompt.replace(/<[^>]+>/g, "").trim() ? (
                      <div dangerouslySetInnerHTML={{ __html: normalizeExamRichHtml(q.prompt) }} />
                    ) : (
                      <span className="text-stone-400">
                        Nhấn vào đây để nhập nội dung câu hỏi (hỗ trợ in đậm, nghiêng, màu chữ...)
                      </span>
                    )}
                  </div>
                )}
              </div>

              {q.kind === "MC" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {OPTION_LETTERS.map((letter, optIdx) => (
                      <div key={letter} className="space-y-1">
                        <label className="text-xs font-bold text-stone-600 flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct_${q.localId}`}
                            checked={q.correctIndex === optIdx}
                            onChange={() =>
                              updateQuestion(q.localId, (curr) => ({
                                ...curr,
                                correctIndex: optIdx
                              }))
                            }
                            className="accent-emerald-600"
                          />
                          <span>
                            Phương án {letter}
                            {q.correctIndex === optIdx && (
                              <span className="ml-1.5 text-emerald-700 font-extrabold">
                                (Đáp án đúng)
                              </span>
                            )}
                          </span>
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={300}
                          value={q.options[optIdx]}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateQuestion(q.localId, (curr) => {
                              const nextOpts = [...curr.options];
                              nextOpts[optIdx] = val;
                              return { ...curr, options: nextOpts };
                            });
                          }}
                          placeholder={`Nhập phương án ${letter}...`}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white ${
                            q.correctIndex === optIdx
                              ? "border-emerald-400 ring-1 ring-emerald-200"
                              : "border-stone-200"
                          }`}
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1">
                      Giải thích đáp án (tùy chọn – hiện khi học sinh xem lại bài luyện tập)
                    </label>
                    <input
                      type="text"
                      maxLength={1000}
                      value={q.explanation}
                      onChange={(e) =>
                        updateQuestion(q.localId, (curr) => ({
                          ...curr,
                          explanation: e.target.value
                        }))
                      }
                      placeholder="Giải thích ngắn gọn vì sao phương án này đúng..."
                      className="w-full px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-600">
                      Các bước hướng dẫn trả lời (1–8 bước)
                    </label>
                    {q.steps.length < 8 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestion(q.localId, (curr) => ({
                            ...curr,
                            steps: [
                              ...curr.steps,
                              {
                                label: `Bước ${curr.steps.length + 1} – `,
                                hint: ""
                              }
                            ]
                          }))
                        }
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        + Thêm bước
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {q.steps.map((step, sIdx) => (
                      <div
                        key={sIdx}
                        className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_auto] gap-2 items-center bg-white p-3 rounded-xl border border-stone-200"
                      >
                        <input
                          type="text"
                          required
                          maxLength={200}
                          value={step.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateQuestion(q.localId, (curr) => {
                              const next = [...curr.steps];
                              next[sIdx] = { ...next[sIdx], label: val };
                              return { ...curr, steps: next };
                            });
                          }}
                          placeholder="Tên bước (VD: Bước 1 – Nhận xét)"
                          className="px-3 py-2 rounded-lg border border-stone-200 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          maxLength={400}
                          value={step.hint}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateQuestion(q.localId, (curr) => {
                              const next = [...curr.steps];
                              next[sIdx] = { ...next[sIdx], hint: val };
                              return { ...curr, steps: next };
                            });
                          }}
                          placeholder="Gợi ý cho học sinh (không phải đáp án hoàn chỉnh)"
                          className="px-3 py-2 rounded-lg border border-stone-200 text-xs"
                        />
                        <button
                          type="button"
                          disabled={q.steps.length <= 1}
                          onClick={() =>
                            updateQuestion(q.localId, (curr) => ({
                              ...curr,
                              steps: curr.steps.filter((_, i) => i !== sIdx)
                            }))
                          }
                          className="p-1.5 text-stone-400 hover:text-red-600 disabled:opacity-30"
                          title="Xóa bước"
                        >
                          <span className="material-symbols-outlined text-lg">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Regrade & warning panel when editing an exam with existing submissions */}
        {hasSubmissions && (
          <div className="pt-4 border-t border-stone-100 space-y-3">
            {removedExistingCount > 0 && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium leading-relaxed">
                Lưu ý: Cô đang xóa <b>{removedExistingCount} câu hỏi cũ</b>. Khi lưu, phần trả lời
                của học sinh ứng với các câu hỏi bị xóa sẽ không còn hiển thị trong bài nộp cũ (các
                câu giữ lại vẫn nguyên vẹn).
              </div>
            )}
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={regradeSubmissions}
                onChange={(e) => setRegradeSubmissions(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-primary"
              />
              <div>
                <span className="text-sm font-bold text-amber-950 block">
                  Tự động chấm lại điểm trắc nghiệm cho {initialExam!.submissionsCount} bài đã nộp
                </span>
                <span className="text-xs text-amber-900/80">
                  Bật mục này nếu cô vừa sửa đáp án đúng hoặc thang điểm trắc nghiệm. Điểm tự luận
                  và nhận xét giáo viên đã chấm vẫn được giữ nguyên.
                </span>
              </div>
            </label>
          </div>
        )}

        {/* Bottom quick-add buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={addMcQuestion}
              className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50"
            >
              + Thêm Trắc nghiệm
            </button>
            <button
              type="button"
              onClick={addEssayQuestion}
              className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50"
            >
              + Thêm Tự luận
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {saving
              ? "Đang lưu..."
              : isEdit
              ? "Lưu thay đổi đề kiểm tra"
              : "Lưu đề (chưa công bố) →"}
          </button>
        </div>
      </section>
    </form>
  );
}
