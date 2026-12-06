import { prisma } from "../lib/prisma";
import { HttpError } from "../lib/http-error";

export const adminService = {
  async getSubmissions(query: any) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    
    if (query.status) {
      where.status = query.status as any;
    }
    
    const [submissions, total] = await Promise.all([
      prisma.submission.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, fullName: true, avatar: true } },
          assignment: { include: { lesson: true } }
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit
      }),
      prisma.submission.count({ where })
    ]);

    return {
      data: submissions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  },

  async getSubmissionDetail(id: string) {
    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, fullName: true, avatar: true } },
        assignment: { include: { lesson: true } }
      }
    });

    if (!submission) {
      throw new HttpError("Submission not found", 404);
    }

    return submission;
  },

  async gradeSubmission(id: string, data: { score: number; teacherComment: string }) {
    const submission = await prisma.submission.findUnique({ where: { id } });
    
    if (!submission) {
      throw new HttpError("Submission not found", 404);
    }

    return prisma.submission.update({
      where: { id },
      data: {
        score: data.score,
        teacherComment: data.teacherComment,
        status: "GRADED"
      },
      include: {
        user: { select: { id: true, email: true, fullName: true, avatar: true } },
        assignment: { include: { lesson: true } }
      }
    });
  },

  async getDashboard() {
    const today = new Date();
    const startWindow = new Date(today);
    startWindow.setDate(startWindow.getDate() - 6);
    startWindow.setHours(0, 0, 0, 0);

    // Run ALL dashboard queries in a single parallel batch instead of 7 sequential loop queries
    const [
      totalStudents,
      totalLessons,
      pendingSubmissions,
      gradedSubmissions,
      last7DaysRows,
      recentSubmissions
    ] = await Promise.all([
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.lesson.count(),
      prisma.submission.count({ where: { status: "PENDING" } }),
      prisma.submission.count({ where: { status: "GRADED" } }),
      prisma.submission.findMany({
        where: { createdAt: { gte: startWindow } },
        select: { createdAt: true }
      }),
      prisma.submission.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { fullName: true, email: true } },
          assignment: { select: { title: true } }
        }
      })
    ]);

    const countsByDay = new Map<string, number>();
    for (const row of last7DaysRows) {
      const d = new Date(row.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
    }

    const submissionTrend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      submissionTrend.push({
        date: date.toISOString(),
        submissions: countsByDay.get(key) ?? 0
      });
    }

    return {
      overview: [
        { label: "Tổng học sinh", value: totalStudents },
        { label: "Bài học", value: totalLessons },
        { label: "Bài nộp chờ chấm", value: pendingSubmissions },
        { label: "Bài đã chấm", value: gradedSubmissions }
      ],
      submissionTrend,
      recentSubmissions
    };
  }
};
