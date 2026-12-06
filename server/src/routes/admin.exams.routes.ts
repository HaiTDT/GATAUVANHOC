import { Router } from "express";
import multer from "multer";
import { authenticateJwt } from "../middlewares/auth.middleware";
import { requireAdmin } from "../middlewares/admin.middleware";
import { examService } from "../services/exam.service";
import {
  generateDraftFromUpload,
  getAiImportStatus,
  type AiProviderChoice,
  type ImportMode
} from "../services/exam-import.service";
import { HttpError } from "../lib/http-error";
import { responseCache } from "../lib/cache";

export const adminExamRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024,
    files: 1
  }
});

adminExamRouter.use(authenticateJwt, requireAdmin);

function handleError(res: any, error: unknown, fallbackMessage: string) {
  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({ message: error.message });
  }
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Tệp vượt quá giới hạn 12 MB." });
    }
    return res.status(400).json({ message: "Lỗi tải tệp lên máy chủ." });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ message: fallbackMessage });
}

// AI provider configuration status for PDF/Word import
adminExamRouter.get("/import/status", (_req, res) => {
  return res.json(getAiImportStatus());
});

// Upload PDF / DOCX / TXT to generate an editable exam draft (in-memory only)
adminExamRouter.post("/import", (req, res, next) => {
  upload.single("document")(req, res, (err: any) => {
    if (err) {
      return handleError(res, err, "Lỗi tải tệp.");
    }
    return next();
  });
}, async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: "Vui lòng chọn một file PDF, DOCX hoặc TXT." });
    }

    const mode = String(req.body?.mode || "mixed") as ImportMode;
    const mcCount = Number(req.body?.mcCount ?? 8);
    const essayCount = Number(req.body?.essayCount ?? 4);
    const provider = String(req.body?.provider || "auto") as AiProviderChoice;

    const draft = await generateDraftFromUpload({
      file,
      mode,
      mcCount,
      essayCount,
      provider
    });

    return res.json(draft);
  } catch (error) {
    return handleError(res, error, "Không thể xử lý file hoặc tạo bản nháp đề.");
  }
});

// Submission detail & grading (placed before /:id to avoid route shadowing)
adminExamRouter.get("/submissions/:submissionId", async (req, res) => {
  try {
    const detail = await examService.getAdminSubmissionDetail(req.params.submissionId);
    return res.json(detail);
  } catch (error) {
    return handleError(res, error, "Không thể tải chi tiết bài nộp.");
  }
});

adminExamRouter.put("/submissions/:submissionId/grade", async (req, res) => {
  try {
    const { essayScore, feedback } = req.body || {};
    const updated = await examService.gradeSubmission(
      req.params.submissionId,
      essayScore,
      feedback
    );
    return res.json(updated);
  } catch (error) {
    return handleError(res, error, "Không thể lưu điểm và nhận xét.");
  }
});

// Exam CRUD
adminExamRouter.get("/", async (_req, res) => {
  try {
    const exams = await examService.listAdminExams();
    return res.json(exams);
  } catch (error) {
    return handleError(res, error, "Không thể tải danh sách đề kiểm tra.");
  }
});

adminExamRouter.post("/", async (req, res) => {
  try {
    const created = await examService.createExam(req.body || {});
    responseCache.invalidatePrefix("exams:");
    return res.status(201).json(created);
  } catch (error) {
    return handleError(res, error, "Không thể tạo đề kiểm tra.");
  }
});

adminExamRouter.get("/:id", async (req, res) => {
  try {
    const exam = await examService.getAdminExam(req.params.id);
    return res.json(exam);
  } catch (error) {
    return handleError(res, error, "Không thể tải chi tiết đề kiểm tra.");
  }
});

adminExamRouter.put("/:id", async (req, res) => {
  try {
    const updated = await examService.updateExam(req.params.id, req.body || {});
    responseCache.invalidatePrefix("exams:");
    return res.json(updated);
  } catch (error) {
    return handleError(res, error, "Không thể cập nhật đề kiểm tra.");
  }
});

adminExamRouter.patch("/:id/publish", async (req, res) => {
  try {
    const updated = await examService.togglePublishExam(req.params.id);
    responseCache.invalidatePrefix("exams:");
    return res.json(updated);
  } catch (error) {
    return handleError(res, error, "Không thể thay đổi trạng thái công bố.");
  }
});

adminExamRouter.post("/:id/duplicate", async (req, res) => {
  try {
    const cloned = await examService.duplicateExam(req.params.id);
    responseCache.invalidatePrefix("exams:");
    return res.status(201).json(cloned);
  } catch (error) {
    return handleError(res, error, "Không thể nhân bản đề kiểm tra.");
  }
});

adminExamRouter.delete("/:id", async (req, res) => {
  try {
    const force = req.query.force === "true";
    await examService.deleteExam(req.params.id, force);
    responseCache.invalidatePrefix("exams:");
    return res.status(204).send();
  } catch (error) {
    return handleError(res, error, "Không thể xóa đề kiểm tra.");
  }
});

// Submissions list & CSV export for an exam
adminExamRouter.get("/:id/submissions", async (req, res) => {
  try {
    const result = await examService.listExamSubmissions(req.params.id);
    return res.json(result);
  } catch (error) {
    return handleError(res, error, "Không thể tải danh sách bài nộp.");
  }
});

adminExamRouter.get("/:id/export", async (req, res) => {
  try {
    const { filename, csv } = await examService.exportExamCsv(req.params.id);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(csv);
  } catch (error) {
    return handleError(res, error, "Không thể xuất bảng điểm CSV.");
  }
});
