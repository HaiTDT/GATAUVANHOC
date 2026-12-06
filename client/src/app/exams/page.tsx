import { serverApi } from "@/lib/api-server";
import { type ExamSummary } from "@/lib/api";
import ExamsCatalogClient from "./ExamsCatalogClient";

export default async function ExamsCatalogPage() {
  let initialExams: ExamSummary[] = [];

  try {
    initialExams = (await serverApi.getExams()) || [];
  } catch {
    // Client component will gracefully recover / fetch on mount if SSR fetch failed
  }

  return <ExamsCatalogClient initialExams={initialExams} />;
}
