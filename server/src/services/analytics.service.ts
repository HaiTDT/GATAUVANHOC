import { prisma } from "../lib/prisma";
import { responseCache } from "../lib/cache";

export const analyticsService = {
  async getStudentClassification() {
    return responseCache.getOrSet("analytics:students", 30_000, async () => {
      const students = await prisma.user.findMany({
        where: { role: "CUSTOMER" },
        select: {
          id: true,
          submissions: {
            select: {
              status: true,
              score: true
            }
          }
        }
      });

      let hocTot = 0;
      let tienBo = 0;
      let canHoTro = 0;
      let nguyCo = 0;

      for (const student of students) {
        if (student.submissions.length === 0) {
          nguyCo++;
          continue;
        }

        const graded = student.submissions.filter((s) => s.status === "GRADED" && s.score !== null);
        if (graded.length === 0) {
          canHoTro++;
          continue;
        }

        const avgScore = graded.reduce((sum, s) => sum + (s.score || 0), 0) / graded.length;
        if (avgScore >= 8) {
          hocTot++;
        } else if (avgScore >= 5) {
          tienBo++;
        } else {
          canHoTro++;
        }
      }

      return {
        labels: ["Học tốt", "Có tiến bộ", "Cần hỗ trợ", "Nguy cơ bỏ học"],
        data: [hocTot, tienBo, canHoTro, nguyCo]
      };
    });
  }
};
