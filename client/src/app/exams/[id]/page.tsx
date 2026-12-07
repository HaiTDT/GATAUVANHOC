"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  type ExamAttemptState,
  type ExamSubmitResult,
  type StudentExamDetail
} from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ErrorMessage } from "@/components/ui";
import { normalizeExamRichHtml } from "@/lib/article-utils";

const OPTION_LETTERS = ["A", "B", "C", "D"];

function looksLikePoemHtml(html?: string | null): boolean {
  if (!html) return false;
  const lines = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 3) return false;
  const shortCount = lines.filter((l) => l.length <= 74).length;
  const avgLen = lines.reduce((sum, l) => sum + l.length, 0) / lines.length;
  return shortCount / lines.length >= 0.75 && avgLen <= 60;
}

interface ExamTimerBadgeProps {
  examMode: "PRACTICE" | "STRICT";
  minutes: number;
  active: boolean;
  disabled: boolean;
  startedAtMsRef: React.MutableRefObject<number | null>;
  practiceEndMsRef: React.MutableRefObject<number | null>;
  serverOffsetMsRef: React.MutableRefObject<number>;
  onTimeUp: (isStrict: boolean) => void;
}

const ExamTimerBadge = memo(function ExamTimerBadge({
  examMode,
  minutes,
  active,
  disabled,
  startedAtMsRef,
  practiceEndMsRef,
  serverOffsetMsRef,
  onTimeUp
}: ExamTimerBadgeProps) {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(minutes * 60);
  const firedRef = useRef(false);

  useEffect(() => {
    firedRef.current = false;
    setRemainingSeconds(minutes * 60);
  }, [minutes, examMode]);

  useEffect(() => {
    if (disabled) return;

    const tick = () => {
      if (disabled) return;
      if (examMode === "STRICT") {
        if (!active || !startedAtMsRef.current) {
          setRemainingSeconds(minutes * 60);
          return;
        }
        const approxServerNow = Date.now() + serverOffsetMsRef.current;
        const endMs = startedAtMsRef.current + minutes * 60000;
        const rem = Math.max(0, Math.ceil((endMs - approxServerNow) / 1000));
        setRemainingSeconds(rem);
        if (rem === 0 && !firedRef.current) {
          firedRef.current = true;
          onTimeUp(true);
        }
      } else if (practiceEndMsRef.current) {
        const rem = Math.max(0, Math.ceil((practiceEndMsRef.current - Date.now()) / 1000));
        setRemainingSeconds(rem);
        if (rem === 0 && !firedRef.current) {
          firedRef.current = true;
          onTimeUp(false);
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [examMode, minutes, active, disabled, startedAtMsRef, practiceEndMsRef, serverOffsetMsRef, onTimeUp]);

  const mins = Math.floor(remainingSeconds / 60);
  const rem = remainingSeconds % 60;
  const formatted = `${mins}:${String(rem).padStart(2, "0")}`;
  const timerUrgent = active && remainingSeconds <= 60;
  const timerWarn = active && remainingSeconds > 60 && remainingSeconds <= 180;

  return (
    <div
      className={`px-5 py-3 rounded-2xl border font-headline font-extrabold text-xl flex items-center gap-2 whitespace-nowrap tabular-nums ${
        timerUrgent
          ? "bg-red-50 border-red-300 text-red-700 animate-pulse"
          : timerWarn
          ? "bg-amber-50 border-amber-300 text-amber-800"
          : "bg-pearl border-primary/20 text-primary"
      }`}
    >
      <span className="material-symbols-outlined text-2xl">timer</span>
      <span>{formatted}</span>
    </div>
  );
});

const ExamReadingPanel = memo(function ExamReadingPanel({
  sourceAttribution,
  readingContent,
  readingNotes,
  protectSelection
}: {
  sourceAttribution?: string | null;
  readingContent?: string | null;
  readingNotes?: string | null;
  protectSelection: boolean;
}) {
  const normalizedHtml = useMemo(
    () => normalizeExamRichHtml(readingContent),
    [readingContent]
  );
  const isPoem = useMemo(() => looksLikePoemHtml(normalizedHtml), [normalizedHtml]);

  return (
    <aside
      className={`exam-protected-zone min-w-0 bg-white rounded-2xl p-6 md:p-7 border border-stone-200/80 shadow-sm lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto overflow-x-hidden ${
        protectSelection ? "select-none" : ""
      }`}
    >
      <div className="flex items-center gap-2 text-primary font-headline font-bold text-lg pb-3 mb-4 border-b border-stone-100">
        <span className="material-symbols-outlined">menu_book</span>
        <h2>Văn bản đọc hiểu</h2>
      </div>

      {sourceAttribution && (
        <p className="font-bold text-stone-800 text-sm mb-4">{sourceAttribution}</p>
      )}

      {normalizedHtml ? (
        <div
          className={`font-serif text-[16px] leading-[1.9] text-stone-800 exam-rich ${
            isPoem ? "exam-poem" : ""
          }`}
          dangerouslySetInnerHTML={{ __html: normalizedHtml }}
        />
      ) : (
        <p className="text-sm text-stone-400 italic">Đề này không có văn bản đọc hiểu kèm theo.</p>
      )}

      {readingNotes && (
        <div className="mt-5 pt-4 border-t border-stone-100 text-xs text-stone-500 leading-relaxed">
          {readingNotes}
        </div>
      )}
    </aside>
  );
});

interface SavedDraft {
  studentName: string;
  className: string;
  mcAnswers: Record<string, number>;
  essayAnswers: Record<string, string[]>;
  savedAt: string;
}

export default function TakeExamPage() {
  const params = useParams();
  const examId = String(params?.id || "");
  const { user, ready: authReady } = useAuth();
  const authLoading = !authReady;

  const [exam, setExam] = useState<StudentExamDetail | null>(null);
  const [attempt, setAttempt] = useState<ExamAttemptState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [studentName, setStudentName] = useState("");
  const [className, setClassName] = useState("");
  const [mcAnswers, setMcAnswers] = useState<Record<string, number>>({});
  const [essayAnswers, setEssayAnswers] = useState<Record<string, string[]>>({});
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  const [active, setActive] = useState(false);
  const [violations, setViolations] = useState(0);
  const [warningMsg, setWarningMsg] = useState("");
  const [startPending, setStartPending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<ExamSubmitResult | null>(null);

  // Refs to prevent stale closures inside browser proctoring & timer callbacks
  const activeRef = useRef(false);
  const submittingRef = useRef(false);
  const resultRef = useRef<ExamSubmitResult | null>(null);
  const attemptTokenRef = useRef<string | null>(null);
  const startedAtMsRef = useRef<number | null>(null);
  const practiceEndMsRef = useRef<number | null>(null);
  const serverOffsetMsRef = useRef<number>(0);
  const fullscreenSeenRef = useRef(false);
  const lastEventMapRef = useRef<Map<string, number>>(new Map());
  const studentNameRef = useRef("");
  const classNameRef = useRef("");
  const mcAnswersRef = useRef<Record<string, number>>({});
  const essayAnswersRef = useRef<Record<string, string[]>>({});

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    submittingRef.current = submitting;
  }, [submitting]);
  useEffect(() => {
    resultRef.current = result;
  }, [result]);
  useEffect(() => {
    studentNameRef.current = studentName;
  }, [studentName]);
  useEffect(() => {
    classNameRef.current = className;
  }, [className]);
  useEffect(() => {
    mcAnswersRef.current = mcAnswers;
  }, [mcAnswers]);
  useEffect(() => {
    essayAnswersRef.current = essayAnswers;
  }, [essayAnswers]);

  const draftStorageKey = `gatau_exam_draft_${examId}`;
  const tokenStorageKey = `gatau_exam_attempt_${examId}`;

  const getLatestAnswersSnapshot = useCallback(() => {
    let fallbackDraft: Partial<SavedDraft> | null = null;
    try {
      const raw = window.localStorage.getItem(draftStorageKey);
      if (raw) fallbackDraft = JSON.parse(raw) as SavedDraft;
    } catch {
      fallbackDraft = null;
    }

    const mergedMc: Record<string, number> = {
      ...(fallbackDraft?.mcAnswers || {}),
      ...mcAnswersRef.current
    };

    const mergedEssay: Record<string, string[]> = {
      ...(fallbackDraft?.essayAnswers || {})
    };
    for (const [qId, steps] of Object.entries(essayAnswersRef.current)) {
      const prevSteps = mergedEssay[qId] || [];
      const maxLen = Math.max(prevSteps.length, steps.length);
      mergedEssay[qId] = Array.from({ length: maxLen }, (_, idx) =>
        steps[idx] !== undefined ? steps[idx] : prevSteps[idx] || ""
      );
    }

    return {
      studentName: studentNameRef.current.trim() || fallbackDraft?.studentName?.trim() || "",
      className: classNameRef.current.trim() || fallbackDraft?.className?.trim() || "",
      mcAnswers: mergedMc,
      essayAnswers: mergedEssay
    };
  }, [draftStorageKey]);

  const flushDraftToStorage = useCallback(() => {
    if (resultRef.current) return;
    const hasAnyInput =
      Boolean(studentNameRef.current.trim()) ||
      Boolean(classNameRef.current.trim()) ||
      Object.keys(mcAnswersRef.current).length > 0 ||
      Object.keys(essayAnswersRef.current).length > 0;
    if (!hasAnyInput) return;

    try {
      const nowStr = new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
      const payload: SavedDraft = {
        studentName: studentNameRef.current,
        className: classNameRef.current,
        mcAnswers: mcAnswersRef.current,
        essayAnswers: essayAnswersRef.current,
        savedAt: nowStr
      };
      window.localStorage.setItem(draftStorageKey, JSON.stringify(payload));
      setDraftSavedAt(nowStr);
    } catch {
      // Ignore storage quota errors
    }
  }, [draftStorageKey]);

  const applySubmissionResult = useCallback(
    (res: ExamSubmitResult) => {
      resultRef.current = res;
      setResult(res);
      setActive(false);

      try {
        window.localStorage.removeItem(draftStorageKey);
        window.localStorage.removeItem(tokenStorageKey);
        window.sessionStorage.removeItem(tokenStorageKey);
      } catch {
        // Ignore
      }

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    },
    [draftStorageKey, tokenStorageKey]
  );

  const mcQuestions = useMemo(
    () => (exam ? exam.questions.filter((q) => q.kind === "MC") : []),
    [exam]
  );
  const essayQuestions = useMemo(
    () => (exam ? exam.questions.filter((q) => q.kind === "ESSAY") : []),
    [exam]
  );

  // Restore saved draft & load exam + attempt
  useEffect(() => {
    if (authLoading || !examId) return;
    let mounted = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const examData = await api.getExam(examId);
        if (!mounted) return;
        setExam(examData);

        // Restore local draft if any (sync both React state AND refs immediately)
        try {
          const rawDraft = window.localStorage.getItem(draftStorageKey);
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft) as SavedDraft;
            if (parsed.studentName) {
              studentNameRef.current = parsed.studentName;
              setStudentName(parsed.studentName);
            }
            if (parsed.className) {
              classNameRef.current = parsed.className;
              setClassName(parsed.className);
            }
            if (parsed.mcAnswers) {
              mcAnswersRef.current = parsed.mcAnswers;
              setMcAnswers(parsed.mcAnswers);
            }
            if (parsed.essayAnswers) {
              essayAnswersRef.current = parsed.essayAnswers;
              setEssayAnswers(parsed.essayAnswers);
            }
            if (parsed.savedAt) setDraftSavedAt(parsed.savedAt);
          }
        } catch {
          // Ignore corrupted draft
        }

        if (user?.fullName) {
          setStudentName((prev) => {
            const next = prev || user.fullName || "";
            studentNameRef.current = next;
            return next;
          });
        } else if (user) {
          api
            .getProfile()
            .then((profile) => {
              if (mounted && profile?.fullName) {
                setStudentName((prev) => {
                  const next = prev || profile.fullName || "";
                  studentNameRef.current = next;
                  return next;
                });
              }
            })
            .catch(() => {});
        }

        // If login required and user not logged in, stop before init attempt
        if (!examData.allowGuest && !user) {
          setLoading(false);
          return;
        }

        if (examData.examMode === "STRICT") {
          const savedToken =
            window.localStorage.getItem(tokenStorageKey) ||
            window.sessionStorage.getItem(tokenStorageKey);
          const attemptState = await api.initExamAttempt(examId, savedToken);
          if (!mounted) return;

          try {
            window.localStorage.setItem(tokenStorageKey, attemptState.attemptToken);
            window.sessionStorage.setItem(tokenStorageKey, attemptState.attemptToken);
          } catch {
            // Ignore storage errors
          }
          attemptTokenRef.current = attemptState.attemptToken;
          setAttempt(attemptState);
          setViolations(attemptState.violations);
          serverOffsetMsRef.current = Date.parse(attemptState.serverNow) - Date.now();

          if (attemptState.studentName) {
            setStudentName((prev) => {
              const next = prev || attemptState.studentName;
              studentNameRef.current = next;
              return next;
            });
          }
          if (attemptState.className) {
            setClassName((prev) => {
              const next = prev || attemptState.className;
              classNameRef.current = next;
              return next;
            });
          }

          if (attemptState.previousAttemptSubmitted) {
            // The prior tab-closed attempt was already auto-submitted and saved on the server!
            // Clear stale draft answers from that completed attempt and inform the student.
            mcAnswersRef.current = {};
            essayAnswersRef.current = {};
            setMcAnswers({});
            setEssayAnswers({});
            setDraftSavedAt(null);
            try {
              window.localStorage.removeItem(draftStorageKey);
            } catch {
              // Ignore
            }
            setWarningMsg(
              attemptState.previousAttemptForced
                ? "Phiên làm bài trước của em đã được tự động nộp và lưu đầy đủ các câu đã làm khi rời tab."
                : "Phiên làm bài trước của em đã được nộp thành công."
            );
          }

          if (attemptState.status === "ACTIVE" || attemptState.status === "FORCED") {
            setActive(true);
            startedAtMsRef.current = attemptState.startedAt
              ? Date.parse(attemptState.startedAt)
              : Date.now();

            if (attemptState.status === "FORCED") {
              setWarningMsg(
                "Phiên thi đã vượt giới hạn vi phạm trước đó. Hãy nộp bài ngay và báo giáo viên."
              );
            }
          } else {
            setActive(false);
          }
        } else {
          // Practice mode starts immediately
          setActive(true);
          practiceEndMsRef.current = Date.now() + examData.minutes * 60000;
        }
      } catch (err: any) {
        if (mounted) setError(err?.message || "Không thể tải đề kiểm tra.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [examId, user, authLoading, draftStorageKey, tokenStorageKey]);

  // Auto-save draft to localStorage (fast 250ms debounce for typing; MC clicks flush instantly)
  useEffect(() => {
    if (!exam || result) return;
    const timer = window.setTimeout(() => {
      flushDraftToStorage();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [exam, result, studentName, className, mcAnswers, essayAnswers, flushDraftToStorage]);

  const performSubmit = useCallback(
    async (isForced = false) => {
      if (!exam || submittingRef.current || resultRef.current) return;

      flushDraftToStorage();
      const snapshot = getLatestAnswersSnapshot();
      const finalName = snapshot.studentName;
      const finalClass = snapshot.className;

      if (!isForced && (!finalName || !finalClass)) {
        setError("Vui lòng nhập đầy đủ Họ tên và Lớp trước khi nộp bài.");
        setConfirmOpen(false);
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);
      setError("");

      try {
        const res = await api.submitExam(
          exam.id,
          {
            studentName: finalName || "Học sinh",
            className: finalClass || "Chưa ghi lớp",
            attemptToken: attemptTokenRef.current,
            mcAnswers: snapshot.mcAnswers,
            essayAnswers: snapshot.essayAnswers
          },
          { keepalive: isForced || document.hidden }
        );

        applySubmissionResult(res);
      } catch (err: any) {
        submittingRef.current = false;
        setError(err?.message || "Không thể nộp bài. Vui lòng thử lại.");
      } finally {
        setSubmitting(false);
      }
    },
    [exam, flushDraftToStorage, getLatestAnswersSnapshot, applySubmissionResult]
  );

  const handleTimeUp = useCallback(
    (isStrict: boolean) => {
      if (isStrict) {
        setWarningMsg("Đã hết thời gian làm bài. Hệ thống đang tự động nộp bài...");
      }
      performSubmit(true);
    },
    [performSubmit]
  );

  // Report proctoring event with 1.7s per-type throttle + atomic answer snapshot
  const reportEvent = useCallback(
    async (type: string) => {
      if (!exam || exam.examMode !== "STRICT") return;
      if (!activeRef.current || submittingRef.current || resultRef.current) return;
      const token = attemptTokenRef.current;
      if (!token) return;

      const now = Date.now();
      if (now - (lastEventMapRef.current.get(type) || 0) < 1700) return;
      lastEventMapRef.current.set(type, now);

      // Persist draft locally first and include latest completed answers in the keepalive request
      // so if this violation triggers autoSubmit (even when closing the tab), every answered
      // MC & Essay question is saved atomically in a single request.
      flushDraftToStorage();
      const snapshot = getLatestAnswersSnapshot();

      try {
        const res = await api.recordExamEvent(exam.id, token, type, "", snapshot);
        setViolations(res.violations || 0);

        if (res.submission) {
          setWarningMsg(
            `Đã đạt giới hạn ${exam.violationLimit} vi phạm. Hệ thống đã tự động nộp bài và lưu toàn bộ các câu em đã làm.`
          );
          applySubmissionResult(res.submission);
        } else if (res.autoSubmit) {
          setWarningMsg(
            `Đã đạt giới hạn ${exam.violationLimit} vi phạm. Hệ thống đang tự động nộp bài và lưu các câu em đã làm...`
          );
          performSubmit(true);
        } else if (res.counted) {
          setWarningMsg(
            `Cảnh báo: đã ghi nhận ${res.violations}/${exam.violationLimit} vi phạm. Các câu em đã làm vẫn đang được tự động lưu nháp.`
          );
        }
      } catch {
        setWarningMsg(
          "Mất kết nối khi ghi nhận hoạt động kiểm tra. Các câu em đã làm vẫn được lưu nháp trên máy; hãy kiểm tra mạng và báo giáo viên nếu cần."
        );
      }
    },
    [exam, flushDraftToStorage, getLatestAnswersSnapshot, applySubmissionResult, performSubmit]
  );

  // Browser proctoring event listeners (clean React mount/unmount)
  useEffect(() => {
    if (!exam || result) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      flushDraftToStorage();
      if (!submittingRef.current && activeRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const onPageHide = () => {
      flushDraftToStorage();
      if (exam.examMode === "STRICT" && activeRef.current && !submittingRef.current && !resultRef.current) {
        reportEvent("tab_hidden");
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);

    if (exam.examMode !== "STRICT") {
      return () => {
        window.removeEventListener("beforeunload", onBeforeUnload);
        window.removeEventListener("pagehide", onPageHide);
      };
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        flushDraftToStorage();
        reportEvent("tab_hidden");
      }
    };
    const onBlur = () => {
      if (activeRef.current && !document.hidden) {
        flushDraftToStorage();
        reportEvent("window_blur");
      }
    };
    const onFullscreenChange = () => {
      if (document.fullscreenElement) {
        fullscreenSeenRef.current = true;
      } else if (fullscreenSeenRef.current) {
        fullscreenSeenRef.current = false;
        flushDraftToStorage();
        reportEvent("fullscreen_exit");
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      if (!activeRef.current || submittingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (exam.blockPaste && target?.closest("textarea, input")) {
        e.preventDefault();
      }
      reportEvent("paste_attempt");
    };
    const onCopy = (e: ClipboardEvent) => {
      if (!activeRef.current || submittingRef.current) return;
      if (exam.blockCopy) e.preventDefault();
      reportEvent("copy_attempt");
    };
    const onContextMenu = (e: MouseEvent) => {
      if (!activeRef.current || submittingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (exam.blockCopy && target?.closest(".exam-protected-zone")) {
        e.preventDefault();
      }
      reportEvent("contextmenu_attempt");
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("paste", onPaste, true);
    document.addEventListener("copy", onCopy, true);
    document.addEventListener("contextmenu", onContextMenu, true);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("paste", onPaste, true);
      document.removeEventListener("copy", onCopy, true);
      document.removeEventListener("contextmenu", onContextMenu, true);
    };
  }, [exam, result, reportEvent, flushDraftToStorage]);

  const handleStartStrictExam = async () => {
    if (!exam || startPending || active) return;
    if (!studentName.trim() || !className.trim()) {
      setWarningMsg("Vui lòng nhập đầy đủ Họ và tên và Lớp trước khi bấm Bắt đầu làm bài.");
      return;
    }

    setStartPending(true);
    setWarningMsg("");
    setError("");

    if (exam.requireFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
        fullscreenSeenRef.current = true;
      } catch {
        setWarningMsg(
          "Trình duyệt không bật được toàn màn hình. Hệ thống vẫn ghi nhật ký hoạt động; hãy báo giáo viên nếu cần."
        );
      }
    }

    try {
      const token = attemptTokenRef.current;
      if (!token) throw new Error("Thiếu phiên làm bài. Vui lòng tải lại trang.");

      const started = await api.startExamAttempt(exam.id, token, studentName.trim(), className.trim());
      serverOffsetMsRef.current = Date.parse(started.serverNow) - Date.now();
      startedAtMsRef.current = started.startedAt ? Date.parse(started.startedAt) : Date.now();
      setActive(true);
      if (typeof started.violations === "number") setViolations(started.violations);

      if (started.autoSubmit) {
        setWarningMsg("Phiên thi đã đạt giới hạn vi phạm. Đang tự nộp bài...");
        performSubmit(true);
      }
    } catch (err: any) {
      setWarningMsg(err?.message || "Không thể bắt đầu phiên thi.");
    } finally {
      setStartPending(false);
    }
  };

  const handleReenterFullscreen = async () => {
    try {
      await document.documentElement.requestFullscreen();
      fullscreenSeenRef.current = true;
    } catch {
      setWarningMsg("Trình duyệt không cho phép bật toàn màn hình. Hãy báo giáo viên.");
    }
  };

  const answeredMcCount = Object.keys(mcAnswers).length;

  if (loading || authLoading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-stone-500">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Đang chuẩn bị đề kiểm tra...</p>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <ErrorMessage message={error || "Không tìm thấy đề kiểm tra."} />
        <Link
          href="/exams"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm"
        >
          ← Quay về kho đề
        </Link>
      </div>
    );
  }

  // Gate when exam requires login and user is guest
  if (!exam.allowGuest && !user) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-3xl p-8 md:p-10 border border-stone-200 shadow-sm text-center space-y-5 my-8">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-pearl text-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-4xl">lock</span>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
            {exam.categoryLabel}
          </p>
          <h1 className="font-headline text-2xl font-bold text-stone-900">{exam.title}</h1>
          <p className="text-sm text-stone-600">
            Đề kiểm tra này yêu cầu đăng nhập tài khoản học sinh <b>Ga Tàu Văn Học</b> để lưu kết
            quả vào hồ sơ học tập.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/login"
            className="px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow hover:bg-primary/90 transition-colors"
          >
            Đăng nhập ngay
          </Link>
          <Link
            href="/exams"
            className="px-6 py-3 rounded-xl border border-stone-200 text-stone-700 font-bold text-sm hover:bg-stone-50 transition-colors"
          >
            Quay về kho đề
          </Link>
        </div>
      </div>
    );
  }

  // Post-submission result view
  if (result) {
    const mcOnly = result.essayMaxScore === 0;
    const essayOnly = result.mcMaxScore === 0;

    return (
      <div className="max-w-3xl mx-auto space-y-8 py-4">
        <section className="bg-white rounded-3xl p-8 md:p-10 border border-stone-200 shadow-sm text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl">check_circle</span>
          </div>
          <div>
            <h1 className="font-headline text-3xl font-extrabold text-stone-900">
              Nộp bài thành công!
            </h1>
            <p className="text-stone-600 mt-1">
              Cảm ơn <b>{result.studentName}</b> (Lớp <b>{result.className}</b>) đã hoàn thành bài
              kiểm tra.
            </p>
          </div>

          {result.wasAutoSubmitted && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold leading-relaxed">
              Bài thi đã được hệ thống <b>tự động nộp</b> do vượt giới hạn vi phạm rời tab/thao tác.
              Toàn bộ các câu em đã làm trước thời điểm nộp bài đã được lưu đầy đủ gửi tới giáo viên.
            </div>
          )}

          {result.isLate && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              Lưu ý: Bài nộp ghi nhận vượt quá thời lượng quy định và đã được đánh dấu để giáo viên
              xem xét.
            </div>
          )}

          {(typeof result.totalMcCount === "number" ||
            typeof result.totalEssayCount === "number") && (
            <div className="flex flex-wrap justify-center gap-2 text-xs font-bold">
              {(result.totalMcCount ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                  <span className="material-symbols-outlined text-sm">task_alt</span>
                  Đã lưu {result.answeredMcCount ?? 0}/{result.totalMcCount} câu trắc nghiệm
                </span>
              )}
              {(result.totalEssayCount ?? 0) > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
                  <span className="material-symbols-outlined text-sm">edit_note</span>
                  Đã lưu {result.answeredEssayCount ?? 0}/{result.totalEssayCount} câu tự luận
                </span>
              )}
            </div>
          )}

          <div className="py-4 px-6 rounded-2xl bg-pearl/60 border border-primary/15 inline-block min-w-[260px]">
            {mcOnly ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Tổng điểm (chấm tự động)
                </p>
                <div className="text-4xl font-headline font-black text-primary mt-1">
                  {result.totalScore} / {result.maxScore}
                </div>
              </>
            ) : essayOnly ? (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Trạng thái chấm bài
                </p>
                <div className="text-xl font-headline font-bold text-primary mt-1">
                  Đang chờ giáo viên chấm tự luận (tối đa {result.essayMaxScore} điểm)
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Điểm trắc nghiệm tự động
                </p>
                <div className="text-4xl font-headline font-black text-primary mt-1">
                  {result.mcScore} / {result.mcMaxScore}
                </div>
                <p className="text-xs text-stone-600 mt-2">
                  Phần tự luận (tối đa <b>{result.essayMaxScore}</b> điểm) đang chờ giáo viên chấm
                  và nhận xét.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/exams"
              className="px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow hover:bg-primary/90 transition-colors"
            >
              Quay về kho đề
            </Link>
            {user && (
              <Link
                href="/learning-progress"
                className="px-6 py-3 rounded-xl border border-stone-200 text-stone-700 font-bold text-sm hover:bg-stone-50 transition-colors"
              >
                Xem tiến độ học tập
              </Link>
            )}
          </div>
        </section>

        {/* Optional MC Answer Review (Practice mode + showAnswersAfterSubmit) */}
        {result.mcReview && result.mcReview.length > 0 && (
          <section className="bg-white rounded-3xl p-6 md:p-8 border border-stone-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h2 className="font-headline text-xl font-bold text-stone-900">
                Xem lại đáp án trắc nghiệm
              </h2>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                Đúng {result.mcReview.filter((q) => q.isCorrect).length}/{result.mcReview.length} câu
              </span>
            </div>

            <div className="space-y-4">
              {result.mcReview.map((item, idx) => (
                <div
                  key={item.questionId}
                  className={`p-5 rounded-2xl border ${
                    item.isCorrect
                      ? "bg-emerald-50/40 border-emerald-200"
                      : "bg-red-50/40 border-red-200"
                  }`}
                >
                  <div className="flex items-start gap-2 mb-3 min-w-0">
                    <span className="font-bold text-stone-900 shrink-0">Câu {idx + 1}.</span>
                    <div
                      className="flex-1 min-w-0 text-stone-900 font-semibold exam-rich"
                      dangerouslySetInnerHTML={{ __html: normalizeExamRichHtml(item.prompt) }}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-sm">
                    {item.options.map((opt, optIdx) => {
                      const isCorrectOpt = optIdx === item.correctIndex;
                      const isChosenOpt = optIdx === item.selectedIndex;
                      return (
                        <div
                          key={optIdx}
                          className={`px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                            isCorrectOpt
                              ? "bg-emerald-100/70 border-emerald-400 text-emerald-900 font-semibold"
                              : isChosenOpt
                              ? "bg-red-100/70 border-red-300 text-red-900"
                              : "bg-white border-stone-200 text-stone-600"
                          }`}
                        >
                          <span className="whitespace-pre-line">
                            <b>{OPTION_LETTERS[optIdx]}.</b> {opt}
                          </span>
                          {isCorrectOpt && (
                            <span className="text-xs font-bold text-emerald-800 shrink-0">
                              ✓ Đáp án đúng
                            </span>
                          )}
                          {isChosenOpt && !isCorrectOpt && (
                            <span className="text-xs font-bold text-red-700 shrink-0">
                              ✗ Em đã chọn
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {item.explanation && (
                    <p className="mt-3 text-xs text-stone-700 bg-white/80 rounded-xl px-3.5 py-2.5 border border-stone-200">
                      <b>Giải thích:</b> {item.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const strict = exam.examMode === "STRICT";
  const isLocked = strict && !active;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-2xl p-5 md:p-6 border border-stone-200/80 shadow-sm">
        <div>
          <Link
            href="/exams"
            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1 mb-1.5"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Kho đề luyện tập
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
              {exam.categoryLabel}
            </span>
            {strict && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                🛡️ Kiểm tra nghiêm ngặt
              </span>
            )}
          </div>
          <h1 className="font-headline text-2xl md:text-3xl font-extrabold text-stone-900">
            {exam.title}
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            {mcQuestions.length > 0 ? `${mcQuestions.length} câu trắc nghiệm (${exam.mcMaxScore}đ)` : ""}
            {mcQuestions.length > 0 && essayQuestions.length > 0 ? " + " : ""}
            {essayQuestions.length > 0
              ? `${essayQuestions.length} câu tự luận (${exam.essayMaxScore}đ)`
              : ""}
            {" · "}Thang {exam.maxScore} điểm
            {draftSavedAt && (
              <span className="ml-2 text-emerald-700 font-medium">
                · Đã lưu nháp lúc {draftSavedAt}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {strict && active && (
            <div
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
                violations > 0
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-stone-50 border-stone-200 text-stone-700"
              }`}
            >
              Vi phạm: {violations}/{exam.violationLimit}
            </div>
          )}
          <ExamTimerBadge
            examMode={exam.examMode}
            minutes={exam.minutes}
            active={active}
            disabled={submitting || Boolean(result)}
            startedAtMsRef={startedAtMsRef}
            practiceEndMsRef={practiceEndMsRef}
            serverOffsetMsRef={serverOffsetMsRef}
            onTimeUp={handleTimeUp}
          />
        </div>
      </div>

      <ErrorMessage message={error} />

      {/* 2-column reading + questions layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,0.9fr)_minmax(420px,1.1fr)] gap-6 items-start">
        {/* Left Sticky Reading Panel (memoized so typing never reconciles reading DOM) */}
        <ExamReadingPanel
          sourceAttribution={exam.sourceAttribution}
          readingContent={exam.readingContent}
          readingNotes={exam.readingNotes}
          protectSelection={strict && exam.blockCopy && active}
        />

        {/* Right Interactive Exam Column */}
        <div className="space-y-6 min-w-0">
          {/* Strict Mode Gate / Status Banner */}
          {strict && (
            <section className="rounded-2xl p-6 border-2 border-amber-400/80 bg-amber-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-headline font-bold text-lg text-amber-950 flex items-center gap-2">
                  <span className="material-symbols-outlined">shield</span>
                  {active ? "Bài thi đang diễn ra" : "Chế độ kiểm tra nghiêm ngặt"}
                </h2>
                {!active ? (
                  <button
                    type="button"
                    disabled={startPending}
                    onClick={handleStartStrictExam}
                    className="px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-sm shadow hover:bg-primary/90 disabled:opacity-50 transition-colors"
                  >
                    {startPending ? "Đang khởi tạo..." : "Bắt đầu làm bài"}
                  </button>
                ) : (
                  exam.requireFullscreen && (
                    <button
                      type="button"
                      onClick={handleReenterFullscreen}
                      className="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs hover:bg-amber-100/60 transition-colors"
                    >
                      Bật lại toàn màn hình
                    </button>
                  )
                )}
              </div>

              <p className="text-xs md:text-sm text-amber-900/90 leading-relaxed">
                Hệ thống ghi nhận thao tác rời tab
                {exam.requireFullscreen ? ", thoát toàn màn hình" : ""}
                {exam.blockPaste ? " và cố gắng dán nội dung" : ""}. Giới hạn:{" "}
                <b>{exam.violationLimit} vi phạm</b> —{" "}
                {exam.autoSubmit
                  ? "khi đạt giới hạn bài sẽ tự động nộp."
                  : "giáo viên sẽ nhận cảnh báo chi tiết."}
              </p>

              {!active && (
                <p className="text-xs text-stone-600">
                  Nhập đầy đủ Họ tên và Lớp ở ô bên dưới, sau đó bấm <b>Bắt đầu làm bài</b> để mở
                  khóa đề và chạy đồng hồ.
                </p>
              )}

              {attempt?.status === "FORCED" && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => performSubmit(true)}
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm"
                  >
                    {submitting ? "Đang nộp..." : "Nộp bài ngay"}
                  </button>
                </div>
              )}
            </section>
          )}

          {warningMsg && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl p-4 border border-red-300 bg-red-50 text-red-800 text-sm font-semibold flex items-start gap-2.5"
            >
              <span className="material-symbols-outlined text-lg shrink-0 mt-0.5">warning</span>
              <span>{warningMsg}</span>
            </div>
          )}

          {/* Student Info Card */}
          <section className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline font-bold text-lg text-stone-900">Thông tin học sinh</h2>
              {user && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  Đã liên kết: {user.email}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                  Họ và tên *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={studentName}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    studentNameRef.current = nextVal;
                    setStudentName(nextVal);
                  }}
                  placeholder="Nhập họ và tên đầy đủ"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                  Lớp *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={className}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    classNameRef.current = nextVal;
                    setClassName(nextVal);
                  }}
                  placeholder="Ví dụ: 9A1"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
          </section>

          {/* Questions Container (Locked until strict exam starts) */}
          <div
            className={`space-y-6 transition-opacity ${
              isLocked ? "opacity-50 pointer-events-none select-none" : ""
            }`}
          >
            {/* Section I: Multiple Choice */}
            {mcQuestions.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-xl font-extrabold text-primary">
                    I. Trắc nghiệm ({exam.mcMaxScore} điểm)
                  </h2>
                  <span className="text-xs font-bold text-stone-500">
                    Đã chọn {answeredMcCount}/{mcQuestions.length} câu
                  </span>
                </div>

                {mcQuestions.map((q, idx) => {
                  const chosen = mcAnswers[q.id];
                  return (
                    <section
                      key={q.id}
                      className={`exam-protected-zone min-w-0 overflow-hidden bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm space-y-4 ${
                        strict && exam.blockCopy && active ? "select-none" : ""
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-pearl text-primary font-bold text-xs shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <div
                          className="flex-1 min-w-0 font-semibold text-stone-900 text-[15px] leading-relaxed exam-rich"
                          dangerouslySetInnerHTML={{ __html: normalizeExamRichHtml(q.prompt) }}
                        />
                      </div>

                      <div className="space-y-2.5">
                        {(q.options || []).map((opt, optIdx) => {
                          const selected = chosen === optIdx;
                          return (
                            <label
                              key={optIdx}
                              className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                                selected
                                  ? "bg-pearl/70 border-primary text-stone-900 shadow-sm"
                                  : "bg-white border-stone-200 hover:border-primary/40 hover:bg-stone-50"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`mc_${q.id}`}
                                checked={selected}
                                onChange={() => {
                                  const nextMc = { ...mcAnswersRef.current, [q.id]: optIdx };
                                  mcAnswersRef.current = nextMc;
                                  setMcAnswers(nextMc);
                                  flushDraftToStorage();
                                }}
                                className="mt-1 accent-primary"
                              />
                              <span className="text-sm leading-relaxed whitespace-pre-line">
                                <b className="mr-1">{OPTION_LETTERS[optIdx]}.</b>
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {/* Section II: Guided Essay */}
            {essayQuestions.length > 0 && (
              <div className="space-y-4">
                <div>
                  <h2 className="font-headline text-xl font-extrabold text-primary">
                    {mcQuestions.length > 0 ? "II. " : "I. "}Tự luận theo khung ({exam.essayMaxScore}{" "}
                    điểm)
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    Học sinh tự hoàn thiện câu trả lời theo từng bước. Gợi ý không phải đáp án hoàn
                    chỉnh.
                  </p>
                </div>

                {essayQuestions.map((q, idx) => {
                  const qNum = mcQuestions.length + idx + 1;
                  const steps = q.steps || [];
                  const currentSteps = essayAnswers[q.id] || [];

                  return (
                    <section
                      key={q.id}
                      className="exam-protected-zone min-w-0 overflow-hidden bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm space-y-5"
                    >
                      <div
                        className={`flex items-start gap-2.5 min-w-0 ${
                          strict && exam.blockCopy && active ? "select-none" : ""
                        }`}
                      >
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-primary text-white font-bold text-xs shrink-0 mt-0.5">
                          {qNum}
                        </span>
                        <div
                          className="flex-1 min-w-0 font-semibold text-stone-900 text-[15px] leading-relaxed exam-rich"
                          dangerouslySetInnerHTML={{ __html: normalizeExamRichHtml(q.prompt) }}
                        />
                      </div>

                      <div className="space-y-4">
                        {steps.map((step, sIdx) => {
                          const val = currentSteps[sIdx] || "";
                          return (
                            <div
                              key={sIdx}
                              className="pt-4 border-t border-stone-100 first:border-t-0 first:pt-0 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <label className="text-sm font-bold text-stone-800">
                                  {step.label}
                                </label>
                                <span className="text-[11px] text-stone-400">
                                  {val.length}/3000
                                </span>
                              </div>
                              {step.hint && (
                                <p className="text-xs text-stone-500 bg-stone-50 px-3 py-2 rounded-lg border border-stone-200/60">
                                  💡 {step.hint}
                                </p>
                              )}
                              <textarea
                                rows={3}
                                maxLength={3000}
                                value={val}
                                onChange={(e) => {
                                  const nextVal = e.target.value;
                                  const arr = [...(essayAnswersRef.current[q.id] || steps.map(() => ""))];
                                  arr[sIdx] = nextVal;
                                  const nextEssay = { ...essayAnswersRef.current, [q.id]: arr };
                                  essayAnswersRef.current = nextEssay;
                                  setEssayAnswers(nextEssay);
                                }}
                                placeholder="Em viết câu trả lời vào đây..."
                                className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50/70 text-sm leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {/* Submit Bar */}
            <div className="bg-white rounded-2xl p-6 border border-stone-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-stone-600 space-y-0.5">
                <p className="font-semibold text-stone-800">
                  Kiểm tra kỹ câu trả lời trước khi nộp bài.
                </p>
                {mcQuestions.length > 0 && answeredMcCount < mcQuestions.length && (
                  <p className="text-amber-700 font-medium">
                    Còn {mcQuestions.length - answeredMcCount} câu trắc nghiệm chưa chọn đáp án.
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={submitting || isLocked}
                onClick={() => {
                  if (!studentName.trim() || !className.trim()) {
                    setError("Vui lòng nhập đầy đủ Họ và tên và Lớp trước khi nộp bài.");
                    return;
                  }
                  setError("");
                  setConfirmOpen(true);
                }}
                className="px-7 py-3 rounded-xl bg-primary text-white font-bold text-sm shadow-md hover:bg-primary/90 disabled:opacity-50 transition-colors shrink-0"
              >
                {submitting ? "Đang nộp bài..." : "Nộp bài →"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* In-DOM Submit Confirmation Modal (avoids window.confirm triggering blur event!) */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 md:p-7 shadow-2xl border border-stone-200 space-y-5">
            <div className="space-y-1.5">
              <h3 className="font-headline text-xl font-bold text-stone-900">
                Xác nhận nộp bài?
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed">
                Học sinh: <b>{studentName}</b> (Lớp <b>{className}</b>).
                {mcQuestions.length > 0 && (
                  <>
                    {" "}
                    Đã trả lời <b>{answeredMcCount}/{mcQuestions.length}</b> câu trắc nghiệm.
                  </>
                )}{" "}
                Sau khi nộp sẽ không thể chỉnh sửa bài làm.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-stone-200 text-sm font-bold text-stone-600 hover:bg-stone-50"
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => performSubmit(false)}
                className="px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-bold shadow hover:bg-primary/90 disabled:opacity-50"
              >
                {submitting ? "Đang nộp..." : "Xác nhận nộp"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
