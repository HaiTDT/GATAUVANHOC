-- CreateIndex
CREATE INDEX IF NOT EXISTS "courses_isActive_createdAt_idx" ON "courses"("isActive", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "lessons_isActive_createdAt_idx" ON "lessons"("isActive", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "submissions_status_createdAt_idx" ON "submissions"("status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "blogs_isActive_createdAt_idx" ON "blogs"("isActive", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "banners_isActive_order_idx" ON "banners"("isActive", "order");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "exams_published_createdAt_idx" ON "exams"("published", "createdAt");
