import { Prisma } from "@prisma/client";
import { HttpError } from "../lib/http-error";
import { prisma } from "../lib/prisma";
import { responseCache } from "../lib/cache";

type BlogInput = {
  title?: unknown;
  excerpt?: unknown;
  content?: unknown;
  imageUrl?: unknown;
  isActive?: unknown;
};

type BlogQuery = {
  search?: unknown;
  page?: unknown;
  limit?: unknown;
  isActive?: unknown;
};

const toOptionalString = (value: unknown) => {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new HttpError("Invalid string field", 400);
  }
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

const toRequiredString = (value: unknown, field: string) => {
  const parsed = toOptionalString(value);
  if (!parsed) {
    throw new HttpError(`${field} is required`, 400);
  }
  return parsed;
};

const toOptionalInt = (value: unknown, field: string) => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new HttpError(`${field} must be a non-negative integer`, 400);
  }
  return parsed;
};

const toOptionalBoolean = (value: unknown, field: string) => {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  throw new HttpError(`${field} must be a boolean`, 400);
};

const toBlogCreateData = (input: BlogInput): Prisma.BlogCreateInput => {
  return {
    title: toRequiredString(input.title, "title"),
    content: toRequiredString(input.content, "content"),
    excerpt: toOptionalString(input.excerpt),
    imageUrl: toOptionalString(input.imageUrl),
    isActive: toOptionalBoolean(input.isActive, "isActive") ?? true,
  };
};

const toBlogUpdateData = (input: BlogInput): Prisma.BlogUpdateInput => {
  const data: Prisma.BlogUpdateInput = {};

  if (input.title !== undefined) {
    data.title = toRequiredString(input.title, "title");
  }
  if (input.content !== undefined) {
    data.content = toRequiredString(input.content, "content");
  }
  if (input.excerpt !== undefined) {
    data.excerpt = toOptionalString(input.excerpt) ?? null;
  }
  if (input.imageUrl !== undefined) {
    data.imageUrl = toOptionalString(input.imageUrl) ?? null;
  }
  if (input.isActive !== undefined) {
    data.isActive = toOptionalBoolean(input.isActive, "isActive");
  }

  if (!Object.keys(data).length) {
    throw new HttpError("No valid blog fields provided", 400);
  }
  return data;
};

const getPagination = (query: BlogQuery) => {
  const page = Math.max(1, toOptionalInt(query.page, "page") ?? 1);
  const limit = Math.min(100, Math.max(1, toOptionalInt(query.limit, "limit") ?? 10));

  return { page, limit, skip: (page - 1) * limit };
};

const makeExcerptFromContent = (content: string) => {
  const plain = content.replace(/<[^>]*>?/gm, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > 160 ? `${plain.slice(0, 160)}...` : plain;
};

export const blogService = {
  async getAll(query: BlogQuery) {
    const search = toOptionalString(query.search);
    const isActive = toOptionalBoolean(query.isActive, "isActive");
    const { page, limit, skip } = getPagination(query);

    const cacheKey = `blogs:list:${page}:${limit}:${isActive ?? ""}:${search ?? ""}`;

    return responseCache.getOrSet(cacheKey, 180_000, async () => {
      const where: Prisma.BlogWhereInput = {};
      if (search) {
        where.title = { contains: search, mode: "insensitive" };
      }
      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      const [blogs, total] = await Promise.all([
        prisma.blog.findMany({
          where,
          select: {
            id: true,
            title: true,
            excerpt: true,
            imageUrl: true,
            isActive: true,
            createdAt: true,
            updatedAt: true
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit
        }),
        prisma.blog.count({ where })
      ]);

      // Only pull content for legacy rows that lack an excerpt, then strip heavy content before returning
      const missingExcerptIds = blogs.filter((b) => !b.excerpt).map((b) => b.id);
      const fallbackExcerpts = new Map<string, string>();
      if (missingExcerptIds.length > 0) {
        const rows = await prisma.blog.findMany({
          where: { id: { in: missingExcerptIds } },
          select: { id: true, content: true }
        });
        for (const r of rows) {
          fallbackExcerpts.set(r.id, makeExcerptFromContent(r.content));
        }
      }

      return {
        data: blogs.map((b) => ({
          ...b,
          excerpt: b.excerpt || fallbackExcerpts.get(b.id) || "",
          content: ""
        })),
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    });
  },

  async getDetail(id: string) {
    const cacheKey = `blogs:detail:${id}`;
    const blog = await responseCache.getOrSet(cacheKey, 180_000, () =>
      prisma.blog.findUnique({ where: { id } })
    );

    if (!blog) {
      responseCache.invalidate(cacheKey);
      throw new HttpError("Blog not found", 404);
    }
    return blog;
  },

  async create(input: BlogInput) {
    const data = toBlogCreateData(input);
    if (!data.excerpt && typeof data.content === "string") {
      data.excerpt = makeExcerptFromContent(data.content);
    }
    const created = await prisma.blog.create({ data });
    responseCache.invalidatePrefix("blogs:");
    return created;
  },

  async update(id: string, input: BlogInput) {
    try {
      const updated = await prisma.blog.update({
        where: { id },
        data: toBlogUpdateData(input)
      });
      responseCache.invalidatePrefix("blogs:");
      return updated;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new HttpError("Blog not found", 404);
      }
      throw error;
    }
  },

  async delete(id: string) {
    try {
      await prisma.blog.delete({
        where: { id }
      });
      responseCache.invalidatePrefix("blogs:");
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new HttpError("Blog not found", 404);
      }
      throw error;
    }
  }
};
