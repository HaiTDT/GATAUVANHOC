-- CreateEnum
CREATE TYPE "ExamMode" AS ENUM ('PRACTICE', 'STRICT');

-- CreateEnum
CREATE TYPE "ExamQuestionKind" AS ENUM ('MC', 'ESSAY');

-- CreateEnum
CREATE TYPE "ExamAttemptStatus" AS ENUM ('READY', 'ACTIVE', 'FORCED', 'SUBMITTED');

-- CreateTable
CREATE TABLE "exams" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "categoryLabel" TEXT NOT NULL DEFAULT 'Đọc hiểu Ngữ văn',
    "sourceAttribution" TEXT,
    "readingNotes" TEXT,
    "readingContent" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL DEFAULT 15,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "examMode" "ExamMode" NOT NULL DEFAULT 'PRACTICE',
    "allowGuest" BOOLEAN NOT NULL DEFAULT true,
    "showAnswersAfterSubmit" BOOLEAN NOT NULL DEFAULT true,
    "mcMaxScore" DOUBLE PRECISION NOT NULL DEFAULT 4,
    "essayMaxScore" DOUBLE PRECISION NOT NULL DEFAULT 6,
    "violationLimit" INTEGER NOT NULL DEFAULT 3,
    "blockPaste" BOOLEAN NOT NULL DEFAULT true,
    "blockCopy" BOOLEAN NOT NULL DEFAULT true,
    "requireFullscreen" BOOLEAN NOT NULL DEFAULT true,
    "autoSubmit" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_questions" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "kind" "ExamQuestionKind" NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB,
    "correctIndex" INTEGER,
    "explanation" TEXT,
    "steps" JSONB,
    "points" DOUBLE PRECISION,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_attempts" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT,
    "studentName" TEXT,
    "className" TEXT,
    "startedAt" TIMESTAMP(3),
    "status" "ExamAttemptStatus" NOT NULL DEFAULT 'READY',
    "forcedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "submissionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_events" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "details" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "exam_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_submissions" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "userId" TEXT,
    "studentName" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "mcScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "mcMaxScore" DOUBLE PRECISION NOT NULL DEFAULT 4,
    "essayScore" DOUBLE PRECISION,
    "essayMaxScore" DOUBLE PRECISION NOT NULL DEFAULT 6,
    "totalScore" DOUBLE PRECISION,
    "maxScore" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "feedback" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gradedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_submission_answers" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "selectedIndex" INTEGER,
    "isCorrect" BOOLEAN,
    "stepResponses" JSONB,
    "pointsEarned" DOUBLE PRECISION,

    CONSTRAINT "exam_submission_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "exams_published_idx" ON "exams"("published");

-- CreateIndex
CREATE INDEX "exam_questions_examId_sortOrder_idx" ON "exam_questions"("examId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "exam_attempts_token_key" ON "exam_attempts"("token");

-- CreateIndex
CREATE UNIQUE INDEX "exam_attempts_submissionId_key" ON "exam_attempts"("submissionId");

-- CreateIndex
CREATE INDEX "exam_attempts_examId_idx" ON "exam_attempts"("examId");

-- CreateIndex
CREATE INDEX "exam_attempts_userId_idx" ON "exam_attempts"("userId");

-- CreateIndex
CREATE INDEX "exam_events_attemptId_idx" ON "exam_events"("attemptId");

-- CreateIndex
CREATE INDEX "exam_submissions_examId_idx" ON "exam_submissions"("examId");

-- CreateIndex
CREATE INDEX "exam_submissions_userId_idx" ON "exam_submissions"("userId");

-- CreateIndex
CREATE INDEX "exam_submission_answers_submissionId_idx" ON "exam_submission_answers"("submissionId");

-- CreateIndex
CREATE INDEX "exam_submission_answers_questionId_idx" ON "exam_submission_answers"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "exam_submission_answers_submissionId_questionId_key" ON "exam_submission_answers"("submissionId", "questionId");

-- AddForeignKey
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_examId_fkey" FOREIGN KEY ("examId") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_examId_fkey" FOREIGN KEY ("examId") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "exam_submissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_events" ADD CONSTRAINT "exam_events_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_submissions" ADD CONSTRAINT "exam_submissions_examId_fkey" FOREIGN KEY ("examId") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_submissions" ADD CONSTRAINT "exam_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_submission_answers" ADD CONSTRAINT "exam_submission_answers_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "exam_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_submission_answers" ADD CONSTRAINT "exam_submission_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "exam_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
