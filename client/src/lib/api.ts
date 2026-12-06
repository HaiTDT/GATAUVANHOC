export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type Role = "CUSTOMER" | "ADMIN";

export type User = {
  id: string;
  email: string;
  fullName?: string | null;
  phone?: string | null;
  birthday?: string | null;
  gender?: string | null;
  avatar?: string | null;
  role: Role;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  createdAt?: string;
};

export type Lesson = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  content?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  isActive: boolean;
  categoryId: string;
  category?: Category;
  grade?: number | null;
  createdAt: string;
};

export type AssignmentType = "ESSAY" | "QUIZ";

export type QuestionType = "MULTIPLE_CHOICE" | "SHORT_ANSWER" | "ESSAY";

export type QuestionOption = {
  id: string;
  text: string;
  isCorrect: boolean;
};

export type Question = {
  id: string;
  text: string;
  type: QuestionType;
  points: number;
  order: number;
  options: QuestionOption[];
};

export type Course = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  content?: string | null;
  price: number;
  imageUrl?: string | null;
  isActive: boolean;
  isEnrolled?: boolean;
  createdAt: string;
};

export type EnrollmentStatus = "PENDING" | "PAID" | "CANCELLED";

export type Enrollment = {
  id: string;
  userId: string;
  courseId: string;
  status: EnrollmentStatus;
  amount: number;
  createdAt: string;
};

export type Assignment = {
  id: string;
  title: string;
  description?: string | null;
  content: string;
  type: AssignmentType;
  points: number;
  dueDate?: string | null;
  duration?: number | null;
  lessonId?: string | null;
  lesson?: Lesson;
  courseId?: string | null;
  course?: Course;
  questions?: Question[];
};

export type SubmissionAnswer = {
  id: string;
  questionId: string;
  answerText?: string | null;
  optionId?: string | null;
  isCorrect?: boolean | null;
};

export type SubmissionStatus = "PENDING" | "GRADED" | "SUBMITTED";

export type Submission = {
  id: string;
  assignmentId: string;
  assignment?: Assignment;
  userId: string;
  user?: User;
  content?: string | null;
  status: SubmissionStatus;
  score?: number | null;
  teacherComment?: string | null;
  attemptNumber: number;
  answers?: SubmissionAnswer[];
  createdAt: string;
  updatedAt: string;
};

export type FavoriteLesson = {
  id: string;
  userId: string;
  lessonId: string;
  lesson: Lesson;
  createdAt: string;
};

export type Blog = {
  id: string;
  title: string;
  excerpt?: string | null;
  content: string;
  imageUrl?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Banner = {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ExamMode = "PRACTICE" | "STRICT";
export type ExamQuestionKind = "MC" | "ESSAY";
export type ExamAttemptStatus = "READY" | "ACTIVE" | "FORCED" | "SUBMITTED";

export type ExamStep = {
  label: string;
  hint: string;
};

export type ExamQuestion = {
  id?: string;
  kind: ExamQuestionKind;
  prompt: string;
  options?: string[];
  correctIndex?: number | null;
  explanation?: string;
  steps?: ExamStep[];
  points?: number | null;
  sortOrder?: number;
};

export type ExamSummary = {
  id: string;
  title: string;
  categoryLabel: string;
  sourceAttribution?: string | null;
  minutes: number;
  examMode: ExamMode;
  allowGuest: boolean;
  mcMaxScore: number;
  essayMaxScore: number;
  maxScore: number;
  violationLimit: number;
  mcCount: number;
  essayCount: number;
  myLatestSubmission?: {
    id: string;
    mcScore: number;
    mcMaxScore: number;
    essayScore: number | null;
    essayMaxScore: number;
    totalScore: number | null;
    maxScore: number;
    status: SubmissionStatus;
    submittedAt: string;
  } | null;
  createdAt: string;
};

export type StudentExamDetail = {
  id: string;
  title: string;
  categoryLabel: string;
  sourceAttribution?: string | null;
  readingNotes?: string | null;
  readingContent: string;
  minutes: number;
  published: boolean;
  examMode: ExamMode;
  allowGuest: boolean;
  showAnswersAfterSubmit: boolean;
  mcMaxScore: number;
  essayMaxScore: number;
  maxScore: number;
  violationLimit: number;
  blockPaste: boolean;
  blockCopy: boolean;
  requireFullscreen: boolean;
  autoSubmit: boolean;
  countedEvents: string[];
  questions: Array<ExamQuestion & { id: string }>;
  mySubmissions: Array<{
    id: string;
    studentName: string;
    className: string;
    mcScore: number;
    mcMaxScore: number;
    essayScore: number | null;
    essayMaxScore: number;
    totalScore: number | null;
    maxScore: number;
    feedback?: string | null;
    status: SubmissionStatus;
    isLate: boolean;
    submittedAt: string;
  }>;
};

export type ExamAttemptState = {
  attemptToken: string;
  status: ExamAttemptStatus;
  startedAt: string | null;
  studentName: string;
  className: string;
  violations: number;
  violationLimit: number;
  countedEvents: string[];
  remainingSeconds: number;
  previousAttemptSubmitted?: boolean;
  previousAttemptForced?: boolean;
  serverNow: string;
};

export type ExamStartResponse = {
  ok: boolean;
  autoSubmit: boolean;
  status: ExamAttemptStatus;
  startedAt: string | null;
  violations?: number;
  violationLimit: number;
  serverNow: string;
};

export type ExamEventResponse = {
  ok: boolean;
  violations: number;
  limit: number;
  autoSubmit: boolean;
  counted: boolean;
  status?: ExamAttemptStatus;
  submission?: ExamSubmitResult | null;
};

export type ExamSubmitResult = {
  submissionId: string;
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
  submittedAt: string;
  answeredMcCount?: number;
  totalMcCount?: number;
  answeredEssayCount?: number;
  totalEssayCount?: number;
  wasAutoSubmitted?: boolean;
  mcReview: Array<{
    questionId: string;
    prompt: string;
    options: string[];
    selectedIndex: number | null;
    correctIndex: number | null;
    isCorrect: boolean;
    explanation: string;
  }> | null;
};

export type MyExamSubmission = {
  id: string;
  examId: string;
  studentName: string;
  className: string;
  mcScore: number;
  mcMaxScore: number;
  essayScore: number | null;
  essayMaxScore: number;
  totalScore: number | null;
  maxScore: number;
  feedback?: string | null;
  status: SubmissionStatus;
  isLate: boolean;
  submittedAt: string;
  gradedAt?: string | null;
  exam: {
    id: string;
    title: string;
    categoryLabel: string;
    examMode: ExamMode;
    minutes: number;
  };
};

export type AdminExamSummary = {
  id: string;
  title: string;
  categoryLabel: string;
  sourceAttribution?: string | null;
  minutes: number;
  published: boolean;
  examMode: ExamMode;
  allowGuest: boolean;
  showAnswersAfterSubmit: boolean;
  mcMaxScore: number;
  essayMaxScore: number;
  maxScore: number;
  violationLimit: number;
  mcCount: number;
  essayCount: number;
  submissionsCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AdminExamDetail = {
  id: string;
  title: string;
  categoryLabel: string;
  sourceAttribution?: string | null;
  readingNotes?: string | null;
  readingContent: string;
  minutes: number;
  published: boolean;
  examMode: ExamMode;
  allowGuest: boolean;
  showAnswersAfterSubmit: boolean;
  mcMaxScore: number;
  essayMaxScore: number;
  violationLimit: number;
  blockPaste: boolean;
  blockCopy: boolean;
  requireFullscreen: boolean;
  autoSubmit: boolean;
  submissionsCount: number;
  questions: Array<ExamQuestion & { id: string }>;
};

export type AiImportStatus = {
  gemini: boolean;
  openai: boolean;
  geminiModel: string;
  openaiModel: string;
};

export type ImportedExamDraft = {
  title: string;
  categoryLabel: string;
  sourceAttribution: string;
  readingContent: string;
  questions: ExamQuestion[];
  mcMaxScore: number;
  essayMaxScore: number;
  providerUsed: "none" | "gemini" | "openai";
  importNote: string;
};

export type AdminExamSubmissionItem = {
  id: string;
  examId: string;
  studentName: string;
  className: string;
  userEmail: string | null;
  mcScore: number;
  mcMaxScore: number;
  essayScore: number | null;
  essayMaxScore: number;
  totalScore: number | null;
  maxScore: number;
  feedback?: string | null;
  status: SubmissionStatus;
  isLate: boolean;
  violations: number;
  wasForced: boolean;
  durationSeconds: number | null;
  submittedAt: string;
  gradedAt?: string | null;
};

export type AdminExamSubmissionDetail = {
  id: string;
  examId: string;
  studentName: string;
  className: string;
  userEmail: string | null;
  mcScore: number;
  mcMaxScore: number;
  essayScore: number | null;
  essayMaxScore: number;
  totalScore: number | null;
  maxScore: number;
  feedback: string;
  status: SubmissionStatus;
  isLate: boolean;
  submittedAt: string;
  submittedAtVn: string;
  gradedAt?: string | null;
  attempt: {
    startedAt: string | null;
    startedAtVn: string;
    forcedAt: string | null;
    forcedAtVn: string;
    status: ExamAttemptStatus;
    durationSeconds: number | null;
  } | null;
  violations: number;
  events: Array<{
    id: string;
    type: string;
    label: string;
    counted: boolean;
    occurredAt: string;
    occurredAtVn: string;
    details: string;
  }>;
  exam: {
    id: string;
    title: string;
    categoryLabel: string;
    sourceAttribution?: string | null;
    minutes: number;
    examMode: ExamMode;
    violationLimit: number;
  };
  questions: Array<{
    id: string;
    kind: ExamQuestionKind;
    prompt: string;
    options: string[];
    correctIndex: number | null;
    explanation: string;
    steps: ExamStep[];
    sortOrder: number;
    selectedIndex: number | null;
    isCorrect: boolean | null;
    pointsEarned: number | null;
    stepResponses: string[];
  }>;
};

export interface StudentRFM {
  id: string;
  fullName: string;
  email: string;
  rScore: number;
  fScore: number;
  mScore: number;
  segment: string;
  avgGrade: number;
  totalSubmissions: number;
  daysSinceLastSubmission: number;
}

export interface StudentSegmentationResponse {
  segmentSummary: Array<{
    segment: string;
    count: number;
    percentage: number;
    avgGrade: number;
    totalRevenue?: number; // Keep for compatibility or remove
  }>;
  students: Paginated<StudentRFM>;
  customers: Paginated<StudentRFM>; // For compatibility during migration
}

export type CustomerSegmentationResponse = StudentSegmentationResponse;
export type CustomerRFM = StudentRFM;
export type SegmentSummary = any;


export type Paginated<T> = {
  data: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
  }
}

const clientGetCache = new Map<string, { data: unknown; expiresAt: number }>();
const inflightGetRequests = new Map<string, Promise<unknown>>();
const CLIENT_GET_CACHE_TTL_MS = 15_000;

export const invalidateApiCache = () => {
  clientGetCache.clear();
};

export const tokenStore = {
  get() {
    if (typeof window === "undefined") {
      return null;
    }

    return window.localStorage.getItem("auth_token");
  },

  set(token: string) {
    window.localStorage.setItem("auth_token", token);
    clientGetCache.clear();
  },

  clear() {
    window.localStorage.removeItem("auth_token");
    clientGetCache.clear();
  }
};

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  noCache?: boolean;
};

async function apiRequest<T>(path: string, options: RequestOptions = {}) {
  const method = (options.method ?? "GET").toUpperCase();
  const token = tokenStore.get();
  const isCacheableGet = method === "GET" && !options.noCache && typeof window !== "undefined";
  const cacheKey = isCacheableGet ? `${token ? token.slice(-16) : "pub"}:${path}` : "";

  if (isCacheableGet) {
    const cached = clientGetCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data as T;
    }
    const existing = inflightGetRequests.get(cacheKey);
    if (existing) {
      return existing as Promise<T>;
    }
  } else if (method !== "GET") {
    // Any mutation clears read caches so subsequent navigation reflects fresh data immediately
    clientGetCache.clear();
  }

  const execute = async (): Promise<T> => {
    const headers = new Headers(options.headers);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let body: BodyInit | undefined;

    if (options.body !== undefined) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(options.body);
    }

    let response: Response;

    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        body
      });
    } catch {
      throw new ApiError(
        `Cannot connect to API server at ${API_BASE_URL}. Please start the backend.`,
        0
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const data = await response.json().catch(async () => {
      const text = await response.text().catch(() => null);
      return text ? { message: text } : null;
    });

    if (!response.ok) {
      if (response.status === 401) {
        tokenStore.clear();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth-unauthorized"));
        }
      }
      throw new ApiError(data?.message || `Request failed with status ${response.status}`, response.status);
    }

    if (isCacheableGet) {
      if (clientGetCache.size > 120) {
        const oldest = clientGetCache.keys().next().value;
        if (oldest !== undefined) clientGetCache.delete(oldest);
      }
      clientGetCache.set(cacheKey, {
        data,
        expiresAt: Date.now() + CLIENT_GET_CACHE_TTL_MS
      });
    }

    return data as T;
  };

  if (isCacheableGet) {
    const promise = execute().finally(() => {
      inflightGetRequests.delete(cacheKey);
    });
    inflightGetRequests.set(cacheKey, promise);
    return promise;
  }

  return execute();
}

const toQueryString = (params: Record<string, string | number | boolean | undefined>) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
};

export const api = {
  login(body: { email: string; password: string }) {
    return apiRequest<{ user: User; token: string }>("/auth/login", {
      method: "POST",
      body
    });
  },

  register(body: {
    email: string;
    password: string;
    fullName?: string;
    phone?: string;
  }) {
    return apiRequest<{ user: User; token: string }>("/auth/register", {
      method: "POST",
      body
    });
  },

  registerWithGoogle(body: { googleToken: string }) {
    return apiRequest<{ user: User; token: string }>("/auth/register/google", {
      method: "POST",
      body
    });
  },

  forgotPassword(email: string) {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: { email }
    });
  },

  resetPassword(body: any) {
    return apiRequest("/auth/reset-password", {
      method: "POST",
      body
    });
  },

  getCategories() {
    return apiRequest<Category[]>("/api/categories");
  },

  createCategory(body: any) {
    return apiRequest<Category>("/api/categories", {
      method: "POST",
      body
    });
  },

  updateCategory(id: string, body: any) {
    return apiRequest<Category>(`/api/categories/${id}`, {
      method: "PUT",
      body
    });
  },

  deleteCategory(id: string) {
    return apiRequest(`/api/categories/${id}`, {
      method: "DELETE"
    });
  },

  getLessons(params: Record<string, string | number | boolean | undefined> = {}) {
    return apiRequest<Paginated<Lesson>>(`/api/lessons${toQueryString(params)}`);
  },

  getLesson(id: string) {
    return apiRequest<Lesson>(`/api/lessons/${id}`);
  },

  createLesson(body: any) {
    return apiRequest<Lesson>("/api/lessons", {
      method: "POST",
      body
    });
  },

  updateLesson(id: string, body: any) {
    return apiRequest<Lesson>(`/api/lessons/${id}`, {
      method: "PUT",
      body
    });
  },

  deleteLesson(id: string) {
    return apiRequest(`/api/lessons/${id}`, {
      method: "DELETE"
    });
  },

  // Courses
  getCourses() {
    return apiRequest<Course[]>("/api/courses");
  },

  getCourse(idOrSlug: string) {
    return apiRequest<Course>(`/api/courses/${idOrSlug}`);
  },

  getMyCourses() {
    return apiRequest<Course[]>("/api/user/courses");
  },

  getCourseAssignments(courseId: string) {
    return apiRequest<Assignment[]>(`/api/courses/${courseId}/assignments`);
  },

  enrollInCourse(courseId: string) {
    return apiRequest(`/api/courses/${courseId}/enroll`, {
      method: "POST",
      body: {}
    });
  },

  // Admin Courses
  getAdminCourses() {
    return apiRequest<Course[]>("/api/admin/courses");
  },

  getAdminCourse(id: string) {
    return apiRequest<Course>(`/api/admin/courses/${id}`);
  },

  createAdminCourse(body: any) {
    return apiRequest<Course>("/api/admin/courses", {
      method: "POST",
      body
    });
  },

  updateAdminCourse(id: string, body: any) {
    return apiRequest<Course>(`/api/admin/courses/${id}`, {
      method: "PUT",
      body
    });
  },

  deleteAdminCourse(id: string) {
    return apiRequest(`/api/admin/courses/${id}`, {
      method: "DELETE"
    });
  },

  getAdminCourseAssignments(courseId: string) {
    return apiRequest<Assignment[]>(`/api/admin/courses/${courseId}/assignments`);
  },

  getAdminEnrollments() {
    return apiRequest<any[]>("/api/admin/enrollments");
  },

  updateEnrollmentStatus(id: string, status: string) {
    return apiRequest(`/api/admin/enrollments/${id}`, {
      method: "PUT",
      body: { status }
    });
  },

  createAdminCourseAssignment(courseId: string, body: any) {
    return apiRequest<Assignment>(`/api/admin/courses/${courseId}/assignments`, {
      method: "POST",
      body
    });
  },

  // Assignments
  getAssignments() {
    return apiRequest<Assignment[]>("/api/assignments");
  },

  getAdminLessonAssignments(lessonId: string) {
    return apiRequest<Assignment[]>(`/api/admin/lessons/${lessonId}/assignments`);
  },

  createAdminAssignment(lessonId: string, body: any) {
    return apiRequest<Assignment>(`/api/admin/lessons/${lessonId}/assignments`, {
      method: "POST",
      body
    });
  },

  deleteAdminAssignment(id: string) {
    return apiRequest(`/api/admin/assignments/${id}`, {
      method: "DELETE"
    });
  },

  getMySubmissions() {
    return apiRequest<Submission[]>("/api/user/submissions");
  },

  submitAssignment(assignmentId: string, content?: string, answers?: any[]) {
    return apiRequest<Submission>("/api/user/submissions", {
      method: "POST",
      body: { assignmentId, content, answers }
    });
  },

  getFavoriteLessons() {
    return apiRequest<FavoriteLesson[]>("/api/user/favorite-lessons");
  },

  removeFromFavoriteLessons(lessonId: string) {
    return apiRequest(`/api/user/favorite-lessons/${lessonId}`, {
      method: "DELETE"
    });
  },

  getBlogs(params: Record<string, string | number | boolean | undefined> = {}) {
    return apiRequest<Paginated<Blog>>(`/api/blogs${toQueryString(params)}`);
  },

  getBlog(id: string) {
    return apiRequest<Blog>(`/api/blogs/${id}`);
  },

  createBlog(body: any) {
    return apiRequest<Blog>("/api/blogs", {
      method: "POST",
      body
    });
  },

  updateBlog(id: string, body: any) {
    return apiRequest<Blog>(`/api/blogs/${id}`, {
      method: "PUT",
      body
    });
  },

  deleteBlog(id: string) {
    return apiRequest(`/api/blogs/${id}`, {
      method: "DELETE"
    });
  },

  getBanners() {
    return apiRequest<Banner[]>("/api/banners");
  },

  getAdminBanners() {
    return apiRequest<Banner[]>("/api/banners/admin-all");
  },

  createBanner(body: any) {
    return apiRequest<Banner>("/api/banners", {
      method: "POST",
      body
    });
  },

  updateBanner(id: string, body: any) {
    return apiRequest<Banner>(`/api/banners/${id}`, {
      method: "PUT",
      body
    });
  },

  deleteBanner(id: string) {
    return apiRequest(`/api/banners/${id}`, {
      method: "DELETE"
    });
  },

  getAdminDashboard() {
    return apiRequest<any>("/api/admin/dashboard");
  },

  getAdminSubmissions(params: Record<string, string | number | undefined> = {}) {
    return apiRequest<Paginated<Submission>>(`/api/admin/submissions${toQueryString(params)}`);
  },

  gradeSubmission(submissionId: string, score: number, teacherComment: string) {
    return apiRequest<Submission>(`/api/admin/submissions/${submissionId}`, {
      method: "PUT",
      body: { score, teacherComment }
    });
  },

  getStudentClassification() {
    return apiRequest<any>("/api/admin/analytics/students");
  },

  getCustomerSegmentation(params: Record<string, string | number | undefined> = {}) {
    return apiRequest<StudentSegmentationResponse>(`/api/admin/analytics/students${toQueryString(params)}`);
  },

  getProfile() {
    return apiRequest<User>("/api/user/profile");
  },

  updateProfile(body: any) {
    return apiRequest<User>("/api/user/profile", {
      method: "PUT",
      body
    });
  },

  changePassword(body: any) {
    return apiRequest("/api/user/change-password", {
      method: "PUT",
      body
    });
  },

  // -------- EXAMS (KHO ĐỀ LUYỆN THI) --------
  getExams() {
    return apiRequest<ExamSummary[]>("/api/exams");
  },

  getMyExamSubmissions() {
    return apiRequest<MyExamSubmission[]>("/api/exams/my-submissions");
  },

  getExam(id: string) {
    return apiRequest<StudentExamDetail>(`/api/exams/${id}`);
  },

  initExamAttempt(id: string, attemptToken?: string | null) {
    return apiRequest<ExamAttemptState>(`/api/exams/${id}/attempts`, {
      method: "POST",
      headers: attemptToken ? { "X-Exam-Attempt-Token": attemptToken } : undefined,
      body: { attemptToken: attemptToken || undefined }
    });
  },

  startExamAttempt(id: string, attemptToken: string, studentName: string, className: string) {
    return apiRequest<ExamStartResponse>(`/api/exams/${id}/attempts/start`, {
      method: "POST",
      headers: { "X-Exam-Attempt-Token": attemptToken },
      body: { attemptToken, studentName, className }
    });
  },

  recordExamEvent(
    id: string,
    attemptToken: string,
    type: string,
    details?: string,
    draft?: {
      studentName: string;
      className: string;
      mcAnswers: Record<string, number>;
      essayAnswers: Record<string, string[]>;
    }
  ) {
    // Respect Chromium's 64KB keepalive body ceiling: attach full answer snapshot whenever it fits
    let safeDraft = draft;
    if (safeDraft) {
      try {
        const approxBytes = new TextEncoder().encode(JSON.stringify(safeDraft)).length;
        if (approxBytes > 52_000) {
          safeDraft = undefined;
        }
      } catch {
        safeDraft = undefined;
      }
    }

    return apiRequest<ExamEventResponse>(`/api/exams/${id}/attempts/events`, {
      method: "POST",
      keepalive: true,
      headers: { "X-Exam-Attempt-Token": attemptToken },
      body: { attemptToken, type, details, draft: safeDraft }
    });
  },

  submitExam(
    id: string,
    body: {
      studentName: string;
      className: string;
      attemptToken?: string | null;
      mcAnswers: Record<string, number>;
      essayAnswers: Record<string, string[]>;
    },
    options?: { keepalive?: boolean }
  ) {
    const payload = { ...body, attemptToken: body.attemptToken || undefined };
    let useKeepalive = Boolean(options?.keepalive);
    if (useKeepalive) {
      try {
        const approxBytes = new TextEncoder().encode(JSON.stringify(payload)).length;
        if (approxBytes > 58_000) {
          useKeepalive = false;
        }
      } catch {
        useKeepalive = false;
      }
    }

    return apiRequest<ExamSubmitResult>(`/api/exams/${id}/submit`, {
      method: "POST",
      keepalive: useKeepalive,
      headers: body.attemptToken ? { "X-Exam-Attempt-Token": body.attemptToken } : undefined,
      body: payload
    });
  },

  // Admin Exams
  getAdminExams() {
    return apiRequest<AdminExamSummary[]>("/api/admin/exams");
  },

  getAdminExam(id: string) {
    return apiRequest<AdminExamDetail>(`/api/admin/exams/${id}`);
  },

  createAdminExam(body: any) {
    return apiRequest<AdminExamDetail>("/api/admin/exams", {
      method: "POST",
      body
    });
  },

  updateAdminExam(id: string, body: any) {
    return apiRequest<AdminExamDetail>(`/api/admin/exams/${id}`, {
      method: "PUT",
      body
    });
  },

  togglePublishAdminExam(id: string) {
    return apiRequest<{ id: string; published: boolean }>(`/api/admin/exams/${id}/publish`, {
      method: "PATCH"
    });
  },

  duplicateAdminExam(id: string) {
    return apiRequest<AdminExamDetail>(`/api/admin/exams/${id}/duplicate`, {
      method: "POST"
    });
  },

  deleteAdminExam(id: string, force = false) {
    return apiRequest<void>(`/api/admin/exams/${id}${force ? "?force=true" : ""}`, {
      method: "DELETE"
    });
  },

  getAdminExamImportStatus() {
    return apiRequest<AiImportStatus>("/api/admin/exams/import/status");
  },

  async importAdminExamFile(formData: FormData): Promise<ImportedExamDraft> {
    const headers = new Headers();
    const token = tokenStore.get();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/api/admin/exams/import`, {
        method: "POST",
        headers,
        body: formData
      });
    } catch {
      throw new ApiError(`Không kết nối được tới máy chủ API tại ${API_BASE_URL}.`, 0);
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401) {
        tokenStore.clear();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("auth-unauthorized"));
        }
      }
      throw new ApiError(data?.message || `Yêu cầu thất bại (${response.status})`, response.status);
    }

    return data as ImportedExamDraft;
  },

  getAdminExamSubmissions(examId: string) {
    return apiRequest<{
      exam: {
        id: string;
        title: string;
        categoryLabel: string;
        minutes: number;
        examMode: ExamMode;
        mcMaxScore: number;
        essayMaxScore: number;
        maxScore: number;
        violationLimit: number;
      };
      submissions: AdminExamSubmissionItem[];
    }>(`/api/admin/exams/${examId}/submissions`);
  },

  getAdminExamSubmissionDetail(submissionId: string) {
    return apiRequest<AdminExamSubmissionDetail>(`/api/admin/exams/submissions/${submissionId}`);
  },

  gradeAdminExamSubmission(submissionId: string, essayScore: number, feedback: string) {
    return apiRequest(`/api/admin/exams/submissions/${submissionId}/grade`, {
      method: "PUT",
      body: { essayScore, feedback }
    });
  },

  async downloadAdminExamCsv(examId: string, fallbackTitle?: string): Promise<void> {
    const headers = new Headers();
    const token = tokenStore.get();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API_BASE_URL}/api/admin/exams/${examId}/export`, {
      method: "GET",
      headers
    });

    if (!response.ok) {
      const err = await response.json().catch(() => null);
      throw new ApiError(err?.message || "Không thể xuất file CSV.", response.status);
    }

    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/);
    const filename = match?.[1] || `bang-diem-${fallbackTitle || examId}.csv`;

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};

export const formatPrice = (value: string | number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0
  }).format(Number(value));
