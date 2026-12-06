import { Router } from "express";
import { prisma } from "../lib/prisma";
import { responseCache } from "../lib/cache";
import { authenticateJwt } from "../middlewares/auth.middleware";
import { requireAdmin } from "../middlewares/admin.middleware";

export const lessonRouter = Router();

// Get all lessons with pagination (omits heavy rich-text `content` column in list views)
lessonRouter.get("/", async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const { categoryId, search, grade } = req.query;

    const cacheKey = `lessons:list:${page}:${limit}:${categoryId ?? ""}:${search ?? ""}:${grade ?? ""}`;

    const payload = await responseCache.getOrSet(cacheKey, 180_000, async () => {
      const where: any = {};
      if (categoryId) {
        where.categoryId = String(categoryId);
      }
      if (search) {
        where.title = { contains: String(search), mode: "insensitive" };
      }
      if (grade) {
        const gradeArr = String(grade).split(",").map(Number).filter((n) => !Number.isNaN(n));
        if (gradeArr.length > 1) {
          where.grade = { in: gradeArr };
        } else if (gradeArr.length === 1) {
          where.grade = gradeArr[0];
        }
      }

      const [lessons, total] = await Promise.all([
        prisma.lesson.findMany({
          where,
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            videoUrl: true,
            imageUrl: true,
            isActive: true,
            grade: true,
            categoryId: true,
            category: {
              select: { id: true, name: true, slug: true }
            },
            createdAt: true,
            updatedAt: true
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit
        }),
        prisma.lesson.count({ where })
      ]);

      return {
        data: lessons,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      };
    });

    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
    res.json(payload);
  } catch (error) {
    console.error("Error fetching lessons:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Get lesson by id/slug
lessonRouter.get("/:idOrSlug", async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const cacheKey = `lessons:detail:${idOrSlug}`;

    const lesson = await responseCache.getOrSet(cacheKey, 180_000, () =>
      prisma.lesson.findFirst({
        where: {
          OR: [{ id: idOrSlug }, { slug: idOrSlug }]
        },
        include: {
          category: true,
          assignments: {
            include: {
              questions: {
                include: { options: true }
              }
            }
          }
        }
      })
    );

    if (!lesson) {
      responseCache.invalidate(cacheKey);
      return res.status(404).json({ error: "Lesson not found" });
    }

    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.json(lesson);
  } catch (error) {
    console.error("Error fetching lesson:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Create lesson (Admin only)
lessonRouter.post("/", authenticateJwt, requireAdmin, async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.grade === "" || data.grade === undefined) {
      data.grade = null;
    } else if (typeof data.grade === 'string') {
      data.grade = parseInt(data.grade, 10);
    }
    
    const lesson = await prisma.lesson.create({
      data
    });
    responseCache.invalidatePrefix("lessons:");
    res.status(201).json(lesson);
  } catch (error) {
    console.error("Error creating lesson:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update lesson (Admin only)
lessonRouter.put("/:id", authenticateJwt, requireAdmin, async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.grade === "" || data.grade === undefined) {
      data.grade = null;
    } else if (typeof data.grade === 'string') {
      data.grade = parseInt(data.grade, 10);
    }

    const lesson = await prisma.lesson.update({
      where: { id: req.params.id },
      data
    });
    responseCache.invalidatePrefix("lessons:");
    res.json(lesson);
  } catch (error) {
    console.error("Error updating lesson:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Delete lesson (Admin only)
lessonRouter.delete("/:id", authenticateJwt, requireAdmin, async (req, res) => {
  try {
    await prisma.lesson.delete({
      where: { id: req.params.id }
    });
    responseCache.invalidatePrefix("lessons:");
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting lesson:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});
