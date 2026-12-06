import { cache } from "react";
import {
  type Lesson,
  type Course,
  type Blog,
  type Banner,
  type Category,
  type ExamSummary,
  type Paginated
} from "./api";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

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

// Per-request deduplicated fetch for Server Components with ISR revalidation
const cachedServerGet = cache(async (path: string, revalidateSeconds: number) => {
  const url = `${API_BASE_URL}${path}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, {
      next: { revalidate: revalidateSeconds },
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (response.status === 204) {
      return undefined;
    }

    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}, status: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
});

function serverFetch<T>(path: string, revalidateSeconds = 60): Promise<T> {
  return cachedServerGet(path, revalidateSeconds) as Promise<T>;
}

export const serverApi = {
  getLessons(params: Record<string, string | number | boolean | undefined> = {}) {
    return serverFetch<Paginated<Lesson>>(`/api/lessons${toQueryString(params)}`, 180);
  },

  getLesson(id: string) {
    return serverFetch<Lesson>(`/api/lessons/${id}`, 180);
  },

  getCategories() {
    return serverFetch<Category[]>("/api/categories", 300);
  },

  getCourses() {
    return serverFetch<Course[]>("/api/courses", 180);
  },

  getCourse(idOrSlug: string) {
    return serverFetch<Course>(`/api/courses/${idOrSlug}`, 180);
  },

  getBlogs(params: Record<string, string | number | boolean | undefined> = {}) {
    return serverFetch<Paginated<Blog>>(`/api/blogs${toQueryString(params)}`, 180);
  },

  getBlog(id: string) {
    return serverFetch<Blog>(`/api/blogs/${id}`, 180);
  },

  getBanners() {
    return serverFetch<Banner[]>("/api/banners", 300);
  },

  getExams() {
    return serverFetch<ExamSummary[]>("/api/exams", 60);
  }
};
