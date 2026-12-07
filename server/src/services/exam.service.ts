import crypto from "crypto";
import { ExamAttemptStatus, ExamMode, ExamQuestionKind, SubmissionStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { sanitizeRichHtml, stripHtmlToText } from "../lib/sanitize";
import { buildCsvWithBom, formatVietnamDateTime } from "../lib/csv";

export const ALLOWED_EXAM_EVENTS = new Set([
  "tab_hidden",
  "fullscreen_exit",
  "paste_attempt",
  "copy_attempt",
  "contextmenu_attempt",
  "window_blur"
]);

export const EVENT_LABELS_VI: Record<string, string> = {
  tab_hidden: "Rời tab / ẩn cửa sổ",
  fullscreen_exit: "Thoát toàn màn hình",
  paste_attempt: "Cố gắng dán nội dung",
  copy_attempt: "Cố gắng sao chép",
  contextmenu_attempt: "Mở menu chuột phải",
  window_blur: "Cửa sổ mất tiêu điểm"
};

const SERVER_GRACE_SECONDS = 60;

export interface EssayStep {
  label: string;
  hint: string;
}

export interface NormalizedQuestionInput {
  id?: string;
  kind: ExamQuestionKind;
  prompt: string;
  options: string[] | null;
  correctIndex: number | null;
  explanation: string | null;
  steps: EssayStep[] | null;
  points: number | null;
  sortOrder: number;
}

export function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export function countedEventTypesForExam(exam: {
  requireFullscreen: boolean;
  blockPaste: boolean;
}): string[] {
  const events = ["tab_hidden"];
  if (exam.requireFullscreen) events.push("fullscreen_exit");
  if (exam.blockPaste) events.push("paste_attempt");
  return events;
}

export function normalizeQuestionsPayload(rawQuestions: unknown): NormalizedQuestionInput[] {
  if (!Array.isArray(rawQuestions)) return [];
  const cleaned: NormalizedQuestionInput[] = [];

  for (let i = 0; i < Math.min(rawQuestions.length, 60); i++) {
    const q = rawQuestions[i] as Record<string, unknown>;
    if (!q || typeof q !== "object") continue;

    const prompt = sanitizeRichHtml(q.prompt, 8000);
    if (!stripHtmlToText(prompt)) continue;

    const id = typeof q.id === "string" && q.id.trim().length > 0 ? q.id.trim().slice(0, 64) : undefined;
    const kindRaw = String(q.kind || "").toUpperCase();
    const parsedPoints =
      q.points !== undefined && q.points !== null && q.points !== "" && Number.isFinite(Number(q.points))
        ? Math.max(0.1, Math.min(100, Number(q.points)))
        : null;

    if (kindRaw === "MC") {
      const optsRaw = Array.isArray(q.options) ? q.options : [];
      const options = optsRaw.slice(0, 4).map((o) => String(o ?? "").trim().slice(0, 300));
      if (options.length !== 4 || options.some((o) => !o)) continue;

      const rawCorrect = Number(q.correctIndex ?? q.correct ?? 0);
      const correctIndex = Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect <= 3 ? rawCorrect : 0;
      const explanation = String(q.explanation ?? "").trim().slice(0, 1000) || null;

      cleaned.push({
        id,
        kind: ExamQuestionKind.MC,
        prompt,
        options,
        correctIndex,
        explanation,
        steps: null,
        points: parsedPoints,
        sortOrder: cleaned.length
      });
    } else if (kindRaw === "ESSAY") {
      const stepsRaw = Array.isArray(q.steps) ? q.steps : [];
      const steps: EssayStep[] = [];
      for (const st of stepsRaw.slice(0, 8)) {
        if (Array.isArray(st)) {
          const label = String(st[0] ?? "").trim().slice(0, 200);
          const hint = String(st[1] ?? "").trim().slice(0, 400);
          if (label) steps.push({ label, hint });
        } else if (st && typeof st === "object") {
          const s = st as Record<string, unknown>;
          const label = String(s.label ?? "").trim().slice(0, 200);
          const hint = String(s.hint ?? "").trim().slice(0, 400);
          if (label) steps.push({ label, hint });
        }
      }

      if (steps.length === 0) continue;

      cleaned.push({
        id,
        kind: ExamQuestionKind.ESSAY,
        prompt,
        options: null,
        correctIndex: null,
        explanation: null,
        steps,
        points: parsedPoints,
        sortOrder: cleaned.length
      });
    }
  }

  return cleaned;
}

export function normalizeExamPayload(body: Record<string, unknown>) {
  const title = String(body.title ?? "").trim().slice(0, 200);
  if (!title) {
    throw new HttpError("Vui lòng nhập tiêu đề đề kiểm tra.", 400);
  }

  const questions = normalizeQuestionsPayload(body.questions);
  if (questions.length === 0) {
    throw new HttpError("Cần ít nhất một câu hỏi hợp lệ (trắc nghiệm đủ 4 đáp án hoặc tự luận có ít nhất 1 bước).", 400);
  }

  const mcCount = questions.filter((q) => q.kind === ExamQuestionKind.MC).length;
  const essayCount = questions.filter((q) => q.kind === ExamQuestionKind.ESSAY).length;

  let mcMaxScore = Number(body.mcMaxScore);
  let essayMaxScore = Number(body.essayMaxScore);

  if (mcCount === 0) {
    mcMaxScore = 0;
    essayMaxScore = Number.isFinite(essayMaxScore) && essayMaxScore > 0 ? Math.min(100, essayMaxScore) : 10;
  } else if (essayCount === 0) {
    essayMaxScore = 0;
    mcMaxScore = Number.isFinite(mcMaxScore) && mcMaxScore > 0 ? Math.min(100, mcMaxScore) : 10;
  } else {
    mcMaxScore = Number.isFinite(mcMaxScore) && mcMaxScore > 0 ? Math.min(100, mcMaxScore) : 4;
    essayMaxScore = Number.isFinite(essayMaxScore) && essayMaxScore > 0 ? Math.min(100, essayMaxScore) : 6;
  }

  const minutesRaw = Number(body.minutes);
  const minutes = Number.isFinite(minutesRaw) ? Math.max(5, Math.min(180, Math.round(minutesRaw))) : 15;

  const limitRaw = Number(body.violationLimit);
  const violationLimit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(10, Math.round(limitRaw))) : 3;

  const examMode =
    String(body.examMode ?? "PRACTICE").toUpperCase() === "STRICT" ? ExamMode.STRICT : ExamMode.PRACTICE;

  return {
    title,
    categoryLabel: String(body.categoryLabel ?? "Đọc hiểu Ngữ văn").trim().slice(0, 120) || "Đọc hiểu Ngữ văn",
    sourceAttribution: String(body.sourceAttribution ?? "").trim().slice(0, 200) || null,
    readingNotes: String(body.readingNotes ?? "").trim().slice(0, 2000) || null,
    readingContent: sanitizeRichHtml(body.readingContent, 40000),
    minutes,
    examMode,
    allowGuest: body.allowGuest !== undefined ? Boolean(body.allowGuest) : true,
    showAnswersAfterSubmit:
      body.showAnswersAfterSubmit !== undefined ? Boolean(body.showAnswersAfterSubmit) : true,
    mcMaxScore: roundScore(mcMaxScore),
    essayMaxScore: roundScore(essayMaxScore),
    violationLimit,
    blockPaste: body.blockPaste !== undefined ? Boolean(body.blockPaste) : true,
    blockCopy: body.blockCopy !== undefined ? Boolean(body.blockCopy) : true,
    requireFullscreen: body.requireFullscreen !== undefined ? Boolean(body.requireFullscreen) : true,
    autoSubmit: body.autoSubmit !== undefined ? Boolean(body.autoSubmit) : true,
    questions
  };
}

export function gradeExamSubmission(
  exam: { mcMaxScore: number; essayMaxScore: number },
  questions: Array<{
    id: string;
    kind: ExamQuestionKind;
    correctIndex: number | null;
    points: number | null;
    steps: unknown;
  }>,
  mcAnswers: Record<string, unknown>,
  essayAnswers: Record<string, unknown>
) {
  const mcQuestions = questions.filter((q) => q.kind === ExamQuestionKind.MC);
  const essayQuestions = questions.filter((q) => q.kind === ExamQuestionKind.ESSAY);

  const mcMaxScore = mcQuestions.length > 0 ? exam.mcMaxScore : 0;
  const essayMaxScore = essayQuestions.length > 0 ? exam.essayMaxScore : 0;
  const maxScore = roundScore(mcMaxScore + essayMaxScore);

  const allMcHaveCustomPoints =
    mcQuestions.length > 0 && mcQuestions.every((q) => typeof q.points === "number" && q.points > 0);
  const totalCustomMcWeight = allMcHaveCustomPoints
    ? mcQuestions.reduce((sum, q) => sum + Number(q.points || 0), 0)
    : 0;

  let mcScoreRaw = 0;

  const answerRows = questions.map((q) => {
    if (q.kind === ExamQuestionKind.MC) {
      const rawChoice = mcAnswers[q.id];
      const parsedChoice =
        rawChoice !== undefined && rawChoice !== null && rawChoice !== "" ? Number(rawChoice) : null;
      const selectedIndex =
        parsedChoice !== null && Number.isInteger(parsedChoice) && parsedChoice >= 0 && parsedChoice <= 3
          ? parsedChoice
          : null;
      const isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex;

      let pointsEarned = 0;
      if (isCorrect && mcQuestions.length > 0) {
        if (allMcHaveCustomPoints && totalCustomMcWeight > 0) {
          pointsEarned = (Number(q.points) / totalCustomMcWeight) * mcMaxScore;
        } else {
          pointsEarned = mcMaxScore / mcQuestions.length;
        }
        mcScoreRaw += pointsEarned;
      }

      return {
        questionId: q.id,
        selectedIndex,
        isCorrect,
        stepResponses: null as string[] | null,
        pointsEarned: roundScore(pointsEarned)
      };
    }

    const stepsArr = Array.isArray(q.steps) ? q.steps : [];
    const rawResp = essayAnswers[q.id];
    const respArr = Array.isArray(rawResp) ? rawResp : [];
    const stepResponses = stepsArr.map((_, idx) => String(respArr[idx] ?? "").trim().slice(0, 3000));

    return {
      questionId: q.id,
      selectedIndex: null as number | null,
      isCorrect: null as boolean | null,
      stepResponses,
      pointsEarned: null as number | null
    };
  });

  const mcScore = roundScore(Math.min(mcMaxScore, mcScoreRaw));
  const hasEssay = essayQuestions.length > 0;
  const status = hasEssay ? SubmissionStatus.PENDING : SubmissionStatus.GRADED;
  const essayScore = hasEssay ? null : 0;
  const totalScore = hasEssay ? null : mcScore;

  return {
    mcScore,
    mcMaxScore,
    essayScore,
    essayMaxScore,
    totalScore,
    maxScore,
    status,
    gradedAt: hasEssay ? null : new Date(),
    answerRows
  };
}

function buildSubmissionResultPayload(
  exam: {
    examMode: ExamMode;
    showAnswersAfterSubmit: boolean;
    questions: Array<{
      id: string;
      kind: ExamQuestionKind;
      prompt: string;
      options: unknown;
      correctIndex: number | null;
      explanation: string | null;
    }>;
  },
  submission: {
    id: string;
    studentName: string;
    className: string;
    mcScore: number;
    mcMaxScore: number;
    essayScore: number | null;
    essayMaxScore: number;
    totalScore: number | null;
    maxScore: number;
    status: SubmissionStatus;
    isLate: boolean;
    submittedAt: Date;
    answers: Array<{
      questionId: string;
      selectedIndex: number | null;
      isCorrect: boolean | null;
      stepResponses: unknown;
    }>;
  },
  wasAutoSubmitted: boolean
) {
  const canRevealAnswers = exam.showAnswersAfterSubmit && exam.examMode === ExamMode.PRACTICE;
  const answerMap = new Map(submission.answers.map((a) => [a.questionId, a]));

  const mcQuestions = exam.questions.filter((q) => q.kind === ExamQuestionKind.MC);
  const essayQuestions = exam.questions.filter((q) => q.kind === ExamQuestionKind.ESSAY);

  const answeredMcCount = mcQuestions.filter((q) => {
    const ans = answerMap.get(q.id);
    return ans?.selectedIndex !== null && ans?.selectedIndex !== undefined;
  }).length;

  const answeredEssayCount = essayQuestions.filter((q) => {
    const ans = answerMap.get(q.id);
    const steps = Array.isArray(ans?.stepResponses) ? ans!.stepResponses : [];
    return steps.some((s) => String(s ?? "").trim().length > 0);
  }).length;

  const mcReview = canRevealAnswers
    ? mcQuestions.map((q) => {
        const ans = answerMap.get(q.id);
        return {
          questionId: q.id,
          prompt: q.prompt,
          options: Array.isArray(q.options) ? q.options : [],
          selectedIndex: ans?.selectedIndex ?? null,
          correctIndex: q.correctIndex,
          isCorrect: Boolean(ans?.isCorrect),
          explanation: q.explanation ?? ""
        };
      })
    : null;

  return {
    submissionId: submission.id,
    studentName: submission.studentName,
    className: submission.className,
    mcScore: submission.mcScore,
    mcMaxScore: submission.mcMaxScore,
    essayScore: submission.essayScore,
    essayMaxScore: submission.essayMaxScore,
    totalScore: submission.totalScore,
    maxScore: submission.maxScore,
    status: submission.status,
    isLate: submission.isLate,
    submittedAt: submission.submittedAt,
    answeredMcCount,
    totalMcCount: mcQuestions.length,
    answeredEssayCount,
    totalEssayCount: essayQuestions.length,
    wasAutoSubmitted,
    mcReview
  };
}

function serializeQuestionForStudent(q: any) {
  return {
    id: q.id,
    kind: q.kind,
    prompt: q.prompt,
    options: Array.isArray(q.options) ? q.options : [],
    steps: Array.isArray(q.steps) ? q.steps : [],
    points: q.points,
    sortOrder: q.sortOrder
  };
}

function serializeQuestionForAdmin(q: any) {
  return {
    ...serializeQuestionForStudent(q),
    correctIndex: q.correctIndex,
    explanation: q.explanation ?? ""
  };
}

export const examService = {
  // -------- PUBLIC / STUDENT --------

  async listPublishedExams(userId?: string) {
    const exams = await prisma.exam.findMany({
      where: { published: true },
      include: {
        questions: {
          select: { id: true, kind: true }
        },
        ...(userId
          ? {
              submissions: {
                where: { userId },
                orderBy: { submittedAt: "desc" },
                take: 1,
                select: {
                  id: true,
                  mcScore: true,
                  mcMaxScore: true,
                  essayScore: true,
                  essayMaxScore: true,
                  totalScore: true,
                  maxScore: true,
                  status: true,
                  submittedAt: true
                }
              }
            }
          : {})
      },
      orderBy: { createdAt: "desc" }
    });

    return exams.map((exam: any) => ({
      id: exam.id,
      title: exam.title,
      categoryLabel: exam.categoryLabel,
      sourceAttribution: exam.sourceAttribution,
      minutes: exam.minutes,
      examMode: exam.examMode,
      allowGuest: exam.allowGuest,
      mcMaxScore: exam.mcMaxScore,
      essayMaxScore: exam.essayMaxScore,
      maxScore: roundScore(exam.mcMaxScore + exam.essayMaxScore),
      violationLimit: exam.violationLimit,
      mcCount: exam.questions.filter((q: any) => q.kind === ExamQuestionKind.MC).length,
      essayCount: exam.questions.filter((q: any) => q.kind === ExamQuestionKind.ESSAY).length,
      myLatestSubmission: exam.submissions?.[0] ?? null,
      createdAt: exam.createdAt
    }));
  },

  async getStudentExam(examId: string, user?: { id: string; role: string }) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
        }
      }
    });

    if (!exam || (!exam.published && user?.role !== "ADMIN")) {
      throw new HttpError("Không tìm thấy đề kiểm tra hoặc đề chưa được công bố.", 404);
    }

    const mySubmissions = user
      ? await prisma.examSubmission.findMany({
          where: { examId: exam.id, userId: user.id },
          orderBy: { submittedAt: "desc" },
          take: 5,
          select: {
            id: true,
            studentName: true,
            className: true,
            mcScore: true,
            mcMaxScore: true,
            essayScore: true,
            essayMaxScore: true,
            totalScore: true,
            maxScore: true,
            feedback: true,
            status: true,
            isLate: true,
            submittedAt: true
          }
        })
      : [];

    return {
      id: exam.id,
      title: exam.title,
      categoryLabel: exam.categoryLabel,
      sourceAttribution: exam.sourceAttribution,
      readingNotes: exam.readingNotes,
      readingContent: exam.readingContent,
      minutes: exam.minutes,
      published: exam.published,
      examMode: exam.examMode,
      allowGuest: exam.allowGuest,
      showAnswersAfterSubmit: exam.showAnswersAfterSubmit,
      mcMaxScore: exam.mcMaxScore,
      essayMaxScore: exam.essayMaxScore,
      maxScore: roundScore(exam.mcMaxScore + exam.essayMaxScore),
      violationLimit: exam.violationLimit,
      blockPaste: exam.blockPaste,
      blockCopy: exam.blockCopy,
      requireFullscreen: exam.requireFullscreen,
      autoSubmit: exam.autoSubmit,
      countedEvents: countedEventTypesForExam(exam),
      questions: exam.questions.map(serializeQuestionForStudent),
      mySubmissions
    };
  },

  async getMyExamSubmissions(userId: string) {
    const items = await prisma.examSubmission.findMany({
      where: { userId },
      include: {
        exam: {
          select: {
            id: true,
            title: true,
            categoryLabel: true,
            examMode: true,
            minutes: true
          }
        }
      },
      orderBy: { submittedAt: "desc" }
    });

    return items;
  },

  async initOrResumeAttempt(
    examId: string,
    existingToken?: string,
    user?: { id: string; email: string; role: string }
  ) {
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam || (!exam.published && user?.role !== "ADMIN")) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }

    if (!exam.allowGuest && !user) {
      throw new HttpError("Đề kiểm tra này yêu cầu đăng nhập tài khoản học sinh.", 401);
    }

    let attempt = existingToken
      ? await prisma.examAttempt.findFirst({
          where: { examId, token: existingToken }
        })
      : null;

    if (attempt && attempt.userId && user && attempt.userId !== user.id) {
      attempt = null;
    }

    let previousAttemptSubmitted = false;
    let previousAttemptForced = false;

    if (attempt && attempt.status === ExamAttemptStatus.SUBMITTED) {
      previousAttemptSubmitted = true;
      previousAttemptForced = Boolean(attempt.forcedAt);
    }

    if (!attempt || attempt.status === ExamAttemptStatus.SUBMITTED) {
      let defaultName: string | null = null;
      if (user) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { fullName: true }
        });
        defaultName = dbUser?.fullName || null;
      }

      attempt = await prisma.examAttempt.create({
        data: {
          examId,
          token: crypto.randomBytes(32).toString("base64url"),
          userId: user?.id ?? null,
          studentName: defaultName,
          status: ExamAttemptStatus.READY
        }
      });
    }

    const countedTypes = countedEventTypesForExam(exam);
    const violations = await prisma.examEvent.count({
      where: {
        attemptId: attempt.id,
        type: { in: countedTypes }
      }
    });

    let remainingSeconds = exam.minutes * 60;
    if (attempt.startedAt) {
      const elapsedSec = Math.floor((Date.now() - attempt.startedAt.getTime()) / 1000);
      remainingSeconds = Math.max(0, exam.minutes * 60 - elapsedSec);
    }

    return {
      attemptToken: attempt.token,
      status: attempt.status,
      startedAt: attempt.startedAt,
      studentName: attempt.studentName ?? "",
      className: attempt.className ?? "",
      violations,
      violationLimit: exam.violationLimit,
      countedEvents: countedTypes,
      remainingSeconds,
      previousAttemptSubmitted,
      previousAttemptForced,
      serverNow: new Date().toISOString()
    };
  },

  async startAttempt(
    examId: string,
    token: string,
    studentName: string,
    className: string,
    user?: { id: string; role: string }
  ) {
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam || (!exam.published && user?.role !== "ADMIN")) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }
    if (!exam.allowGuest && !user) {
      throw new HttpError("Đề kiểm tra này yêu cầu đăng nhập tài khoản học sinh.", 401);
    }

    const cleanName = String(studentName ?? "").trim().slice(0, 100);
    const cleanClass = String(className ?? "").trim().slice(0, 60);
    if (!cleanName || !cleanClass) {
      throw new HttpError("Vui lòng nhập đầy đủ họ tên và lớp trước khi bắt đầu.", 400);
    }

    const attempt = await prisma.examAttempt.findFirst({ where: { examId, token } });
    if (!attempt) {
      throw new HttpError("Phiên làm bài không hợp lệ. Vui lòng tải lại trang.", 403);
    }

    if (attempt.status === ExamAttemptStatus.SUBMITTED) {
      throw new HttpError("Bài thi này đã được nộp.", 409);
    }

    if (attempt.status === ExamAttemptStatus.FORCED) {
      return {
        ok: false,
        autoSubmit: true,
        status: attempt.status,
        startedAt: attempt.startedAt,
        violationLimit: exam.violationLimit,
        serverNow: new Date().toISOString()
      };
    }

    const updated =
      attempt.status === ExamAttemptStatus.READY
        ? await prisma.examAttempt.update({
            where: { id: attempt.id },
            data: {
              startedAt: new Date(),
              status: ExamAttemptStatus.ACTIVE,
              studentName: cleanName,
              className: cleanClass,
              userId: attempt.userId ?? user?.id ?? null
            }
          })
        : await prisma.examAttempt.update({
            where: { id: attempt.id },
            data: {
              studentName: cleanName,
              className: cleanClass
            }
          });

    const countedTypes = countedEventTypesForExam(exam);
    const violations = await prisma.examEvent.count({
      where: { attemptId: updated.id, type: { in: countedTypes } }
    });

    return {
      ok: true,
      autoSubmit: false,
      status: updated.status,
      startedAt: updated.startedAt,
      violations,
      violationLimit: exam.violationLimit,
      serverNow: new Date().toISOString()
    };
  },

  async recordAttemptEvent(
    examId: string,
    token: string,
    eventType: string,
    details = "",
    draft?: {
      studentName?: string;
      className?: string;
      mcAnswers?: Record<string, unknown>;
      essayAnswers?: Record<string, unknown>;
    },
    user?: { id: string; role: string }
  ) {
    if (!ALLOWED_EXAM_EVENTS.has(eventType)) {
      throw new HttpError("Loại sự kiện không hợp lệ.", 400);
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
        }
      }
    });
    if (!exam) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }
    if (exam.examMode !== ExamMode.STRICT) {
      return {
        ok: true,
        violations: 0,
        limit: exam.violationLimit,
        autoSubmit: false,
        counted: false,
        submission: null
      };
    }

    const countedTypes = countedEventTypesForExam(exam);

    return prisma.$transaction(async (tx) => {
      const attempt = await tx.examAttempt.findFirst({ where: { examId, token } });
      if (!attempt) {
        throw new HttpError("Phiên làm bài không hợp lệ.", 403);
      }

      if (attempt.status === ExamAttemptStatus.SUBMITTED) {
        const existingSubmission = attempt.submissionId
          ? await tx.examSubmission.findUnique({
              where: { id: attempt.submissionId },
              include: { answers: true }
            })
          : null;
        const violations = await tx.examEvent.count({
          where: { attemptId: attempt.id, type: { in: countedTypes } }
        });
        return {
          ok: true,
          status: attempt.status,
          violations,
          limit: exam.violationLimit,
          autoSubmit: Boolean(attempt.forcedAt),
          counted: false,
          submission: existingSubmission
            ? buildSubmissionResultPayload(exam, existingSubmission, Boolean(attempt.forcedAt))
            : null
        };
      }

      if (attempt.status !== ExamAttemptStatus.ACTIVE && attempt.status !== ExamAttemptStatus.FORCED) {
        return {
          ok: false,
          status: attempt.status,
          violations: 0,
          limit: exam.violationLimit,
          autoSubmit: false,
          counted: false,
          submission: null
        };
      }

      const [latest, total] = await Promise.all([
        tx.examEvent.findFirst({
          where: { attemptId: attempt.id },
          orderBy: { occurredAt: "desc" }
        }),
        tx.examEvent.count({ where: { attemptId: attempt.id } })
      ]);

      const now = new Date();
      const duplicate =
        latest !== null &&
        latest.type === eventType &&
        now.getTime() - latest.occurredAt.getTime() < 1500;

      if (!duplicate && total < 200) {
        await tx.examEvent.create({
          data: {
            attemptId: attempt.id,
            type: eventType,
            occurredAt: now,
            details: String(details ?? "").slice(0, 300)
          }
        });
      }

      const violations = await tx.examEvent.count({
        where: { attemptId: attempt.id, type: { in: countedTypes } }
      });

      const autoSubmit = Boolean(exam.autoSubmit && violations >= exam.violationLimit);

      if (autoSubmit) {
        // Atomically save and grade every answer the student has completed so far!
        // Even if the student closed the tab immediately, this single keepalive request
        // persists all completed MC and Essay answers without needing a 2nd HTTP call.
        if (draft && typeof draft === "object") {
          const graded = gradeExamSubmission(
            exam,
            exam.questions,
            draft.mcAnswers || {},
            draft.essayAnswers || {}
          );

          const studentName =
            String(draft.studentName || attempt.studentName || "Học sinh")
              .trim()
              .slice(0, 100) || "Học sinh";
          const className =
            String(draft.className || attempt.className || "Chưa ghi lớp")
              .trim()
              .slice(0, 60) || "Chưa ghi lớp";

          let isLate = false;
          if (attempt.startedAt) {
            const elapsedMs = now.getTime() - attempt.startedAt.getTime();
            const allowedMs = (exam.minutes * 60 + SERVER_GRACE_SECONDS) * 1000;
            isLate = elapsedMs > allowedMs;
          }

          const created = await tx.examSubmission.create({
            data: {
              examId: exam.id,
              userId: user?.id ?? attempt.userId ?? null,
              studentName,
              className,
              mcScore: graded.mcScore,
              mcMaxScore: graded.mcMaxScore,
              essayScore: graded.essayScore,
              essayMaxScore: graded.essayMaxScore,
              totalScore: graded.totalScore,
              maxScore: graded.maxScore,
              status: graded.status,
              isLate,
              submittedAt: now,
              gradedAt: graded.gradedAt,
              answers: {
                create: graded.answerRows.map((row) => ({
                  questionId: row.questionId,
                  selectedIndex: row.selectedIndex,
                  isCorrect: row.isCorrect,
                  stepResponses: row.stepResponses ?? undefined,
                  pointsEarned: row.pointsEarned
                }))
              }
            },
            include: {
              answers: true
            }
          });

          await tx.examAttempt.update({
            where: { id: attempt.id },
            data: {
              status: ExamAttemptStatus.SUBMITTED,
              forcedAt: attempt.forcedAt ?? now,
              submittedAt: now,
              submissionId: created.id,
              studentName,
              className
            }
          });

          return {
            ok: true,
            status: ExamAttemptStatus.SUBMITTED,
            violations,
            limit: exam.violationLimit,
            autoSubmit: true,
            counted: countedTypes.includes(eventType),
            submission: buildSubmissionResultPayload(exam, created, true)
          };
        }

        if (attempt.status === ExamAttemptStatus.ACTIVE) {
          await tx.examAttempt.update({
            where: { id: attempt.id },
            data: {
              status: ExamAttemptStatus.FORCED,
              forcedAt: now
            }
          });
        }
      }

      return {
        ok: true,
        violations,
        limit: exam.violationLimit,
        autoSubmit,
        counted: countedTypes.includes(eventType),
        submission: null
      };
    });
  },

  async submitExam(
    examId: string,
    payload: {
      studentName?: string;
      className?: string;
      attemptToken?: string;
      mcAnswers?: Record<string, unknown>;
      essayAnswers?: Record<string, unknown>;
    },
    user?: { id: string; role: string }
  ) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
        }
      }
    });

    if (!exam || (!exam.published && user?.role !== "ADMIN")) {
      throw new HttpError("Không tìm thấy đề kiểm tra hoặc đề chưa được công bố.", 404);
    }

    if (!exam.allowGuest && !user) {
      throw new HttpError("Đề kiểm tra này yêu cầu đăng nhập tài khoản học sinh.", 401);
    }

    const graded = gradeExamSubmission(
      exam,
      exam.questions,
      payload.mcAnswers || {},
      payload.essayAnswers || {}
    );

    const submittedAt = new Date();

    const { submission, wasAutoSubmitted } = await prisma.$transaction(async (tx) => {
      let attempt = null;
      if (exam.examMode === ExamMode.STRICT) {
        if (!payload.attemptToken) {
          throw new HttpError("Thiếu mã phiên làm bài nghiêm ngặt. Vui lòng tải lại trang.", 403);
        }
        attempt = await tx.examAttempt.findFirst({
          where: { examId, token: payload.attemptToken }
        });
        if (!attempt) {
          throw new HttpError("Phiên làm bài không hợp lệ.", 403);
        }
        if (attempt.status === ExamAttemptStatus.SUBMITTED) {
          // If this exact attempt was just auto-submitted moments ago by a tab-leave event,
          // return that saved submission cleanly instead of failing with a duplicate 409 error.
          if (attempt.submissionId) {
            const existing = await tx.examSubmission.findUnique({
              where: { id: attempt.submissionId },
              include: { answers: true }
            });
            if (existing) {
              return { submission: existing, wasAutoSubmitted: Boolean(attempt.forcedAt) };
            }
          }
          throw new HttpError("Bài thi này đã được nộp. Không thể nộp lần hai.", 409);
        }
        if (!attempt.startedAt) {
          throw new HttpError("Cần nhấn Bắt đầu làm bài trước khi nộp.", 400);
        }
      } else if (payload.attemptToken) {
        attempt = await tx.examAttempt.findFirst({
          where: { examId, token: payload.attemptToken }
        });
        if (attempt?.status === ExamAttemptStatus.SUBMITTED) {
          if (attempt.submissionId) {
            const existing = await tx.examSubmission.findUnique({
              where: { id: attempt.submissionId },
              include: { answers: true }
            });
            if (existing) {
              return { submission: existing, wasAutoSubmitted: Boolean(attempt.forcedAt) };
            }
          }
          throw new HttpError("Bài thi này đã được nộp.", 409);
        }
      }

      const studentName = String(payload.studentName || attempt?.studentName || "")
        .trim()
        .slice(0, 100);
      const className = String(payload.className || attempt?.className || "")
        .trim()
        .slice(0, 60);

      if (!studentName || !className) {
        throw new HttpError("Vui lòng nhập đầy đủ họ tên và lớp trước khi nộp bài.", 400);
      }

      let isLate = false;
      if (attempt?.startedAt) {
        const elapsedMs = submittedAt.getTime() - attempt.startedAt.getTime();
        const allowedMs = (exam.minutes * 60 + SERVER_GRACE_SECONDS) * 1000;
        isLate = elapsedMs > allowedMs;
      }

      const created = await tx.examSubmission.create({
        data: {
          examId: exam.id,
          userId: user?.id ?? attempt?.userId ?? null,
          studentName,
          className,
          mcScore: graded.mcScore,
          mcMaxScore: graded.mcMaxScore,
          essayScore: graded.essayScore,
          essayMaxScore: graded.essayMaxScore,
          totalScore: graded.totalScore,
          maxScore: graded.maxScore,
          status: graded.status,
          isLate,
          submittedAt,
          gradedAt: graded.gradedAt,
          answers: {
            create: graded.answerRows.map((row) => ({
              questionId: row.questionId,
              selectedIndex: row.selectedIndex,
              isCorrect: row.isCorrect,
              stepResponses: row.stepResponses ?? undefined,
              pointsEarned: row.pointsEarned
            }))
          }
        },
        include: {
          answers: true
        }
      });

      if (attempt) {
        await tx.examAttempt.update({
          where: { id: attempt.id },
          data: {
            status: ExamAttemptStatus.SUBMITTED,
            submittedAt,
            submissionId: created.id,
            studentName,
            className
          }
        });
      }

      return { submission: created, wasAutoSubmitted: Boolean(attempt?.forcedAt) };
    });

    return buildSubmissionResultPayload(exam, submission, wasAutoSubmitted);
  },

  // -------- ADMIN / TEACHER --------

  async listAdminExams() {
    const exams = await prisma.exam.findMany({
      include: {
        _count: {
          select: { submissions: true }
        },
        questions: {
          select: { kind: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return exams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      categoryLabel: exam.categoryLabel,
      sourceAttribution: exam.sourceAttribution,
      minutes: exam.minutes,
      published: exam.published,
      examMode: exam.examMode,
      allowGuest: exam.allowGuest,
      showAnswersAfterSubmit: exam.showAnswersAfterSubmit,
      mcMaxScore: exam.mcMaxScore,
      essayMaxScore: exam.essayMaxScore,
      maxScore: roundScore(exam.mcMaxScore + exam.essayMaxScore),
      violationLimit: exam.violationLimit,
      mcCount: exam.questions.filter((q) => q.kind === ExamQuestionKind.MC).length,
      essayCount: exam.questions.filter((q) => q.kind === ExamQuestionKind.ESSAY).length,
      submissionsCount: exam._count.submissions,
      createdAt: exam.createdAt,
      updatedAt: exam.updatedAt
    }));
  },

  async getAdminExam(examId: string) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        _count: { select: { submissions: true } },
        questions: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
        }
      }
    });

    if (!exam) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }

    return {
      ...exam,
      submissionsCount: exam._count.submissions,
      questions: exam.questions.map(serializeQuestionForAdmin)
    };
  },

  async createExam(body: Record<string, unknown>) {
    const normalized = normalizeExamPayload(body);

    const created = await prisma.exam.create({
      data: {
        title: normalized.title,
        categoryLabel: normalized.categoryLabel,
        sourceAttribution: normalized.sourceAttribution,
        readingNotes: normalized.readingNotes,
        readingContent: normalized.readingContent,
        minutes: normalized.minutes,
        published: false, // New exams always start unpublished for safety
        examMode: normalized.examMode,
        allowGuest: normalized.allowGuest,
        showAnswersAfterSubmit: normalized.showAnswersAfterSubmit,
        mcMaxScore: normalized.mcMaxScore,
        essayMaxScore: normalized.essayMaxScore,
        violationLimit: normalized.violationLimit,
        blockPaste: normalized.blockPaste,
        blockCopy: normalized.blockCopy,
        requireFullscreen: normalized.requireFullscreen,
        autoSubmit: normalized.autoSubmit,
        questions: {
          create: normalized.questions.map((q) => ({
            kind: q.kind,
            prompt: q.prompt,
            options: q.options ?? undefined,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            steps: q.steps ? (q.steps as unknown as any) : undefined,
            points: q.points,
            sortOrder: q.sortOrder
          }))
        }
      },
      include: {
        questions: { orderBy: { sortOrder: "asc" } }
      }
    });

    return {
      ...created,
      submissionsCount: 0,
      questions: created.questions.map(serializeQuestionForAdmin)
    };
  },

  async updateExam(examId: string, body: Record<string, unknown>) {
    const normalized = normalizeExamPayload(body);
    const regradeSubmissions = Boolean(body.regradeSubmissions);

    return prisma.$transaction(
      async (tx) => {
        const existing = await tx.exam.findUnique({
          where: { id: examId },
          include: {
            _count: { select: { submissions: true } },
            questions: { select: { id: true } }
          }
        });

        if (!existing) {
          throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
        }

        const existingIds = new Set(existing.questions.map((q) => q.id));
        const keptIds = new Set<string>();

        const updatedExam = await tx.exam.update({
          where: { id: examId },
          data: {
            title: normalized.title,
            categoryLabel: normalized.categoryLabel,
            sourceAttribution: normalized.sourceAttribution,
            readingNotes: normalized.readingNotes,
            readingContent: normalized.readingContent,
            minutes: normalized.minutes,
            examMode: normalized.examMode,
            allowGuest: normalized.allowGuest,
            showAnswersAfterSubmit: normalized.showAnswersAfterSubmit,
            mcMaxScore: normalized.mcMaxScore,
            essayMaxScore: normalized.essayMaxScore,
            violationLimit: normalized.violationLimit,
            blockPaste: normalized.blockPaste,
            blockCopy: normalized.blockCopy,
            requireFullscreen: normalized.requireFullscreen,
            autoSubmit: normalized.autoSubmit
          }
        });

        // Upsert questions in place so existing ExamSubmissionAnswer rows stay intact!
        for (const q of normalized.questions) {
          const data = {
            kind: q.kind,
            prompt: q.prompt,
            options: q.options ?? undefined,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            steps: q.steps ? (q.steps as unknown as any) : undefined,
            points: q.points,
            sortOrder: q.sortOrder
          };

          if (q.id && existingIds.has(q.id) && !keptIds.has(q.id)) {
            keptIds.add(q.id);
            await tx.examQuestion.update({
              where: { id: q.id },
              data
            });
          } else {
            await tx.examQuestion.create({
              data: {
                examId,
                ...data
              }
            });
          }
        }

        // Delete ONLY questions explicitly removed by the teacher
        const removedIds = Array.from(existingIds).filter((id) => !keptIds.has(id));
        if (removedIds.length > 0) {
          await tx.examQuestion.deleteMany({
            where: { examId, id: { in: removedIds } }
          });
        }

        const updatedQuestions = await tx.examQuestion.findMany({
          where: { examId },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }]
        });

        let regradedCount = 0;

        // Optionally regrade MC scores for existing submissions when answer key / max scores changed
        if (regradeSubmissions && existing._count.submissions > 0) {
          const mcQuestions = updatedQuestions.filter((q) => q.kind === ExamQuestionKind.MC);
          const essayQuestions = updatedQuestions.filter((q) => q.kind === ExamQuestionKind.ESSAY);
          const mcMaxScore = mcQuestions.length > 0 ? normalized.mcMaxScore : 0;
          const essayMaxScore = essayQuestions.length > 0 ? normalized.essayMaxScore : 0;
          const maxScore = roundScore(mcMaxScore + essayMaxScore);

          const allMcHaveCustomPoints =
            mcQuestions.length > 0 &&
            mcQuestions.every((q) => typeof q.points === "number" && q.points > 0);
          const totalCustomMcWeight = allMcHaveCustomPoints
            ? mcQuestions.reduce((sum, q) => sum + Number(q.points || 0), 0)
            : 0;

          const mcMap = new Map(mcQuestions.map((q) => [q.id, q]));

          const submissions = await tx.examSubmission.findMany({
            where: { examId },
            include: { answers: true }
          });

          for (const sub of submissions) {
            let mcScoreRaw = 0;

            for (const ans of sub.answers) {
              const mcQ = mcMap.get(ans.questionId);
              if (!mcQ) continue;

              const isCorrect =
                ans.selectedIndex !== null && ans.selectedIndex === mcQ.correctIndex;
              let pointsEarned = 0;
              if (isCorrect && mcQuestions.length > 0) {
                if (allMcHaveCustomPoints && totalCustomMcWeight > 0) {
                  pointsEarned = (Number(mcQ.points) / totalCustomMcWeight) * mcMaxScore;
                } else {
                  pointsEarned = mcMaxScore / mcQuestions.length;
                }
                mcScoreRaw += pointsEarned;
              }

              const roundedPoints = roundScore(pointsEarned);
              if (ans.isCorrect !== isCorrect || ans.pointsEarned !== roundedPoints) {
                await tx.examSubmissionAnswer.update({
                  where: { id: ans.id },
                  data: { isCorrect, pointsEarned: roundedPoints }
                });
              }
            }

            const newMcScore = roundScore(Math.min(mcMaxScore, mcScoreRaw));
            const hasEssay = essayQuestions.length > 0;
            let newEssayScore = sub.essayScore;
            let newTotalScore: number | null = null;
            let newStatus = sub.status;
            let newGradedAt = sub.gradedAt;

            if (!hasEssay) {
              newEssayScore = 0;
              newTotalScore = newMcScore;
              newStatus = SubmissionStatus.GRADED;
              newGradedAt = sub.gradedAt ?? new Date();
            } else if (newEssayScore !== null) {
              newEssayScore = roundScore(Math.min(newEssayScore, essayMaxScore));
              newTotalScore = roundScore(newMcScore + newEssayScore);
              newStatus = SubmissionStatus.GRADED;
            } else {
              newTotalScore = null;
              newStatus = SubmissionStatus.PENDING;
            }

            await tx.examSubmission.update({
              where: { id: sub.id },
              data: {
                mcScore: newMcScore,
                mcMaxScore,
                essayScore: newEssayScore,
                essayMaxScore,
                totalScore: newTotalScore,
                maxScore,
                status: newStatus,
                gradedAt: newGradedAt
              }
            });
            regradedCount++;
          }
        }

        return {
          ...updatedExam,
          submissionsCount: existing._count.submissions,
          regradedCount,
          questions: updatedQuestions.map(serializeQuestionForAdmin)
        };
      },
      { timeout: 20000 }
    );
  },

  async togglePublishExam(examId: string) {
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }

    return prisma.exam.update({
      where: { id: examId },
      data: { published: !exam.published }
    });
  },

  async duplicateExam(examId: string) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }
      }
    });

    if (!exam) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }

    const copyTitle = `${exam.title} (Bản sao)`.slice(0, 200);

    const cloned = await prisma.exam.create({
      data: {
        title: copyTitle,
        categoryLabel: exam.categoryLabel,
        sourceAttribution: exam.sourceAttribution,
        readingNotes: exam.readingNotes,
        readingContent: exam.readingContent,
        minutes: exam.minutes,
        published: false,
        examMode: exam.examMode,
        allowGuest: exam.allowGuest,
        showAnswersAfterSubmit: exam.showAnswersAfterSubmit,
        mcMaxScore: exam.mcMaxScore,
        essayMaxScore: exam.essayMaxScore,
        violationLimit: exam.violationLimit,
        blockPaste: exam.blockPaste,
        blockCopy: exam.blockCopy,
        requireFullscreen: exam.requireFullscreen,
        autoSubmit: exam.autoSubmit,
        questions: {
          create: exam.questions.map((q, idx) => ({
            kind: q.kind,
            prompt: q.prompt,
            options: q.options ?? undefined,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            steps: q.steps ?? undefined,
            points: q.points,
            sortOrder: idx
          }))
        }
      },
      include: {
        questions: { orderBy: { sortOrder: "asc" } }
      }
    });

    return {
      ...cloned,
      submissionsCount: 0,
      questions: cloned.questions.map(serializeQuestionForAdmin)
    };
  },

  async deleteExam(examId: string, force = false) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: { _count: { select: { submissions: true } } }
    });

    if (!exam) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }

    if (exam._count.submissions > 0 && !force) {
      throw new HttpError(
        `Đề này đang có ${exam._count.submissions} bài nộp. Vui lòng xác nhận xóa hoàn toàn nếu cô chắc chắn muốn xóa cả bài làm của học sinh.`,
        409
      );
    }

    await prisma.exam.delete({ where: { id: examId } });
  },

  async listExamSubmissions(examId: string) {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        title: true,
        categoryLabel: true,
        minutes: true,
        examMode: true,
        mcMaxScore: true,
        essayMaxScore: true,
        violationLimit: true,
        requireFullscreen: true,
        blockPaste: true
      }
    });

    if (!exam) {
      throw new HttpError("Không tìm thấy đề kiểm tra.", 404);
    }

    const countedTypes = new Set(countedEventTypesForExam(exam));

    const submissions = await prisma.examSubmission.findMany({
      where: { examId },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        attempt: {
          include: {
            events: {
              select: { type: true }
            }
          }
        }
      },
      orderBy: { submittedAt: "desc" }
    });

    return {
      exam: {
        ...exam,
        maxScore: roundScore(exam.mcMaxScore + exam.essayMaxScore)
      },
      submissions: submissions.map((sub) => {
        const events = sub.attempt?.events || [];
        const violations = events.filter((e) => countedTypes.has(e.type)).length;
        const durationSeconds =
          sub.attempt?.startedAt && sub.submittedAt
            ? Math.max(0, Math.round((sub.submittedAt.getTime() - sub.attempt.startedAt.getTime()) / 1000))
            : null;

        return {
          id: sub.id,
          examId: sub.examId,
          studentName: sub.studentName,
          className: sub.className,
          userEmail: sub.user?.email ?? null,
          mcScore: sub.mcScore,
          mcMaxScore: sub.mcMaxScore,
          essayScore: sub.essayScore,
          essayMaxScore: sub.essayMaxScore,
          totalScore: sub.totalScore,
          maxScore: sub.maxScore,
          feedback: sub.feedback,
          status: sub.status,
          isLate: sub.isLate,
          violations,
          wasForced: sub.attempt?.forcedAt !== null && sub.attempt?.forcedAt !== undefined,
          durationSeconds,
          submittedAt: sub.submittedAt,
          gradedAt: sub.gradedAt
        };
      })
    };
  },

  async getAdminSubmissionDetail(submissionId: string) {
    const submission = await prisma.examSubmission.findUnique({
      where: { id: submissionId },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        exam: {
          include: {
            questions: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }
          }
        },
        answers: true,
        attempt: {
          include: {
            events: { orderBy: { occurredAt: "asc" } }
          }
        }
      }
    });

    if (!submission) {
      throw new HttpError("Không tìm thấy bài nộp.", 404);
    }

    const answerMap = new Map(submission.answers.map((a) => [a.questionId, a]));
    const countedSet = new Set(countedEventTypesForExam(submission.exam));

    const questionsWithAnswers = submission.exam.questions.map((q) => {
      const ans = answerMap.get(q.id);
      return {
        id: q.id,
        kind: q.kind,
        prompt: q.prompt,
        options: Array.isArray(q.options) ? q.options : [],
        correctIndex: q.correctIndex,
        explanation: q.explanation ?? "",
        steps: Array.isArray(q.steps) ? q.steps : [],
        sortOrder: q.sortOrder,
        selectedIndex: ans?.selectedIndex ?? null,
        isCorrect: ans?.isCorrect ?? null,
        pointsEarned: ans?.pointsEarned ?? null,
        stepResponses: Array.isArray(ans?.stepResponses) ? ans?.stepResponses : []
      };
    });

    const events = (submission.attempt?.events || []).map((e) => ({
      id: e.id,
      type: e.type,
      label: EVENT_LABELS_VI[e.type] || e.type,
      counted: countedSet.has(e.type),
      occurredAt: e.occurredAt,
      occurredAtVn: formatVietnamDateTime(e.occurredAt),
      details: e.details
    }));

    const violations = events.filter((e) => e.counted).length;
    const durationSeconds =
      submission.attempt?.startedAt && submission.submittedAt
        ? Math.max(
            0,
            Math.round((submission.submittedAt.getTime() - submission.attempt.startedAt.getTime()) / 1000)
          )
        : null;

    return {
      id: submission.id,
      examId: submission.examId,
      studentName: submission.studentName,
      className: submission.className,
      userEmail: submission.user?.email ?? null,
      mcScore: submission.mcScore,
      mcMaxScore: submission.mcMaxScore,
      essayScore: submission.essayScore,
      essayMaxScore: submission.essayMaxScore,
      totalScore: submission.totalScore,
      maxScore: submission.maxScore,
      feedback: submission.feedback ?? "",
      status: submission.status,
      isLate: submission.isLate,
      submittedAt: submission.submittedAt,
      submittedAtVn: formatVietnamDateTime(submission.submittedAt),
      gradedAt: submission.gradedAt,
      attempt: submission.attempt
        ? {
            startedAt: submission.attempt.startedAt,
            startedAtVn: formatVietnamDateTime(submission.attempt.startedAt),
            forcedAt: submission.attempt.forcedAt,
            forcedAtVn: formatVietnamDateTime(submission.attempt.forcedAt),
            status: submission.attempt.status,
            durationSeconds
          }
        : null,
      violations,
      events,
      exam: {
        id: submission.exam.id,
        title: submission.exam.title,
        categoryLabel: submission.exam.categoryLabel,
        sourceAttribution: submission.exam.sourceAttribution,
        minutes: submission.exam.minutes,
        examMode: submission.exam.examMode,
        violationLimit: submission.exam.violationLimit
      },
      questions: questionsWithAnswers
    };
  },

  async gradeSubmission(submissionId: string, essayScoreRaw: unknown, feedbackRaw: unknown) {
    const submission = await prisma.examSubmission.findUnique({ where: { id: submissionId } });
    if (!submission) {
      throw new HttpError("Không tìm thấy bài nộp.", 404);
    }

    const essayScore = Number(essayScoreRaw);
    if (!Number.isFinite(essayScore) || essayScore < 0 || essayScore > submission.essayMaxScore) {
      throw new HttpError(`Điểm tự luận phải nằm trong khoảng 0 đến ${submission.essayMaxScore}.`, 400);
    }

    const cleanEssayScore = roundScore(essayScore);
    const totalScore = roundScore(submission.mcScore + cleanEssayScore);
    const feedback = String(feedbackRaw ?? "").trim().slice(0, 3000);

    return prisma.examSubmission.update({
      where: { id: submissionId },
      data: {
        essayScore: cleanEssayScore,
        totalScore,
        feedback,
        status: SubmissionStatus.GRADED,
        gradedAt: new Date()
      }
    });
  },

  async exportExamCsv(examId: string): Promise<{ filename: string; csv: string }> {
    const { exam, submissions } = await this.listExamSubmissions(examId);

    const headers = [
      "Họ tên",
      "Lớp",
      "Email tài khoản",
      "Thời gian nộp (UTC+7)",
      `Điểm trắc nghiệm /${exam.mcMaxScore}`,
      `Điểm tự luận /${exam.essayMaxScore}`,
      `Tổng /${exam.maxScore}`,
      "Trạng thái",
      "Số vi phạm",
      "Nộp muộn",
      "Nhận xét"
    ];

    const rows = submissions
      .slice()
      .reverse()
      .map((s) => [
        s.studentName,
        s.className,
        s.userEmail || "Khách",
        formatVietnamDateTime(s.submittedAt),
        s.mcScore,
        s.essayScore !== null ? s.essayScore : "",
        s.totalScore !== null ? s.totalScore : "",
        s.status === SubmissionStatus.GRADED ? "Đã chấm" : "Chờ chấm",
        s.violations,
        s.isLate ? "Có" : "Không",
        s.feedback || ""
      ]);

    const slug = exam.title
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase()
      .slice(0, 50);

    return {
      filename: `bang-diem-${slug || exam.id}.csv`,
      csv: buildCsvWithBom(headers, rows)
    };
  }
};
