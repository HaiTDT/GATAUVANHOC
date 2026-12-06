import { Router } from "express";
import { authenticateJwt } from "../middlewares/auth.middleware";
import { optionalAuthenticateJwt } from "../middlewares/optional-auth.middleware";
import { examService } from "../services/exam.service";
import { HttpError } from "../lib/http-error";
import { responseCache } from "../lib/cache";

export const examRouter = Router();

function handleError(res: any, error: unknown, fallbackMessage: string) {
  if (error instanceof HttpError) {
    return res.status(error.statusCode).json({ message: error.message });
  }
  console.error(fallbackMessage, error);
  return res.status(500).json({ message: fallbackMessage });
}

// List all published exams (optional auth adds student's latest score summary)
examRouter.get("/", optionalAuthenticateJwt, async (req, res) => {
  try {
    if (!req.user) {
      const exams = await responseCache.getOrSet("exams:published", 120_000, () =>
        examService.listPublishedExams()
      );
      res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
      return res.json(exams);
    }
    const exams = await examService.listPublishedExams(req.user.id);
    return res.json(exams);
  } catch (error) {
    return handleError(res, error, "Không thể tải danh sách đề luyện tập.");
  }
});

// Logged-in student's exam submission history
examRouter.get("/my-submissions", authenticateJwt, async (req, res) => {
  try {
    const items = await examService.getMyExamSubmissions(req.user!.id);
    return res.json(items);
  } catch (error) {
    return handleError(res, error, "Không thể tải lịch sử làm đề.");
  }
});

// Get exam details (NEVER exposes MC correctIndex)
examRouter.get("/:id", optionalAuthenticateJwt, async (req, res) => {
  try {
    const exam = await examService.getStudentExam(req.params.id, req.user);
    return res.json(exam);
  } catch (error) {
    return handleError(res, error, "Không thể tải đề kiểm tra.");
  }
});

// Initialize or resume a timed/strict attempt
examRouter.post("/:id/attempts", optionalAuthenticateJwt, async (req, res) => {
  try {
    const token =
      (req.headers["x-exam-attempt-token"] as string | undefined) ||
      (req.body?.attemptToken as string | undefined);
    const result = await examService.initOrResumeAttempt(req.params.id, token, req.user);
    return res.json(result);
  } catch (error) {
    return handleError(res, error, "Không thể khởi tạo phiên làm bài.");
  }
});

// Start strict exam timer and persist student identity
examRouter.post("/:id/attempts/start", optionalAuthenticateJwt, async (req, res) => {
  try {
    const token =
      (req.headers["x-exam-attempt-token"] as string | undefined) ||
      (req.body?.attemptToken as string | undefined) ||
      "";
    const { studentName, className } = req.body || {};
    const result = await examService.startAttempt(
      req.params.id,
      token,
      studentName,
      className,
      req.user
    );
    return res.status(result.ok ? 200 : 409).json(result);
  } catch (error) {
    return handleError(res, error, "Không thể bắt đầu phiên thi.");
  }
});

// Record proctoring event (optionally carries draft snapshot so auto-submit persists all completed answers atomically)
examRouter.post("/:id/attempts/events", optionalAuthenticateJwt, async (req, res) => {
  try {
    const token =
      (req.headers["x-exam-attempt-token"] as string | undefined) ||
      (req.body?.attemptToken as string | undefined) ||
      "";
    const type = String(req.body?.type || "").slice(0, 50);
    const details = String(req.body?.details || "").slice(0, 300);
    const rawDraft = req.body?.draft;
    const draft =
      rawDraft && typeof rawDraft === "object"
        ? {
            studentName: rawDraft.studentName,
            className: rawDraft.className,
            mcAnswers: rawDraft.mcAnswers,
            essayAnswers: rawDraft.essayAnswers
          }
        : undefined;
    const result = await examService.recordAttemptEvent(
      req.params.id,
      token,
      type,
      details,
      draft,
      req.user
    );
    return res.json(result);
  } catch (error) {
    return handleError(res, error, "Không thể ghi nhận sự kiện kiểm tra.");
  }
});

// Submit exam answers (auto-grades MC on server, stores Essay step responses)
examRouter.post("/:id/submit", optionalAuthenticateJwt, async (req, res) => {
  try {
    const token =
      (req.headers["x-exam-attempt-token"] as string | undefined) ||
      (req.body?.attemptToken as string | undefined);
    const { studentName, className, mcAnswers, essayAnswers } = req.body || {};
    const result = await examService.submitExam(
      req.params.id,
      {
        studentName,
        className,
        attemptToken: token,
        mcAnswers,
        essayAnswers
      },
      req.user
    );
    return res.status(201).json(result);
  } catch (error) {
    return handleError(res, error, "Không thể nộp bài kiểm tra.");
  }
});
